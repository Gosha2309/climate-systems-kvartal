// ЖК White Lines, redrawn from the Archimatika drawings for the live scene (ported from hero-test/render/wl3.js).
import * as THREE from 'three';
import { u, rnd, M, LOW, state as S, root, inCut, room, mirror, uncut, box, boxc, boxk, cyl, rrN, rr, clip, slab, quad, norm, grow, tree, lampAt, liftBy, minX, flow, flowX, fan, person, figure, car, ball, add } from './kit.js?v=89';
const A = 20.5, B = 11.5, R = 6.5, FH = 3.1, SH = 5.5, Z0 = 2 * SH, L1 = -3.3, L2 = -6.6, BZ = L2;
const POLY = [[-30, -18], [44, -18], [44, 32], [-30, 32]], TOWERS = [{ x: 0, y: 0, rot: 0, nf: 24, main: true }];
const PX0 = -40, PX1 = 54, PY0 = -28, PY1 = 42, PZ = -13; export const CY = 3.25;
const world = null, floorX = flowX, halo = () => {}, icos = {};
const ico = (r, d) => { const k = r.toFixed(2); return icos[k] ||= new THREE.IcosahedronGeometry(+k, LOW.on ? 0 : 1); };
const inPoly = (x, y, P = POLY) => x > P[0][0] && x < P[1][0] && y > P[0][1] && y < P[2][1];
const onTower = (x, y, m = 2) => Math.abs(x) < A + m && Math.abs(y) < B + m;
// ---------- furniture (T1 only, in the two cut-open quarters) ----------
function plant(x, y, z, h = 1.1) {
  cyl([x, y, z], [x, y, z + .38], .2, M.pot, 16);
  for (let k = 0; k < 4; k++) {
    const s = new THREE.Mesh(ico(h * (.2 + rnd() * .08), 1), M.leaf[k % M.leaf.length]);
    s.rotation.set(rnd() * 3, rnd() * 3, 0); s.position.copy(u(x + (rnd() - .5) * .3, y + (rnd() - .5) * .3, z + .45 + h * (.25 + k * .17))); root.add(s);
  }
}
function chair(x, y, z, face) {     // face: direction the sitter looks, "x+" "x-" "y+" "y-"
  box(x - .22, x + .22, y - .22, y + .22, z + .42, z + .47, M.chair);
  for (const [dx, dy] of [[-.18, -.18], [.18, -.18], [-.18, .18], [.18, .18]]) box(x + dx - .02, x + dx + .02, y + dy - .02, y + dy + .02, z, z + .42, M.chair);
  const b = { "x+": [-.22, -.18, -.22, .22], "x-": [.18, .22, -.22, .22], "y+": [-.22, .22, -.22, -.18], "y-": [-.22, .22, .18, .22] }[face];
  box(x + b[0], x + b[1], y + b[2], y + b[3], z + .47, z + .9, M.chair);
}
function lampFloor(x, y, z) { cyl([x, y, z], [x, y, z + 1.45], .02, M.dark, 8); cyl([x, y, z + 1.4], [x, y, z + 1.72], .2, M.lamp, 20); box(x - .18, x + .18, y - .18, y + .18, z, z + .03, M.dark); }
function lampTable(x, y, z) { cyl([x, y, z], [x, y, z + .3], .02, M.dark, 8); cyl([x, y, z + .28], [x, y, z + .48], .12, M.lamp, 16); }
function pendant(x, y, z, top) { cyl([x, y, z + .2], [x, y, top], .006, M.dark, 4); cyl([x, y, z], [x, y, z + .2], .2, M.lamp, 20); }
function sofa(x, y, w, d, mat) { box(x, x + w, y, y + d, 0, .42, mat, .06); box(x, x + w, y + d - .22, y + d, .42, .85, mat, .06); box(x, x + .22, y, y + d, .42, .62, mat, .05); box(x + w - .22, x + w, y, y + d, .42, .62, mat, .05); }
function living(z, f) { // south side, x 0..A, y -B..-3: living room with kitchen, then a bedroom past the partition
  liftBy(z, () => {
    const k = f % 2 ? 1.2 : 0;
    box(.4, 3.4, -3.6, -3.2, 0, .9, M.white); box(.4, 3.4, -3.65, -3.15, .9, .94, M.marble); box(.4, 3.4, -3.5, -3.2, 1.5, 2.3, M.white);
    box(1.6 + k, 3.8 + k, -6.4, -5.6, 0, .9, M.oak); box(1.5 + k, 3.9 + k, -6.5, -5.5, .9, .94, M.marble);
    box(5.6, 9.4, -9.4, -6.6, 0, .012, f % 3 ? M.sofa : M.curtain);
    sofa(5.8, -10.4, 3.2, .95, f % 3 === 1 ? M.sofa2 : M.sofa);
    box(6.6, 8.6, -8.6, -7.8, 0, .38, M.oak, .03);
    box(10, 10.5, -9.8, -6, 0, .5, M.white); box(10.2, 10.25, -9, -6.8, 1, 1.85, M.dark);
    box(3.6, 4.4, -10.4, -9.6, 0, .8, M.sofa2, .08);
    box(11.5, 11.62, -B + .4, -3.1, 0, FH - .4, M.plaster);                 // partition to the bedroom
    box(13.4, 15.4, -10.4, -8.2, 0, .32, M.oak); box(13.5, 15.3, -10.4, -8.3, .32, .55, M.bed, .06); box(13.4, 15.4, -8.2, -8.05, 0, 1.1, M.sofa);
    box(17.4, 17.52, -B + .4, -3.1, 0, FH - .4, M.plaster);
    box(12, 12.6, -6, -3.4, 0, 2.4, M.white);                               // wardrobe
    // life in the flat: dining chairs and a pendant, lamps, plants, a bookcase, pictures, curtains, a rug by the bed
    for (const x of [2.1 + k, 3.3 + k]) { chair(x, -6.95, 0, "y+"); chair(x, -5.05, 0, "y-"); }
    pendant(2.7 + k, -6, 1.55, FH - .42);
    lampFloor(5.2, -10.5, 0); plant(9.6, -10.6, 0, 1.3 + (f % 3) * .2); plant(11.1, -3.6, 0, 1);
    box(5.8, 9.2, -3.5, -3.15, 0, 2.05, M.oak);
    for (let r = 0; r < 4; r++) for (let b = 0; b < 9; b++) if ((b + r + f) % 4) box(5.95 + b * .36, 6.2 + b * .36, -3.46, -3.2, .1 + r * .5, .38 + r * .5 - (b % 3) * .05, M.books[(b + r * 2 + f) % M.books.length]);
    box(11.44, 11.5, -8.7, -7, 1.15, 2, M.art[f % M.art.length]); box(17.34, 17.4, -9.5, -8.3, 1.2, 1.9, M.art[(f + 2) % M.art.length]);
    if (f % 3 === 0) box(10.17, 10.19, -8.95, -6.85, 1.05, 1.8, M.screenOn);
    box(12.9, 13.35, -10.4, -9.95, 0, .5, M.oak); box(15.45, 15.9, -10.4, -9.95, 0, .5, M.oak); lampTable(13.12, -10.17, .5); lampTable(15.67, -10.17, .5);
    box(12.6, 16.2, -9.6, -7.4, 0, .012, M.rug[f % M.rug.length]);
    for (const [a, b] of [[.5, 1.2], [10.6, 11.3], [11.8, 12.4], [16.7, 17.3]]) box(a, b, -B + .32, -B + .42, .02, FH - .45, M.curtain);
  });
}
function northRooms(z, f) { // north side, x -A..0, y 3..B
  liftBy(z, () => {
    const k = f % 2 ? -1.4 : 0;
    box(-8.4 + k, -6.4 + k, 7.6, 9.8, 0, .32, M.oak); box(-8.3 + k, -6.5 + k, 7.7, 9.8, .32, .55, M.bed, .06); box(-8.4 + k, -6.4 + k, 9.8, 9.95, 0, 1.1, M.sofa);
    box(-9, -8.5, 9.4, 9.9, 0, .5, M.oak); box(-6.3, -5.8, 9.4, 9.9, 0, .5, M.oak);
    box(-11.4, -11.28, 3.1, B - .4, 0, FH - .4, M.plaster);
    box(-16.5, -13.5, 7.2, 9.4, .72, .76, M.oak); box(-16.4, -16.3, 7.3, 9.3, 0, .72, M.dark); box(-13.7, -13.6, 7.3, 9.3, 0, .72, M.dark);
    sofa(-17.5, 4, 2.8, .9, M.sofa);
    box(-4.4, -4.28, 3.1, B - .4, 0, FH - .4, M.plaster);
    box(-3.8, -1.2, 3.4, 4, 0, .9, M.white); box(-3.8, -1.2, 3.35, 4.05, .9, .94, M.marble);
    // bedside lamps, a rug, desk chair and lamp, a floor lamp by the sofa, plants, a dresser, curtains
    lampTable(-8.75 + k * 0, 9.65, .5); lampTable(-6.05, 9.65, .5);
    box(-9.4 + k, -5.4 + k, 6.8, 9.7, 0, .012, M.rug[(f + 1) % M.rug.length]);
    chair(-15, 6.6, 0, "y+"); lampTable(-16, 8.9, .76);
    lampFloor(-18.3, 4.4, 0); box(-17.4, -14.6, 5.2, 6.8, 0, .012, M.rug[(f + 2) % M.rug.length]);
    plant(-5, 10.1, 0, 1.2 + (f % 2) * .3); plant(-17, 9.6, 0, 1.1);
    box(-10.6, -9.6, 4.2, 4.7, 0, .9, M.oak); plant(-10.1, 4.45, .9, .5);
    box(-3.6, -1.6, 3.5, 3.55, 1.5, 2.3, M.white);
    for (const [a, b] of [[-11.2, -10.6], [-4.3, -3.7], [-1, -.4]]) box(a, b, B - .42, B - .32, .02, FH - .45, M.curtain);
  });
}

