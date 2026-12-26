// 3D-monturen, opgebouwd in millimeters. x = rechts, y = omhoog, z = naar de kijker.
import * as T from './vendor/three.module.min.js';
import { toCreasedNormals } from './vendor/BufferGeometryUtils.js';

const V2 = (x, y) => new T.Vector2(x, y);
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Verdeel lange lijnstukken zodat een vorm netjes gebogen kan worden
function dense(pts, step = 1.5) {
  const out = [];
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % pts.length], n = Math.max(1, Math.round(p.distanceTo(q) / step));
    for (let k = 0; k < n; k++) out.push(p.clone().lerp(q, k / n));
  });
  return out;
}
// Rond hoeken af van een veelhoek
function rounded(pts, r) {
  const out = [], n = pts.length;
  for (let i = 0; i < n; i++) {
    const p = pts[i], a = pts[(i + n - 1) % n], b = pts[(i + 1) % n];
    const rr = p.r ?? r, da = Math.min(rr, p.distanceTo(a) / 2.05), db = Math.min(rr, p.distanceTo(b) / 2.05);
    const s = p.clone().lerp(a, da / p.distanceTo(a)), e = p.clone().lerp(b, db / p.distanceTo(b));
    for (let k = 0; k <= 6; k++) { const t = k / 6; out.push(V2((1 - t) ** 2 * s.x + 2 * t * (1 - t) * p.x + t * t * e.x, (1 - t) ** 2 * s.y + 2 * t * (1 - t) * p.y + t * t * e.y)); }
  }
  return out;
}
const P = (...a) => a.map(([x, y, r]) => { const v = V2(x, y); if (r != null) v.r = r; return v; });

function extrude(pts, depth, bevel, { holes = [], segs = 4, map, crease = 0.6, step = 1.5 } = {}) {
  const s = new T.Shape(dense(pts, step));
  holes.forEach(h => s.holes.push(new T.Path(dense(h, step))));
  let g = new T.ExtrudeGeometry(s, { depth: Math.max(0.01, depth - 2 * bevel), bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: segs, curveSegments: 1 });
  g.translate(0, 0, -depth / 2 + bevel);
  if (map) warp(g, map);
  g.deleteAttribute('normal');
  g = toCreasedNormals(g, crease);
  return g;
}
function warp(g, fn) {
  const a = g.attributes.position, v = new T.Vector3();
  for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i); fn(v); a.setXYZ(i, v.x, v.y, v.z); }
}
const mirrorX = pts => pts.map(p => V2(-p.x, p.y)).reverse();

// ---------- studiolicht ----------
export function studioEnv(renderer) {
  const s = new T.Scene(); s.background = new T.Color(0x3a3938);
  const add = (w, h, x, y, z, k, c = 0xffffff) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  add(7, 2.2, 0, 6, 2, 9); add(1.6, 6, -6, 1.5, 3, 6); add(1.2, 6, 6, 2, 2.5, 5, 0xfff1dc); add(8, 3, 0, 3, -6, 2.5); add(9, 1.2, 0, 3.4, 9, 0.7); add(12, 12, 0, -6, 0, 0.7, 0xf0e8da);
  const pm = new T.PMREMGenerator(renderer), rt = pm.fromScene(s, 0.02); pm.dispose(); return rt.texture;
}

// ---------- materialen ----------
const gloss = (c, o = {}) => new T.MeshPhysicalMaterial({ color: c, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 0.9, ...o });
const metal = c => new T.MeshStandardMaterial({ color: c, metalness: 1, roughness: 0.24, envMapIntensity: 1.15 });
const rubber = (c, r = 0.55) => new T.MeshPhysicalMaterial({ color: c, roughness: r, clearcoat: 0.25, clearcoatRoughness: 0.4, envMapIntensity: 0.8 });

function pair(group, build) { // links = spiegel van rechts
  const r = new T.Group(); build(r, 1); group.add(r);
  const l = new T.Group(); build(l, -1); l.scale.x = -1; group.add(l);
}

