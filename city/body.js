// People and cars with real curves: figures are modelled as blended volumes and turned into a smooth skin once, then reused.
import * as THREE from 'three';
const H = Math.hypot, cl = (v, a, b) => v < a ? a : v > b ? b : v;
const cap = (a, b, r, R = r, fy = 1) => p => { const x = p[0] - a[0], y = (p[1] - a[1]) * fy, z = p[2] - a[2], X = b[0] - a[0], Y = (b[1] - a[1]) * fy, Z = b[2] - a[2], t = cl((x * X + y * Y + z * Z) / (X * X + Y * Y + Z * Z + 1e-9), 0, 1); return (H(x - X * t, y - Y * t, z - Z * t) - r - (R - r) * t) / Math.max(1, fy); };
const egg = (c, r) => p => { const k = H((p[0] - c[0]) / r[0], (p[1] - c[1]) / r[1], (p[2] - c[2]) / r[2]); return (k - 1) * Math.min(...r); };
const join = (k, ...f) => p => { let d = f[0](p); for (let i = 1; i < f.length; i++) { const e = f[i](p), h = cl(.5 + .5 * (e - d) / k, 0, 1); d = e + (d - e) * h - k * h * (1 - h); if (h === 1) d = Math.min(d, d); } return d; };
const fold = (f, a, s) => p => f(p) + a * (Math.sin(p[2] * s + p[0] * 21 + Math.sin(p[1] * 17) * 1.4) * Math.sin(p[2] * s * .43 + p[1] * 26 + p[0] * 9));
const below = (f, z) => p => Math.max(f(p), z - p[2]);
// surface nets: one vertex per crossed cell, normals from the volume itself; local axes are side, forward, up
function skin(f, lo, hi, s) {
  const n = lo.map((v, i) => Math.ceil((hi[i] - v) / s) + 1), [A, B, C] = n, d = new Float32Array(A * B * C), id = new Int32Array(A * B * C).fill(-1), at = (i, j, k) => i + A * (j + B * k), P = [], N = [], I = [], p = [0, 0, 0];
  for (let k = 0; k < C; k++) for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) { p[0] = lo[0] + i * s; p[1] = lo[1] + j * s; p[2] = lo[2] + k * s; d[at(i, j, k)] = f(p); }
  for (let k = 0; k < C - 1; k++) for (let j = 0; j < B - 1; j++) for (let i = 0; i < A - 1; i++) {
    let m = 0, x = 0, y = 0, z = 0; const v = (a, b, c) => d[at(i + a, j + b, k + c)], e = (a, b, c, a2, b2, c2) => { const q = v(a, b, c), w = v(a2, b2, c2); if ((q < 0) !== (w < 0)) { const t = q / (q - w); x += a + (a2 - a) * t; y += b + (b2 - b) * t; z += c + (c2 - c) * t; m++; } };
    for (const g of [0, 1]) for (const h of [0, 1]) { e(0, g, h, 1, g, h); e(g, 0, h, g, 1, h); e(g, h, 0, g, h, 1); } if (!m) continue;
    const q = [lo[0] + (i + x / m) * s, lo[1] + (j + y / m) * s, lo[2] + (k + z / m) * s], o = .006, g = [0, 1, 2].map(a => { const u = q.slice(), w = q.slice(); u[a] += o; w[a] -= o; return f(u) - f(w); }), l = H(...g) || 1; id[at(i, j, k)] = P.length / 3; P.push(q[0], q[2], -q[1]); N.push(g[0] / l, g[2] / l, -g[1] / l);
  }
  const quad = (a, b, c, e, r) => { if (a < 0 || b < 0 || c < 0 || e < 0) return; r ? I.push(a, c, b, a, e, c) : I.push(a, b, c, a, c, e); };
  for (let k = 1; k < C - 1; k++) for (let j = 1; j < B - 1; j++) for (let i = 1; i < A - 1; i++) { const o = d[at(i, j, k)] < 0;
    if (o !== d[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], !o);
    if (o !== d[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i - 1, j, k)], o);
    if (o !== d[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], !o); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
}
// J: joints of the pose [side, forward, up]
const STAND = { hip: [[-.09, 0, .93], [.09, 0, .93]], knee: [[-.11, .03, .5], [.12, .06, .51]], foot: [[-.12, -.03, .09], [.15, 0, .09]], waist: [0, 0, 1.0], chest: [0, .02, 1.33], sho: [[-.18, .01, 1.43], [.18, .01, 1.43]], elb: [[-.25, .05, 1.16], [.25, .16, 1.24]], hand: [[-.13, .3, 1.16], [.17, .42, 1.4]], head: [0, .05, 1.66] };
const KNEEL = { hip: [[-.09, 0, .5], [.09, 0, .5]], knee: [[-.13, .4, .52], [.13, .16, .1]], foot: [[-.14, .33, .09], [.14, -.3, .12]], waist: [0, .02, .57], chest: [0, .14, .9], sho: [[-.18, .16, .99], [.18, .16, .99]], elb: [[-.25, .34, .8], [.25, .34, .78]], hand: [[-.12, .56, .78], [.13, .58, .7]], head: [0, .25, 1.21] };
const WALK = { hip: [[-.09, 0, .93], [.09, 0, .93]], knee: [[-.1, .16, .53], [.1, 0, .5]], foot: [[-.1, .24, .1], [.1, -.28, .16]], waist: [0, 0, 1.0], chest: [0, .03, 1.33], sho: [[-.18, .02, 1.43], [.18, .02, 1.43]], elb: [[-.24, -.1, 1.17], [.24, .08, 1.17]], hand: [[-.22, -.02, .95], [.21, .24, 1.0]], head: [0, .06, 1.66] };
function figure(J, s, fine) {
  const o = {}, two = f => [0, 1].map(f), up = (a, z) => [a[0], a[1], a[2] + z], a = .006 * fine, B = (f, r = .3) => { const all = Object.values(J).flat(9), hi = 1.95; return skin(f, [-.45, -.52, -.03], [.45, .82, hi], s); };
  o.legs = B(fold(join(.05, ...two(i => cap(J.hip[i], J.knee[i], .098, .07)), ...two(i => cap(J.knee[i], J.foot[i], .072, .062)), cap(J.waist, up(J.waist, -.08), .135, .13, 1.2)), a, 44));
  o.shoes = B(join(.03, ...two(i => { const k = J.knee[i], f = J.foot[i], fl = f[2] > .14 ? .05 : 0; return cap([f[0], f[1] - .03, .055 + fl], [f[0] * 1.1, f[1] + .15, .045], .052, .042); })));
  const arm = i => join(.03, cap(J.sho[i], J.elb[i], .068, .053), cap(J.elb[i], J.hand[i].map((v, k) => v + (J.elb[i][k] - v) * .22), .052, .04));
  const coat = fold(join(.045, cap(up(J.waist, -.05), J.waist, .15, .142, 1.3), cap(J.waist, J.chest, .14, .16, 1.32), cap(J.sho[0], J.sho[1], .066), cap(up(J.chest, .08), up(J.chest, .2), .1, .062, 1.1), arm(0), arm(1)), a, 38); o.coat = B(coat);
  if (fine) for (const [k, t] of [['stripeR', .52], ['stripeB', .64]]) { const z = J.waist[2] + (J.chest[2] - J.waist[2]) * t; o[k] = skin(p => Math.max(coat(p) - .005, Math.abs(p[2] - z) - .013, Math.abs(p[0]) - .165), [-.2, -.25, z - .03], [.2, .4, z + .03], .01); }
  const h = J.head, nk = [h[0], h[1] - .035, h[2] - .19];
  o.skin = B(join(.02, egg(h, [.077, .096, .116]), cap([0, h[1] + .035, h[2] - .075], [0, h[1] + .045, h[2] - .08], .048), cap(nk, up(h, -.08), .052), egg([0, h[1] + .1, h[2] - .02], [.014, .02, .024]), ...two(i => egg([(i ? 1 : -1) * .078, h[1] - .005, h[2] - .015], [.012, .024, .032])), ...two(i => cap(J.hand[i].map((v, k) => v + (J.elb[i][k] - v) * .16), J.hand[i], .032, .034))));
  o.hair = B(p => Math.max(egg([0, h[1] - .012, h[2] + .022], [.086, .106, .112])(p), (p[1] - h[1]) * .8 - (p[2] - h[2]) + .02));
  o.hat = fine ? B(join(.008, below(egg([0, h[1], h[2] + .035], [.112, .14, .115]), h[2] + .045), p => { const x = p[0], y = p[1] - h[1] - .025, k = H(x / .122, y / .175); return Math.max((k - 1) * .122, Math.abs(p[2] - h[2] - .05 + Math.max(0, y) * .12) - .006); }, p => Math.max(egg([0, h[1], h[2] + .04], [.02, .143, .125])(p), h[2] + .05 - p[2]))) : null;
  return o;
}
let memo = {};
export const people = low => memo.p || (memo.p = { stand: figure(STAND, low ? .028 : .02, 1), kneel: figure(KNEEL, low ? .028 : .02, 1), walk: figure(WALK, .062, 0) });
// a car body drawn as a loft: rings of a rounded rectangle along its length [x, bottom, top, half width at the bottom, at the top]
function loft(st, n, e) {
  const P = [], I = [], N = n; for (const [x, a, b, w, W] of st) for (let i = 0; i < N; i++) { const t = (i + .5) / N * 6.28318, c = Math.cos(t), s = Math.sin(t), v = Math.sign(s) * Math.abs(s) ** e, k = (v + 1) / 2; P.push(x, (a + b) / 2 + v * (b - a) / 2, -Math.sign(c) * Math.abs(c) ** e * (w + (W - w) * k)); }
  for (let k = 0; k < st.length - 1; k++) for (let i = 0; i < N; i++) { const j = (i + 1) % N, a = k * N + i, b = k * N + j, c = a + N, d = b + N; I.push(a, b, d, a, d, c); }
  for (const [k, r] of [[0, 1], [st.length - 1, 0]]) for (let i = 1; i < N - 1; i++) r ? I.push(k * N, k * N + i + 1, k * N + i) : I.push(k * N, k * N + i, k * N + i + 1);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const q = g.attributes.normal, p = g.attributes.position; let s = 0; for (let i = N; i < 2 * N; i++) s += q.getY(i) * (p.getY(i) - .6) + q.getZ(i) * p.getZ(i); if (s < 0) { for (let i = 0; i < I.length; i += 3) [I[i + 1], I[i + 2]] = [I[i + 2], I[i + 1]]; g.setIndex(I); g.computeVertexNormals(); } return g;
}
export const carParts = low => memo.c || (memo.c = {
  body: loft([[-2.24, .46, .82, .7, .62], [-2.16, .34, .95, .84, .72], [-1.8, .26, 1.0, .91, .78], [-1, .24, .99, .93, .82], [.2, .24, .96, .93, .82], [1.05, .24, .93, .93, .8], [1.65, .27, .85, .91, .74], [2.08, .34, .74, .82, .64], [2.24, .44, .64, .66, .52]], low ? 12 : 20, .42),
  glass: loft([[-1.95, .9, .99, .74, .7], [-1.55, .88, 1.26, .8, .62], [-1, .88, 1.44, .82, .6], [-.2, .88, 1.5, .83, .6], [.35, .88, 1.45, .82, .6], [.9, .88, 1.16, .8, .66], [1.3, .88, .93, .76, .7]], low ? 10 : 16, .5),
  roof: loft([[-1.25, 1.36, 1.405, .56, .52], [-1, 1.4, 1.465, .6, .56], [-.2, 1.44, 1.525, .61, .57], [.2, 1.42, 1.495, .6, .56], [.38, 1.38, 1.45, .57, .53]], low ? 8 : 14, .5)
});
