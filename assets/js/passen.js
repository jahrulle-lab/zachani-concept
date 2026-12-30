import { T, buildFrame, disposeFrame, studioEnv } from './frames.js?v=5';
import { PRODUCTS, euro, colorOf } from './products.js';
import { add } from './cart.js';
import { FaceLandmarker, FilesetResolver } from './vendor/vision_bundle.js';

const $ = s => document.querySelector(s), q = new URLSearchParams(location.search);
let model = Object.hasOwn(PRODUCTS, q.get('model')) ? q.get('model') : 'zenon', color = colorOf(PRODUCTS[model], q.get('kleur'));
const bg = $('#bg'), g2 = bg.getContext('2d'), gl = $('#gl'), mirror = $('#mirror');

// ---------- scène: eenheden in cm, zelfde camera als het gezichtsmodel ----------
let r = null; try { r = new T.WebGLRenderer({ canvas: gl, antialias: true, alpha: true, preserveDrawingBuffer: true }); } catch {}
if (r) { r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1.05; r.localClippingEnabled = true; r.setClearColor(0, 0); }
const scene = new T.Scene(); if (r) scene.environment = studioEnv(r);
const cam = new T.PerspectiveCamera(63, 1, 1, 1000), head = new T.Group(); head.matrixAutoUpdate = false; head.visible = false; scene.add(head);
const holder = new T.Group(); holder.scale.setScalar(0.1); head.add(holder);
const clip = new T.Plane(), CLIP = new T.Plane(new T.Vector3(0, 0, 1), 4.2); // poten stoppen achter het oor
const FIT = { zenon: { y: 2.2, z: 5.75, tilt: -0.04 }, zephyr: { y: 2.15, z: 6.15, tilt: -0.05 } };
let frame, idle = true;
function setFrame() {
  if (!r) return;
  if (frame) { frame.removeFromParent(); disposeFrame(frame); }
  frame = buildFrame(model, color); frame.traverse(o => { if (o.material) o.material.clippingPlanes = idle ? null : [clip]; });
  holder.add(frame); const f = FIT[model]; holder.position.set(0, f.y, f.z); holder.rotation.x = f.tilt; dirty = true;
}
// onzichtbaar hoofd dat de poten en neus afdekt
const occ = new T.MeshBasicMaterial({ colorWrite: false, side: T.DoubleSide });
fetch('assets/face/canon.json').then(x => x.json()).then(d => {
  const p = d.p.map((v, i) => i % 3 === 0 ? v * 0.93 : i % 3 === 2 ? v - 0.3 : v), g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(d.i); const m = new T.Mesh(g, occ); m.renderOrder = -10; head.add(m); dirty = true;
});
for (const [x, y, z, a, b, c] of [[0, 1.6, -4.6, 6.75, 9.4, 8.6]]) { const m = new T.Mesh(new T.SphereGeometry(1, 40, 28), occ); m.position.set(x, y, z); m.scale.set(a, b, c); m.renderOrder = -10; head.add(m); }

// ---------- keuzebalk ----------
let dirty = true;
$('.models').innerHTML = Object.values(PRODUCTS).map(p => `<button data-m="${p.id}">${p.name}</button>`).join('');
$('.models').onclick = e => { const b = e.target.closest('button'); if (b && b.dataset.m !== model) { model = b.dataset.m; color = PRODUCTS[model].colors[0]; ui(); } };
$('#dock .sw').onclick = e => { const b = e.target.closest('button'); if (b) { color = colorOf(PRODUCTS[model], b.dataset.c); ui(); } };
$('#buy').onclick = () => add(model, color.id);
function ui() {
  const p = PRODUCTS[model];
  document.querySelectorAll('.models button').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === model));
  $('#dock .sw').innerHTML = p.colors.map(c => `<button data-c="${c.id}" aria-pressed="${c.id === color.id}" aria-label="${c.name}, ${c.note}"><i style="background:linear-gradient(135deg,${c.dot[0]} 50%,${c.dot[1]} 50%)"></i></button>`).join('');
  $('#cname').textContent = `${color.name}, ${color.note}`; $('#buy').textContent = `In winkelmand, ${euro(p.price)}`;
  try { history.replaceState(null, '', `?model=${model}&kleur=${color.id}`); } catch {}
  setFrame();
}

// ---------- gezichtsherkenning, draait volledig op het apparaat ----------
let lm, loading, mode = 'VIDEO';
function load() {
  return loading ??= (async () => {
    const files = await FilesetResolver.forVisionTasks(new URL('../face/wasm', import.meta.url).href);
    const opt = d => ({ baseOptions: { modelAssetPath: new URL('../face/face_landmarker.task', import.meta.url).href, delegate: d }, runningMode: mode, numFaces: 1, outputFacialTransformationMatrixes: true });
    try { lm = await FaceLandmarker.createFromOptions(files, opt('GPU')); } catch { lm = await FaceLandmarker.createFromOptions(files, opt('CPU')); }
    return lm;
  })().catch(e => { loading = null; throw e; });
}
async function setMode(m) { if (mode !== m) { mode = m; if (lm) await lm.setOptions({ runningMode: m }); } }