// ================= ZENON =================
function lensPath(cx, grow = 0) {
  const n = 72, out = [];
  for (let i = 0; i < n; i++) {
    const t = i / n * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), e = 2 / 3.3;
    let x = Math.sign(c) * Math.abs(c) ** e * (23 + grow), y = Math.sign(s) * Math.abs(s) ** e * (18.6 + grow);
    x *= 1 - 0.07 * smooth(4, -20, y); // onderaan iets smaller
    if (y > 0) y += 1.6 * (1 - (x / 25) ** 2) - 0.03 * (x + 23); // bolle bovenrand die naar buiten zakt
    out.push(V2(cx + x, y));
  }
  return out;
}
function zenon(col) {
  const g = new T.Group(), acet = gloss(col.frame), met = metal(col.metal);
  const bend = v => { v.z -= v.x * v.x * 0.00125; };
  // buitenvorm, rechterhelft van midden boven naar midden onder
  const c = new T.CatmullRomCurve3([[0, 15], [7.5, 15.6], [14, 19], [24, 24], [35, 25.6], [48, 23.8], [60, 21.4], [70.5, 20.4]].map(p => new T.Vector3(p[0], p[1], 0)), false, 'centripetal').getPoints(60);
  const d = new T.CatmullRomCurve3([[64.4, 5.2], [64.2, -4], [62.4, -13.5], [57.2, -21], [48, -24.4], [35, -25], [23, -23.6], [15.2, -18.6], [11.2, -10.5], [8.6, -1.4], [5, 4.4], [0, 6]].map(p => new T.Vector3(p[0], p[1], 0)), false, 'centripetal').getPoints(80);
  const right = [...c.map(p => V2(p.x, p.y)), V2(72.6, 19.8), V2(73.4, 18.2), V2(73.2, 7.6), V2(72.4, 6.2), V2(70.6, 5.7), ...d.map(p => V2(p.x, p.y))];
  const outline = [...right, ...mirrorX(right.slice(1, -1))];
  const cx = 34.6, holeR = lensPath(cx), holeL = mirrorX(holeR);
  const front = new T.Mesh(extrude(outline, 6.4, 1.3, { holes: [holeR, holeL], map: bend, crease: 0.75, segs: 5 }), acet);
  g.add(front);
  // gebeitelde wenkbrauwrand
  const top = c.filter(p => p.x > 4.5 && p.x < 69).map(p => V2(p.x, p.y - 0.5));
  const low = top.map(p => { const k = smooth(4, 22, p.x) * (1 - smooth(50, 70, p.x)); return V2(p.x, p.y - lerp(1.6, 4.6, k)); }).reverse();
  for (const m of [1, -1]) {
    const pts = [...top, ...low], shape = m > 0 ? pts : mirrorX(pts);
    g.add(new T.Mesh(extrude(shape, 9.4, 1.15, { map: v => { v.z += 0.4; bend(v); }, segs: 3, crease: 0.5 }), acet));
  }
  // neusvleugels
  for (const m of [1, -1]) { const n = new T.Mesh(new T.SphereGeometry(1, 24, 16), acet); n.scale.set(2.3, 7.4, 4.6); n.position.set(m * 11.6, -7.6, -4); n.rotation.set(0.12, m * 0.5, m * 0.32); g.add(n); }
  // glazen
  const lensMat = new T.MeshPhysicalMaterial({ color: 0xa9aede, transparent: true, opacity: 0.2, roughness: 0.03, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 0.8, depthWrite: false, side: T.DoubleSide });
  for (const h of [lensPath(cx, 0.5), mirrorX(lensPath(cx, 0.5))]) {
    const lg = new T.ShapeGeometry(new T.Shape(h)); warp(lg, v => { v.z = 0.6; bend(v); }); lg.computeVertexNormals();
    const m = new T.Mesh(lg, lensMat); m.renderOrder = 5; g.add(m);
  }
  const glow = new T.MeshBasicMaterial({ color: 0x4a55ff, transparent: true, opacity: 0.55 });
  for (const h of [lensPath(cx, -0.15), mirrorX(lensPath(cx, -0.15))]) {
    const cv = new T.CatmullRomCurve3(h.map(p => { const v = new T.Vector3(p.x, p.y, 1); bend(v); return v; }), true);
    g.add(new T.Mesh(new T.TubeGeometry(cv, 160, 0.26, 6, true), glow));
  }
  // drie puntjes
  pair(g, r => { for (const [x, y] of [[67.2, 15.6], [65.4, 12], [69, 12]]) { const s = new T.Mesh(new T.SphereGeometry(1.05, 20, 12), met); s.scale.z = 0.5; const v = new T.Vector3(x, y, 3.2); bend(v); s.position.copy(v); r.add(s); } });

  // veren: zijaanzicht (a = afstand naar achteren, y)
  const temples = new T.Group(); g.add(temples);
  pair(temples, r => {
    const at = (sp = 0) => v => { const a = v.x, y = v.y, t = v.z; v.set(70.6 + t + a * 0.012 + sp - smooth(96, 145, a) * 5, y, -8.6 - a); };
    const add = (pts, th, bev, mat, o = {}) => { const m = new T.Mesh(extrude(pts, th, bev, { map: at(o.sp), ...o }), mat); r.add(m); return m; };
    add(rounded(P([-6, 6.4], [-6, 19.4], [1.5, 19.4], [1.5, 6.4]), 0.8), 4.6, 0.5, acet);
    add(rounded(P([0.6, 7], [0.6, 18.8], [13, 19.4], [13, 7.4]), 0.6), 4.6, 0.35, met);
    // driehoekig vlak plus ribbels
    add(P([1.6, 8.4], [6.6, 8.2], [6.6, 18.2]), 5.3, 0.2, met, { segs: 1 });
    for (let i = 0; i < 9; i++) add(P([7.6, 8.1 + i * 1.2], [7.6, 8.8 + i * 1.2], [9.4, 8.8 + i * 1.2], [9.4, 8.1 + i * 1.2]), 5.4, 0.15, met, { segs: 1 });
    for (const a of [10.2, 11.6, 13]) add(P([a, 7.4], [a, 19.2], [a + 0.8, 19.2], [a + 0.8, 7.4]), 5.5, 0.2, met, { segs: 1 });
    add(rounded(P([14, 7.2, .4], [14, 19.3, .4], [30, 21.2], [44, 18], [62, 14.6, .4], [62, 9.6, .4], [44, 6.4], [28, 5.6]), 2), 4.8, 1.1, acet, { crease: 0.4 });
    add(rounded(P([31, 17], [34, 19.4], [61, 14.2], [61, 12.8]), 0.6), 5.7, 0.5, acet, { crease: 0.3, segs: 2 });
    add(rounded(P([62, 9.4], [62, 14.8], [67.4, 14.2], [67.4, 9.8]), 0.5), 5, 0.45, met);
    const wire = new T.CatmullRomCurve3([[66, 12], [80, 13.6], [94, 13.4], [105, 10.6], [113, 5.6]].map(([a, y]) => { const v = new T.Vector3(a, y, 0); at()(v); return v; }));
    const w = new T.Mesh(new T.TubeGeometry(wire, 60, 1.05, 12), met); r.add(w);
    // open, geribbeld uiteinde
    const A = V2(110, 9.2), dir = V2(0.79, -0.61), nor = V2(0.61, 0.79);
    const q = (u, v) => V2(A.x + dir.x * u + nor.x * v, A.y + dir.y * u + nor.y * v);
    const holes = []; for (let i = 0; i < 6; i++) { const u = 8 + i * 4.3, h0 = lerp(1.6, 3.5, i / 5); holes.push([q(u, -h0), q(u, h0), q(u + 3, h0 + .3), q(u + 3, -h0 - .3)]); }
    add([q(0, -1.1), q(0, 1.1), q(7, 2.9), q(35, 5.4), q(36, 4.4), q(34.5, -5), q(7, -2.9)], 1.7, 0.3, met, { holes, segs: 2 });
  });
  g.userData.temples = temples;
  return g;
}

