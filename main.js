// Ties the page to the scene: scroll position picks the view, the slider sets the weather.
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], root = document.documentElement;
const gsap = window.gsap, calm = matchMedia('(prefers-reduced-motion: reduce)').matches, phone = matchMedia('(max-width: 760px)');
const Q = new URLSearchParams(location.search), SKIN = !Q.has('plain'), clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// header
const top = $('.top'), menu = $('.menu');
menu.onclick = () => menu.setAttribute('aria-expanded', top.classList.toggle('open'));
addEventListener('keydown', e => { if (e.key === 'Escape' && top.classList.contains('open')) menu.click(); });

// views: camera angle, height, distance, target, which buildings are open and what they show. ox moves the scene aside from the text
const BASE = { az: -40, el: 14, dist: 300, tx: -34, ty: 24, tz: 26, ox: .2, oy: 0, o0: 0, o1: 0, o2: 0, o3: 0, blue: 0, therm: 0, flow: 0, dof: .35, real: 1, zoom: 1 };
const VIEWS = {
  hero: {},
  t0: { tx: 0, ty: 40, tz: 0, dist: 282, el: 10, az: -42, ox: 0, oy: .07, o0: 1, flow: 1 },
  t1: { tx: -86, ty: 25, tz: -6, dist: 176, el: 13, az: -42, ox: 0, oy: .09, o1: 1, flow: 1, dof: .5 },
  t2: { tx: 0, ty: 3, tz: 62, dist: 122, el: 24, az: -38, ox: 0, oy: .1, o2: 1, flow: 1, dof: .6 },
  t3: { tx: -86, ty: 4, tz: 66, dist: 120, el: 25, az: -34, ox: 0, oy: .1, o3: 1, flow: 1, dof: .6 },
  s0: { tx: -104, ty: 17, tz: 5, dist: 62, el: 24, az: -34, ox: .2, dof: .9 },
  // until s1 has a photo of its own it stands where the hero photo was taken; with the photo go back to tx: -40, ty: 22, tz: 22, dist: 262, el: 21, az: -37
  s1: { dist: 282, az: -38.88, o0: 1, o1: 1, o2: 1, o3: 1, flow: 1 },
  s2: { tx: -40, ty: 10, tz: 24, dist: 265, el: 56, az: -14, ox: .2, o0: 1, o1: 1, o2: 1, o3: 1, blue: 1, flow: .7 },
  s3: { tx: 0, ty: 6, tz: 60, dist: 62, el: 15, az: -34, ox: .2, o2: 1, flow: .7, dof: .8 },
  s4: { tx: -10, ty: -5.4, tz: -9, dist: 12.4, el: 5, az: 2, ox: .2, o0: 1, flow: .25, dof: 1 },
  s5: { tx: -70, ty: 12, tz: 48, dist: 190, el: 20, az: -40, ox: .16, therm: 1 },
  p22: { tx: -4, ty: 58, tz: 4, dist: 66, el: 7, az: -38, ox: .2, o0: 1, flow: 1, dof: .8 }
};
const KEYS = Object.keys(BASE).join() + ',lift,built';
// on a phone the scene takes the upper part of the screen and shows the whole height of the photo; CX: which part of its width
const CX = {hero: .6, t0: .5, t1: .52, t2: .5, t3: .43, s0: .6, s1: .6, s2: .62, s3: .52, s4: .68, s5: .62, p22: .62};
const view = k => { const v = { ...BASE, ...VIEWS[k] }; if (!phone.matches) return v;
  const c = $('#world'), z = 1.05; if (SKIN && !['s2', 's5'].includes(k)) v.dist /= .94; // the camera stays exactly where the photo was taken
  v.ox = -(CX[k] - .5 - v.ox) * 1440 / 860 * z * c.clientHeight / c.clientWidth; v.oy = .525 - z * (.5 - v.oy); v.zoom = z; return v; };

