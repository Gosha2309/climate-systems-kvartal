// Loader: progress follows the hero photos and fonts; it never takes less than 1.6 s or blocks for long
const loader = document.getElementById('loader');
if (loader && document.documentElement.classList.contains('js')) {
  loader.style.animation = 'none';
  const pct = document.getElementById('ld-pct');
  const waits = [...document.querySelectorAll('.hero .bg img[data-c="0"]')].map(i => i.complete ? Promise.resolve() : new Promise(r => { i.onload = i.onerror = r; }));
  if (document.fonts) waits.push(document.fonts.ready);
  let done = 0, shown = 0, t0 = performance.now();
  waits.forEach(w => w.then(() => done++));
  let ended = false;
  const end = () => { if (ended) return; ended = true; loader.classList.add('done'); loader.style.animation = ''; dispatchEvent(new Event('cs:ready')); };
  const tick = now => {
    const real = done / waits.length, time = Math.min(1, (now - t0) / 1600), cap = now - t0 > 6000 ? 1 : real;
    shown = Math.min(Math.min(time, cap), shown + Math.max(.012, (Math.min(time, cap) - shown) * .15));
    loader.style.setProperty('--p', shown.toFixed(3)); pct.textContent = Math.round(shown * 100);
    if (shown > .995) { loader.style.setProperty('--p', 1); pct.textContent = 100; setTimeout(end, 250); } else requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  setTimeout(end, 7000); // a background tab gets few frames; never keep the page covered
}

// Menu, header state, years counter, object filter, the outdoor-temperature switch and scroll motion
const header = document.querySelector('.top');
document.querySelector('.menu')?.addEventListener('click', e => {
  const open = header.classList.toggle('open');
  e.currentTarget.setAttribute('aria-expanded', open);
});

// inner pages keep the header solid; the home page turns it solid past the hero's top
const hero = document.querySelector('.hero, .shot');
const setTop = () => header.classList.toggle('solid', !hero || scrollY > 80);
setTop();
addEventListener('scroll', setTop, { passive: true });

// Thin red-to-blue line at the top fills as the page scrolls
const prog = document.createElement('div');
prog.className = 'prog'; prog.setAttribute('aria-hidden', 'true');
document.body.append(prog);
const setProg = () => {
  const max = document.documentElement.scrollHeight - innerHeight;
  prog.style.transform = `scaleX(${max > 0 ? Math.min(1, scrollY / max) : 0})`;
};
setProg();
addEventListener('scroll', setProg, { passive: true });
addEventListener('resize', setProg);

// Buttons lean towards the cursor and spring back
if (matchMedia('(hover: hover) and (pointer: fine)').matches && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  document.querySelectorAll('.btn').forEach(b => {
    b.classList.add('mag');
    b.addEventListener('pointermove', e => {
      const r = b.getBoundingClientRect();
      b.style.setProperty('--mx', ((e.clientX - r.left) / r.width - .5) * 18 + 'px');
      b.style.setProperty('--my', ((e.clientY - r.top) / r.height - .5) * 14 + 'px');
    });
    b.addEventListener('pointerleave', () => { b.style.setProperty('--mx', '0px'); b.style.setProperty('--my', '0px'); });
  });
}

// White Lines in section, the night render. Outside temperature decides which systems run; the flats stay at +22°.
// Light runs along the ducts and pipes of the systems that are on (wl.js); the others fade out.
const range = document.getElementById('t');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const cut = document.getElementById('cut');
if (range && cut && window.wlFlows) {
  const dial = document.getElementById('dial'), stage = document.getElementById('stage');
  const out = document.getElementById('t-out'), say = document.getElementById('say');
  const img = cut.querySelector('img'), cv = cut.querySelector('canvas');
  const nowT = cut.querySelector('.now b');
  const text = t =>
    t < 5 ? 'Мороз. Тепловий насос бере тепло з геотермальних зондів під паркінгом і гріє воду для теплої підлоги й радіаторів. Рекуператори на даху віддають свіжому повітрю тепло витяжного, повітряні завіси тримають тепло біля входів.' :
    t < 16 ? 'Прохолодно. Тепла підлога й радіатори добирають кілька градусів, вентиляція з рекуперацією подає свіже повітря без протягів.' :
    t <= 24 ? 'Комфортно. Працює лише вентиляція — найекономніший режим.' :
    t <= 28 ? 'Тепло. Зовнішні блоки VRF на даху женуть холодоагент до касет у квартирах і магазинах, касети знімають зайве тепло.' :
    'Спека. Кондиціювання на повну, автоматика осушує повітря, щоб у квартирах не було задушливо.';
  const on = t => ({ heat: t < 16, cool: t > 24, vent: true, micro: t < 5 || t > 28, park: true });
  const marks = Object.fromEntries([...cut.querySelectorAll('.marks [data-m]')].map(g => [g.dataset.m, g]));
  const cards = Object.fromEntries([...dial.querySelectorAll('[data-sys]')].map(b => [b.dataset.sys, b]));
  const level = { heat: 0, cool: 0, vent: 0, micro: 0, park: 0 };
  let focus = null;

  let T = Number(range.value), shown = T, touched = false, seen = true, running = false, prev = performance.now(), sec = 0, state = {}, draw = null;
  const apply = t => {
    out.textContent = (t > 0 ? '+' : t < 0 ? '−' : '') + Math.abs(t);
    state = on(t);
    for (const k in state) {
      marks[k]?.classList.toggle('on', state[k]);
      cards[k].classList.toggle('on', state[k]); cards[k].querySelector('em').textContent = state[k] ? 'увімк.' : 'вимк.';
    }
    say.textContent = text(t);
    nowT.textContent = (t > 0 ? '+' : t < 0 ? '−' : '') + Math.abs(t) + '° надворі';
    cut.dataset.w = t < 5 ? 'cold' : t > 24 ? 'hot' : 'mild';
    range.setAttribute('aria-valuetext', `${t}° надворі. ${text(t)}`);
  };
  const frame = now => {
    const dt = Math.min(.05, (now - prev) / 1000); prev = now; sec += dt;
    if (!touched && !calm) { T = 10 - 28 * Math.cos(sec / 20 * Math.PI * 2); range.value = Math.round(T); }
    const before = Math.round(shown);
    shown += (T - shown) * (calm ? 1 : Math.min(1, dt * 5));
    if (Math.round(shown) !== before) apply(Math.round(shown));
    for (const k in level) {
      const goal = (state[k] ? 1 : 0) * (focus && focus !== k ? .15 : 1);
      level[k] = calm ? goal : level[k] + (goal - level[k]) * Math.min(1, dt * 4);
    }
    if (draw) draw(calm ? 1.3 : sec, level, shown);
    if (!calm && seen) requestAnimationFrame(frame); else running = false;
  };
  const go = () => { if (!running) { running = true; prev = performance.now(); requestAnimationFrame(frame); } };
  const once = () => { if (calm || !seen) requestAnimationFrame(frame); };

  range.addEventListener('input', () => { touched = true; T = Number(range.value); if (calm) shown = T, apply(T); once(); });
  // a card points at its system on the render: the others dim
  Object.entries(cards).forEach(([k, b]) => {
    const hl = v => { focus = v ? k : null; cut.classList.toggle('focus', v); marks[k]?.classList.toggle('hl', v); once(); };
    b.addEventListener('mouseenter', () => hl(true)); b.addEventListener('mouseleave', () => hl(false));
    b.addEventListener('focus', () => hl(true)); b.addEventListener('blur', () => hl(false));
    b.addEventListener('click', () => { touched = true; T = k === 'heat' ? -12 : k === 'cool' ? 32 : k === 'micro' ? -18 : 20; range.value = T; if (calm) shown = T, apply(T); once(); });
  });
  // the flow data loads when the section comes near; the canvas is sized to what the screen shows
  const start = () => fetch('img/wl-flows.json').then(r => r.json()).then(async data => {
    await img.decode().catch(() => {});
    const w = Math.min(1200, Math.round(cut.clientWidth * Math.min(2, devicePixelRatio || 1)));
    cv.width = w; cv.height = Math.round(w * 1.25);
    draw = wlFlows(cv, img, data); cut.classList.add('live'); once(); go();
  }).catch(() => {});
  if ('IntersectionObserver' in window) {
    let started = false;
    new IntersectionObserver(es => { seen = es[0].isIntersecting; if (seen) { if (!started) { started = true; start(); } go(); } }, { rootMargin: '300px' }).observe(stage);
  } else start();
  apply(Math.round(shown)); go();
}

// Hero: five clusters. Each shows its own photos one after another (2.8 s each), then the next cluster follows.
// The bar under a cluster fills over the whole time it is shown; the thumbnails show which photo is on.
const slides = [...document.querySelectorAll('.hero .bg img')];
const tabs = [...document.querySelectorAll('.hero-nav button')];
const heroCap = document.getElementById('hero-cap'), thumbs = document.getElementById('thumbs');
if (slides.length && tabs.length && heroCap && thumbs) {
  const PER = 2800;
  let c = 0, k = 0, timer;
  const set = () => slides.filter(s => s.dataset.c == c);
  const paint = () => {
    const s = set();
    slides.forEach(x => x.classList.toggle('on', x === s[k]));
    heroCap.innerHTML = `<b>${tabs[c].querySelector('span').textContent}</b>${s[k].dataset.cap}`;
    thumbs.querySelectorAll('button').forEach((b, i) => b.classList.toggle('on', i === k));
  };
  const wait = () => { clearTimeout(timer); if (!calm) timer = setTimeout(step, PER); };
  const pick = i => {
    tabs[c].classList.remove('on');
    c = i; k = 0;
    const s = set();
    thumbs.innerHTML = s.map(x => `<button type="button" aria-label="${x.dataset.cap}"><img src="${x.getAttribute('src')}" alt=""></button>`).join('');
    thumbs.querySelectorAll('button').forEach((b, n) => b.addEventListener('click', () => { k = n; paint(); wait(); }));
    tabs[c].style.setProperty('--d', s.length * PER / 1000 + 's');
    void tabs[c].offsetWidth; tabs[c].classList.add('on');
    paint(); wait();
  };
  const step = () => { if (++k < set().length) { paint(); wait(); } else pick((c + 1) % tabs.length); };
  tabs.forEach((b, i) => b.addEventListener('click', () => pick(i)));
  pick(0);
}

// Motion. Without GSAP or with reduced motion the page is already complete.
if (window.gsap && window.ScrollTrigger && document.documentElement.classList.contains('js')) {
  gsap.registerPlugin(ScrollTrigger);
  gsap.ticker.lagSmoothing(0); // a throttled background tab still finishes the intro on time

  if (hero && hero.classList.contains('hero')) {
    const intro = () => gsap.to('.hero [data-rise]', { opacity: 1, y: 0, duration: 1, stagger: .12, ease: 'power3.out', delay: .2 });
    if (loader) addEventListener('cs:ready', intro, { once: true }); else intro();
    gsap.to('.hero .bg', { yPercent: 12, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
  }

  // everything else rises as it enters
  ScrollTrigger.batch('main section:not(.hero) [data-rise]', {
    start: 'top 88%',
    onEnter: els => gsap.to(els, { opacity: 1, y: 0, duration: .9, stagger: .08, ease: 'power3.out' })
  });
} else {
  document.documentElement.classList.remove('js');
}