// ================= ZEPHYR =================
const R = 84;
const shell = (s, y, off) => { const a = s / R, r = R + off; return new T.Vector3(r * Math.sin(a), y, r * Math.cos(a) - R - y * y / 260 + (y < 0 ? y * 0.05 : 0)); };
const S1 = 75;
const lensTop = s => 15.2 + 2.4 * smooth(8, 34, Math.abs(s)) - 3.2 * smooth(44, 75, Math.abs(s));
const lensBot = s => { const a = Math.abs(s); const n = Math.sqrt(a * a + 42) - 6.48, nose = 4.8 - 27.7 * Math.min(1, n / 17) ** 1.12; const rim = -22.9 - 1.6 * Math.sin(Math.min(1, Math.max(0, (a - 23) / 30)) * Math.PI); const side = lerp(rim, -5, smooth(60, 73.5, a) ** 1.4); return Math.max(nose, side); };
function sweep(sec, n, m, mapFn) { // gesloten doorsnede langs s
  const pos = [], idx = [];
  for (let i = 0; i <= n; i++) for (let j = 0; j < m; j++) { const v = mapFn(i / n, j / m); pos.push(v.x, v.y, v.z); }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + (j + 1) % m, c = a + m, d = b + m; idx.push(a, c, b, b, c, d); }
  const cap = i => { for (let j = 1; j < m - 1; j++) i ? idx.push(n * m, n * m + j + 1, n * m + j) : idx.push(0, j, j + 1); }; cap(0); cap(1);
  let g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  return toCreasedNormals(g, sec);
}
const sq = (t, e = 0.45) => { const a = t * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); return [Math.sign(c) * Math.abs(c) ** e, Math.sign(s) * Math.abs(s) ** e]; };

