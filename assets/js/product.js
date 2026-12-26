import { PRODUCTS, euro, colorOf } from './products.js?v=5';
import { add } from './cart.js';
import { viewer } from './viewer.js?v=5';
const p = PRODUCTS[document.body.dataset.model], $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
let color = colorOf(p, new URLSearchParams(location.search).get('kleur')), v3;
$('.glow').innerHTML = p.colors.map(c => `<i data-c="${c.id}" style="--g:${c.glow}"></i>`).join('');
$('.real').innerHTML = p.colors.map(c => `<img src="assets/img/${c.free || c.img}" data-c="${c.id}" class="${c.free ? 'free' : 'fade'}" alt="${p.name} ${c.name}, ${c.note}" loading="lazy">`).join('');
const NEAR = {
  zenon: () => [{ at: [58, 6, -2], yaw: .42, pitch: .12, w: 62 }, { at: [72, 12, -28], yaw: 1.18, pitch: .1, w: 78 }, { at: [70, -1, -134], yaw: 1.3, pitch: .12, w: 74 }],
  zephyr: c => [{ at: [50, -10, -17], yaw: .5, pitch: .05, w: 58 }, { at: [0, 2, -2], yaw: -.42, pitch: .12, w: 74 }, { at: c.id === 'prisma' ? [77, 6, -75] : [79, 5, -108], yaw: 1.42, pitch: .08, w: 62 }],
}[p.id];
let seen = false;
const closeups = () => { if (v3 && seen) NEAR(color).forEach((d, i) => v3.detail($$('.near canvas')[i], color.id, d)); };
$('.price').innerHTML = `${euro(p.price)} <small>incl. btw</small>`;
$('.facts').innerHTML = p.facts.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
$('.sw').innerHTML = p.colors.map(c => `<button data-c="${c.id}" aria-label="${c.name}, ${c.note}"><i style="background:linear-gradient(135deg,${c.dot[0]} 50%,${c.dot[1]} 50%)"></i></button>`).join('');
$('.sw').onclick = e => { const b = e.target.closest('button'); if (b && b.dataset.c !== color.id) pick(b.dataset.c); };
function pick(id) {
  color = colorOf(p, id);
  $$('.real img, .glow i').forEach(i => i.classList.toggle('on', i.dataset.c === color.id));
  $$('.sw button').forEach(b => b.setAttribute('aria-pressed', b.dataset.c === color.id));
  $('[data-colorname]').innerHTML = `<b>${color.name}</b>, ${color.note}`;
  $$('[data-try]').forEach(a => a.href = `passen.html?model=${p.id}&kleur=${color.id}`);
  try { history.replaceState(null, '', '?kleur=' + color.id); } catch {}
  document.documentElement.style.setProperty('--g', color.glow);
  v3?.set(color.id, closeups);
}
pick(color.id);
$('[data-add]').onclick = () => add(p.id, color.id);
await Promise.race([document.fonts?.load('500 40px "Cormorant Garamond"').catch(() => {}), new Promise(r => setTimeout(r, 1500))]);
try {
  v3 = viewer($('.stage canvas'), p.id, color.id, { fit: 208, y: innerWidth > 860 ? 0 : 0.08, onTouch: () => $('.hint').classList.add('off') });
  v3.set(color.id); setTimeout(v3.warm, 600);
  new IntersectionObserver((es, o) => { if (es.some(e => e.isIntersecting)) { o.disconnect(); seen = true; closeups(); } }, { rootMargin: '500px' }).observe($('.near'));
  let rw = innerWidth; addEventListener('resize', () => { if (innerWidth !== rw) { rw = innerWidth; closeups(); } });
} catch { document.body.classList.add('no3d'); $('.stage').prepend($('.real')); $('.near').remove(); }
