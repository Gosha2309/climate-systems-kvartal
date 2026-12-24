// The city around the quarter: every block has its own plan (courtyard houses, panel slabs, towers, offices, small houses, a park, a stadium, a building site).
// Only lists are made here: H houses, B boxes, C cylinders, R pitched roofs, T trees. world.js draws each list as one instanced mesh.
// The camera always looks from the south-west, so balconies and shop fronts are put on the west (-x) and south (+z) walls.
import { rnd, reseed } from './kit.js?v=89';
const BRICK = [[.17, .095, .066], [.13, .078, .06], [.2, .13, .09]], CREAM = [[.36, .3, .21], [.33, .28, .22], [.3, .3, .27], [.36, .24, .16]], PANEL = [[.27, .27, .26], [.25, .27, .29], [.32, .29, .24]], WHITE = [[.42, .42, .4], [.36, .37, .38], [.12, .125, .135]], GLASS = [[.075, .08, .09], [.06, .085, .1], [.12, .1, .075]];
const PAL = [PANEL, PANEL, GLASS, [...BRICK, ...CREAM, ...CREAM], WHITE], CELL = [[3, 3], [4.2, 3.4], [1.8, 3.5], [2.6, 3.4], [3.2, 3.2]]; // window step, floor height; the shader has the same numbers
const pick = a => a[Math.floor(rnd() * a.length)], chance = p => rnd() < p;