function signTexture(kind, color) {
  const c = document.createElement('canvas'), k = c.getContext('2d');
  if (kind === 'word') { c.width = 1024; c.height = 160; k.fillStyle = color; k.font = '500 118px "Cormorant Garamond", Georgia, serif'; k.textBaseline = 'middle'; k.textAlign = 'center'; const w = 'ZACHANI', st = 138; [...w].forEach((ch, i) => k.fillText(ch, 512 + (i - 3) * st, 86)); }
  else {
    c.width = 512; c.height = 384; k.strokeStyle = color; k.lineCap = 'round'; k.lineWidth = 8;
    k.beginPath(); k.moveTo(40, 96); k.quadraticCurveTo(140, 44, 224, 66); k.quadraticCurveTo(256, 92, 288, 66); k.quadraticCurveTo(372, 44, 472, 84); k.stroke();
    k.beginPath(); k.moveTo(160, 136); k.lineTo(372, 128); k.moveTo(176, 336); k.lineTo(392, 326); k.stroke();
    k.lineWidth = 22; k.beginPath(); k.moveTo(366, 134); k.lineTo(182, 330); k.stroke();
  }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
}
function patch(nu, nv, fn, mat) {
  const g = new T.PlaneGeometry(1, 1, nu, nv), a = g.attributes.position;
  for (let i = 0; i < a.count; i++) { const v = fn(a.getX(i) + .5, a.getY(i) + .5); a.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); return new T.Mesh(g, mat);
}

