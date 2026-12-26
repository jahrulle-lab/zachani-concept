import { PRODUCTS, euro, colorOf } from './products.js';
import { add } from './cart.js';
import { viewer } from './viewer.js';
const p = PRODUCTS[document.body.dataset.model], $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
let color = colorOf(p, new URLSearchParams(location.search).get('kleur'));
$('.photo').innerHTML = p.colors.map(c => `<img src="assets/img/${c.img}" data-c="${c.id}" alt="${p.name} ${c.name}, ${c.note}">`).join('');
$('.price').innerHTML = `${euro(p.price)}<small>incl. btw</small>`;
$('.facts').innerHTML = p.facts.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
$$('.sw').forEach(w => { w.innerHTML = p.colors.map(c => `<button data-c="${c.id}" aria-label="${c.name}, ${c.note}" title="${c.name}"><i style="background:linear-gradient(135deg,${c.dot[0]} 50%,${c.dot[1]} 50%)"></i></button>`).join(''); w.onclick = e => { const b = e.target.closest('button'); if (b) pick(b.dataset.c); }; });
let v3;
function pick(id) {
  color = colorOf(p, id);
  $$('.photo img').forEach(i => i.classList.toggle('on', i.dataset.c === color.id));
  $$('.sw button').forEach(b => b.setAttribute('aria-pressed', b.dataset.c === color.id));
  $$('[data-colorname]').forEach(e => e.innerHTML = `<b>${color.name}</b>, ${color.note}`);
  $$('[data-try]').forEach(a => a.href = `passen.html?model=${p.id}&kleur=${color.id}`);
  try { history.replaceState(null, '', '?kleur=' + color.id); } catch {}
  v3?.set(p.id, color.id);
}
pick(color.id);
$('[data-add]').onclick = () => add(p.id, color.id);

const turn = $('.turn'), caps = $$('.turn .cap'), cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = t => t * t * (3 - 2 * t);
const keys = p.id === 'zenon' ? [[0, 0, .08, .92], [.17, .3, .2, 1], [.5, -.6, .1, 1.12], [.83, -1.2, .1, 1.05], [1, -1.35, .08, 1]] : [[0, .5, .06, .92], [.17, 0, .1, 1], [.5, -.62, .06, 1.12], [.83, -1.25, .08, 1.05], [1, -1.4, .08, 1]];
function progress() {
  const b = turn.getBoundingClientRect(), t = cl(-b.top / (b.height - innerHeight));
  caps.forEach((c, i) => { const d = Math.abs(t - (i + .5) / caps.length) * caps.length; c.style.opacity = cl(1.9 - d * 3.4); });
  let i = 0; while (i < keys.length - 2 && t > keys[i + 1][0]) i++;
  const [A, B] = [keys[i], keys[i + 1]], k = ease(cl((t - A[0]) / (B[0] - A[0]))), m = n => A[n] + (B[n] - A[n]) * k;
  return { yaw: m(1), pitch: m(2), zoom: m(3), y: 14 };
}
new IntersectionObserver(async (e, o) => { if (e[0].isIntersecting) { o.disconnect(); try { await document.fonts?.load('500 40px "Cormorant Garamond"').catch(() => {}); v3 = viewer($('.turn canvas'), p.id, color.id, { progress, fit: 212 }); } catch { turn.hidden = true; } } }, { rootMargin: '600px' }).observe(turn);