// a disc you see a fan or impeller through: ring and dark back, facing along axis
function fanRing(c, r, axis, depth = .12) {
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(r, r, depth, 40, 1, true), M.galv), back = new THREE.Mesh(new THREE.CylinderGeometry(r * .96, r * .96, .02, 40), M.black);
  for (const m of [ring, back]) { if (axis === "y") m.rotation.x = Math.PI / 2; if (axis === "x") m.rotation.z = Math.PI / 2; root.add(m); }
  const d = depth * .4, o = axis === "y" ? [0, d, 0] : axis === "x" ? [d, 0, 0] : [0, 0, -d];
  ring.position.copy(u(...c)); back.position.copy(u(c[0] + o[0], c[1] + o[1], c[2] + o[2]));
}

// ---------- engineering on a typical floor of T1 ----------
function systemsFloor(z) {
  const zc = z + FH - .32, zd = zc - .5;
  // supply duct from the shaft along the south flats and the north flats, with diffusers
  boxc(.5, 1.3, -3.6, -2.6, zd, zd + .38, M.ductSup);
  box(.5, 17, -4.1, -3.6, zd, zd + .36, M.ductSup);
  for (const x of [4.5, 8.2, 14.4]) box(x - .25, x + .25, -4.1, -3.6, zd - .06, zd, M.diff);
  box(-17, -3, 3.6, 4.1, zd, zd + .36, M.ductSup);
  for (const x of [-15, -7.4]) box(x - .25, x + .25, 3.6, 4.1, zd - .06, zd, M.diff);
  // exhaust from kitchens and bathrooms back to the shaft (to the recuperator on the roof)
  boxc(-1.3, -.5, -3.6, -2.6, zd, zd + .32, M.ductExh);
  box(-.5, 12, -4.7, -4.3, zd + .04, zd + .34, M.ductExh); box(-15, -3, 4.3, 4.7, zd + .04, zd + .34, M.ductExh);
  for (const x of [2.4, 11]) box(x - .2, x + .2, -4.7, -4.3, zd - .02, zd + .04, M.ductExh);
  // VRF cassettes in the ceilings, fed by insulated copper pairs
  for (const [x, y] of [[7.6, -7.6], [14.4, -7], [-7.4, 7.2]]) {
    box(x - .45, x + .45, y - .45, y + .45, zc - .06, zc, M.white);
    box(x - .3, x + .3, y - .3, y + .3, zc - .065, zc - .06, M.diff);
    box(x - .33, x + .33, y - .33, y + .33, zc - .3, zc - .06, M.unit);
  }
  cyl([1.4, -2.4, zc - .15], [1.4, -7.4, zc - .15], .03, M.refLiq); cyl([1.4, -7.4, zc - .15], [14, -7.4, zc - .15], .03, M.refLiq);
  cyl([1.6, -2.4, zc - .2], [1.6, -7.6, zc - .2], .035, M.refGas); cyl([1.6, -7.6, zc - .2], [14, -7.6, zc - .2], .035, M.refGas);
  cyl([-1.4, 2.4, zc - .15], [-1.4, 7.2, zc - .15], .03, M.refLiq); cyl([-1.4, 7.2, zc - .15], [-7, 7.2, zc - .15], .03, M.refLiq);
  cyl([-1.6, 2.4, zc - .2], [-1.6, 7.4, zc - .2], .035, M.refGas); cyl([-1.6, 7.4, zc - .2], [-7, 7.4, zc - .2], .035, M.refGas);
  const ya = zd + .18;
  flow("sup", [1, -2.8, ya], [1, -3.85, ya], [17, -3.85, ya]); flow("sup", [-1, 2.8, ya], [-3, 3.85, ya], [-17, 3.85, ya]);
  for (const x of [4.5, 8.2, 14.4]) flow("air", [x, -3.85, zd - .05], [x + .5, -4.6, zd - 1.1]);
  for (const x of [-15, -7.4]) flow("air", [x, 3.85, zd - .05], [x - .5, 4.6, zd - 1.1]);
  flow("exh", [12, -4.5, zd + .19], [-.5, -4.5, zd + .19], [-.9, -3.1, zd + .19]); flow("exh", [-15, 4.5, zd + .19], [-3, 4.5, zd + .19], [-.9, 3.1, zd + .19]);
  flow("ref", [1.4, -2.4, zc - .15], [1.4, -7.4, zc - .15], [14, -7.4, zc - .15]); flow("ref", [-1.4, 2.4, zc - .15], [-1.4, 7.2, zc - .15], [-7, 7.2, zc - .15]);
  for (const [x, y] of [[7.6, -7.6], [14.4, -7], [-7.4, 7.2]]) for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) flow("cold", [x + dx * .5, y + dy * .5, zc - .32], [x + dx * 1.6, y + dy * 1.6, zc - 1.3]);
  flow("heat", [.75, -2.5, z + .5], [.75, -3.6, z + .5], [4.6, -3.6, z + .5]);
  // floor-heating manifold by the corridor wall, red and blue feeds from the risers
  box(4.6, 4.85, -4.2, -3.2, z + .3, z + 1.1, M.white);
  cyl([.75, -2.5, z + .5], [.75, -3.6, z + .5], .025, M.red); cyl([.75, -3.6, z + .5], [4.6, -3.6, z + .5], .025, M.red);
  cyl([1.05, -2.5, z + .4], [1.05, -3.8, z + .4], .025, M.blue); cyl([1.05, -3.8, z + .4], [4.6, -3.8, z + .4], .025, M.blue);
  // radiators under the windows: panel, valve, feed and return along the wall, warm air rising off them
  const rad = (x0, x1, y, side) => {
    box(x0, x1, y - .05, y + .05, z + .15, z + .72, M.white);
    for (let x = x0 + .12; x < x1 - .05; x += .16) box(x, x + .05, y - .07, y + .07, z + .17, z + .7, M.white);
    cyl([x0 - .05, y, z + .1], [x1, y, z + .1], .018, M.red); cyl([x0 - .05, y + side * .06, z + .06], [x1, y + side * .06, z + .06], .018, M.blue);
    flow("heat", [x0 - 1.2, y, z + .1], [x0 + .05, y, z + .1], [x0 + .05, y, z + .5]);
    flow("ret", [x1 - .05, y, z + .5], [x1 - .05, y + side * .06, z + .06], [x0 - 1.2, y + side * .06, z + .06]);
    for (let x = x0 + .3; x < x1 - .1; x += .55) flow("rise", [x, y, z + .75], [x, y - side * .25, z + 1.6], [x, y - side * .7, z + 2.45]);
  };
  for (const [a, b] of [[1, 3.2], [9.2, 11]]) rad(a, b, -B + .5, -1);
  for (const [a, b] of [[-13.6, -11.8], [-10.4, -8.8], [-3.8, -1.2]]) rad(a, b, B - .55, 1);
  // heated floors, seen through the furniture, as a soft warm loop
  { const loop = []; let k = 0; for (let x = -16.6; x <= -4.8; x += 1.4) { loop.push([x, k % 2 ? B - 1.2 : CY + .7, z + .05], [x, k % 2 ? CY + .7 : B - 1.2, z + .05]); k++; } floorX("floorX", [-1.4, CY + .6, z + .05], ...loop); }
  { const loop = []; let k = 0; for (let y = -3.9; y >= -B + 1; y -= 1.4) { loop.push([k % 2 ? 16 : 5, y, z + .05], [k % 2 ? 5 : 16, y, z + .05]); k++; } floorX("floorX", [4.6, -3.7, z + .05], ...loop); }
  // kitchen hoods: steam drawn up into the exhaust
  box(1.4, 2.4, -3.62, -3.1, z + 1.42, z + 1.5, M.steel); box(-3, -2, 3.42, 3.95, z + 1.42, z + 1.5, M.steel);
  flow("steam", [1.9, -3.5, z + .97], [1.85, -3.4, z + 1.42]); flow("steam", [-2.5, 3.6, z + .97], [-2.45, 3.7, z + 1.42]);
  // underfloor pipes in the screed, ending at the cut so their sections show
  for (let y = -B + .8; y <= -3.4; y += .24) cyl([0, y, z + .045], [17, y, z + .045], .011, M.pex, 8);
  for (let x = -17; x <= -3.4; x += .24) cyl([x, CY + .3, z + .045], [x, B - .8, z + .045], .011, M.pex, 8);
}

