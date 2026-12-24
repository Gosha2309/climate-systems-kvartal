// v3: what the new sections do. The first screen, the header and the +22° drawing live in app.js.
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

// photos open when they arrive
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0, rootMargin: '0px 0px -8% 0px' });
$$('[data-open]').forEach(el => {
  // a fully clipped box still has its layout size, so the observer sees it
  io.observe(el);
});

// photos drift inside their frames
if (window.gsap && window.ScrollTrigger && !still) {
  $$('[data-drift]').forEach(i => gsap.fromTo(i, { yPercent: -6 }, { yPercent: 6, ease: 'none', scrollTrigger: { trigger: i.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } }));
  addEventListener('load', () => ScrollTrigger.refresh());
}

// services: the photo follows the line under the cursor, or the line in the middle of the screen
const lines = $$('.serv li'), shots = $$('.serv .frame img');
const line = n => { lines.forEach((l, i) => l.classList.toggle('on', i === n)); shots.forEach((s, i) => s.classList.toggle('on', i === n)); };
lines.forEach((l, i) => { l.addEventListener('pointerenter', () => line(i)); l.addEventListener('focusin', () => line(i)); });
if (lines.length && matchMedia('(hover: none)').matches) {
  const mid = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && line(lines.indexOf(e.target))), { rootMargin: '-45% 0px -45% 0px' });
  lines.forEach(l => mid.observe(l));
}

// reasons: each has its own photo behind
const why = $$('.why li'), whyBg = $$('.why .bg img');
const reason = n => { why.forEach((l, i) => l.classList.toggle('on', i === n)); whyBg.forEach((s, i) => s.classList.toggle('on', i === n)); };
let whyT, whyI = 0;
const whyGo = () => { clearInterval(whyT); if (!still && why.length) whyT = setInterval(() => reason(whyI = (whyI + 1) % why.length), 4000); };
why.forEach((l, i) => { const on = () => { clearInterval(whyT); reason(whyI = i); }; l.addEventListener('pointerenter', on); l.addEventListener('focus', on); l.addEventListener('click', on); l.addEventListener('pointerleave', whyGo); });
whyGo();

