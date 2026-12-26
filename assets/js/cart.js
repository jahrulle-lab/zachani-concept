import { PRODUCTS, euro, colorOf } from './products.js';
const KEY = 'zachani-mand'; let mem = [];
const read = () => { try { const v = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(v) ? v.filter(i => Object.hasOwn(PRODUCTS, i.m) && i.n > 0) : []; } catch { return mem; } };
const write = v => { mem = v; try { localStorage.setItem(KEY, JSON.stringify(v)); } catch {} draw(); };
const dlg = document.createElement('dialog'); dlg.className = 'cart'; dlg.setAttribute('aria-label', 'Winkelmand'); document.body.append(dlg);
export const count = () => read().reduce((a, i) => a + i.n, 0);
export function add(m, c) { const v = read(), f = v.find(i => i.m === m && i.c === c); f ? f.n++ : v.push({ m, c, n: 1 }); write(v); open(); }
export function open() { draw(); if (!dlg.open) dlg.showModal(); }
function draw() {
  const v = read(); document.querySelectorAll('[data-count]').forEach(e => e.textContent = count());
  const total = v.reduce((a, i) => a + PRODUCTS[i.m].price * i.n, 0);
  dlg.innerHTML = `<header><h2>Winkelmand</h2><button class="x" data-x>Sluiten</button></header>` + (v.length ? `<ul>${v.map((i, k) => { const p = PRODUCTS[i.m], c = colorOf(p, i.c); return `<li><img src="assets/img/${c.img}" alt=""><div><b>${p.name}</b>${c.name}<div class="q"><button data-k="${k}" data-d="-1" aria-label="Eén minder">−</button><span>${i.n}</span><button data-k="${k}" data-d="1" aria-label="Eén meer">+</button></div></div><span>${euro(p.price * i.n)}</span></li>`; }).join('')}</ul><div class="tot"><span>Totaal, incl. btw</span><span>${euro(total)}</span></div><button class="b1" disabled>Afrekenen</button><small>Dit is het concept. Betalen gaat open zodra de webshop live is.</small>` : `<p class="empty">Je mand is nog leeg. Kies een montuur of pas er eerst een voor de spiegel.</p><a class="b1" href="passen.html">Naar de paspiegel</a>`);
}
dlg.addEventListener('click', e => {
  if (e.target === dlg || e.target.closest('[data-x]')) return dlg.close();
  const b = e.target.closest('[data-k]'); if (!b) return; const v = read(); v[b.dataset.k].n += +b.dataset.d; write(v.filter(i => i.n > 0));
});
document.addEventListener('click', e => { if (e.target.closest('[data-cart]')) { e.preventDefault(); open(); } });
draw();