// ---------- a tower ----------
// White lines: each floor's slab edge sticks out by a different amount along the facade, so the bands flow.
const bandOut = (s, i) => .35 + 1.7 * Math.pow(.5 + .5 * Math.sin(s * 2 * Math.PI / 42 + i * .55), 1.6) + .25 * (.5 + .5 * Math.sin(s * 2 * Math.PI / 21 - i * .5));
// The top of the tower falls away in a curve towards the east end, floor by floor (as in the visualisations).
const NSTEP = 7, ICUT = 99;                         // every floor is cut
const xMax = (i, nf) => i < nf - NSTEP ? 1e9 : A + 1 - 34 * Math.pow((i - (nf - NSTEP - 1)) / NSTEP, 1.5);
const xMin = (i, nf) => -xMax(i, nf);                 // floors keep x >= xMin: the top falls towards the west end
const clipXL = (pts, xl) => xl < -A - 3 ? pts : clip(pts, 1, 0, xl);
const halfDepth = (x) => { const ax = Math.abs(x); return ax <= A - R ? B : B - R + Math.sqrt(Math.max(0, R * R - (ax - (A - R)) ** 2)); };
function tower(T) {
  const g = 0;
  const nf = T.nf, top = Z0 + nf * FH, detail = !!T.main;
  const CUT0 = S.on, FLOWS = S.flows || []; {
    const ring = rrN(A, B, R, 1.3);
    let per = 0; const S = ring.map((p, j) => { const n = ring[(j + 1) % ring.length], s0 = per; per += Math.hypot(n[0] - p[0], n[1] - p[1]); return s0; });
    for (let i = 0; i <= nf; i++) {
      const z = Z0 + i * FH, crown = i === nf;
      S.on = CUT0;
      const xlB = i === 0 ? -1e9 : xMin(i - 1, nf), xl = crown ? 1e9 : xMin(i, nf);
      const outl = ring.map((p, j) => { const o = bandOut(S[j], i); return [p[0] + p[2] * o, p[1] + p[3] * o]; });
      slab(clipXL(outl, xlB), z - .34, .34, M.band);
      // LED line along the outer edge of every band
      for (let j = 0; j < outl.length; j++) {
        const a = outl[j], b = outl[(j + 1) % outl.length], nx = ring[j][2] * .02, ny = ring[j][3] * .02;
        if (Math.min(a[0], b[0]) < xlB || inCut((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)) continue;
        quad([a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], z - .33, z - .01, M.led);
      }
      if (crown) break;
      if (xl > A) continue;
      room([z, FH]);
      slab(clipXL(rr(A - .15, B - .15, R - .15, 1.3), xl), z, .08, M.screed);
      if (detail) slab(clipXL(rr(A - .15, B - .15, R - .15, 1.3), xl), z + .08, .015, M.floor);
      if (xl > -A) {                                  // the glass wall where this floor ends
        const h = halfDepth(xl) - .2;
        if (!inCut(xl, 0)) quad([xl, h], [xl, -h], z + .08, z + FH - .34, M.glass); else quad([xl, h], [xl, CY], z + .08, z + FH - .34, M.glass);
      }
      room();
      // facade: floor-to-ceiling glass on the rounded ends, glass and dark piers along the sides
      const top2 = z + FH - .34;
      for (let j = 0; j < ring.length; j++) {
        const p = ring[j], n = ring[(j + 1) % ring.length], mx = (p[0] + n[0]) / 2, my = (p[1] + n[1]) / 2;
        if (inCut(mx, my) || Math.min(p[0], n[0]) < xl) continue;
        const onEnd = Math.abs(mx) > A - R - .1, pier = !onEnd && (j + (Math.abs(p[3]) > .5 ? 0 : 1)) % 3 === 0;
        quad(p, n, z + .08, top2, pier ? M.wall : M.glass);
        if (!pier && !inCut(p[0], p[1])) box(p[0] - .04, p[0] + .04, p[1] - .04, p[1] + .04, z, top2, M.frame);
        if (!pier) {
          box(Math.min(p[0], n[0]) - .02, Math.max(p[0], n[0]) + .02, Math.min(p[1], n[1]) - .02, Math.max(p[1], n[1]) + .02, z + 1, z + 1.04, M.frame);
          const ix = -p[2] * .35, iy = -p[3] * .35;
          if (rnd() < .2) quad([p[0] + ix, p[1] + iy], [n[0] + ix, n[1] + iy], z + .2, top2 - .1, M.curtain);
        }
      }
      if (!detail) {
        // other towers: a lit ring of rooms behind the glass, the rest solid
        box(-A + 4.5, A - 4.5, -B + 4, B - 4, z, top2, M.wallIn);
        for (let k = 0; k < 6; k++) { const a = rnd() * 2 * Math.PI, x = Math.cos(a) * (A - 2.2), y = Math.sin(a) * (B - 2); if (rnd() < .55) box(x - .3, x + .3, y - .3, y + .3, top2 - .04, top2, M.light); }
        continue;
      }
      room([z, FH]);
      const XL = xl, before = root.children.length, fBefore = FLOWS.length;
      // flats: a ceiling panel each, most lit warm in the evening, a few dim; walls between flats
      for (const [x0r, x1] of [[-19.5, -13.5], [-13.5, -7], [-7, 0], [0, 7], [7, 13.5], [13.5, 19.5]]) for (const sgn of [-1, 1]) {
        const x0 = Math.max(x0r, XL + .15); if (x1 - x0 < 1) continue;
        const outer = Math.abs(x0) > 13 || Math.abs(x1) > 13, yA = 3.15, yB = Math.min(outer ? 7.6 : B - .45, halfDepth(Math.max(Math.abs(x0), Math.abs(x1))) - .45);
        const y0 = sgn < 0 ? -yB : yA, y1 = sgn < 0 ? -yA : yB, r = rnd();
        boxk(x0 + .06, x1 - .06, y0, y1, top2 - .03, top2, r < .5 ? M.ceilWarm : r < .7 ? M.ceilDim : M.plaster);
        if (x0 === x0r && x0 !== 0 && !(detail && ((sgn < 0 && x0 > 0) || (sgn > 0 && x1 <= 0)))) boxk(x0 - .06, x0 + .06, y0, y1, z, top2, M.plaster);
      }
      for (let k = 0; k < 7; k++) { const x = -18 + rnd() * 36, y = (rnd() < .5 ? -1 : 1) * (4 + rnd() * 6.5); if (!inCut(x, y) && rnd() < .75) box(x - .3, x + .3, y - .3, y + .3, top2 - .04, top2, M.light); }
      // corridor walls and the two cores (stairs + lifts) from the plan
      boxc(Math.max(-A + 1, XL + .1), A - 1, -3.12, -3, z, top2, M.plaster); boxc(Math.max(-A + 1, XL + .1), A - 1, 3, 3.12, z, top2, M.plaster);
      for (const cx of [-6, 6]) { boxc(cx - 3, cx + 3, -1, -.75, z, top2, M.concrete); boxc(cx - 3, cx + 3, .75, 1, z, top2, M.concrete); }
      box(-3, 3, -.75, .75, z, top2, M.concrete);
      if (i === 9) box(2.7, 4.3, -2.6, -1.2, z + .1, z + 2.4, M.steel);        // a lift cabin, parked
      if (!S.lid && !(LOW.on && i % 2)) { living(z + .095, i); northRooms(z + .095, i); if (!LOW.on) mirror(() => northRooms(z + .095, i + 1)); }
      if (S.lid && !LOW.on) mirror(() => living(z + .095, i + 2));
      if (!S.lid && !(LOW.on && i % 2)) systemsFloor(z);
      // on the stepped floors drop whatever ends up past the glass wall
      if (XL > -A) for (let k = FLOWS.length - 1; k >= fBefore; k--) if (FLOWS[k].pts.some((q) => q[0] < XL + .3)) FLOWS.splice(k, 1);
      if (XL > -A) for (let k = root.children.length - 1; k >= before; k--) {
        if (minX(root.children[k]) < XL + .05) root.children.splice(k, 1);
      }
    }
    room(); S.on = CUT0;
    const zr = top, xr = xMin(nf - 1, nf);
    slab(clipXL(rr(A - .2, B - .2, R - .2, 1.3), xr), zr, .25, M.gravel);
    roofPlant(zr, detail);
    for (const [x, y] of [[A - 1.2, -B + 2.6], [A - 1.2, B - 2.6], [xr + .5, -halfDepth(xr) + 1], [xr + .5, halfDepth(xr) - 1]]) {
      if (inCut(x, y)) continue;
      const m = new THREE.Mesh(new THREE.SphereGeometry(.22, 12, 8), M.aviation); m.position.copy(u(x, y, zr + .6)); root.add(m);
    }
  }
}
function roofPlant(z, detail) {
  // on what is left of the roof at the east end: VRF outdoor units, the air handling unit with the recuperator
  for (let r = 0; r < 2; r++) {
    const y0 = 5.7 + r * 1.75;
    box(13.1, 19, y0 - .08, y0 + 1.5, z + .25, z + .5, M.steel);
    box(13.2, 18.9, y0, y0 + 1.42, z + .5, z + 1.75, M.unit);
    for (let k = 0; k < 4; k++) {
      const fx = 13.92 + k * 1.42, fy = y0 + .71;
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(.6, .6, .1, 40, 1, true), M.galv); ring.position.copy(u(fx, fy, z + 1.8)); root.add(ring);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(.56, .56, .02, 40), M.black); hub.position.copy(u(fx, fy, z + 1.7)); root.add(hub);
      if (detail) { fan([fx, fy, z + 1.78], .54, "z"); flowX("plume", [fx, fy, z + 1.9], [fx + .3, fy + .2, z + 5.5]); }
    }
  }
  if (!detail) return;
  // two air handling units, each with a rotary recuperator turning in a window on its south side:
  // exhaust air gives its heat to the wheel, fresh air takes it back
  for (const [y0, y1] of [[2.6, 5.2], [-5.4, -2.8]]) {
    const ym = (y0 + y1) / 2;
    box(13.1, 19.2, y0, y1, z + .25, z + .45, M.steel);
    box(13.2, 19.1, y0 + .1, y1 - .1, z + .45, z + 2.6, M.unit);
    for (const x of [13.5, 18.2]) box(x, x + .7, y0 + .07, y0 + .1, z + .7, z + 2.35, M.galv);
    box(12.2, 13.2, ym - .6, ym + .6, z + 1.5, z + 2.4, M.galv);                       // fresh air intake on the west end
    for (let k = 0; k < 4; k++) box(12.17, 12.2, ym - .5, ym + .5, z + 1.6 + k * .2, z + 1.66 + k * .2, M.black);
    fanRing([18.1, ym, z + 2.75], .5, "z", .3); fan([18.1, ym, z + 2.78], .46, "z", 6); flowX("plume", [18.1, ym, z + 2.9], [18.5, ym + .3, z + 6.5]);
    const w = [15.9, y0 + .02, z + 1.52];
    fanRing(w, 1.0, "y", .12); fan([w[0], y0 - .05, w[2]], .95, "y", 16, "255,236,214"); halo([w[0], y0 - .1, w[2]], 1.0);
    // fresh air: in at the intake, through the lower half of the wheel, out to the shaft as supply
    flowX("freshR", [8.6, ym - .2, z + 1.95], [12.2, ym, z + 1.95], [15.9, y0 + .05, z + 1.1]);
    flowX("supR", [15.9, y0 + .05, z + 1.1], [17.2, y0 + .05, z + .9], [17.2, ym, z + .9]);
    // exhaust from the flats: through the upper half of the wheel, out at the fan on top
    flowX("exhR", [13.8, ym, z + 2.25], [15.9, y0 + .05, z + 1.95], [17.6, y0 + .05, z + 2.2], [18.1, ym, z + 2.6]);
  }
}
function risers(top) {
  const z0 = BZ + .1, z1 = top + .2;
  flowX("heat", [.75, -2.4, BZ + 2.6], [.75, -2.4, z1]); flowX("ret", [1.05, -2.4, z1], [1.05, -2.4, BZ + 2.3]);
  // the roof plant (east end) feeds the shaft along the top floor that reaches it
  const zt = Z0 + 24 * FH, zr = Z0 + 20 * FH + 2.4;
  flowX("ref", [14.2, 7.2, zt + .9], [14.2, 7.2, zr], [1.4, 7.2, zr], [1.4, -2.35, zr], [1.4, -2.35, Z0 + .5]);
  flowX("sup", [14.4, 3.2, zt + 1.4], [14.4, 3.2, zr - .4], [1, 3.2, zr - .4], [1, -2.75, zr - .4], [1, -2.75, Z0 + .5]);
  flowX("exh", [.45, -2.1, Z0 + .5], [.45, -2.1, zr - .8], [.45, 1.8, zr - .8], [18.3, 1.8, zr - .8], [18.3, 1.8, zt + 2.6]);
  flowX("sup", [17.2, -4.1, zt + .9], [17.2, -4.1, zr - .2], [1.2, -4.1, zr - .2], [1.2, -2.75, zr - .2]);
  flowX("exh", [.3, -2.4, zr - 1], [.3, -4.4, zr - 1], [13.8, -4.4, zr - 1], [13.8, -4.4, zt + 2.2]);
  cyl([.75, -2.4, z0], [.75, -2.4, z1], .07, M.red); cyl([1.05, -2.4, z0], [1.05, -2.4, z1], .07, M.blue);
  cyl([1.4, -2.35, Z0], [1.4, -2.35, z1], .045, M.refLiq); cyl([1.6, -2.35, Z0], [1.6, -2.35, z1], .035, M.refGas);
  cyl([2.05, -2.3, z0], [2.05, -2.3, z1], .1, M.gravel);
  box(.4, 1.6, -2.95, -1.75, Z0, top + .3, M.galv);
}

