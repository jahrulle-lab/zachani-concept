import { PRODUCTS, euro, colorOf } from './products.js?v=5';
import { viewer } from './viewer.js?v=5';
// Productvak op de homepage: zelfde podium als de productpagina, in het klein.
document.querySelectorAll('.podium').forEach(el => {
  const p = PRODUCTS[el.dataset.model], $ = s => el.querySelector(s), $$ = s => [...el.querySelectorAll(s)]; let color = colorOf(p, el.dataset.kleur), v3;
  $('.glow').innerHTML = p.colors.map(c => `<i data-c="${c.id}" style="--g:${c.glow}"></i>`).join('');
  $('.price').innerHTML = euro(p.price);
  $('.sw').innerHTML = p.colors.map(c => `<button data-c="${c.id}" aria-label="${p.name} ${c.name}, ${c.note}"><i style="background:linear-gradient(135deg,${c.dot[0]} 50%,${c.dot[1]} 50%)"></i></button>`).join('');
  function pick(id) {
    color = colorOf(p, id); $$('.glow i').forEach(i => i.classList.toggle('on', i.dataset.c === color.id)); $$('.sw button').forEach(b => b.setAttribute('aria-pressed', b.dataset.c === color.id));
    $$('a').forEach(a => a.href = `${p.url}?kleur=${color.id}`); $('[data-colorname]').textContent = color.name; v3?.set(color.id);
    const im = $('.flat'); if (im) im.src = 'assets/img/' + (color.free || color.img);
  }
  $('.sw').onclick = e => { const b = e.target.closest('button'); if (b && b.dataset.c !== color.id) pick(b.dataset.c); };
  pick(color.id);
  new IntersectionObserver(async (es, o) => {
    if (!es.some(e => e.isIntersecting)) return; o.disconnect();
    await Promise.race([document.fonts?.load('500 40px "Cormorant Garamond"').catch(() => {}), new Promise(r => setTimeout(r, 1500))]);
    try { v3 = viewer($('canvas'), p.id, color.id, { fit: 212, y: 0.04 }); setTimeout(v3.warm, 900); }
    catch { const im = new Image(); im.className = 'flat'; im.alt = p.name; $('canvas').replaceWith(im); pick(color.id); }
  }, { rootMargin: '300px' }).observe(el);
});
