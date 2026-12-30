// 360 graden zonder WebGL: 48 vooraf gerenderde standen per kleur, 8 kolommen bij 6 rijen.
export const COLS = 8, ROWS = 6, FW = 900, FH = 480, MM = 225; // één beeld is 225 mm breed
export function turntable(canvas, model, { dist, fit, y }) {
  const g = canvas.getContext('2d'), sheets = new Map(), N = COLS * ROWS, TAN = Math.tan(7 * Math.PI / 180);
  let cur, last = -1, W = 0, H = 0, w = 0, cy = 0;
  const load = c => { if (!sheets.has(c)) { const im = new Image(); im.decoding = 'async'; im.src = `assets/360/${model}-${c}.webp`; im.decode().then(() => { im.ready = true; last = -1; }).catch(() => {}); sheets.set(c, im); } return sheets.get(c); };
  let want;
  return {
    load,
    show(c) { want = c; load(c); },
    size() {
      const cw = canvas.clientWidth, ch = canvas.clientHeight; if (!cw || !ch) return; const k = Math.min(devicePixelRatio, 2);
      W = canvas.width = Math.round(cw * k); H = canvas.height = Math.round(ch * k);
      const d = Math.max(dist, fit / (2 * TAN * cw / ch) + 60), half = TAN * d; w = MM * H / (2 * half); cy = H / 2 * (1 - y); last = -1;
    },
    draw(yaw) {
      const im = sheets.get(want); if (im?.ready && cur !== im) { cur = im; last = -1; } if (!cur) return;
      const i = ((Math.round(yaw / (Math.PI * 2) * N) % N) + N) % N; if (i === last) return; last = i;
      const h = w * FH / FW; g.clearRect(0, 0, W, H); g.imageSmoothingQuality = 'high';
      g.drawImage(cur, (i % COLS) * FW, Math.floor(i / COLS) * FH, FW, FH, (W - w) / 2, cy - h / 2, w, h);
    },
    detail(out, c, i) {
      const im = new Image(); im.src = `assets/360/${model}-${c}-${i + 1}.webp`; out.dataset.want = c;
      im.decode().then(() => { if (out.dataset.want !== c) return; const k = Math.min(devicePixelRatio, 2), W = out.width = out.clientWidth * k, H = out.height = out.clientHeight * k, h = W * im.naturalHeight / im.naturalWidth; const q = out.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(im, 0, (H - h) / 2, W, h); }).catch(() => {});
    },
  };
}