// ---------- the podium ----------
function podium() {
  for (const z of [-.3, SH - .3]) slab(POLY, z, .3, M.slab);
  slab(POLY, SH, .02, M.paving); slab(POLY, 0, .02, M.paving);
  slab(POLY, Z0 - .4, .4, M.slab);
  slab(grow(POLY, .6), Z0 - .5, .5, M.band);                                  // the white edge of the roof
  // facade bays all round
  for (let s = 0; s < POLY.length; s++) {
    const p = POLY[s], n = POLY[(s + 1) % POLY.length], L = Math.hypot(n[0] - p[0], n[1] - p[1]), k = Math.round(L / 3.2);
    for (let j = 0; j < k; j++) {
      const a = [p[0] + (n[0] - p[0]) * j / k, p[1] + (n[1] - p[1]) * j / k], b = [p[0] + (n[0] - p[0]) * (j + 1) / k, p[1] + (n[1] - p[1]) * (j + 1) / k];
      if (inCut((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)) continue;
      const d = norm([b[1] - a[1], a[0] - b[0]]), ia = [a[0] - d[0] * 6, a[1] - d[1] * 6], ib = [b[0] - d[0] * 6, b[1] - d[1] * 6];
      quad(a, b, .02, SH - 1.1, M.shopGlass); quad(a, b, SH - 1.1, SH + .4, M.silver);
      quad(a, b, SH + .4, Z0 - 1.3, M.shopGlass); quad(a, b, Z0 - 1.3, Z0 - .5, M.silver);
      if (!inCut(a[0], a[1])) box(a[0] - .06, a[0] + .06, a[1] - .06, a[1] + .06, 0, Z0 - .5, M.silver);
      if (!inCut((ia[0] + ib[0]) / 2, (ia[1] + ib[1]) / 2)) { quad(ia, ib, .3, SH - 1.3, j % 5 === 3 ? M.shopDim : M.shopWall); quad(ia, ib, SH + .5, Z0 - 1.5, j % 4 === 1 ? M.shopWall : M.shopDim); }
      const o = [a[0] + d[0] * .03, a[1] + d[1] * .03], ob = [b[0] + d[0] * .03, b[1] + d[1] * .03];
      quad(o, ob, Z0 - .62, Z0 - .52, M.led); quad(o, ob, SH + .3, SH + .4, M.led);
    }
  }
  room(z => z < SH ? [0, SH] : [SH, SH], .15, 8);
  // inside: columns on an 8 m grid, ceiling lights, main ducts, shop fittings near the cut
  for (let x = -20; x < 132; x += 8) for (let y = -10; y < 156; y += 8) if (inPoly(x, y) && !onTower(x, y, -1)) for (const z of [0, SH]) boxk(x - .35, x + .35, y - .35, y + .35, z, z + SH - .3, M.concrete);
  for (const z of [0, SH]) {
    for (let x = -21; x < 133; x += 5) for (let y = -12; y < 158; y += 6) if (inPoly(x, y) && !inCut(x, y)) box(x - 1, x + 1, y - .07, y + .07, z + SH - .34, z + SH - .31, M.lightCool);
    box(2, 40, -9.6, -8.6, z + SH - 1.3, z + SH - .6, M.ductSup); box(-22, -1, 8.4, 9.4, z + SH - 1.3, z + SH - .6, M.ductExh);
    flow("sup", [2, -9.1, z + SH - .95], [40, -9.1, z + SH - .95]); flow("exh", [-22, 8.9, z + SH - .95], [-1, 8.9, z + SH - .95]);
    box(-24, -1, 4.2, 5, z + SH - 1.3, z + SH - .7, M.ductSup); box(1, 1.8, -16, -1, z + SH - 1.3, z + SH - .7, M.ductSup);
    flowX("sup", [1.4, -1, z + SH - 1], [1.4, -16, z + SH - 1]); flowX("sup", [-1, 4.6, z + SH - 1], [-24, 4.6, z + SH - 1]);
    for (const x of [-21, -16, -11, -6]) { box(x - .3, x + .3, 4.3, 4.9, z + SH - 1.36, z + SH - 1.3, M.white); flowX("air", [x, 4.6, z + SH - 1.35], [x - .6, 4.2, z + SH - 3]); flowX("air", [x, 4.6, z + SH - 1.35], [x + .6, 4.2, z + SH - 3]); }
    for (const y of [-14, -10, -6, -2.5]) { box(1.1, 1.7, y - .3, y + .3, z + SH - 1.36, z + SH - 1.3, M.white); flowX("air", [1.4, y, z + SH - 1.35], [1.9, y - .6, z + SH - 3]); flowX("air", [1.4, y, z + SH - 1.35], [1.9, y + .6, z + SH - 3]); }
    for (let x = 6; x < 40; x += 5) box(x - .3, x + .3, -9.8, -8.4, z + SH - 1.35, z + SH - 1.3, M.white);
    if (!z) for (const x0 of [7, 30]) {
      box(x0, x0 + 3, -17.7, -17.35, 2.75, 3.05, M.white); box(x0 + .05, x0 + 2.95, -17.72, -17.68, 2.78, 2.86, M.dark);
      for (let x = x0 + .25; x < x0 + 3; x += .5) flowX("curtain", [x, -17.55, 2.72], [x, -17.35, 1.4], [x, -16.9, .2]);
    }
    cyl([1.4, -5.9, z + SH - .45], [32, -5.9, z + SH - .45], .04, M.refLiq); cyl([1.4, -6.05, z + SH - .45], [32, -6.05, z + SH - .45], .05, M.refGas);
    flowX("ref", [1.4, -2.4, z + SH - .45], [1.4, -5.95, z + SH - .45], [32, -5.95, z + SH - .45]);
    for (const [x, y] of [[-21, 12], [-14, 12], [-7, 12]]) {
      box(x - .45, x + .45, y - .45, y + .45, z + SH - .34, z + SH - .3, M.white); box(x - .3, x + .3, y - .3, y + .3, z + SH - .345, z + SH - .34, M.diff);
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1]]) flowX("cold", [x + dx * .5, y + dy * .5, z + SH - .36], [x + dx * 1.8, y + dy * 1.8, z + SH - 1.6]);
    }
    cyl([-1.4, 3.4, z + SH - .45], [-1.4, 12.6, z + SH - .45], .04, M.refLiq); cyl([-1.4, 12.6, z + SH - .45], [-21, 12.6, z + SH - .45], .04, M.refLiq);
    flowX("ref", [-1.4, 2.4, z + SH - .45], [-1.4, 12.6, z + SH - .45], [-21, 12.6, z + SH - .45]);
    for (const x of [-19, -12.5, -6]) { box(x - .4, x + .4, 8.5, 9.3, z + SH - 1.36, z + SH - 1.3, M.black); flowX("exhUp", [x, 8, z + SH - 2.8], [x, 8.9, z + SH - 1.4]); }
    for (const [x, y] of [[8, -5], [16, -5], [24, -5], [32, -5]]) {
      box(x - .45, x + .45, y - .45, y + .45, z + SH - .34, z + SH - .3, M.white); box(x - .3, x + .3, y - .3, y + .3, z + SH - .345, z + SH - .34, M.diff);
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) flow("cold", [x + dx * .5, y + dy * .5, z + SH - .36], [x + dx * 1.8, y + dy * 1.8, z + SH - 1.6]);
    }
    for (let x = 3; x < 38; x += 3.2) box(x, x + .6, -13, -10.4, z, z + 1.8, z ? M.dark : M.white);
    for (let y = 2; y < 30; y += 3.2) boxk(-22, -18.5, y, y + .6, z, z + 1.8, M.oak);
    boxk(-14, -4, 4.5, 5.5, z, z + 1, M.white); boxk(-14.05, -3.95, 4.45, 5.55, z + 1, z + 1.04, M.marble);
  }
  // shops behind the south front: a café, counters, display tables, pendant lights; offices above
  const fy = -17.6;
  for (let x = 34; x < 43; x += 2.6) for (const y of [fy + 1.4, fy + 3.4]) {
    cyl([x, y, 0], [x, y, .74], .04, M.dark, 8); cyl([x, y, .72], [x, y, .76], .42, M.white, 24); chair(x - .65, y, 0, "x+"); chair(x + .65, y, 0, "x-");
  }
  box(36, 42, fy + 5.2, fy + 5.9, 0, 1.05, M.oak); box(35.9, 42.1, fy + 5.15, fy + 5.95, 1.05, 1.1, M.marble);
  for (const x of [12, 15, 21, 24]) { box(x - .9, x + .9, fy + 1.6, fy + 2.6, 0, .8, M.white); for (let k = 0; k < 5; k++) box(x - .75 + k * .32, x - .55 + k * .32, fy + 1.9, fy + 2.3, .8, .95 + (k % 3) * .08, M.books[k % M.books.length]); }
  for (const x of [3.5, 27]) { box(x, x + 3, fy + 4.4, fy + 5, 0, .95, M.dark); box(x, x + 3, fy + 4.35, fy + 5.05, .95, 1, M.marble); }
  for (let x = 3; x < 43; x += 2.4) if (!(x > 6.5 && x < 10.5) && !(x > 29.5 && x < 33.5)) pendant(x, fy + 2.4, SH - 1.1, SH - .32);
  for (const x of [6, 28.8, 42.4]) plant(x, fy + .6, 0, 1.4);
  for (let x = 3; x < 28; x += 3.4) {
    const zz = SH; box(x, x + 1.6, fy + 1.2, fy + 2, zz, zz + .74, M.white);
    box(x + .5, x + 1.1, fy + 1.85, fy + 1.9, zz + .78, zz + 1.15, M.dark); box(x + .52, x + 1.08, fy + 1.84, fy + 1.85, zz + .8, zz + 1.13, M.screenOn);
    chair(x + .8, fy + 2.6, zz, "y-");
  }
  for (let x = 30; x < 43; x += 3) { box(x, x + 1.8, fy + 1.4, fy + 2.4, SH, SH + .45, M.dark); plant(x + .9, fy + 3.2, SH, 1); }
  // entrances: a canopy with a light strip under it, and signs over the shops
  for (const x0 of [7, 30]) { box(x0 - .6, x0 + 3.6, -19.6, -18, SH - 1.6, SH - 1.45, M.silver); box(x0 - .4, x0 + 3.4, -19.4, -18.2, SH - 1.62, SH - 1.6, M.led); }
  [[2, 6], [12, 16], [19, 25], [36, 41]].forEach(([a, b], k) => box(a, b, -18.12, -18.06, SH - .95, SH - .55, M.sign[k % M.sign.length]));
  [[8, 12], [17, 22], [25, 29]].forEach(([a, b], k) => box(-30.52, -30.46, a, b, SH - .95, SH - .55, M.sign[(k + 1) % M.sign.length]));
  // at the cut: tables and chairs, plants, lamps in the shops on both floors
  for (const zz of [0, SH]) {
    for (const [x, y] of [[4, -6], [8, -6], [4, -15.5], [-6, 6.5], [-10, 6.5], [-16, 7]]) {
      box(x - .6, x + .6, y - .4, y + .4, zz + .72, zz + .76, M.oak); cyl([x, y, zz], [x, y, zz + .72], .04, M.dark, 8);
      chair(x - .9, y, zz, "x+"); chair(x + .9, y, zz, "x-"); pendant(x, y, zz + SH - 1.2, zz + SH - .32);
    }
    for (const [x, y] of [[2, -2], [2, -16.8], [-2, 4.4], [-20, 4.4]]) plant(x, y, zz, 1.3);
  }
  room();
  // the garden on the roof: paving, lawns, trees, paths, a sports court
  slab(POLY, Z0, .05, M.paving);
  slab(grow(POLY, -3), Z0 + .02, .055, M.grass);                                  // lawn over the whole roof, a paved edge
  const path = (x0, x1, y0, y1) => boxc(x0, x1, y0, y1, Z0 + .075, Z0 + .09, M.paving);
  path(-27, 41, 15, 17.5); path(26, 28.5, -15, 29); path(-27, -24.5, -15, 29);
  for (const [x, y, w, d] of [[-20, 22, 7, 2.2], [-6, 24, 9, 2.2], [12, 22, 6, 2.2], [33, 8, 2.2, 8], [33, -8, 2.2, 7], [36, 24, 6, 2.2]]) {
    boxk(x - w / 2, x + w / 2, y - d / 2, y + d / 2, Z0 + .05, Z0 + .55, M.render);       // planter
    boxk(x - w / 2 + .15, x + w / 2 - .15, y - d / 2 + .15, y + d / 2 - .15, Z0 + .55, Z0 + .75, M.grass);
  }
  for (const [x, y] of [[-14, 20], [4, 20], [31, 2], [31, -12]]) boxk(x - 1, x + 1, y - .25, y + .25, Z0 + .05, Z0 + .48, M.deck);
  roofGarden();
}
// ---------- the garden on the podium roof: terraces, a pool, a pergola, trees in planters, lights along the walks ----------
function roofGarden() {
  const z = Z0 + .075;
  const bollard = (x, y) => { if (inCut(x, y)) return; cyl([x, y, z], [x, y, z + .75], .07, M.dark, 10); cyl([x, y, z + .62], [x, y, z + .72], .075, M.bollard, 10); };
  const planterTree = (x, y, h = 4.5) => { if (inCut(x, y)) return; cyl([x, y, z], [x, y, z + .6], .95, M.render, 28); cyl([x, y, z + .55], [x, y, z + .62], .85, M.soil2, 28); tree(x, y, z + .6, h); box(x - .1, x + .1, y - .75, y - .6, z + .6, z + .66, M.bollard); };
  const shrubs = (x0, x1, y0, y1, zz) => { for (let x = x0 + .4; x < x1; x += .8) for (let y = y0 + .4; y < y1; y += .8) if (!inCut(x, y)) { const sh = new THREE.Mesh(ico(.42 + rnd() * .15, 1), M.leaf[Math.floor(rnd() * 4)]); sh.position.copy(u(x, y, zz + .2)); root.add(sh); } };
  const lounger = (x, y) => { box(x - .35, x + .35, y - .95, y + .55, z + .28, z + .38, M.white); box(x - .35, x + .35, y + .55, y + 1, z + .38, z + .85, M.white); for (const dy of [-.85, .85]) box(x - .3, x + .3, y + dy - .04, y + dy + .04, z, z + .28, M.steel); };
  const umbrella = (x, y) => { cyl([x, y, z], [x, y, z + 2.4], .03, M.steel, 8); cyl([x, y, z + 2.25], [x, y, z + 2.4], 1.4, M.canvas, 8); };
  const bench = (x0, x1, y0, y1) => { box(x0, x1, y0, y1, z + .4, z + .46, M.oak); box(x0 + .1, x0 + .2, y0, y1, z, z + .4, M.steel); box(x1 - .2, x1 - .1, y0, y1, z, z + .4, M.steel); };
  // glass balustrade with a steel rail round the edge
  for (let s = 0; s < POLY.length; s++) {
    const a = POLY[s], b = POLY[(s + 1) % POLY.length], d = norm([b[1] - a[1], a[0] - b[0]]), o = [a[0] - d[0] * .25, a[1] - d[1] * .25], ob = [b[0] - d[0] * .25, b[1] - d[1] * .25];
    for (const pp of [[o, ob]]) { const L = Math.hypot(pp[1][0] - pp[0][0], pp[1][1] - pp[0][1]), n = Math.ceil(L / 1.5);
      for (let j = 0; j < n; j++) { const p0 = [o[0] + (ob[0] - o[0]) * j / n, o[1] + (ob[1] - o[1]) * j / n], p1 = [o[0] + (ob[0] - o[0]) * (j + 1) / n, o[1] + (ob[1] - o[1]) * (j + 1) / n];
        if (inCut((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2)) continue;
        quad(p0, p1, z, z + 1.05, M.glass); box(Math.min(p0[0], p1[0]) - .03, Math.max(p0[0], p1[0]) + .03, Math.min(p0[1], p1[1]) - .03, Math.max(p0[1], p1[1]) + .03, z + 1.05, z + 1.1, M.steel); } }
  }
  // south terrace: a deck with loungers and umbrellas, trees in round planters, lights along the edge walk
  box(2, 18, -16.9, -12.4, Z0 + .02, z + .06, M.deck);
  for (const x of [3.4, 5, 9.4, 11, 15.4]) lounger(x, -14.9);
  for (const x of [7.2, 13.2]) umbrella(x, -14.6);
  for (const x of [21.5, 30.5, 39.5]) planterTree(x, -15.4, 4.5 + rnd());
  for (const x of [24, 34]) bench(x, x + 2, -16.6, -16.1);
  for (let x = 1; x < 44; x += 3.6) bollard(x, -17.3);
  // east: a lit pool, a pergola over an outdoor lounge, string lights under its beams
  box(34.2, 42.8, -10.8, -3.6, Z0 + .02, z + .4, M.render); box(34.6, 42.4, -10.4, -4, z + .3, z + .34, M.water);
  box(34.2, 42.8, -3.6, -2.4, Z0 + .02, z + .06, M.deck);
  for (const x of [35.5, 37.5, 39.5, 41.5]) lounger(x, -1.4);
  box(34, 43, 1, 8, Z0 + .02, z + .06, M.deck);
  for (const x of [34.3, 38.5, 42.7]) for (const y of [1.3, 7.7]) box(x - .1, x + .1, y - .1, y + .1, z, z + 2.8, M.dark);
  for (const y of [1.3, 7.7]) box(34.1, 42.9, y - .08, y + .08, z + 2.7, z + 2.9, M.dark);
  for (let x = 34.6; x < 42.6; x += .55) box(x - .04, x + .04, 1.3, 7.7, z + 2.82, z + 2.9, M.dark);
  for (const y of [2.6, 4.5, 6.4]) for (let x = 34.6; x < 42.6; x += .7) box(x - .04, x + .04, y - .04, y + .04, z + 2.45 + .12 * Math.sin(x * 1.3), z + 2.53 + .12 * Math.sin(x * 1.3), M.bollard);
  liftBy(z, () => { sofa(35.3, 2, 3, .9, M.sofa); sofa(39.5, 2, 3, .9, M.sofa2); });
  box(36.3, 41.6, 4.1, 5.4, z, z + .4, M.oak); plant(42.2, 7.2, z, 1.2); plant(34.8, 7.2, z, 1.2);
  for (const y of [-12, 12, 20, 28]) planterTree(23.5, y, 4.2 + rnd());
  for (let y = -12; y < 30; y += 4) { bollard(25.7, y); bollard(28.8, y); }
  // west: a walk with benches and lights, trees in planters, a lounge deck by the rail
  for (const y of [7, 14, 27]) planterTree(-22.4, y, 4.2 + rnd());
  for (const y of [10, 17.5, 24.5]) bench(-24, -23.4, y - 1, y + 1);
  for (let y = 4.5; y < 30; y += 3.6) { bollard(-27.4, y); bollard(-24.1, y); }
  box(-29.6, -27.8, 4, 12, Z0 + .02, z + .06, M.deck); for (const y of [5.5, 8, 10.5]) lounger(-28.7, y);
  // green in the old planters
  shrubs(31.9, 34.1, 4, 12, Z0 + .55); shrubs(31.9, 34.1, -11.5, -4.5, Z0 + .55); shrubs(-23.5, -16.5, 20.9, 23.1, Z0 + .55); shrubs(32.9, 39.1, 22.9, 25.1, Z0 + .55);
}

// ---------- the car park ----------
function carPark() {
  room(z => z < L1 - .3 ? [BZ, 3.3] : [L1, 3.3], .8, 4.5);
  const W = grow(POLY, .4);
  slab(W, BZ - .4, .4, M.slab);
  slab(POLY, L1 - .3, .3, M.slab);
  slab(POLY, BZ, .01, M.epoxy); slab(POLY, L1, .01, M.epoxy);
  room(z => z < L1 - .3 ? [BZ, 3.3] : [L1, 3.3], .8, 4.5);
  // green drive aisles, a painted dado on the walls
  for (const z of [L1, BZ]) {
    boxc(0, 40, -8.3, -5.6, z + .01, z + .016, M.aisle);
    boxc(-30, 44, -18, -17.85, z, z + 1.2, M.dado); boxc(-30, -29.85, -18, 32, z, z + 1.2, M.dado);
    boxc(-30, 44, -17.86, -17.8, z + 1.2, z + 1.3, M.yellow); boxc(-29.86, -29.8, -18, 32, z + 1.2, z + 1.3, M.yellow);
  }
  boxc(-17.6, -13, 3.3, 30, L1 + .01, L1 + .016, M.aisle);
  // retaining walls on every edge
  for (let s = 0; s < POLY.length; s++) {
    const a = POLY[s], b = POLY[(s + 1) % POLY.length], c = W[(s + 1) % POLY.length], d = W[s];
    slab([a, d, c, b].reverse(), BZ - .4, -BZ - .3, M.slab);
  }
  for (let x = -20; x < 132; x += 8) for (let y = -10; y < 156; y += 8) if (inPoly(x, y)) for (const z of [BZ, L1]) boxk(x - .35, x + .35, y - .35, y + .35, z, z + 3, M.concrete);
  // bays, cars, jet fans on both levels where the cut opens them (x 0..40, y -13..0), and on level -1 west of the tower
  let c = 0;
  for (const z of [L1, BZ]) {
    for (let x = 1; x < 40; x += 2.6) { box(x, x + .1, -13.4, -8.6, z + .01, z + .02, M.paint); box(x, x + .1, -5.2, -.4, z + .01, z + .02, M.paint); }
    for (let x = 1.25; x < 38; x += 2.6) for (const [y0] of [[-13.2], [-5]]) {
      if (rnd() < .28) continue;
      uncut(() => car(x + 1.2, y0 + 2.25, z, 'y', c % 3 ? 1 : -1, M.car[c++ % M.car.length]));
    }
    for (const x of [6, 16, 26, 36]) {
      cyl([x - .7, -7, z + 2.6], [x + .7, -7, z + 2.6], .32, M.galv, 24);
      fan([x - .72, -7, z + 2.6], .28, "x", 6);
      if (x < 10) for (const dy of [-.25, 0, .25]) flowX("jet", [x + .8, -7 + dy, z + 2.6], [x + 4, -7 + dy * 2, z + 2.3], [x + 7.5, -7 + dy * 3, z + 1.6]);
    }
    // safety stripes on the columns, wheel stops, arrows, EV chargers, exit signs, fire cabinets
    for (const cx of [4, 12, 20, 28, 36]) for (const cy of [-10, -2]) {
      box(cx - .39, cx + .39, cy - .39, cy + .39, z + .06, z + .86, M.black); for (const h of [.34, .6]) box(cx - .392, cx + .392, cy - .392, cy + .392, z + h, z + h + .06, M.yellow);
      box(cx - .39, cx + .39, cy - .39, cy + .39, z + 2.2, z + 2.4, M.paint);
    }
    for (let x = 1.25; x < 38; x += 2.6) { box(x + .5, x + 1.9, -12.95, -12.8, z, z + .1, M.black); box(x + .5, x + 1.9, -.85, -.7, z, z + .1, M.black); }
    for (const x of [9, 23, 33]) { box(x - 1.2, x + .4, -7.08, -6.92, z + .01, z + .022, M.paint); for (let k = 0; k < 4; k++) box(x + .4 + k * .14, x + .54 + k * .14, -7.4 + k * .1, -6.6 - k * .1, z + .01, z + .022, M.paint); }
    for (const cx of [4, 12, 20]) { box(cx - .25, cx + .25, -9.62, -9.45, z + .9, z + 1.6, M.white); box(cx - .18, cx + .18, -9.46, -9.44, z + 1.35, z + 1.45, M.ev); cyl([cx + .2, -9.5, z + 1.2], [cx + .9, -9.2, z + .5], .02, M.black, 6); }
    for (const x of [3, 18, 33]) { box(x - .4, x + .4, -7.05, -6.95, z + 2.55, z + 2.8, M.white); box(x - .35, x + .35, -7.08, -7.05, z + 2.58, z + 2.77, M.exit); }
    for (const cx of [8, 24]) box(cx - .35, cx + .35, -2.45, -2.4, z + 1, z + 1.8, M.fire);
    // exhaust over the rear row of cars: CO and fumes drawn up through grilles, to the shaft and the roof
    box(1.2, 40, -11.4, -10.6, z + 2.3, z + 2.9, M.ductExh);
    flowX("exh", [9, -11, z + 2.6], [1.6, -11, z + 2.6], [1.6, -2.4, z + 2.6], [.45, -2.1, z + 2.6]);
    for (let x = 4; x < 40; x += 5) { box(x - .4, x + .4, -11.45, -10.55, z + 2.26, z + 2.3, M.black); if (x < 10) flowX("exhUp", [x, -10.2, z + 1.2], [x, -10.8, z + 2.25]); }
    // fresh air supply along the drive aisle
    box(1, 40, -3.4, -2.8, z + 2.35, z + 2.85, M.ductSup);
    flowX("sup", [1.2, -2.4, z + 2.6], [1.2, -3.1, z + 2.6], [9, -3.1, z + 2.6]);
    for (let x = 6; x < 40; x += 6) { box(x - .3, x + .3, -3.45, -2.75, z + 2.3, z + 2.35, M.diff); if (x < 10) flowX("air", [x, -3.1, z + 2.3], [x - .4, -3.5, z + 1.2]); flowX("air", [x, -3.1, z + 2.3], [x + .4, -3.5, z + 1.2]); }
    box(1, 40, -1.6, -.8, z + 2.2, z + 2.9, M.ductExh); flow("exh", [3, -1.2, z + 2.55], [40, -1.2, z + 2.55]);
  }
  for (const x of [-20, -13, -6]) {
    cyl([x - .7, 6, L1 + 2.6], [x + .7, 6, L1 + 2.6], .34, M.galv, 28);
    fan([x - .72, 6, L1 + 2.6], .3, "x", 6);
    flowX("jet", [x + .8, 6, L1 + 2.6], [x + 6, 5.4, L1 + 2.4]);
  }
  box(-24, -1, 3.6, 4.2, L1 + 2.3, L1 + 2.9, M.ductExh); flowX("exh", [-24, 3.9, L1 + 2.6], [-1, 3.9, L1 + 2.6], [.45, -2.1, L1 + 2.6], [.45, -2.1, Z0 + .5]);
  for (const x of [-21, -15, -9, -3]) flowX("exh", [x, 5, L1 + 1.6], [x, 4.1, L1 + 2.3]);
  // level -1 north, right behind the cut: a row of cars, bays, stops, striped columns, a charger and an exit sign
  for (let x = -16.4; x < -1; x += 2.6) {
    box(x, x + .1, 9, 13.8, L1 + .016, L1 + .026, M.paint); box(x + .5, x + 1.9, 13.4, 13.55, L1, L1 + .1, M.black);
    if (rnd() < .22) continue;
    uncut(() => car(x + 1.3, 11.35, L1, 'y', 1, M.car[c++ % M.car.length]));
  }
  for (const z of [L1, BZ]) for (const cx of [-20, -12, -4]) for (const cy of [6, 14, 22]) { box(cx - .39, cx + .39, cy - .39, cy + .39, z + .06, z + .86, M.black); for (const h of [.34, .6]) box(cx - .392, cx + .392, cy - .392, cy + .392, z + h, z + h + .06, M.yellow); }
  box(-12.25, -11.75, 5.45, 5.6, L1 + .9, L1 + 1.6, M.white); box(-12.18, -11.82, 5.42, 5.45, L1 + 1.35, L1 + 1.45, M.ev);
  box(-8.4, -7.6, 3.4, 3.5, L1 + 2.5, L1 + 2.75, M.white); box(-8.35, -7.65, 3.37, 3.4, L1 + 2.53, L1 + 2.72, M.exit);
  for (let y = 4; y < 30; y += 2.6) { box(-23, -18.2, y, y + .1, L1 + .01, L1 + .02, M.paint); if (rnd() > .3) uncut(() => car(-20.35, y + 1.25, L1, 'x', 1, M.car[c++ % M.car.length])); }
  for (const z of [L1, BZ]) {
    for (let x = 2; x < 40; x += 4.5) for (const y of [-11, -3]) box(x - 1.2, x + 1.2, y - .1, y + .1, z + 2.94, z + 3, M.parkLight);
    for (let x = -22; x < 0; x += 4.5) for (const y of [6, 12, 18]) box(x - 1.2, x + 1.2, y - .1, y + .1, z + 2.94, z + 3, M.parkLight);
  }
  room([BZ, 6]);
  // ground-source heat: U-loops drilled under the car park, seen on both faces of the cut, brine to the heat pumps
  const gz0 = BZ - .5, gz1 = PZ + .4;
  const loopU = (x, y, dx, dy) => {
    cyl([x, y, gz0], [x, y, gz1], .05, M.pex, 10); cyl([x + dx, y + dy, gz0], [x + dx, y + dy, gz1], .05, M.pex, 10);
    cyl([x, y, gz1], [x + dx, y + dy, gz1], .05, M.pex, 10);
    flowX("geo", [x, y, gz0], [x, y, gz1], [x + dx, y + dy, gz1], [x + dx, y + dy, gz0]);
  };
  for (let y = -16.5; y < 2; y += 2.6) loopU(.04, y, 0, .7);
  for (let x = -28; x < -1; x += 2.6) loopU(x, CY + .04, .7, 0);
  cyl([.5, -16.5, gz0 + .1], [.5, 2.5, gz0 + .1], .07, M.pex); cyl([-28, CY + .5, gz0 + .1], [.5, CY + .5, gz0 + .1], .07, M.pex);
  flowX("geo", [.5, -16, gz0 + .1], [.5, CY + .5, gz0 + .1], [-1, CY + .5, gz0 + .1], [-1, 10.2, gz0 + .1], [-1, 10.2, BZ + .4], [-8.5, 11.3, BZ + .4], [-21, 11.3, BZ + .4]);
  flowX("geo", [-28, CY + .5, gz0 + .1], [-1.5, CY + .5, gz0 + .1]);
  for (const x of [-20.7, -17.3, -13.9, -10.5]) flowX("geo", [x + 1.3, 11.3, BZ + .4], [x + 1.3, 11.05, BZ + .9]);
  // plant room on level -2 behind the y = 0 cut (x -23..0, y 0..14): heat pumps, buffer tanks, headers, pumps, control panel
  const z = BZ;
  for (let k = 0; k < 4; k++) {
    const x = -22 + k * 3.4;
    box(x, x + 2.6, 9.5, 11, z, z + 1.9, M.unit, .04); box(x + .2, x + .9, 9.47, 9.5, z + 1.2, z + 1.7, M.dark);
    box(x + 1.2, x + 2.4, 9.48, 9.5, z + .2, z + 1.6, M.white); box(x + .2, x + .9, 9.45, 9.47, z + 1.3, z + 1.6, M.hpOn);
  }
  for (const x of [-7.5, -5]) {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(.75, .75, 2.2, 40), M.tank); t.position.copy(u(x, 10.2, z + 1.2)); root.add(t);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(.75, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), M.tank); cap.position.copy(u(x, 10.2, z + 2.3)); root.add(cap);
  }
  // mains in foil lagging with colour bands and joints every metre, branches in black rubber
  for (const [y, zz, m] of [[8, z + 2.6, M.red], [7.6, z + 2.3, M.blue]]) {
    cyl([-23, y, zz], [-1, y, zz], .125, M.foil, 20); for (let x = -22.4; x < -1.2; x += 1.2) cyl([x, y, zz], [x + .03, y, zz], .131, M.steel, 20); for (let x = -21.8; x < -1.2; x += 2.4) cyl([x, y, zz], [x + .16, y, zz], .13, m, 20);
    for (const x of [-20.7, -17.3, -13.9, -10.5, -7.5, -5]) cyl([x, y, zz], [x, 9.4, zz], .065, M.lag, 12);
  }
  flowX("heat", [-21, 8, z + 2.6], [.75, 8, z + 2.6], [.75, -2.4, z + 2.6]); flowX("ret", [1.05, -2.4, z + 2.3], [1.05, 7.6, z + 2.3], [-21, 7.6, z + 2.3]);
  for (const x of [-20.7, -17.3, -13.9, -10.5]) { flowX("heat", [x, 9.45, z + 1.9], [x, 9.45, z + 2.6], [x, 8, z + 2.6]); flowX("ret", [x + .5, 7.6, z + 2.3], [x + .5, 9.45, z + 2.3], [x + .5, 9.45, z + 1.4]); }
  cyl([-1, 8, z + 2.6], [.75, 8, z + 2.6], .125, M.foil, 16); cyl([.75, 8, z + 2.6], [.75, -2.4, z + 2.6], .125, M.foil, 16);
  cyl([-1, 7.6, z + 2.3], [1.05, 7.6, z + 2.3], .125, M.foil, 16); cyl([1.05, 7.6, z + 2.3], [1.05, -2.4, z + 2.3], .125, M.foil, 16);
  for (const x of [-18, -15, -8.8]) {
    cyl([x, 8, z + 2.6], [x, 8, z + .9], .065, M.lag, 12); cyl([x, 8, z + 1.5], [x, 8, z + 1.6], .07, M.red, 12); cyl([x, 8, z + .86], [x, 8, z + .92], .12, M.steel, 16); cyl([x, 7.78, z + .7], [x, 8.24, z + .7], .2, M.machine, 24); cyl([x, 8.24, z + .7], [x, 8.5, z + .7], .15, M.dark, 20); box(x - .16, x + .16, 7.8, 8.44, z, z + .5, M.concrete);
    fanRing([x, 7.72, z + .7], .2, "y", .1); fan([x, 7.66, z + .7], .18, "y", 6, "150,190,255");
    flowX("heat", [x, 8, z + 2.6], [x, 8, z + .95]);
  }
  for (const x of [-7.5, -5]) { flowX("heat", [x, 9.4, z + 2.6], [x, 9.4, z + 2.2]); flowX("ret", [x + .4, 9.4, z + .4], [x + .4, 8.6, z + .4], [x + .4, 7.6, z + 2.3]); }
  for (const x of [-3.4, -2.4]) { const v = new THREE.Mesh(new THREE.CylinderGeometry(.3, .3, .8, 28), M.vessel); v.position.copy(u(x, 12.5, z + .4)); root.add(v); }
  box(-3, -1.2, 13, 14.2, z, z + 2, M.white);
  // the camera comes in here, so the machines are drawn close up: feet, door seams, handles, grilles, screens, valves, gauges
  for (let k = 0; k < 4; k++) {
    const x = -22 + k * 3.4, f = 9.47, edge = (a, b, c, d, m = M.dark) => box(a, b, f - .015, f + .02, c, d, m);
    box(x - .04, x + 2.64, 9.44, 11.04, z + 1.9, z + 1.97, M.frame); for (const a of [.1, 2.3]) box(x + a, x + a + .2, 9.5, 10.9, z - .02, z + .06, M.dark);
    edge(x + 1.08, x + 1.1, z + .1, z + 1.86); for (const h of [.1, 1.85]) edge(x + .04, x + 2.56, z + h, z + h + .015); for (const a of [.04, 2.55]) edge(x + a, x + a + .015, z + .1, z + 1.86);
    for (let q = 0; q < 9; q++) box(x + .2, x + .95, 9.43, 9.5, z + .2 + q * .085, z + .235 + q * .085, M.frame); for (const h of [.5, 1.3]) { box(x + 1.16, x + 1.2, 9.4, 9.44, z + h, z + h + .26, M.steel); for (const q of [0, .24]) box(x + 1.16, x + 1.2, 9.4, 9.49, z + h + q, z + h + q + .02, M.steel); }
    for (let q = 0; q < 3; q++) box(x + 1.5 + q * .2, x + 1.56 + q * .2, 9.45, 9.48, z + 1.42, z + 1.47, q ? M.hpOn : M.hot); box(x + 1.42, x + 2.24, 9.46, 9.48, z + 1.2, z + 1.22, M.steel); box(x + 1.42, x + 2.24, 9.46, 9.48, z + .32, z + .9, M.galv);
    for (const [a, m, h] of [[1.3, M.red, 2.6], [1.8, M.blue, 2.3]]) { const y = 9.7; cyl([x + a, y, z + 1.95], [x + a, y, z + h], .065, M.lag, 12); cyl([x + a, y, z + h], [x + a, h > 2.4 ? 8 : 7.6, z + h], .065, M.lag, 12); cyl([x + a, y - .5, z + h], [x + a, y - .42, z + h], .07, m, 12); cyl([x + a, y, z + 2.02], [x + a, y, z + 2.06], .11, M.steel, 14); cyl([x + a, y, z + 2.1], [x + a, y, z + 2.14], .11, M.steel, 14); cyl([x + a - .13, y - .1, z + 2.22], [x + a + .13, y - .1, z + 2.22], .025, M.yellow, 6); }
  }
  for (const x of [-7.5, -5]) { for (const h of [.35, 1.15, 1.95]) cyl([x, 10.2, z + h], [x, 10.2, z + h + .05], .775, M.galv, 40); for (const h of [.6, 1.5]) { cyl([x - .2, 9.36, z + h], [x - .2, 9.46, z + h], .09, M.white, 16); cyl([x - .2, 9.34, z + h], [x - .2, 9.36, z + h], .015, M.dark, 6); } cyl([x, 10.2, z], [x, 10.2, z + .12], .6, M.dark, 24); }
  for (const x of [-19.2, -15.6, -12.2, -9.6]) { cyl([x, 8, z + 2.6], [x, 8, z + 2.84], .02, M.galv, 6); cyl([x, 7.95, z + 2.94], [x, 8.03, z + 2.94], .1, M.white, 14); }
  for (const x of [-20, -16.4, -13, -7.9, -4]) { cyl([x, 8, z + 2.6], [x, 8, z + 3.1], .012, M.steel, 5); cyl([x, 7.6, z + 2.3], [x, 7.6, z + 3.1], .012, M.steel, 5); cyl([x - .05, 8, z + 2.6], [x + .05, 8, z + 2.6], .125, M.steel, 14); cyl([x - .05, 7.6, z + 2.3], [x + .05, 7.6, z + 2.3], .125, M.steel, 14); }
  box(-22.5, -2, 9.05, 9.35, z + 2.86, z + 2.89, M.galv); for (let k = 0; k < 5; k++) cyl([-22.5, 9.1 + k * .05, z + 2.91], [-2, 9.1 + k * .05, z + 2.91], .02, k % 2 ? M.dark : M.refLiq, 5); // cable tray
  for (let x = -21.5; x < -3; x += 3.6) box(x, x + 2.2, 8.75, 8.83, z + 2.95, z + 3, M.parkLight);
  // service: two technicians at work, one at the control panel with a tablet, one at a pump, a tool case beside
  const wear = { legs: M.uniform2, shoes: M.black, coat: M.uniform, skin: M.skin, hair: M.hair, hat: M.helmet, stripeR: M.stripeR, stripeB: M.stripeB };
  figure('stand', -11.1, 8.72, z, -.12, wear); figure('kneel', -8.5, 7.2, z, .62, wear);
  { const x = -11.1 - .13, y = 8.72 + .34; box(x - .12, x + .13, y - .012, y + .012, z + 1.12, z + 1.3, M.black); }
  box(-7.55, -6.95, 6.6, 6.9, z, z + .3, M.fire); box(-7.56, -6.94, 6.59, 6.91, z + .19, z + .21, M.dark); box(-7.4, -7.1, 6.73, 6.77, z + .34, z + .37, M.dark); for (const a of [-7.4, -7.12]) box(a, a + .02, 6.73, 6.77, z + .3, z + .36, M.dark);
  box(-2.95, -1.25, 12.98, 13, z + 1.2, z + 1.8, M.hpOn);
}