// ---------- positie met demping: rustig bij stilstand, direct bij beweging ----------
const M = new T.Matrix4(), pos = new T.Vector3(), rot = new T.Quaternion(), scl = new T.Vector3(), sp = new T.Vector3(), sr = new T.Quaternion(), ss = new T.Vector3();
let has = false, lost = 0;
function pose(res, snapTo) {
  const d = res.facialTransformationMatrixes?.[0]?.data;
  if (!d) { if (snapTo || ++lost > 6) { head.visible = false; has = false; } return false; }
  lost = 0; M.fromArray(d).decompose(pos, rot, scl);
  if (!has || snapTo) { sp.copy(pos); sr.copy(rot); ss.copy(scl); has = true; }
  else { const k = Math.min(1, 0.32 + pos.distanceTo(sp) * 0.7), a = Math.min(1, 0.3 + sr.angleTo(rot) * 9); sp.lerp(pos, k); sr.slerp(rot, a); ss.lerp(scl, 0.3); }
  head.matrix.compose(sp, sr, ss); head.matrixWorldNeedsUpdate = true; head.visible = true;
  clip.copy(CLIP).applyMatrix4(head.matrix); return true;
}
function stage(w, h) { if (bg.width !== w || bg.height !== h) { bg.width = w; bg.height = h; } r.setPixelRatio(1); const k = Math.max(1, Math.min(2, 1600 / Math.max(w, h))); r.setSize(w * k, h * k, false); cam.fov = 63; cam.aspect = w / h; cam.position.set(0, 0, 0); cam.rotation.set(0, 0, 0); cam.updateProjectionMatrix(); }
const tiny = document.createElement('canvas'); tiny.width = tiny.height = 12; const tg = tiny.getContext('2d', { willReadFrequently: true }); let lum = 0.5;
function light(src, k = 0.3) { tg.drawImage(src, 0, 0, 12, 12); const d = tg.getImageData(0, 0, 12, 12).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11; lum += (s / 36720 - lum) * k; scene.environmentIntensity = Math.max(0.35, Math.min(1.25, 0.3 + lum * 1.5)); }

const hint = t => { $('#hint').hidden = !t; if (t && $('#hint').textContent !== t) $('#hint').textContent = t; };
const say = (t, alert) => { const m = $('#msg'); m.textContent = t; alert ? m.setAttribute('role', 'alert') : m.removeAttribute('role'); };
function live(on, photo) {
  idle = !on; $('#start').hidden = on; $('#stop').hidden = $('#snap').hidden = !on; mirror.classList.toggle('flip', on && !photo); mirror.classList.toggle('still', !!photo); setFrame();
  if (!on) { hint(''); g2.clearRect(0, 0, bg.width, bg.height); has = false; requestAnimationFrame(rest); }
}

// ---------- camera ----------
const video = document.createElement('video'); video.playsInline = true; video.muted = true; video.setAttribute('playsinline', '');
let stream, run = 0, n = 0, seen = 0;
const CAMERR = { NotAllowedError: 'Je browser heeft de camera geblokkeerd. Sta de camera toe bij de site-instellingen in de adresbalk en probeer het opnieuw, of gebruik een foto.', NotFoundError: 'Er is geen camera gevonden op dit apparaat. Gebruik een foto van jezelf, dat werkt ook.', NotReadableError: 'De camera is in gebruik door een andere app. Sluit die app en probeer het opnieuw.' };
$('#cam').onclick = async () => {
  if (!navigator.mediaDevices?.getUserMedia) return say('Deze browser geeft geen toegang tot de camera. Open de pagina in Safari of Chrome, of gebruik een foto.', true);
  const b = $('#cam'); b.disabled = true; b.textContent = 'Spiegel wordt geladen'; const id = ++run;
  try {
    const got = navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } } });
    load().catch(() => {}); stream = await got; if (id !== run) { stream.getTracks().forEach(t => t.stop()); return; }
    video.srcObject = stream; await video.play(); await load(); await setMode('VIDEO'); if (id !== run) return;
    live(true); hint('Kijk recht in de camera'); seen = 0; loop(id);
  } catch (e) { halt(); say(CAMERR[e.name] || 'De spiegel kon niet laden. Controleer je internetverbinding en probeer het opnieuw.', true); }
  finally { b.disabled = false; b.textContent = 'Camera aanzetten'; }
};
let lastT = -1;
function loop(id) {
  if (id !== run) return;
  if (video.readyState >= 2 && video.currentTime !== lastT) {
    lastT = video.currentTime; const w = video.videoWidth, h = video.videoHeight;
    if (bg.width !== w || bg.height !== h || !n) stage(w, h);
    g2.drawImage(video, 0, 0, w, h);
    let ok = false; try { ok = pose(lm.detectForVideo(bg, performance.now())); } catch (e) { console.warn(e); }
    if (n++ % 12 === 0) light(bg);
    r.render(scene, cam);
    if (ok) { if (++seen > 4) hint(''); } else if (!has) { seen = 0; hint('Kijk recht in de camera, met genoeg licht op je gezicht'); }
  }
  requestAnimationFrame(() => loop(id));
}
function halt() { run++; n = 0; stream?.getTracks().forEach(t => t.stop()); stream = null; video.srcObject = null; }
$('#stop').onclick = () => { halt(); live(false); };
addEventListener('pagehide', () => { if (stream) { halt(); live(false); } });