// company numbers: they count up and the bars grow each time the block arrives
const plot = document.querySelector('.plot'), nums = $$('[data-count]');
if (plot) {
  const fmt = v => String(v).length > 4 ? String(v).replace(/\B(?=(\d{3})+$)/g, '\u00a0') : String(v);
  const count = b => {
    const end = +b.dataset.count, from = end === 2007 ? 1990 : 0, t0 = performance.now(), run = b.run = {};
    const step = t => {
      if (b.run !== run) return;
      const p = Math.min(1, Math.max(0, t - t0) / 1500);
      b.textContent = fmt(Math.round(from + (end - from) * (1 - (1 - p) ** 4))) + (b.dataset.tail || '');
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const see = new IntersectionObserver(es => es.forEach(e => {
    if (e.target === plot) plot.classList.toggle('in', e.isIntersecting);
    else if (e.isIntersecting && !still) count(e.target);
  }), { threshold: .15 });
  see.observe(plot); nums.forEach(b => see.observe(b));
}

// the way of a project: drag, arrows, and the pipe that fills
const rail = document.querySelector('.trail');
if (rail) {
  const bar = document.querySelector('.pipe i'), [prev, next] = $$('.pipe button');
  const upd = () => {
    const max = rail.scrollWidth - rail.clientWidth, p = max > 0 ? rail.scrollLeft / max : 1;
    bar.style.setProperty('--w', 16 + p * 84 + '%'); prev.disabled = rail.scrollLeft < 4; next.disabled = rail.scrollLeft > max - 4;
  };
  const step = d => rail.scrollBy({ left: d * (rail.firstElementChild.offsetWidth + 20), behavior: still ? 'auto' : 'smooth' });
  prev.addEventListener('click', () => step(-1)); next.addEventListener('click', () => step(1));
  rail.addEventListener('scroll', upd, { passive: true }); addEventListener('resize', upd); upd();
  let x0 = null, s0;
  rail.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') { x0 = e.clientX; s0 = rail.scrollLeft; rail.classList.add('drag'); } });
  addEventListener('pointermove', e => { if (x0 !== null) rail.scrollLeft = s0 - (e.clientX - x0); });
  addEventListener('pointerup', () => { x0 = null; rail.classList.remove('drag'); });
}

// projects: filter, also from a link like projects.html?c=2
const grid = document.getElementById('grid');
if (grid) {
  const chips = $$('.chips button');
  const pick = f => {
    if (!chips.some(c => c.dataset.f === f)) f = 'all';
    chips.forEach(c => c.setAttribute('aria-pressed', c.dataset.f === f));
    const all = $$('.card', grid), seen = [];
    all.forEach(a => { a.hidden = f !== 'all' && a.dataset.c !== f; if (!a.hidden) seen.push(a); });
    // rows of three; the first rows hold two, so that the last row is always full
    const pairs = seen.length === 1 ? 0 : [0, 4, 2][seen.length % 3];
    seen.forEach((a, i) => {
      a.classList.toggle('w6', seen.length === 1); a.classList.toggle('w3', i < pairs);
      a.classList.toggle('l', i < pairs ? i % 2 === 0 : (i - pairs) % 3 === 0);
    });
    window.ScrollTrigger && ScrollTrigger.refresh();
  };
  chips.forEach(c => c.addEventListener('click', () => pick(c.dataset.f)));
  const q = new URLSearchParams(location.search).get('c');
  pick(q || 'all');
  if (q) { addEventListener('load', () => document.querySelector('.chips').scrollIntoView({ block: 'start' })); }
}

// weather in Kyiv sets the drawing; without it the drawing runs through all modes by itself
const nowB = document.getElementById('now-kyiv'), rng = document.getElementById('t');
if (nowB && rng) fetch('https://api.open-meteo.com/v1/forecast?latitude=50.45&longitude=30.52&current=temperature_2m&timezone=Europe%2FKyiv')
  .then(r => r.json()).then(d => {
    const t = Math.round(d.current.temperature_2m), show = () => { rng.value = t; rng.dispatchEvent(new Event('input')); };
    const deg = `${t > 0 ? '+' : t < 0 ? '−' : ''}${Math.abs(t)}°`;
    rng.addEventListener('input', () => { nowB.textContent = Number(rng.value) === t ? `Зараз у Києві ${deg}` : `Повернути погоду в Києві: ${deg}`; });
    nowB.hidden = false; nowB.addEventListener('click', show); show();
  }).catch(() => {});

// service switcher: on a narrow screen the open service is in view
const tab = document.querySelector('.tabs [aria-current]');
if (tab) { const box = tab.closest('.tabs'); box.scrollLeft = tab.offsetLeft - parseFloat(getComputedStyle(tab.parentElement).paddingLeft); }

// mockup form: nothing is sent
$$('.form').forEach(f => f.addEventListener('submit', e => { e.preventDefault(); f.classList.add('sent'); }));

// background variants: mockup only, remove once one is chosen
const bgs = document.createElement('div');
bgs.className = 'bgs'; bgs.setAttribute('role', 'group'); bgs.setAttribute('aria-label', 'Варіант фону');
bgs.innerHTML = '<button type="button" class="bgs-tab" aria-label="Варіанти фону" aria-expanded="false"></button><span>Фон</span>' + [['mix', 'Чергування', 'linear-gradient(90deg,#2a2c30 50%,#e4e1dc 50%)'], ['graphite', 'Графіт', '#2a2c30'], ['stone', 'Камінь', '#d8d4cd'], ['climate', 'Від холоду до тепла', 'linear-gradient(#a9cbe2,#ecbf9f)'], ['white', 'Білий, як було', '#fff']]
  .map(([k, n, s]) => `<button type="button" data-k="${k}" aria-label="${n}" style="--s:${s}"><b>${n}</b></button>`).join('');
document.body.append(bgs);
const setBg = k => {
  document.documentElement.dataset.bg = k; localStorage.setItem('cs-bg', k);
  $$('[data-k]', bgs).forEach(b => b.setAttribute('aria-pressed', b.dataset.k === k));
};
bgs.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.k) setBg(b.dataset.k); else b.setAttribute('aria-expanded', bgs.classList.toggle('open')); });
setBg(document.documentElement.dataset.bg);