export function town({ QX0, QZ0, BW, BD, low }) {
  reseed(41); const H = [], B = [], C = [], R = [], T = [], loops = []; let near = 2; // 2 close, 1 middle, 0 far
  const box = (x, y, z, w, h, d, c, e = 0) => B.push([x, y, z, w, h, d, c, e]), cyl = (x, y, z, r, h, c, e = 0) => C.push([x, y, z, r * 2, h, r * 2, c, e]);
  const plate = (x, z, w, d, c, y = .05) => box(x, 0, z, w, y, d, c, 0), tree = (x, z, h = 5 + rnd() * 3) => T.push({ x, y: -z, z: 0, h });
  const DARK = [.04, .043, .048], METAL = [.3, .31, .32], LIGHT = [.5, .5, .48], STONE = [.24, .235, .225], ASPH = [.03, .032, .035], CARS = [[.02, .022, .025], [.4, .41, .42], [.16, .02, .02], [.03, .07, .15], [.5, .5, .48], [.12, .13, .14]], WARM = [1, .66, .34], COLD = [.6, .85, 1];

  function roof(x, z, w, d, y, col) {
    const t = .35, k = .9; box(x, y, z - d / 2 + t / 2, w, k, t, col); box(x, y, z + d / 2 - t / 2, w, k, t, col); box(x - w / 2 + t / 2, y, z, t, k, d, col); box(x + w / 2 - t / 2, y, z, t, k, d, col); if (near < 1) return;
    const sx = x + (rnd() - .5) * w * .4, sz = z - d * .12; box(sx, y, sz, 3.6, 2.7, 3.2, col); box(sx, y + 2.7, sz, 4, .2, 3.6, DARK); box(sx - 1.82, y, sz, .08, 2.1, 1, DARK); // stair house
    if (near < 2) { for (let i = 0; i < 3; i++) box(x - w * (.38 - i * .13), y, z + d * .22, 1.5, 1.2, 1.1, METAL); return; }
    const n = 2 + Math.floor(rnd() * 4), ax = x - w * .36; for (let i = 0; i < n; i++) { const X = ax + i * 2, Z = z + d * .24; if (X > x + w / 2 - 2) break; box(X, y + .25, Z, 1.5, 1.15, 1.2, LIGHT); cyl(X, y + 1.4, Z, .48, .07, DARK); box(X, y, Z, 1.3, .25, .2, DARK); }
    box(ax + n, y + .3, z + d * .24 - 1.1, n * 2, .16, .16, METAL); if (w > 16) { box(x + w * .22, y + .35, z + d * .1, w * .3, .5, .6, METAL); box(x + w * .37, y + .35, z - d * .1, .6, .5, d * .4, METAL); cyl(x + w * .22, y, z - d * .2, .35, 1.6, METAL); cyl(x + w * .28, y, z - d * .2, .35, 1.6, METAL); }
    if (chance(.4)) { cyl(sx + 1, y + 2.7, sz, .05, 5, METAL); box(sx + 1, y + 6.6, sz, 1.3, .05, .05, METAL); box(sx + 1, y + 6, sz, .9, .05, .05, METAL); }
    if (chance(.3) && w > 14) for (let i = 0; i < 4; i++) box(x - w * .1 + i * 2.1, y + .5, z - d * .3, 1.7, .08, 2.4, [.02, .035, .07]); // solar panels
    else for (let i = 0; i < 3; i++) box(x + (rnd() - .5) * w * .8, y, z - d * (.2 + rnd() * .2), .7, 1.3, .7, col); // chimneys
  }
  // a house: st 0 panel with balconies, 1 ribbon windows, 2 glass, 3 brick or plaster with tall windows, 4 modern white or black
  function house(x, z, w, d, fl, st, o = {}) {
    const [cw, fh] = CELL[st], col = o.col || pick(PAL[st]), y0 = o.y || 0, g = y0 ? 0 : 4.2, h = g + fl * fh + .6, top = y0 + h, nx = Math.max(1, Math.round(w / cw)), nz = Math.max(1, Math.round(d / cw)); H.push([x, y0, z, w, h, d, col, st]);
    if (o.gable) { R.push([x, top, z, w + .8, Math.min(w, d) * .42, d + .8, pick([[.14, .045, .03], [.07, .075, .08], [.1, .05, .035]]), d > w ? 1 : 0]); if (near > 1) box(x + w * .2, top, z, .9, Math.min(w, d) * .5, .9, BRICK[1]); }
    else if (!o.flat) roof(x, z, w, d, top, col.map(v => v * .9)); if (near < 1) return; const trim = col.map(v => Math.min(.6, v * 1.45));
    if (st === 1) for (let f = 0; f <= fl; f++) box(x, y0 + g + f * fh - .2, z, w + .5, .34, d + .5, trim);
    if (st === 3 && !o.gable) { box(x, top - .5, z, w + .9, .45, d + .9, trim); if (g) box(x, g - .3, z, w + .5, .3, d + .5, trim); }
    if (near < 2 && st !== 0 && st !== 4) return;
    if (st === 2) { for (let i = 0; i <= nx; i += 2) box(x - w / 2 + i * w / nx, y0 + g, z + d / 2 + .14, .12, h - g, .28, METAL); for (let i = 0; i <= nz; i += 2) box(x - w / 2 - .14, y0 + g, z - d / 2 + i * d / nz, .28, h - g, .12, METAL); }
    if (st === 3) for (const [n, L, a] of [[nx, w, 0], [nz, d, 1]]) for (let f = 0; f < fl; f++) for (let i = 0; i < n; i++) { const p = (i + .5) * L / n - L / 2, y = y0 + g + f * fh + .62; if (a) box(x - w / 2 - .1, y, z + p, .22, .12, L / n * .62, trim); else box(x + p, y, z + d / 2 + .1, L / n * .62, .12, .22, trim); }
    if (st === 0 || st === 4 || (st === 3 && !o.gable)) { // balconies: whole columns, some glazed in, air conditioners beside them
      const every = st === 3 ? 5 : 3, deep = 1.25, rail = st === 4 ? [.1, .12, .13] : col.map(v => v * .8);
      for (const [n, L, a] of [[nx, w, 0], [nz, d, 1]]) for (let i = 1; i < n - (n > 3 ? 1 : 0); i++) { const col3 = (i + (st === 4 ? 1 : 0)) % every === 1, p = (i + .5) * L / n - L / 2, W = L / n * (st === 3 ? .8 : 1.25); for (let f = 0; f < fl; f++) { const y = y0 + g + f * fh; if (col3 && (st !== 4 || (f + i) % 4)) {
        const put = (off, yy, ww, hh, dd, c, e) => a ? box(x - w / 2 - off, yy, z + p, dd, hh, ww, c, e) : box(x + p, yy, z + d / 2 + off, ww, hh, dd, c, e);
        put(deep / 2, y - .08, W, .16, deep, trim); put(deep - .04, y + .08, W, 1, .07, rail); if (near > 1 && st === 0 && chance(.42)) { put(deep - .06, y + 1.08, W, 1.6, .06, [.09, .12, .15], chance(.4) ? .3 : 0); put(deep / 2, y + 2.68, W, .08, deep, trim); }
      } else if (near > 1 && st !== 4 && chance(.16)) a ? box(x - w / 2 - .2, y + .15, z + p + L / n * .36, .36, .56, .8, LIGHT) : box(x + p + L / n * .36, y + .15, z + d / 2 + .2, .8, .56, .36, LIGHT); } }
    }
    if (g && near > 1 && !o.gable) { // ground floor: canopies, shop signs, steps
      const sig = [[1, .72, .46], [.92, .94, 1], [1, .85, .6], [1, .8, .56], [1, .95, .88]]; for (let i = 0; i < Math.floor(w / 7); i++) { const X = x - w / 2 + 3.5 + i * 7; if (chance(.65)) { box(X, 3.35, z + d / 2 + .12, 3 + rnd() * 2, .55, .16, pick(sig), .8); } if (chance(.5)) box(X, 2.95, z + d / 2 + .7, 4.6, .12, 1.4, pick([[.3, .04, .03], [.04, .1, .17], [.05, .05, .055], [.3, .27, .2]])); }
      for (let i = 0; i < Math.floor(d / 8); i++) { const Z = z - d / 2 + 4 + i * 8; if (chance(.6)) box(x - w / 2 - .12, 3.35, Z, .16, .55, 3 + rnd() * 2, pick(sig), .8); else box(x - w / 2 - .8, 2.9, Z, 1.6, .14, 2.4, DARK); }
    }
  }
  const carAt = (x, z, a) => { const c = pick(CARS), [l, w] = a ? [1.8, 4.4] : [4.4, 1.8]; box(x, .3, z, l, .62, w, c); box(x, .9, z, l * (a ? .86 : .55), .52, w * (a ? .55 : .86), [.012, .015, .02]); if (near > 1) box(x, .05, z, l * .92, .3, w * .92, DARK); };
  const people = (x, z, w, d, n) => { if (near < 2) return; for (let i = 0; i < n; i++) { const X = x + (rnd() - .5) * w, Z = z + (rnd() - .5) * d, c = pick([[.03, .03, .035], [.2, .05, .04], [.05, .1, .2], [.3, .25, .16], [.12, .13, .12]]); box(X, 0, Z, .3, .85, .24, DARK); box(X, .85, Z, .46, .65, .28, c); box(X, 1.5, Z, .22, .24, .22, [.4, .25, .18]); } };
  const parking = (x, z, w, d) => { plate(x, z, w, d, ASPH); for (let X = x - w / 2 + 1.4; X < x + w / 2 - 1; X += 2.7) { if (near > 1) box(X + 1.35, .05, z, .1, .02, d * .9, LIGHT); if (chance(.75)) carAt(X, z, 1); } };
  const lamp = (x, z, h = 4.2) => { if (near < 1) return; cyl(x, 0, z, .06, h, DARK); box(x, h, z, .5, .14, .5, WARM, 5); };
  const bench = (x, z) => { box(x, .4, z, 1.8, .1, .5, [.2, .11, .06]); box(x, 0, z, 1.4, .4, .3, DARK); };
  function play(x, z) { // a playground: rubber floor, slide tower, swings, sandpit
    plate(x, z, 13, 10, [.2, .12, .08], .06); plate(x + 3, z + 2, 5, 4.5, [.13, .15, .16], .08); if (near < 2) return; box(x - 3, 0, z, 1.8, 1.6, 1.8, [.4, .28, .03]); box(x - 3, 2.9, z, 2.2, .2, 2.2, [.35, .04, .03]); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) cyl(x - 3 + a * .85, 0, z + b * .85, .07, 3, METAL);
    for (let i = 0; i < 5; i++) box(x - 1.8 + i * .5, 1.3 - i * .3, z, .55, .1, .8, [.03, .2, .4]); for (const a of [-1.8, 1.8]) cyl(x + 3 + a, 0, z - 2.6, .07, 2.5, [.4, .28, .03]); box(x + 3, 2.45, z - 2.6, 3.8, .1, .1, [.4, .28, .03]); for (const a of [-.8, .8]) box(x + 3 + a, .5, z - 2.6, .6, .06, .3, DARK); plate(x + 4, z + 2, 3, 3, [.4, .32, .18], .3); bench(x, z + 4.4);
  }
  const yard = (x, z, w, d) => { plate(x, z, w, 2, STONE); plate(x, z, 2, d, STONE); if (w > 28) play(x + w * .24, z - d * .22); lamp(x - 2, z + 2); lamp(x - w * .35, z + 1.6); lamp(x + w * .35, z + 1.6); for (let i = 0; i < (low ? 4 : near > 1 ? 11 : 5); i++) { const a = rnd() * w - w / 2, b = rnd() * d - d / 2; if (Math.abs(a) > 2 && Math.abs(b) > 2 && !(a > w * .24 - 8 && b < 0)) tree(x + a, z + b); } bench(x - 5, z + 1.6); bench(x + 6, z + 1.6); people(x, z, w * .9, d * .8, 7); };

  const PLAN = {
    court(x, z, k) { // houses in a closed ring round a yard
      const D = 12, lo = k.lo, f = () => lo + Math.floor(rnd() * k.up), row = (n, s) => { let a = -37; const cut = Array.from({ length: n }, () => .7 + rnd() * .6), sum = cut.reduce((p, c) => p + c, 0); for (const c of cut) { const w = 74 * c / sum; house(x + a + w / 2, z + s * 19, w - .02, D, f(), chance(.75) ? 3 : 4); a += w; } };
      row(3, -1); if (chance(.5)) row(3, 1); else { house(x - 24, z + 19, 26, D, f(), 3); house(x + 24, z + 19, 26, D, f(), 3); } house(x - 31, z, D, 26, f(), 3); house(x + 31, z, D, 26, f(), chance(.5) ? 3 : 4); yard(x, z, 48, 24);
    },
    slabs(x, z, k) { // long panel houses with yards between them
      const f = Math.max(3, k.lo + Math.floor(rnd() * k.up)); house(x - 3, z - 18, 60, 12, f, 0); if (k.lo > 3 || chance(.5)) house(x - 26, z + 9, 12, 32, f + (k.lo > 3 ? 3 : 0), 0); else house(x - 24, z + 14, 22, 14, 2, 1); house(x + 28, z + 12, 14, 24, Math.max(2, f - 2), 0); yard(x + 1, z + 1, 34, 22); parking(x + 2, z + 20, 30, 5.4);
    },
    towers(x, z, k) {
      const f = k.lo * 2 + Math.floor(rnd() * k.up * 1.6); house(x - 22, z - 10, 22, 20, f + 3, pick([0, 4, 4])); house(x + 20, z - 11, 20, 20, f + 7, pick([2, 4, 1])); house(x + 22, z + 16, 28, 14, 2, 1); house(x - 26, z + 18, 18, 12, 3, 4); yard(x - 2, z + 8, 22, 20);
    },
    offices(x, z, k) {
      const f = k.lo + 3 + Math.floor(rnd() * k.up); house(x - 17, z - 4, 38, 38, 3, 1, { flat: 1 }); house(x - 19, z - 8, 24, 24, f, 2, { y: 15 }); for (const [a, b] of [[2, 10], [-3, 12], [-24, 11]]) box(x + (a > 0 ? -2 : a), 15, z + b, 3.4, 1.6, 2, METAL); house(x + 24, z - 8, 24, 28, Math.round(f * .8), pick([2, 1])); parking(x + 18, z + 20, 34, 5.4); plate(x - 20, z + 21, 34, 8, STONE); for (let i = 0; i < 6; i++) { tree(x - 34 + i * 5.4, z + 21, 4.6); } people(x - 18, z + 21, 32, 6, 9); lamp(x - 30, z + 18.4); lamp(x - 12, z + 18.4);
    },
    small(x, z) { // two rows of small houses with gardens
      for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const X = x - 31 + i * 12.4, Z = z + s * 13, w = 8 + rnd() * 1.6, d = 8 + rnd() * 3; house(X, Z, w, d, 1 + Math.floor(rnd() * 1.4), 3, { gable: 1, col: pick([...CREAM, ...WHITE, BRICK[2]]) }); box(X + 6.1, 0, Z, .1, 1.1, 19, [.12, .08, .05]); plate(X - w / 2 - .6, Z + s * 8, 2.6, 8, STONE); if (chance(.6)) carAt(X - w / 2 - .6, Z + s * 8.4, 1); box(X + 2, 0, Z - s * 7.6, 3, 2.2, 2.4, [.13, .08, .045]); tree(X + 3, Z + s * 7.5, 4 + rnd() * 2); if (chance(.7)) tree(X - 3.6, Z - s * 8.6, 4 + rnd() * 2); }
      plate(x, z, 74, 3, STONE); for (let i = -2; i <= 2; i++) lamp(x + i * 15, z + 1.9); people(x, z, 70, 2, 5);
    },
    park(x, z) {
      plate(x, z, 74, 2.6, STONE); plate(x, z, 2.6, 50, STONE); cyl(x, 0, z, 9.5, .07, STONE); cyl(x, 0, z, 6.6, .5, LIGHT); cyl(x, .5, z, 6, .06, [.02, .09, .14], .5); cyl(x, .5, z, .9, 1.1, LIGHT); cyl(x, 1.6, z, 2, .25, LIGHT); // fountain
      for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + .26; if (i % 3 !== 2) bench(x + Math.cos(a) * 8.4, z + Math.sin(a) * 8.4); } for (const s of [-1, 1]) for (let i = 1; i < 5; i++) { lamp(x + s * (4 + i * 7.6), z + 2); if (i < 4) lamp(x + 2, z + s * (5 + i * 6)); }
      house(x + 27, z - 17, 14, 9, 1, 1, { col: [.13, .08, .045] }); plate(x + 25, z - 8, 18, 8, [.16, .1, .06], .12); for (let i = 0; i < 4; i++) { const X = x + 19 + i * 4.2; cyl(X, 0, z - 8, .05, 2.5, DARK); cyl(X, 2.4, z - 8, 1.5, .14, pick([[.5, .5, .48], [.35, .05, .04]])); cyl(X, 0, z - 8, .5, .75, LIGHT); }
      play(x - 26, z + 16); for (let i = 0; i < (low ? 16 : 42); i++) { const a = rnd() * 72 - 36, b = rnd() * 48 - 24; if (Math.hypot(a, b) > 12 && Math.abs(a) > 3.4 && Math.abs(b) > 3.4 && !(a > 14 && b < -2) && !(a < -18 && b > 9)) tree(x + a, z + b, 5 + rnd() * 3.5); } people(x, z, 20, 20, 12); people(x, z, 70, 3, 10);
    },
    sport(x, z) { // a football pitch with a running track, stands and floodlights
      plate(x - 4, z, 66, 46, [.17, .085, .06], .05); plate(x - 4, z, 52, 34, [.06, .1, .042], .08); for (const [a, b, w, d] of [[0, -15, 46, .2], [0, 15, 46, .2], [-23, 0, .2, 30], [23, 0, .2, 30], [0, 0, .2, 30], [-17, -7, 12, .2], [-17, 7, 12, .2], [-11, 0, .2, 14], [17, -7, 12, .2], [17, 7, 12, .2], [11, 0, .2, 14]]) plate(x - 4 + a, z + b, w, d, LIGHT, .1); cyl(x - 4, 0, z, 4.2, .09, LIGHT); cyl(x - 4, 0, z, 4, .1, [.06, .1, .042]);
      for (let i = 0; i < 4; i++) { plate(x - 4, z - 17.6 - i * 1.3, 64, .1, LIGHT, .07); } for (const s of [-1, 1]) { const X = x - 4 + s * 23; for (const q of [-2.4, 2.4]) cyl(X, 0, z + q, .07, 2.4, LIGHT); box(X, 2.35, z, .12, .12, 4.9, LIGHT); }
      for (let i = 0; i < 6; i++) box(x + 31.5 + i * .95, 0, z, .95, .5 + i * .5, 40, i % 2 ? [.13, .13, .135] : STONE); for (const [a, b] of [[-35, -22], [-35, 22], [28, -22], [28, 22]]) { cyl(x + a, 0, z + b, .16, 15, METAL); box(x + a, 14.6, z + b, 2.6, 1.3, .4, COLD, 3.2); }
      for (let i = 0; i < 9; i++) box(x - 4 + (rnd() - .5) * 40, .08, z + (rnd() - .5) * 26, .4, 1.6, .3, i % 2 ? [.5, .05, .04] : [.45, .45, .43]);
    },
    site(x, z) { // a house being built, with a tower crane
      plate(x, z, 72, 48, [.13, .1, .07]); const f = 7, W = 34, D = 18, X = x - 10, Z = z - 8, CON = [.27, .265, .25]; for (let i = 0; i <= f; i++) { const w = i > 5 ? W * .6 : W; box(X - (W - w) / 2, i * 3.4, Z, w, .3, D, CON); if (i < f) for (let a = 0; a <= 5; a++) for (const b of [-1, 0, 1]) { const px = X - W / 2 + .5 + a * (W - 1) / 5; if (px < X - W / 2 + w && (i < f - 1 || a < 4)) box(px, i * 3.4, Z + b * (D / 2 - .5), .55, 3.4, .55, CON); } if (i < f - 1 && i % 2 === 0) box(X, i * 3.4 + 2.8, Z, .5, .14, .5, WARM, 5); }
      box(X + 4, 0, Z, 6, f * 3.4 + 3, 5, CON); for (let i = 0; i < 3; i++) for (let a = 0; a < 9; a++) if (chance(.7)) box(X - W / 2 + 2 + a * 3.7, i * 3.4 + .3, Z + D / 2 - .1, 3.4, 1.4 + rnd() * 1.6, .25, BRICK[a % 3]);
      const Y = [.42, .28, .07], kx = X + W / 2 + 5, kz = Z + 2, ht = 44; for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(kx + a * .8, 0, kz + b * .8, .16, ht, .16, Y); for (let i = 0; i < ht / 2; i++) { box(kx, i * 2, kz + .8, 1.6, .1, .1, Y); box(kx - .8, i * 2, kz, .1, .1, 1.6, Y); }
      box(kx, ht, kz, 2.2, 2.4, 2.2, Y); box(kx - 1.6, ht - .4, kz + .4, 1.6, 2, 1.4, LIGHT); for (const [y, b] of [[0, -.6], [0, .6], [1.5, 0]]) box(kx - 13, ht + 2.4 + y, kz + b, 46, .16, .16, Y); for (let i = 0; i < 23; i++) { box(kx - 35 + i * 2, ht + 2.4, kz, .1, 1.5, .1, Y); box(kx - 35 + i * 2, ht + 2.4, kz, .1, .1, 1.2, Y); } box(kx + 8.4, ht + .6, kz, 3, 2.6, 1.6, CON); cyl(kx, ht + 2.4, kz, .14, 6, Y); box(kx - 24, 26, kz, .06, ht - 23.6, .06, DARK); box(kx - 24, 25.4, kz, 5, .3, 1.6, METAL); box(kx, ht + 8.4, kz, .3, .3, .3, [1, .1, .05], 9);
      for (let i = 0; i < 3; i++) box(x + 27, i > 1 ? 2.6 : 0, z + 4 + (i % 2) * 6.4, 2.5, 2.5, 6, i % 2 ? [.03, .1, .22] : LIGHT); for (let i = 0; i < 5; i++) box(x - 28 + i * 4, 0, z + 14, 2.6, 1 + rnd(), 2, i % 2 ? BRICK[0] : [.22, .15, .08]); for (const s of [-1, 1]) { box(x, 0, z + s * 24, 73, 2, .12, [.04, .12, .22]); box(x + s * 36.5, 0, z, .12, 2, 48, [.04, .12, .22]); } box(x + 8, .6, z + 16, 6, 1.6, 2.5, [.5, .3, .02]); box(x + 5.5, 1, z + 16, 2, 2.2, 2.4, [.5, .3, .02]); cyl(x + 11, 1.6, z + 16, 1.2, 1.8, LIGHT); people(x + 8, z + 12, 30, 6, 6);
    },
    school(x, z) { house(x - 8, z - 16, 48, 14, 3, 1, { col: CREAM[0] }); house(x - 26, z + 6, 14, 30, 2, 3, { col: CREAM[0] }); house(x + 26, z - 12, 18, 22, 2, 4, { col: WHITE[1] }); plate(x + 6, z + 10, 34, 22, [.12, .14, .15], .06); for (const [a, b, w, d] of [[0, -10, 32, .2], [0, 10, 32, .2], [-16, 0, .2, 20], [16, 0, .2, 20], [0, 0, .2, 20]]) plate(x + 6 + a, z + 10 + b, w, d, LIGHT, .09); for (const s of [-1, 1]) { cyl(x + 6 + s * 16, 0, z + 10, .1, 3.4, METAL); box(x + 6 + s * 15.4, 2.7, z + 10, .1, 1.1, 1.8, LIGHT); } for (let i = 0; i < 7; i++) tree(x + 27 + rnd() * 8, z + 4 + i * 2.8); people(x + 6, z + 10, 26, 16, 10); lamp(x - 14, z + 2); lamp(x + 6, z - 3); }
  };
  const MAP = { '-1,0': 'court', '-1,1': 'sport', '-1,2': 'small', '0,2': 'park', '1,2': 'court', '2,2': 'school', '2,1': 'site', '2,0': 'slabs', '0,-1': 'offices', '1,-1': 'court', '2,-1': 'towers', '-1,-1': 'school', '0,-2': 'slabs', '1,-2': 'towers', '-2,1': 'small', '-2,2': 'court', '-2,0': 'slabs', '3,0': 'offices', '3,-1': 'park', '-2,-1': 'court', '-1,-2': 'park', '2,-2': 'court', '3,1': 'court', '0,3': 'small' };
  for (let i = -5; i <= 6; i++) for (let j = -7; j <= 6; j++) {
    if (i >= 0 && i < 2 && j >= 0 && j < 2) continue; const x = QX0 + (i + .5) * BW, z = QZ0 + (j + .5) * BD, ring = Math.max(i < 0 ? -i : i - 1, j < 0 ? -j : j - 1), front = j > 1 || i < 0; near = low ? (ring < 2 ? 1 : 0) : ring < 2 ? 2 : ring < 4 ? 1 : 0;
    const kind = MAP[i + ',' + j] || (front ? pick(['court', 'small', 'slabs']) : pick(['court', 'court', 'slabs', 'slabs', 'towers', 'towers', 'offices'])); PLAN[kind](x, z, front ? { lo: 2, up: 3 } : ring > 3 ? { lo: 7, up: 8 } : { lo: 5, up: 4 });
    if (ring < 3 && !(low && ring > 1)) { loops.push({ cx: x, cz: z }); for (let a = -2; a <= 2; a++) for (const s of [-1, 1]) if (kind !== 'park') tree(x + a * 16 + 3, z + s * 26.6, 4.6 + rnd()); }
    if (near) { const sp = 23.5, seg = (o, len) => { const r = []; for (let k = Math.ceil((o - len) / sp); k * sp < o + len; k++) r.push(k * sp); return r; }; // street lamps stand where the ground shader paints their light
      for (const v of seg(x, BW / 2 - 9)) for (const s of [-1, 1]) { const Z = z + s * (BD / 2 - 7.6); cyl(v, 0, Z, .08, 7.6, DARK); box(v, 7.5, Z + s * .9, .16, .1, 2, DARK); box(v, 7.42, Z + s * 1.6, .3, .1, .8, WARM, 6); }
      for (const v of seg(z, BD / 2 - 9)) for (const s of [-1, 1]) { const X = x + s * (BW / 2 - 7.6); cyl(X, 0, v, .08, 7.6, DARK); box(X + s * .9, 7.5, v, 2, .1, .16, DARK); box(X + s * 1.6, 7.42, v, .8, .1, .3, WARM, 6); }
      if (kind !== 'park') for (let a = -3; a <= 3; a++) if (chance(.6)) carAt(x + a * 9 + 2, z - (BD / 2 - 9.6) + 1, 0); people(x, z + BD / 2 - 8, BW * .8, 2, 6); people(x - BW / 2 + 8, z, 2, BD * .7, 5); }
  }
  return { H, B, C, R, T, loops };
}