// ---------- foto ----------
$('#lab').onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('#file').click(); } };
$('#file').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return; halt(); const id = run; say('Foto wordt bekeken.');
  try {
    const url = URL.createObjectURL(f), im = new Image(); im.src = url;
    try { await im.decode(); } catch { say('Deze foto kan niet worden geopend. Kies een JPG of PNG.', true); return; } finally { URL.revokeObjectURL(url); }
    await load(); await setMode('IMAGE'); if (id !== run) return;
    const k = Math.min(1, 1600 / Math.max(im.naturalWidth, im.naturalHeight)); stage(Math.round(im.naturalWidth * k), Math.round(im.naturalHeight * k));
    g2.drawImage(im, 0, 0, bg.width, bg.height);
    if (!pose(lm.detect(bg), true)) { live(false); say('We zien geen gezicht op deze foto. Kies een foto waarop je recht in de camera kijkt.', true); return; }
    light(bg, 1); live(true, true); (function still() { if (id !== run || idle) return; if (dirty) { dirty = false; r.render(scene, cam); } requestAnimationFrame(still); })();
  } catch (err) { console.warn(err); say('De spiegel kon niet laden. Controleer je internetverbinding en probeer het opnieuw.', true); }
};

// ---------- bewaren ----------
$('#snap').onclick = async () => {
  const c = document.createElement('canvas'); c.width = gl.width; c.height = gl.height; const k = c.getContext('2d');
  k.imageSmoothingQuality = 'high'; k.drawImage(bg, 0, 0, c.width, c.height); k.drawImage(gl, 0, 0);
  const blob = await new Promise(d => c.toBlob(d, 'image/jpeg', .92)), file = new File([blob], `zachani-${model}-${color.id}.jpg`, { type: 'image/jpeg' });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); } catch {} return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
};

// ---------- rust: het gekozen montuur draait zacht achter de tekst ----------
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
function rest(t) {
  if (!idle || !r) return;
  const w = innerWidth, h = innerHeight, pr = Math.min(devicePixelRatio, 2); if (gl.width !== Math.floor(w * pr) || gl.height !== Math.floor(h * pr)) { r.setPixelRatio(1); r.setSize(Math.floor(w * pr), Math.floor(h * pr), false); }
  cam.aspect = w / h; cam.fov = 24; cam.position.set(0, 0, 0); cam.updateProjectionMatrix(); scene.environmentIntensity = 0.8;
  const d = Math.max(60, 25 / (2 * Math.tan(cam.fov * Math.PI / 360) * cam.aspect)), up = Math.tan(cam.fov * Math.PI / 360) * d;
  head.visible = true; head.matrix.compose(pos.set(0, up * (1 - (66 + $('#start h1').getBoundingClientRect().top) / h) - 2.2, -d - 4), rot.setFromEuler(new T.Euler(0.12, still ? 0.4 : Math.sin(t / 2600) * 0.6, 0)), scl.set(1, 1, 1)); head.matrixWorldNeedsUpdate = true;
  head.children.forEach(c => { if (c !== holder) c.visible = false; }); r.render(scene, cam); head.children.forEach(c => c.visible = true);
  requestAnimationFrame(rest);
}
ui(); requestAnimationFrame(rest);
if (!r) { $('#start .act').hidden = true; say('De paspiegel heeft 3D nodig, en dat staat in deze browser uit. In Chrome zet je het aan bij Instellingen, Systeem, grafische versnelling. Je telefoon kan ook.', true); }
// woordmerk op de veer opnieuw tekenen zodra het lettertype er is
document.fonts?.load('500 40px "Cormorant Garamond"').then(setFrame).catch(() => {});
