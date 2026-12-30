import { T, buildFrame, studioEnv } from './frames.js?v=5';
import { PRODUCTS, colorOf } from './products.js';
import { turntable } from './turntable.js?v=8';
// Toont één montuur in 3D. Slepen draait hem helemaal rond, een andere kleur draait hij zelf in beeld.
export function viewer(canvas, model, colorId, { spin = 0.5, dist = 740, fit = 190, y = 0, yaw = -0.5, pitch = 0.12, onTouch } = {}) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let r; try { r = new T.WebGLRenderer({ canvas, antialias: true, alpha: true }); } catch {}
  // Geen grafische versnelling: dan draait dezelfde bril met vooraf gerenderde beelden
  const flat = r ? null : turntable(canvas, model, { dist, fit, y, onReady: () => { if (!still) turn = { c: colorId, t: 0, dur: 1.7, done: true }; } });
  if (flat) spin = 0;
  if (r) {
  r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1.2; }
  const s = new T.Scene(); if (r) s.environment = studioEnv(r);
  const cam = new T.PerspectiveCamera(14, 1, 50, 6000), hold = new T.Group(); s.add(hold);
  const cache = new Map();
  const get = c => { if (!cache.has(c)) { const f = buildFrame(model, colorOf(PRODUCTS[model], c)); f.position.z = 74; cache.set(c, f); } return cache.get(c); };
  let frame; const show = c => { if (flat) return flat.show(c); const f = get(c); if (f === frame) return; if (frame) hold.remove(frame); hold.add(frame = f); };
  show(colorId);
  // overige kleuren alvast klaarzetten, zodat wisselen direct gaat
  const rest = PRODUCTS[model].colors.map(c => c.id).filter(c => c !== colorId);
  const warm = () => { const c = rest.shift(); if (c && !flat) { get(c); setTimeout(warm, 120); } };
  function size() {
    if (flat) return flat.size();
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.setSize(w, h, false); cam.aspect = w / h;
    const d = Math.max(dist, fit / (2 * Math.tan(cam.fov * Math.PI / 360) * cam.aspect) + 60), half = Math.tan(cam.fov * Math.PI / 360) * d;
    cam.position.set(0, 0, d); cam.updateProjectionMatrix(); hold.position.y = half * y;
  }
  new ResizeObserver(size).observe(canvas); size();

  let a = yaw, b = pitch, va = 0, bt = pitch, px = null, py = 0, touched = false, vis = false, last = 0, clock = 0, turn = null;
  const touch = () => { if (!touched) { touched = true; onTouch?.(); } };
  canvas.addEventListener('pointerdown', e => { if (e.button) return; px = e.clientX; py = e.clientY; va = 0; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => {
    if (px == null) return; const dx = e.clientX - px, dy = e.clientY - py; if (dx) touch(); px = e.clientX; py = e.clientY;
    const k = Math.PI * 1.5 / Math.min(canvas.clientWidth, 700); a += dx * k; va = va * 0.5 + dx * k * 0.5; bt = Math.max(-0.5, Math.min(0.75, bt + dy * k * 0.6));
  });
  for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, () => px = null);
  canvas.addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); touch(); va += d * 0.05; } });
  function set(c, done) {
    colorId = c; if (flat) { flat.load(c).then(() => { if (colorId === c) start(c, done); }); return; }
    start(c, done);
  }
  function start(c, done) {
    if (still || !vis) { turn = null; show(c); done?.(); return; }
    turn = { c, t: 0, done: false, end: done };
  }
  // Close-up van een detail: at = punt op de bril in mm, w = breedte van het beeld in mm
  const eye = new T.PerspectiveCamera(14, 1, 20, 3000), at = new T.Vector3();
  function detail(out, c, d, i) {
    if (flat) return flat.detail(out, c, i);
    const w = Math.round(out.clientWidth * Math.min(devicePixelRatio, 2)), h = Math.round(out.clientHeight * Math.min(devicePixelRatio, 2)); if (!w || !h) return;
    const back = frame, rot = hold.rotation.clone(), y0 = hold.position.y; show(c); hold.rotation.set(0, 0, 0); hold.position.y = 0; hold.updateMatrixWorld();
    r.setPixelRatio(1); r.setSize(w, h, false); eye.aspect = w / h; eye.updateProjectionMatrix();
    const D = d.w / (2 * Math.tan(eye.fov * Math.PI / 360) * eye.aspect); at.set(...d.at); at.z += 74;
    eye.position.set(at.x + Math.sin(d.yaw) * Math.cos(d.pitch) * D, at.y + Math.sin(d.pitch) * D, at.z + Math.cos(d.yaw) * Math.cos(d.pitch) * D); eye.lookAt(at);
    r.render(s, eye); out.width = w; out.height = h; out.getContext('2d').drawImage(canvas, 0, 0);
    if (back !== frame) { hold.remove(frame); hold.add(frame = back); } hold.rotation.copy(rot); hold.position.y = y0; size(); r.render(s, cam);
  }
  function tick(now) {
    if (!vis) return;
    const dt = Math.min(120, now - last) / 1000; last = now;
    if (px == null) { a += va * dt * 60; va *= Math.pow(0.03, dt); if (!touched && !still && !turn) clock += dt; }
    b += (bt - b) * Math.min(1, dt * 9);
    let extra = 0;
    if (turn) { turn.t = Math.min(1, turn.t + dt / (turn.dur || 0.85)); const t = turn.t, e = t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2; extra = e * Math.PI * 2; if (t >= .5 && !turn.done) { turn.done = true; show(turn.c); } if (t === 1) { const end = turn.end; turn = null; extra = 0; if (end) setTimeout(end); } }
    const yawNow = a + extra + (spin ? Math.sin(clock * spin) * 0.6 : 0);
    if (flat) flat.draw(yawNow); else { hold.rotation.set(b, yawNow, 0); r.render(s, cam); }
    requestAnimationFrame(tick);
  }
  new IntersectionObserver(es => { const was = vis; vis = es.at(-1).isIntersecting; if (vis && !was) { last = performance.now(); requestAnimationFrame(tick); } }).observe(canvas);
  return { set, warm, detail };
}
