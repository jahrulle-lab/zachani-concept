// 360 graden zonder WebGL: 96 vooraf gerenderde standen per kleur, 8 kolommen bij 12 rijen.
// Alles wordt hier door de processor getekend, dus: klein vlak, 1 op 1 kopiëren en alleen tekenen als de stand wijzigt.
export const COLS = 8, ROWS = 12, FW = 820, FH = 284, MM = 225, FULL = 480 * 820 / 900, TOP = 98; // één beeld is 225 mm breed
const N = COLS * ROWS, TAN = Math.tan(7 * Math.PI / 180), sheets = new Map();
function load(url) { // uitgepakt bewaren, hooguit vier tegelijk
  let s = sheets.get(url); if (s) { sheets.delete(url); sheets.set(url, s); return s; }
  s = {}; sheets.set(url, s);
  s.wait = fetch(url).then(r => { if (!r.ok) throw r.status; return r.blob(); }).then(b => createImageBitmap(b)).then(b => { s.bmp = b; }).catch(() => { sheets.delete(url); });
  while (sheets.size > 4) { const [k, o] = sheets.entries().next().value; sheets.delete(k); o.wait.then(() => { if (!o.used) { o.bmp?.close(); o.bmp = null; } }); }
  return s;
}
export function turntable(canvas, model, { dist, fit, y, onReady }) {
  document.documentElement.classList.add('flat3d');
  const el = document.createElement('canvas'); el.width = FW; el.height = FH; el.setAttribute('aria-hidden', 'true');
  el.style.cssText = 'position:absolute;inset:auto;pointer-events:none;border-radius:0;will-change:transform;cursor:default';
  canvas.before(el); canvas.style.position ||= 'absolute'; canvas.style.inset ||= '0'; canvas.width = canvas.height = 1;
  const g = el.getContext('2d'); let want, cur, last = -1, ready = false;
  const url = c => `assets/360/${model}-${c}.webp?v=2`;
  return {
    load(c) { return load(url(c)).wait; },
    show(c) { const o = want; want = load(url(c)); want.used = (want.used || 0) + 1; if (o) o.used--; },
    size() {
      const cw = canvas.clientWidth, ch = canvas.clientHeight; if (!cw || !ch) return;
      const d = Math.max(dist, fit / (2 * TAN * cw / ch) + 60), w = MM * ch / (2 * TAN * d), k = w / FW;
      Object.assign(el.style, { width: w + 'px', height: FH * k + 'px', left: canvas.offsetLeft + (cw - w) / 2 + 'px', top: canvas.offsetTop + ch / 2 * (1 - y) - (FULL / 2 - TOP) * k + 'px' });
    },
    draw(yaw) {
      if (want?.bmp && cur !== want) { cur = want; last = -1; if (!ready) { ready = true; onReady?.(); } } if (!cur?.bmp) return;
      const i = ((Math.round(yaw / (Math.PI * 2) * N) % N) + N) % N; if (i === last) return; last = i;
      g.globalCompositeOperation = 'copy'; g.drawImage(cur.bmp, (i % COLS) * FW, Math.floor(i / COLS) * FH, FW, FH, 0, 0, FW, FH);
    },
    detail(out, c, i) {
      const im = new Image(); im.src = `assets/360/${model}-${c}-${i + 1}.webp`; out.dataset.want = c;
      im.decode().then(() => { if (out.dataset.want !== c) return; const k = 800 / out.clientWidth, W = out.width = 800, H = out.height = Math.round(out.clientHeight * k); out.getContext('2d').drawImage(im, 0, Math.round((H - im.naturalHeight) / 2)); }).catch(() => {});
    },
  };
}