const dip = document.createElement('i'); dip.className = 'dip'; dip.style.opacity = 0; $('.world').append(dip);
// until the scene is ready the page shows the photo of the current screen
const still0 = k => { if (!root.classList.contains('calm')) return; $('.world').style.backgroundImage = SKIN ? `url(photo/${phone.matches || ['s1', 's2', 's5'].includes(k) ? 'hero' : k}.avif?v=7), url(photo/hero-s.webp?v=7)` : `url(poster${phone.matches ? '-m' : ''}.webp)`; };
let world = null, current = '', temp = -5, touched = false;
function show(k) {
  if (k === current) return; const from = current; current = k; root.dataset.view = k[0]; root.dataset.shot = k; if (!world) return still0(k);
  const s = world.state; gsap.killTweensOf(s, KEYS); const v = view(k); if (!from) return void Object.assign(s, v, { lift: 0, built: 1 });
  if (SKIN && (k === 's4' || from === 's4')) { // the plant room is under the ground: a short blackout instead of a flight through the walls
    gsap.killTweensOf(dip); gsap.killTweensOf(s, 'temp');
    return void gsap.to(dip, { opacity: 1, duration: .32, ease: 'power2.in', onComplete: () => { const now = view(current); Object.assign(s, now, { lift: 0, built: 1, temp: air(), flow: 0, dist: now.dist * 1.14 }); gsap.to(s, { dist: now.dist, duration: 1.8, ease: 'power3.out' }); gsap.to(s, { flow: now.flow, duration: 1, delay: .9 }); gsap.to(dip, { opacity: 0, duration: .6, ease: 'power1.out', delay: .05 }); } });
  }
  if (SKIN && +dip.style.opacity) gsap.to(dip, { opacity: 0, duration: .5, overwrite: true });
  const far = Math.hypot(v.tx - s.tx, v.tz - s.tz), d = clamp(1.7 + far / 90, 1.7, 2.9), look = {}, cam = {};
  for (const n in v) (/^o\d|blue|therm|flow/.test(n) ? look : cam)[n] = v[n];
  if (SKIN) { gsap.killTweensOf(s, 'temp'); gsap.to(s, { temp: air(), duration: d }); }
  gsap.to(s, { ...cam, duration: d, ease: 'power3.inOut' });
  if (far > 60) gsap.timeline().to(s, { lift: 1, duration: d * .5, ease: 'sine.inOut' }).to(s, { lift: 0, duration: d * .5, ease: 'sine.inOut' }); else gsap.to(s, { lift: 0, duration: d });
  for (const n in look) gsap.to(s, { [n]: look[n], duration: n[0] === 'o' ? (SKIN && look[n] ? 2.6 : 1.9) : 1.1, delay: look[n] ? (SKIN ? (n === 'flow' ? d * .8 + 2 : d * .8) : d * (n === 'flow' ? .75 : .45)) : 0, ease: 'power2.inOut' });
  if (k === 's3') { s.built = s.o2 > .5 ? s.built : 0; gsap.to(s, { built: 1, delay: d * .8, duration: 5, ease: 'none' }); } else gsap.to(s, { built: 1, duration: .6 });
}

// two lists work the same way: the open line decides what the quarter shows
const still = () => root.classList.contains('calm');
const lists = [['.types', 't'], ['.serv', 's']].map(([q, key]) => {
  const el = $(q), items = [...el.querySelectorAll('.list li')], L = { el, key, items, act: -1, open(i) { if (i === L.act) return; L.act = i; items.forEach((l, j) => { l.classList.toggle('on', j === i); l.firstElementChild.setAttribute('aria-expanded', j === i); }); } };
  items.forEach((l, i) => { l.firstElementChild.onclick = () => still() ? L.open(i) : scrollTo({ top: el.offsetTop + (el.offsetHeight - innerHeight) * (i + .3) / items.length, behavior: 'smooth' }); });
  L.open(0); return L;
});

// +22°
const range = $('#t'), out = $('#t-out'), say = $('#say'), kyiv = $('#kyiv'), deg = t => `${t > 0 ? '+' : t < 0 ? '−' : ''}${Math.abs(t)}°`;
const text = t =>
  t < 5 ? 'Мороз. Тепловий насос бере тепло з геотермальних зондів під паркінгом і гріє воду для теплої підлоги й радіаторів. Рекуператори на даху віддають свіжому повітрю тепло витяжного, повітряні завіси тримають тепло біля входів.' :
  t < 16 ? 'Прохолодно. Тепла підлога й радіатори добирають кілька градусів, вентиляція з рекуперацією подає свіже повітря без протягів.' :
  t <= 24 ? 'Комфортно. Працює лише вентиляція — найекономніший режим.' :
  t <= 28 ? 'Тепло. Зовнішні блоки VRF на даху женуть холодоагент до касет у квартирах і магазинах, касети знімають зайве тепло.' :
  'Спека. Кондиціювання на повну, автоматика осушує повітря, щоб у квартирах не було задушливо.';
let said = '', city = null;
function setT(t) {
  temp = t; out.textContent = deg(t); const s = text(t); if (s !== said) say.textContent = said = s; range.setAttribute('aria-valuetext', `${deg(t)} надворі`);
  const on = { heat: t < 16, cool: t > 24, vent: true, micro: t < 5 || t > 28, park: true }; $$('.sys li').forEach(l => l.classList.toggle('on', on[l.dataset.s]));
  if (city !== null) kyiv.textContent = t === city ? `Зараз у Києві ${deg(city)}` : `Повернути погоду в Києві: ${deg(city)}`;
  if (world) { gsap.killTweensOf(world.state, 'temp,a0,a1'); gsap.to(world.state, { temp: air(), a0: +(t < 16), a1: +(t > 24), duration: .9, ease: 'power2.out' }); }
}
range.oninput = () => { touched = true; setT(+range.value); };
kyiv.onclick = () => { range.value = city; setT(city); };
setT(-5);
fetch('https://api.open-meteo.com/v1/forecast?latitude=50.45&longitude=30.52&current=temperature_2m&timezone=Europe%2FKyiv').then(r => r.json()).then(d => {
  city = clamp(Math.round(d.current.temperature_2m), -20, 40); kyiv.hidden = false; if (!touched && !Q.has('temp')) range.value = city; setT(touched ? temp : +range.value);
}).catch(() => {});
if (Q.has('temp')) { range.value = Q.get('temp'); setT(+range.value); }

