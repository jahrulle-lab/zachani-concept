import { T, buildFrame, disposeFrame, studioEnv } from './frames.js';
import { PRODUCTS, colorOf } from './products.js';
// Toont één montuur in 3D. progress() bepaalt de stand, slepen draait vrij bij.
export function viewer(canvas, model, colorId, { progress, spin = 0, dist = 430, fit = 175 } = {}) {
  const r = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1.15;
  const s = new T.Scene(); s.environment = studioEnv(r);
  const cam = new T.PerspectiveCamera(24, 1, 10, 3000), hold = new T.Group(); s.add(hold);
  let frame, dx = 0, drag = 0, vis = false, cur = null, t0 = performance.now();
  function set(m, c) { if (frame) { hold.remove(frame); disposeFrame(frame); } frame = buildFrame(m, colorOf(PRODUCTS[m], c)); frame.position.z = 45; hold.add(frame); }
  set(model, colorId);
  function size() { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.setSize(w, h, false); cam.aspect = w / h; const tan = Math.tan(cam.fov * Math.PI / 360); cam.position.set(0, 0, Math.max(dist, fit / (2 * tan * cam.aspect) + 50)); cam.updateProjectionMatrix(); }
  new ResizeObserver(size).observe(canvas); size();
  let px = null;
  canvas.addEventListener('pointerdown', e => { px = e.clientX; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => { if (px == null) return; dx += (e.clientX - px) * 0.008; px = e.clientX; });
  for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, () => px = null);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function tick(now) {
    if (!vis) return;
    const p = progress ? progress() : { yaw: 0, pitch: 0.12 }; cur ??= { ...p };
    cur.yaw += (p.yaw - cur.yaw) * 0.12; cur.pitch += (p.pitch - cur.pitch) * 0.12;
    drag += (dx - drag) * 0.18; if (px == null) dx *= progress ? 0.985 : 1;
    hold.rotation.set(cur.pitch, cur.yaw + drag + (still ? 0 : spin ? Math.sin((now - t0) / 1000 * spin) * 0.65 : 0), 0);
    hold.scale.setScalar(p.zoom || 1); hold.position.set(Math.sin(cur.yaw + drag) * 30, p.y || 0, 0);
    r.render(s, cam); requestAnimationFrame(tick);
  }
  new IntersectionObserver(([e]) => { const was = vis; vis = e.isIntersecting; if (vis && !was) requestAnimationFrame(tick); }).observe(canvas);
  return { set };
}