function zephyr(col) {
  const g = new T.Group();
  const body = gloss(col.frame, { roughness: 0.3, clearcoatRoughness: 0.12, ...(col.id === 'prisma' && { emissive: 0xffffff, emissiveIntensity: 0.28 }) }), accent = rubber(col.accent, 0.42), tip = rubber(col.tip), dark = rubber(col.id === 'prisma' ? 0xe9e9e6 : 0x0d0d0f);
  if (col.id === 'mint') { body.transparent = true; body.opacity = 0.86; }
  // glas
  const nu = 150, nv = 26, pos = [], clr = [], idx = [], cs = col.lens.map(c => new T.Color(c)), tmp = new T.Color();
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
    const s = lerp(-73.5, 73.5, i / nu), y = lerp(lensBot(s), lensTop(s), j / nv), v = shell(s, y, 0); pos.push(v.x, v.y, v.z);
    const k = Math.min(2.999, (col.id === 'prisma' ? Math.abs(s) / 68 : (1 - j / nv) * 0.75 + Math.abs(s) / 74 * 0.25) * 3), f = Math.floor(k);
    tmp.copy(cs[f]).lerp(cs[f + 1], k - f); clr.push(tmp.r, tmp.g, tmp.b);
  }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); lg.setAttribute('color', new T.Float32BufferAttribute(clr, 3)); lg.setIndex(idx); lg.computeVertexNormals();
  const lm = new T.MeshPhysicalMaterial({ vertexColors: true, metalness: col.mirror ? 0.35 : 0.1, roughness: col.mirror ? 0.2 : 0.08, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: col.mirror ? 1.15 : 0.7, transparent: true, opacity: col.mirror ? 0.96 : 0.9, side: T.DoubleSide });
  if (col.mirror) { lm.emissive = new T.Color(0xffffff); lm.emissiveIntensity = 0.42; lm.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= vColor;'); }; }
  const lens = new T.Mesh(lg, lm); lens.renderOrder = 4; g.add(lens);

  // bovenbalk die naar de zijkant breder wordt, met getande rand
  const barB = s => { const a = Math.abs(s); let y = lensTop(s) - 2.4; const k = smooth(52, 60, a); y -= k * 5.6; y -= smooth(60, 62.5, a) * 3.2; y -= smooth(66, 69, a) * 3.4; return y; };
  const barT = s => lensTop(s) + 2.1 + 0.5 * smooth(40, 70, Math.abs(s));
  g.add(new T.Mesh(sweep(0.7, 200, 24, (u, w) => { const s = lerp(-78, 78, u), [p, q] = sq(w), y0 = barB(s), y1 = barT(s), th = 1.9 + smooth(50, 76, Math.abs(s)) * 0.7; return shell(s, (y0 + y1) / 2 + q * (y1 - y0) / 2, 0.5 + p * th); }), body));
  // neusbrug: boog langs de uitsparing
  g.add(new T.Mesh(sweep(0.8, 90, 16, (u, w) => { const s = lerp(-16.5, 16.5, u), [p, q] = sq(w, 0.7), a = Math.abs(s), y = lensBot(s), wd = lerp(1.5, 2.6, smooth(4, 13, a)) * (1 - 0.6 * smooth(14, 16.5, a)); const sx = Math.sign(s) * smooth(0, 9, a); return shell(s - sx * (0.8 + q * wd * 0.8), y - 0.4 + q * wd * (1 - Math.abs(sx) * 0.45), -1.6 + p * lerp(1.6, 3.6, smooth(3, 14, a))); }), dark));

  // veren: volgen de buiging en lopen dan recht naar achteren
  const temples = new T.Group(); g.add(temples);
  const line = []; { let p = shell(74, 0, 0.6), x = p.x, z = p.z; for (let a = 0; a <= 140; a++) { line.push([x, z]); const th = lerp(74 / R, 1.545, smooth(-6, 30, a)) + smooth(70, 135, a) * 0.16; x += Math.cos(th); z -= Math.sin(th); } }
  const along = v => { const a = Math.max(0, Math.min(139, v.x)), i = Math.floor(a), f = a - i, A = line[i], B = line[i + 1]; const dx = B[0] - A[0], dz = B[1] - A[1], y = v.y, t = v.z; v.set(lerp(A[0], B[0], f) - dz * t + dx * Math.min(0, v.x), y, lerp(A[1], B[1], f) + dx * t + dz * Math.min(0, v.x)); };
  pair(temples, (r, side) => {
    const add = (pts, th, bev, mat, o = {}) => { const m = new T.Mesh(extrude(pts, th, bev, { map: along, step: 1.2, ...o }), mat); r.add(m); return m; };
    add(rounded(P([0, 0.8, .5], [0, 15.4, .5], [16, 14.2], [33, 12.6, .5], [28, 3.6, .5], [15, 1.6], [6, -1.6]), 2.4), 5, 1.2, body, { holes: [rounded(P([14, 5.2], [16, 10.4], [28, 10], [25, 6]), 1.4)] });
    if (col.id === 'prisma') {
      add(rounded(P([4.5, 6.6], [9, 9.6], [13.5, 7.6], [9.6, 5.8]), 0.6), 5.5, 0.25, tip, { segs: 1 });
      add(rounded(P([27, 3.4, .5], [31.5, 12.8, .5], [62, 11.6, .5], [58, 3.4, .5]), 1), 4.6, 1, body);
    } else {
      add(rounded(P([24, 4, .5], [30.4, 12.9, .5], [48, 12.2, .5], [41, 3.7, .5]), 1), 4.9, 1, accent);
      add(rounded(P([40, 3.8, .5], [47, 12.2, .5], [66, 11.4, .5], [58, 3.4, .5]), 1), 4.6, 1, body);
    }
    add(rounded(P([57, 3.4, 2.6], [64.6, 11.5, 2.6], [88, 10.4, 8], [104, 6.4, 8], [122, -4.6, 4], [118, -9.2, 4], [101, 0.2, 8], [84, 3.2, 8]), 3), 4.9, 1.7, tip, { segs: 5 });
    const wordCol = col.frame === 0xf2f2ef ? '#17171a' : col.id === 'carbon' ? '#e8e6e0' : '#ffffff';
    const [a0, a1, yc, sl] = col.id === 'prisma' ? [33, 57, 7.9, -0.02] : [67, 91, 7.2, -0.045];
    const wm = new T.MeshBasicMaterial({ map: signTexture('word', wordCol), transparent: true, polygonOffset: true, polygonOffsetFactor: -2, side: T.DoubleSide, toneMapped: false });
    r.add(patch(30, 1, (u, v) => { const k = side > 0 ? u : 1 - u; const a = lerp(a0, a1, k); const p = new T.Vector3(a, yc + sl * (a - a0) + (v - .5) * 3.75, 2.62); along(p); return p; }, wm));
  });
  g.userData.temples = temples;
  // teken op het glas
  const zm = new T.MeshBasicMaterial({ map: signTexture('z', col.id === 'carbon' ? 'rgba(210,205,195,.75)' : 'rgba(70,66,90,.62)'), transparent: true, depthWrite: false, side: T.DoubleSide });
  const zp = patch(16, 12, (u, v) => shell(lerp(45, 60, u), lerp(-20.4, -9.2, v), 0.25), zm); zp.renderOrder = 6; g.add(zp);
  return g;
}

export function buildFrame(model, color) {
  const g = model === 'zenon' ? zenon(color) : zephyr(color);
  g.name = model + '-' + color.id;
  return g;
}
export function disposeFrame(g) { g.traverse(o => { o.geometry?.dispose(); if (o.material) { o.material.map?.dispose(); o.material.dispose(); } }); }
export { T };