// one clock: reads the scroll, picks the view, draws the scene
let lastY = -1;
function read() {
  const y = scrollY, h = innerHeight; if (y === lastY) return; lastY = y; top.classList.toggle('solid', y > 60);
  if (still()) return;
  let k = 'hero';
  for (const L of lists) {
    const a = L.el.offsetTop, len = L.el.offsetHeight - h, p = (y - a) / len, q = clamp(p, 0, .9999) * L.items.length, i = Math.floor(q), here = y > a - h * .5 && y < a + len + h * .5;
    L.open(i); L.items.forEach((l, j) => l.style.setProperty('--p', here && j === i ? (q - i).toFixed(3) : 0)); if (y > a - h * .45) k = L.key + i; if (L.key === 's' && y > a + len + h * .55) k = 'p22';
  }
  show(k);
}

function fallback() { root.classList.add('calm'); root.classList.remove('live'); still0(current || 'hero'); boot.end(); }
// photos laid on the 3D quarter, see skin.js; ?plain switches them off. Outside +22° the air stays as in the photos
let AIR = 5;
const air = () => SKIN && current !== 'p22' ? AIR : temp;
// if the phone closed the page twice while the scene was loading, it gets still pictures instead of a third try
const boots = { get n() { try { return +sessionStorage.getItem('boots') || 0; } catch { return 0; } }, set n(v) { try { sessionStorage.setItem('boots', v); } catch { /* private mode */ } } };
async function start() {
  read();
  if (calm || Q.has('still') || !gsap || (phone.matches && boots.n > 1)) return fallback();
  if (phone.matches) { boots.n++; addEventListener('pagehide', () => { boots.n = 0; }); }
  const canvas = $('#world'), low = phone.matches || (navigator.hardwareConcurrency || 8) < 5, frame = () => new Promise(r => { const t = setTimeout(r, 80); requestAnimationFrame(() => { clearTimeout(t); setTimeout(r); }); });
  await frame(); let S, pics; // the loading screen is drawn before the heavy work starts
  try {
    const [W, m] = await Promise.all([import('./world.js?v=89'), SKIN && import('./skin.js?v=89')]); boot.at(.08); S = m; if (S) { S.SHOTS.forEach(q => q.cx = CX[q.view]); pics = W.decode(S.SHOTS, S.VER, low); }
    world = await W.createWorld(canvas, { low, fixed: Q.has('dev'), breathe: frame, progress: v => boot.at(.08 + v * .5) });
  } catch (e) { console.warn('3D scene is off:', e.message); return fallback(); }
  const fit = () => { world.resize(canvas.clientWidth, canvas.clientHeight); const k = current; if (k) { current = ''; show(k); } };
  Object.assign(world.state, { temp: air(), a0: +(temp < 16), a1: +(temp > 24) }); fit(); lastY = -1; current = ''; read(); performance.mark('built');
  await world.renderer.compileAsync(world.scene, world.cam); performance.mark('compiled'); boot.at(.66);
  if (S) await Promise.resolve(S).then(m => world.skin(m.SHOTS, pics, k => ({ ...BASE, ...VIEWS[k] }), m.AIR, Object.keys(VIEWS), view, v => boot.at(.66 + v * .3)).then(p => { for (const q of m.SHOTS) VIEWS[q.view] = { ...VIEWS[q.view], az: ({ ...BASE, ...VIEWS[q.view] }).az + q.az, el: ({ ...BASE, ...VIEWS[q.view] }).el + q.el, dist: ({ ...BASE, ...VIEWS[q.view] }).dist * .94 }; fit(); return p; })).then(p => { if (Q.has('dev')) window.skinPass = p; }).catch(e => console.warn('photos are off:', e.message)); performance.mark('skin'); await frame(); world.tune(); performance.mark('tuned'); // the picture stays while the graphics card gets ready, scrolling is not blocked
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); gsap.ticker.remove(tick); fallback(); });
  let w = innerWidth; addEventListener('resize', () => { if (innerWidth !== w || !phone.matches) { w = innerWidth; fit(); } });
  let shown = 0; function tick(t, dt) { if (document.hidden) return; read(); world.frame(dt / 1000); if (shown < 4 && ++shown === 4) { boots.n = 0; root.classList.add('live'); performance.mark('live'); boot.at(1); } }
  gsap.ticker.lagSmoothing(0); // rare frames must not stretch the moves between views
  gsap.ticker.add(tick); if (Q.has('dev')) Object.assign(window, { world, show, VIEWS });
}
addEventListener('scroll', () => { if (still()) read(); }, { passive: true });
start();