// ---------- the site block ----------
function site() {
  room();
  const keep = S.on; S.on = false;
  const rect = [[PX0, PY0], [PX1, PY0], [PX1, PY1], [PX0, PY1]];
  S.on = keep;
  const gx0 = -30.4, gx1 = 44.4, gy0 = -18.4, gy1 = 32.4;          // the podium with its retaining walls
  for (const [x0, x1, y0, y1] of [[PX0, gx0, PY0, PY1], [gx1, PX1, PY0, PY1], [gx0, gx1, PY0, gy0], [gx0, gx1, gy1, PY1]]) {
    boxc(x0, x1, y0, y1, -.3, 0, M.paving); boxc(x0, x1, y0, y1, -2.4, -.3, M.soil2); boxc(x0, x1, y0, y1, PZ, -2.4, M.soil);
  }
  room(); boxc(gx0, gx1, gy0, gy1, PZ, BZ - .4, M.soil);
  uncut(() => { if (S.lid) return; boxc(PX0, .2, PY0, CY + .2, PZ - .4, PZ, M.soil); boxc(PX0 - .3, PX0, PY0, CY, PZ, -.4, M.soil2); boxc(PX0, 0, PY0 - .3, PY0, PZ, -.4, M.soil2); });
  streets(gx0, gx1, gy0, gy1);
}
// ---------- the streets round the block: road, kerbs, markings, trees, lamps, cars with their lights on ----------
export function streetLamp(x, y, ax, ay) {        // the arm reaches towards (ax, ay)
  if (inCut(x, y)) return;
  lampAt(x + ax * 2.4, y + ay * 2.4, 13); cyl([x, y, 0], [x, y, 6.5], .07, M.dark, 10); cyl([x, y, 6.5], [x + ax * 1.2, y + ay * 1.2, 6.6], .04, M.dark, 6);
  box(x + ax * 1.2 - .3, x + ax * 1.2 + .3, y + ay * 1.2 - .14, y + ay * 1.2 + .14, 6.45, 6.62, M.dark);
  box(x + ax * 1.2 - .26, x + ax * 1.2 + .26, y + ay * 1.2 - .1, y + ay * 1.2 + .1, 6.43, 6.45, M.street);
}
function streets(gx0, gx1, gy0, gy1) {
  // south street (y PY0..gy0) and west street (x PX0..gx0): pavement by the building, then kerb and road
  const z = 0;
  boxc(PX0, PX1, PY0, gy0 - 3.2, z, z + .03, M.asphalt); boxc(PX0, gx0 - 3.2, gy0 - 3.2, PY1, z, z + .03, M.asphalt);
  boxc(gx1 + 3.2, PX1, gy0 - 3.2, PY1, z, z + .03, M.asphalt); boxc(gx0 - 3.2, gx1 + 3.2, gy1 + 3.2, PY1, z, z + .03, M.asphalt);
  boxc(PX0, PX1, gy0 - 3.35, gy0 - 3.2, z, z + .16, M.render); boxc(gx0 - 3.35, gx0 - 3.2, gy0 - 3.2, PY1, z, z + .16, M.render);
  boxc(gx1 + 3.2, gx1 + 3.35, gy0 - 3.2, PY1, z, z + .16, M.render); boxc(gx0 - 3.2, gx1 + 3.2, gy1 + 3.2, gy1 + 3.35, z, z + .16, M.render);
  // lane markings and a zebra crossing
  const ys = (PY0 + gy0 - 3.2) / 2, xs = (PX0 + gx0 - 3.2) / 2;
  for (let x = PX0 + 1; x < PX1 - 2; x += 4.5) if (!(x > 16 && x < 23)) boxc(x, x + 2.2, ys - .06, ys + .06, z + .03, z + .036, M.paint);
  for (let y = gy0 - 2; y < PY1 - 2; y += 4.5) boxc(xs - .06, xs + .06, y, y + 2.2, z + .03, z + .036, M.paint);
  for (let y = PY0 + .6; y < gy0 - 3.6; y += .9) boxc(17, 22.5, y, y + .45, z + .03, z + .036, M.paint);
  // trees and lamps along the pavements
  for (let x = 4; x < gx1; x += 8) { tree(x, gy0 - 1.6, 0, 6 + rnd() * 2); box(x - .7, x + .7, gy0 - 2.3, gy0 - .9, z, z + .05, M.gravel); }
  for (let y = 6; y < gy1; y += 8) { tree(gx0 - 1.6, y, 0, 6 + rnd() * 2); box(gx0 - 2.3, gx0 - .9, y - .7, y + .7, z, z + .05, M.gravel); }
  for (let x = 2; x < gx1; x += 16) streetLamp(x + 4, gy0 - 2.9, 0, -1);
  for (let y = 10; y < gy1; y += 16) streetLamp(gx0 - 2.9, y + 4, -1, 0);
  for (let x = 0; x < gx1; x += 16) { if (!inCut(x + 8, gy0 - 2.2)) { box(x + 7, x + 9, gy0 - 2.5, gy0 - 2.05, .42, .48, M.oak); box(x + 7.1, x + 8.9, gy0 - 2.5, gy0 - 2.42, .48, .9, M.oak); } }
  // the far sides: lawn and a row of trees behind the building
  for (let x = -26; x < gx1; x += 9) tree(x, gy1 + 1.6, 0, 7 + rnd() * 2);
  for (let y = -12; y < gy1; y += 9) tree(gx1 + 1.6, y, 0, 7 + rnd() * 2);
}


export function whiteLines() {
  site(); carPark(); podium(); tower(TOWERS[0]); room([Z0, 90]); if (!S.lid) risers(Z0 + 24 * FH); room();
  for (let k = 0; k < 22; k++) { const x = -29 + rnd() * 70; person(x, -19.4 - rnd() * 1.6, 0); }
  for (const [x, y] of [[4, -11.6], [15, -11.4], [27, -4], [27.6, 9], [36, 9.4], [-22, 19], [24, 16]]) person(x, y, Z0 + .1);
  for (let x = -26; x < 44; x += 7) lampAt(x, -19.5, 8, '255,196,120', .42); for (let y = -14; y < 32; y += 7) lampAt(-31.5, y, 8, '255,196,120', .42);
}
