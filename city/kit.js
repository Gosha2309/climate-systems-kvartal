// Drawing kit for the quarter: boxes, pipes, slabs and glass in metres, baked into a few big meshes.
// Plan coordinates are x (east), y (north), z (up); u() turns them into the scene's axes.
import * as THREE from 'three';
import { people, carParts } from './body.js?v=89';
export const u = (x, y, z) => new THREE.Vector3(x, z, -y);
let seed = 7; export const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; export const reseed = n => { seed = n; };
export const LOW = { on: false };

// ---- materials: colour, roughness, metalness, light (0..12), kind (0 plain, 2 leaves, 3 lawn, 4 road, 5 machine that runs warm)
const m = (c, r = .6, t = 0, e = 0, k = 0) => ({ c: new THREE.Color(c), r, t, e, k });
const lit = (c, e) => m(c, 1, 0, e);
const G = (c, a) => ({ ...m(c), glass: a });
export const M = {
  floor: m('#8f6f52', .42, 0, 0, 6), concrete: m('#8d8983', .85, 0, 0, 8), paving: m('#8f897f', .7, 0, 0, 7), grass: m('#5d7a38', .95, 0, 0, 3), marble: m('#dcd5c9', .24, 0, 0, 7), oak: m('#8d6a48', .5, 0, 0, 6), plaster: m('#e9e4d9', .9), deck: m('#74573f', .7, 0, 0, 6),
  curtain: m('#cfc5b3', .95), sofa: m('#6f7378', .95), sofa2: m('#7d5b45', .95), bed: m('#efece6', .95), band: m('#f2f2ef', .35), render: m('#d3cbbe', .85, 0, 0, 8), slab: m('#a09a90', .9, 0, 0, 8), screed: m('#aea699', .6, 0, 0, 8),
  wall: m('#57534f', .6), wallIn: m('#d2c8b9', .9), soil: m('#4b3b2b', 1), soil2: m('#6a553d', 1), gravel: m('#66625b', 1), asphalt: m('#25272a', .55, 0, 0, 4), paint: m('#d5d3cc', .7), frame: m('#2b2927', .34, .6), white: m('#ececea', .4), unit: m('#d8dcde', .4, .15), dark: m('#1d2024', .5),
  ductSup: m('#c4c4c2', .28, .85, 0, 9), ductExh: m('#a9a8a5', .34, .85, 0, 9), diff: m('#e8e8e5', .4), refLiq: m('#b87a4a', .4, .6), refGas: m('#17181a', .75), hpOn: lit('#5ff0c8', 2), galv: m('#bcc1c5', .4, .8), steel: m('#8f959a', .38, .8), black: m('#131518', .5, .2),
  red: m('#a8432f', .34, .1, .04), blue: m('#3a6288', .34, .1, .04), pex: m('#e2571c', .5, 0, .1), yellow: m('#b98a3a', .48), tank: m('#dfe1e1', .32, .2), vessel: m('#c0281c', .35), trunk: m('#43362a', .95),
  leaf: ['#4f6f2e', '#5f8034', '#41602a', '#74863a'].map(c => m(c, .85, 0, 0, 2)), car: ['#1c1e22', '#b9bcc0', '#7a1f22', '#2c4a6b', '#dcdcda', '#5b5f63'].map(c => m(c, .3, .4)), carGlass: m('#0b0d10', .08, .3), tyre: m('#101113', .9),
  glass: G('#b9cbd6', .1), shopGlass: G('#dfe9ee', .06), office: G('#8fb0c4', .16), light: lit('#ffd6a0', 5), lightCool: lit('#fff0da', 4), led: lit('#e8e6e4', .62), aviation: lit('#ff2a1a', 6), silver: m('#c5cad0', .3, .7), parkLight: lit('#eef2f4', 2.4), shopWall: lit('#ffd9b0', .5), shopDim: lit('#ffb878', .26),
  lamp: lit('#ffd090', 4.2), epoxy: m('#86847f', .3, 0, 0, 8), aisle: m('#6f706c', .32, 0, 0, 8), dado: m('#4a4d50', .5), bollard: lit('#ffd090', 5), water: lit('#2f9fdc', .9), canvas: m('#e6e0d2', .8), street: lit('#ffd9a4', 9), screenOn: lit('#8fc4ff', 1.5), ev: lit('#4dff9a', 2.5), exit: lit('#3dff7a', 2.5), head: lit('#fff4dc', 8), tail: lit('#ff2a1a', 3), fire: m('#b8271d', .4),
  art: ['#c2643c', '#2f4f6f', '#d8c49a', '#6b7d5a', '#9a3b3b'].map(c => m(c, .7)), books: ['#7a2f2a', '#2c4a6b', '#d8cfb8', '#3d5a3a', '#c49a3c', '#1f2226'].map(c => m(c, .8)), rug: ['#8a7660', '#5b6470', '#a88d6a', '#6e4a3a'].map(c => m(c, .95)), pot: m('#cfc8ba', .8), chair: m('#2a2c30', .5),
  ceilWarm: lit('#ffc88a', 1.5), ceilDim: lit('#ffb066', .5), sign: ['#ffc58a', '#ffe0c0', '#e8eef2', '#f6d9a0'].map(c => lit(c, 1.1)),
  skin: m('#c99878', .7), helmet: m('#f0f0ec', .35), navy: m('#27364d', .85),
  uniform: m('#7d8286', .85), uniform2: m('#4a4e53', .88), trousers: m('#26282c', .9), hair: m('#2c211a', .8), stripeR: m('#b8322a', .7), stripeB: m('#5aa9d6', .7), lag: m('#1e2022', .62), foil: m('#c9cac9', .3, .8, 0, 9),
  // added for the other three buildings
  hot: m('#dfe3e5', .42, .2, 0, 5), hotDark: m('#3a3f45', .5, .3, 0, 5), bronze: m('#73573c', .34, .7, 0, 9), stone: m('#b3a48f', .7, 0, 0, 7), clad: m('#7d7a76', .42, .4, 0, 9), cladDark: m('#38373a', .4, .45, 0, 9), cladLight: m('#c4beb5', .42, .3, 0, 9), brick: m('#74503f', .9), truss: m('#c8cdd1', .5, .3), orange: m('#a85f34', .42), robot: m('#d8d2c6', .32, .1), machine: m('#5a6166', .38, .3), machine2: m('#d7dadb', .4, .15), belt: m('#1b1d20', .8), box: ['#a97a4a', '#b98a58', '#8d6237', '#c9a06c'].map(c => m(c, .9)), rack: m('#46505a', .5, .3), rackY: m('#b27a3e', .5, .2), fabric: m('#d2cfc8', .95), ice: lit('#9fd8ff', .7), halogen: lit('#fff6e6', 6), strip: lit('#ffc27a', 2.2), stripBlue: lit('#3aa8ff', 2.4), coat: ['#22303f', '#7c2f28', '#b98a3a', '#39434c', '#8c939a', '#4a5a3c'].map(c => m(c, .9)), vest: m('#c9b23a', .85), skin: m('#c69a7c', .8), roofing: m('#4b4f54', .95), marking: m('#dcdad2', .8, 0, 0, 4)
};

// ---- where things go
const S = { ox: 0, oy: 0, items: null, cut: null, on: false, lid: false, auto: false, room: null, order: 0, mir: false, lamps: [], trees: [], flows: null, fans: null };
export const state = S;
export const root = { children: [], add(...o) { for (const x of o) { x.room = S.room; x.order = S.order; if (S.mir && x.isMesh) x.position.x *= -1; this.children.push(x); } } };
export const inCut = (x, y, z = 1e9) => S.on && x < S.cut.x && y < S.cut.y && z >= S.cut.z;
export const room = (at, tone = 0, cell = 6.75) => { S.room = at ? { at: typeof at === 'function' ? at : () => at, tone, cell } : null; };
export const order = v => { S.order = v; };                       // when the part appears while the building is being fitted out
export const keep = fn => { if (S.lid) return; const a = S.auto, o = S.on; S.auto = false; S.on = false; fn(); S.auto = a; S.on = o; }; // stays in place when the shell is opened
export const mirror = fn => { S.mir = true; fn(); S.mir = false; };
export const uncut = fn => { const o = S.on; S.on = false; fn(); S.on = o; };

function raw(x0, x1, y0, y1, z0, z1, mat, r = 0) {
  if (x1 - x0 < 1e-3 || y1 - y0 < 1e-3 || z1 - z0 < 1e-3) return null;
  if (r >= .18) { const g = rounded(x1 - x0, z1 - z0, y1 - y0, Math.min(r, (z1 - z0) / 2.05)), q = new THREE.Mesh(g, mat); q.position.copy(u((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)); root.add(q); return q; }
  if (S.mir) [x0, x1] = [-x1, -x0];
  const b = { box: 1, material: mat, position: { x: (x0 + x1) / 2, y: (z0 + z1) / 2, z: -(y0 + y1) / 2 }, hx: (x1 - x0) / 2, hy: (z1 - z0) / 2, hz: (y1 - y0) / 2 }; root.add(b); return b;
}
// a box whose upright and top edges are cut off, for car bodies and soft shapes
function rounded(w, h, d, r) {
  const s = new THREE.Shape(), a = w / 2 - r, b = d / 2 - r; const c = [[a + r, -b], [a + r, b], [a, b + r], [-a, b + r], [-a - r, b], [-a - r, -b], [-a, -b - r], [a, -b - r]]; const k = .72, top = c.map(([x, y]) => [x - Math.sign(x) * r * k, y - Math.sign(y) * r * k]);
  const p = [], q = (A, B, C, D) => p.push(...A, ...B, ...C, ...A, ...C, ...D), n = 8, y0 = -h / 2, y1 = h / 2 - r, y2 = h / 2;
  for (let i = 0; i < n; i++) { const [x, z] = c[i], [X, Z] = c[(i + 1) % n], [tx, tz] = top[i], [TX, TZ] = top[(i + 1) % n]; q([x, y0, -z], [X, y0, -Z], [X, y1, -Z], [x, y1, -z]); q([x, y1, -z], [X, y1, -Z], [TX, y2, -TZ], [tx, y2, -tz]); p.push(0, y2, 0, tx, y2, -tz, TX, y2, -TZ); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g;
}
export function boxc(x0, x1, y0, y1, z0, z1, mat, r = 0) {
  const c = S.cut; if (!S.on || x0 >= c.x || y0 >= c.y || z1 <= c.z) return raw(x0, x1, y0, y1, z0, z1, mat, r);
  if (z0 < c.z) raw(x0, Math.min(x1, c.x), y0, Math.min(y1, c.y), z0, c.z, mat);
  if (x1 > c.x) raw(Math.max(x0, c.x), x1, y0, y1, z0, z1, mat); if (y1 > c.y) raw(x0, Math.min(x1, c.x), Math.max(y0, c.y), y1, z0, z1, mat); return null;
}
export const box = (x0, x1, y0, y1, z0, z1, mat, r = 0) => S.auto && S.on ? (r >= .18 ? boxk(x0, x1, y0, y1, z0, z1, mat, r) : boxc(x0, x1, y0, y1, z0, z1, mat, r)) : raw(x0, x1, y0, y1, z0, z1, mat, r);
export const boxk = (x0, x1, y0, y1, z0, z1, mat, r = 0) => inCut((x0 + x1) / 2, (y0 + y1) / 2, z1) ? null : raw(x0, x1, y0, y1, z0, z1, mat, r);
export function cyl(a, b, r, mat, seg = 0, r2 = r) {
  if (S.auto && S.on) { // a straight run stops at the cut
    const c = S.cut, ia = inCut(...a), ib = inCut(...b); if (ia && ib) return null;
    if (ia || ib) { const o = ia ? b : a, i = ia ? a : b, tx = o[0] >= c.x ? (o[0] - c.x) / (o[0] - i[0] || 1e-9) : 0, ty = o[1] >= c.y ? (o[1] - c.y) / (o[1] - i[1] || 1e-9) : 0, t = Math.max(tx, ty), e = o.map((v, k) => v + (i[k] - v) * t); a = o; b = e; }
  } else if (inCut((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2)) return null;
  if (S.mir) { a = [-a[0], a[1], a[2]]; b = [-b[0], b[1], b[2]]; }
  const n = r < .03 ? 3 : r < .1 ? 5 : r < .25 ? 8 : r < .5 ? 12 : r < 1.2 ? 20 : 32, t = { cyl: 1, a: u(...a), b: u(...b), r, r2, n: LOW.on ? Math.max(3, n >> 1) : n, material: mat, position: { x: 0, y: 0, z: 0 } }; root.add(t); return t;
}
export function add(geometry, mat, x, y, z, rx = 0, ry = 0, rz = 0) { if (inCut(x, y, z)) return null; const q = new THREE.Mesh(geometry, mat); q.position.copy(u(x, y, z)); q.rotation.set(rx, ry, rz); root.add(q); return q; }
const ICO = [0, 1].map(d => new THREE.IcosahedronGeometry(1, d)); export const ball = (x, y, z, r, mat, d = 0) => { const q = add(ICO[LOW.on ? 0 : d], mat, x, y, z, rnd() * 3, rnd() * 3, 0); if (q) q.scale.setScalar(r); return q; };
export function rrN(a, b, r, step = 1) {
  const o = [], seg = Math.max(4, Math.round(Math.PI * r / 2 / step));
  const line = (x0, y0, x1, y1, nx, ny) => { const k = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / step)); for (let j = 0; j < k; j++) o.push([x0 + (x1 - x0) * j / k, y0 + (y1 - y0) * j / k, nx, ny]); };
  const arc = (cx, cy, s) => { for (let k = 0; k < seg; k++) { const t = (s + 90 * k / seg) * Math.PI / 180; o.push([cx + r * Math.cos(t), cy + r * Math.sin(t), Math.cos(t), Math.sin(t)]); } };
  line(a, 0, a, b - r, 1, 0); arc(a - r, b - r, 0); line(a - r, b, -(a - r), b, 0, 1); arc(-(a - r), b - r, 90); line(-a, b - r, -a, -(b - r), -1, 0); arc(-(a - r), -(b - r), 180); line(-(a - r), -b, a - r, -b, 0, -1); arc(a - r, -(b - r), 270); line(a, -(b - r), a, 0, 1, 0); return o;
}
export const rr = (a, b, r, step) => rrN(a, b, r, step).map(p => [p[0], p[1]]);
export function clip(pts, nx, ny, d) {
  const o = [], f = p => nx * p[0] + ny * p[1] - d;
  for (let i = 0; i < pts.length; i++) { const p = pts[i], n = pts[(i + 1) % pts.length], fp = f(p), fn = f(n); if (fp >= 0) o.push(p); if ((fp >= 0) !== (fn >= 0)) { const t = fp / (fp - fn); o.push([p[0] + (n[0] - p[0]) * t, p[1] + (n[1] - p[1]) * t]); } }
  return o;
}
const pieces = (pts, z) => S.on && z >= S.cut.z ? [clip(pts, 1, 0, S.cut.x), clip(clip(pts, -1, 0, -S.cut.x), 0, 1, S.cut.y)].filter(p => p.length >= 3) : [pts];
export function extrude(shape, z0, t, mat) { const g = new THREE.ExtrudeGeometry(shape, { depth: t, bevelEnabled: false, curveSegments: 1 }); g.rotateX(-Math.PI / 2); g.translate(0, z0, 0); const q = new THREE.Mesh(g, mat); root.add(q); return q; }
export const shapeOf = pp => new THREE.Shape(pp.map(p => new THREE.Vector2(p[0], p[1])));
export function slab(pts, z0, t, mat) { for (const pp of pieces(pts, z0 + t)) extrude(shapeOf(pp), z0, t, mat); }
export function quad(p, n, z0, z1, mat) {
  if (S.auto && S.on && z1 > S.cut.z) { const c = S.cut, ip = p[0] < c.x && p[1] < c.y, iq = n[0] < c.x && n[1] < c.y; if (inCut((p[0] + n[0]) / 2, (p[1] + n[1]) / 2) && ip && iq) return; if (ip !== iq) { const o = ip ? n : p, i = ip ? p : n, tx = o[0] >= c.x ? (o[0] - c.x) / (o[0] - i[0] || 1e-9) : 0, ty = o[1] >= c.y ? (o[1] - c.y) / (o[1] - i[1] || 1e-9) : 0, t = Math.max(tx, ty), e = [o[0] + (i[0] - o[0]) * t, o[1] + (i[1] - o[1]) * t]; ip ? p = e : n = e; } }
  root.add({ quad: [u(p[0], p[1], z0), u(n[0], n[1], z0), u(n[0], n[1], z1), u(p[0], p[1], z1)], material: mat, position: { x: 0, y: 0, z: 0 } });
}
export function norm(v) { const l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l]; }
export function grow(P, d) { const n = P.length, o = []; for (let i = 0; i < n; i++) { const a = P[(i + n - 1) % n], b = P[i], c = P[(i + 1) % n], n1 = norm([b[1] - a[1], a[0] - b[0]]), n2 = norm([c[1] - b[1], b[0] - c[0]]), q = norm([n1[0] + n2[0], n1[1] + n2[1]]), k = d / Math.max(.3, q[0] * n1[0] + q[1] * n1[1]); o.push([b[0] + q[0] * k, b[1] + q[1] * k]); } return o; }
export function tree(x, y, z, h = 7) { if (inCut(x, y)) return; if (S.lid && !(x < S.cut.x && y < S.cut.y)) return; S.trees.push({ x: x + S.ox, y: y + S.oy, z, h, lid: S.lid ? S.idx : -1 }); }
export const lampAt = (x, y, r, c = '255,190,110', a = .8) => { if (!S.lid) S.lamps.push([x + S.ox, y + S.oy, r, c, a]); };
export const inGroup = (o, fn) => { const k = S.on; S.on = o.cut; fn(); S.on = k; };
export function liftBy(z, fn) { const b = root.children.length; fn(); for (let i = b; i < root.children.length; i++) lift(root.children[i], z); }
function lift(o, z) { if (o.cyl) { o.a.y += z; o.b.y += z; } else if (o.quad) o.quad.forEach(p => p.y += z); else o.position.y += z; }
export function minX(o) { if (o.box) return o.position.x - o.hx; if (o.cyl) return Math.min(o.a.x, o.b.x) - o.r; if (o.quad) return Math.min(...o.quad.map(p => p.x)); o.geometry.computeBoundingBox(); return o.position.x + o.geometry.boundingBox.min.x * o.scale.x; }

// ---- moving air and water, drawn only while a building is open
export const flow = (type, ...pts) => { if (S.flows) S.flows.push({ type, pts, on: false, order: S.order }); };
export const flowX = (type, ...pts) => { if (S.flows) S.flows.push({ type, pts, on: true, order: S.order }); };
export const fan = (c, r, axis, blades = 5) => { if (!S.lid && !(axis === 'z' && inCut(c[0], c[1], c[2]))) S.fans.push({ c: u(c[0] + S.ox, c[1] + S.oy, c[2]), r, axis }); };
const put = (g, mat, x, y, z, d, s = 1) => { const q = add(g, mat, x, y, z, 0, d, 0); if (q && s !== 1) q.scale.setScalar(s); return q; };
export function figure(kind, x, y, z, d, wear, s = 1) { if (inCut(x, y, z)) return; const f = people(LOW.on)[kind]; for (const p of ['legs', 'shoes', 'coat', 'skin', 'hair', 'hat', 'stripeR', 'stripeB']) if (f[p] && wear[p]) put(f[p], wear[p], x, y, z, d, s); }
export function person(x, y, z, vest) { const c = vest ? M.uniform : M.coat[Math.floor(rnd() * 6)], a = rnd() * 6; figure('walk', x, y, z, a, { legs: vest ? M.uniform2 : M.trousers, shoes: M.dark, coat: c, skin: M.skin, hair: vest ? M.white : M.hair }, .95 + rnd() * .08); }
// a car: a lofted body, one piece of dark glass, a painted roof, wheels with rims, thin light bars; along 'x' or 'y', dir says where it looks
export function car(x, y, z, along = 'x', dir = 1, paint) {
  const c = paint || M.car[Math.floor(rnd() * 6)], P = (a, b) => along === 'x' ? [x + a * dir, y + b] : [x + b, y + a * dir], d = along === 'x' ? (dir > 0 ? 0 : Math.PI) : dir * Math.PI / 2, g = carParts(LOW.on), B = (a0, a1, b0, b1, z0, z1, q) => { const p = P(a0, b0), n = P(a1, b1); return boxk(Math.min(p[0], n[0]), Math.max(p[0], n[0]), Math.min(p[1], n[1]), Math.max(p[1], n[1]), z + z0, z + z1, q); };
  put(g.body, c, x, y, z, d); put(g.glass, M.carGlass, x, y, z, d); put(g.roof, c, x, y, z, d);
  for (const a of [-1.38, 1.42]) for (const b of [-1, 1]) { const p = P(a, b * .7), n = P(a, b * .935), r = P(a, b * .95); cyl([...p, z + .34], [...n, z + .34], .345, M.tyre, 12); if (!LOW.on) cyl([...n, z + .34], [...r, z + .34], .22, M.steel, 10); }
  for (const b of [-.5, .5]) { B(2.12, 2.2, b - .17, b + .17, .6, .66, M.head); B(-2.235, -2.15, b - .24, b + .24, .8, .84, M.tail); }
}

// ---- baking: every item goes into one of four buffers (solid or glass, fixed part or removable lid)
class Buf {
  constructor() { this.n = 0; this.i = 0; this.cap = 1 << 15; this.p = new Float32Array(this.cap * 3); this.q = new Int8Array(this.cap * 4); this.c = new Uint32Array(this.cap); this.m = new Uint32Array(this.cap); this.x = new Uint32Array(this.cap); this.b = new Uint8Array(12); this.w = new Uint32Array(this.b.buffer); this.r = new Float32Array(this.cap * 2); this.ix = new Uint32Array(this.cap * 2); }
  need(v, k) { if (this.n + v > this.cap) { while (this.n + v > this.cap) this.cap *= 2; for (const [a, s] of [['p', 3], ['q', 4], ['c', 1], ['m', 1], ['x', 1], ['r', 2]]) { const o = this[a]; this[a] = new o.constructor(this.cap * s); this[a].set(o); } } if (this.i + k > this.ix.length) { const o = this.ix; this.ix = new Uint32Array(Math.max(o.length * 2, this.i + k)); this.ix.set(o); } }
  look(it, y) { const a = it.material, R = it.room ? it.room.at(y) : null, C = a.c; this.b.set([Math.sqrt(C.r) * 255, Math.sqrt(C.g) * 255, Math.sqrt(C.b) * 255, (a.glass || 1) * 255, a.r * 255, a.t * 255, Math.min(255, a.e * 21), a.k * 20 + (R ? 10 : 0), it.order * 255, 0, (it.room ? it.room.tone : 0) * 255, Math.min(255, (it.room ? it.room.cell : 6) * 10)]); this.wc = this.w[0]; this.wm = this.w[1]; this.wx = this.w[2]; this.r0 = R ? R[0] : 0; this.r1 = R ? R[1] : 3; }
  v(x, y, z, nx, ny, nz) { const n = this.n++; this.p[n * 3] = x; this.p[n * 3 + 1] = y; this.p[n * 3 + 2] = z; const q = n * 4; this.q[q] = nx * 127; this.q[q + 1] = ny * 127; this.q[q + 2] = nz * 127; this.c[n] = this.wc; this.m[n] = this.wm; this.x[n] = this.wx; this.r[n * 2] = this.r0; this.r[n * 2 + 1] = this.r1; return n; }
  t(a, b, c) { this.ix[this.i++] = a; this.ix[this.i++] = b; this.ix[this.i++] = c; }
  geo() { const g = new THREE.BufferGeometry(), A = (a, s, nm) => new THREE.BufferAttribute(this[a] instanceof Uint32Array ? new Uint8Array(this[a].buffer.slice(0, this.n * 4)) : this[a].slice(0, this.n * s), s, nm); g.setAttribute('position', A('p', 3)); g.setAttribute('normal', A('q', 4, true)); g.setAttribute('color', A('c', 4, true)); g.setAttribute('aM', A('m', 4, true)); g.setAttribute('aX', A('x', 4, true)); g.setAttribute('aR', A('r', 2)); g.setIndex(new THREE.BufferAttribute(this.ix.slice(0, this.i), 1)); g.computeBoundingSphere(); return g; }
}
const V = new THREE.Vector3(), W = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), NM = new THREE.Matrix3();
const nap = () => new Promise(r => setTimeout(r));
export function bake(items) { const j = bakeSteps(items, 1e9); return j.next().value; }
async function bakeSoft(items) { for (const j = bakeSteps(items, 12); ;) { const r = j.next(); if (r.done) return r.value; if (r.value) return r.value; await nap(); } } // short pieces, so the page never freezes
function* bakeSteps(items, ms) {
  const solid = new Buf(), glass = new Buf(), ox = S.ox, oz = -S.oy, c = S.cut, L = S.lid;
  let t0 = performance.now(), cnt = 0;
  for (const it of items) {
    if (!(++cnt & 127) && performance.now() - t0 > ms) { yield null; t0 = performance.now(); }
    const B = it.material.glass ? glass : solid;
    if (it.box) {
      const p = it.position, h = [it.hx, it.hy, it.hz], P = [p.x, p.y, p.z]; if (L && !(P[0] - h[0] < c.x && -(P[2] + h[2]) < c.y && P[1] + h[1] > c.z)) continue;
      B.look(it, P[1]); B.need(24, 36);
      const x0 = P[0] - h[0] + ox, x1 = P[0] + h[0] + ox, y0 = P[1] - h[1], y1 = P[1] + h[1], z0 = P[2] - h[2] + oz, z1 = P[2] + h[2] + oz, s0 = B.n;
      B.v(x1, y0, z0, 1, 0, 0); B.v(x1, y1, z0, 1, 0, 0); B.v(x1, y1, z1, 1, 0, 0); B.v(x1, y0, z1, 1, 0, 0);
      B.v(x0, y0, z1, -1, 0, 0); B.v(x0, y1, z1, -1, 0, 0); B.v(x0, y1, z0, -1, 0, 0); B.v(x0, y0, z0, -1, 0, 0);
      B.v(x0, y1, z1, 0, 1, 0); B.v(x1, y1, z1, 0, 1, 0); B.v(x1, y1, z0, 0, 1, 0); B.v(x0, y1, z0, 0, 1, 0);
      B.v(x0, y0, z0, 0, -1, 0); B.v(x1, y0, z0, 0, -1, 0); B.v(x1, y0, z1, 0, -1, 0); B.v(x0, y0, z1, 0, -1, 0);
      B.v(x0, y0, z1, 0, 0, 1); B.v(x1, y0, z1, 0, 0, 1); B.v(x1, y1, z1, 0, 0, 1); B.v(x0, y1, z1, 0, 0, 1);
      B.v(x1, y0, z0, 0, 0, -1); B.v(x0, y0, z0, 0, 0, -1); B.v(x0, y1, z0, 0, 0, -1); B.v(x1, y1, z0, 0, 0, -1);
      for (let q = 0; q < 24; q += 4) { B.t(s0 + q, s0 + q + 1, s0 + q + 2); B.t(s0 + q, s0 + q + 2, s0 + q + 3); }
    } else if (it.cyl) {
      const { a, b, r, r2, n } = it; if (L && !(Math.min(a.x, b.x) - r < c.x && Math.min(-a.z, -b.z) - r < c.y && Math.max(a.y, b.y) + r > c.z)) continue;
      V.copy(b).sub(a).normalize(); W.set(Math.abs(V.y) > .9 ? 1 : 0, Math.abs(V.y) > .9 ? 0 : 1, 0); X.crossVectors(V, W).normalize(); Y.crossVectors(V, X); const cap = Math.max(r, r2) > .045; B.look(it, (a.y + b.y) / 2); B.need(n * 2 + (cap ? n * 2 : 0), n * 6 + (cap ? n * 6 : 0));
      const s0 = B.n, ring = []; for (let i = 0; i < n; i++) { const t = i / n * 6.28318, cx = Math.cos(t), sy = Math.sin(t), nx = X.x * cx + Y.x * sy, ny = X.y * cx + Y.y * sy, nz = X.z * cx + Y.z * sy; ring.push([nx, ny, nz]); B.v(a.x + nx * r + ox, a.y + ny * r, a.z + nz * r + oz, nx, ny, nz); B.v(b.x + nx * r2 + ox, b.y + ny * r2, b.z + nz * r2 + oz, nx, ny, nz); }
      for (let i = 0; i < n; i++) { const j = (i + 1) % n, A = s0 + i * 2, C = s0 + j * 2; B.t(A, C, A + 1); B.t(C, C + 1, A + 1); }
      if (cap) for (const [e, s, R] of [[a, -1, r], [b, 1, r2]]) { const k = B.n; for (const [nx, ny, nz] of ring) B.v(e.x + nx * R + ox, e.y + ny * R, e.z + nz * R + oz, V.x * s, V.y * s, V.z * s); for (let i = 1; i < n - 1; i++) s > 0 ? B.t(k, k + i, k + i + 1) : B.t(k, k + i + 1, k + i); }
    } else if (it.quad) {
      const [a, b, d, e] = it.quad; if (L && !(Math.min(a.x, b.x) < c.x && Math.min(-a.z, -b.z) < c.y && d.y > c.z)) continue;
      V.copy(b).sub(a).cross(W.copy(d).sub(a)).normalize(); B.look(it, (a.y + d.y) / 2); B.need(4, 6); const s0 = B.n; for (const p of [a, b, d, e]) B.v(p.x + ox, p.y, p.z + oz, V.x, V.y, V.z); B.t(s0, s0 + 1, s0 + 2); B.t(s0, s0 + 2, s0 + 3);
    } else {
      it.updateMatrix(); const g = it.geometry; if (L) { g.computeBoundingBox(); const bb = g.boundingBox.clone().applyMatrix4(it.matrix); if (!(bb.min.x < c.x && -bb.max.z < c.y && bb.max.y > c.z)) continue; }
      const p = g.attributes.position, n = g.attributes.normal, k = g.index ? g.index.count : p.count; NM.getNormalMatrix(it.matrix); B.need(p.count, k); const s0 = B.n;
      for (let i = 0; i < p.count; i++) { V.fromBufferAttribute(p, i).applyMatrix4(it.matrix); W.fromBufferAttribute(n, i).applyMatrix3(NM).normalize(); if (!i) B.look(it, it.position.y || V.y); B.v(V.x + ox, V.y, V.z + oz, W.x, W.y, W.z); }
      for (let i = 0; i < k; i++) B.ix[B.i++] = s0 + (g.index ? g.index.getX(i) : i);
    }
  }
  yield { solid, glass };
}
// Runs a drawing function twice: with the corner cut away, and whole; from the whole one only the removable corner is kept.
export async function build(idx, fn, ox, oy, cut, opt = {}) {
  Object.assign(S, { ox, oy, cut: { z: -1e9, ...cut }, idx, auto: !!opt.auto, room: null, order: 0, mir: false, flows: [], fans: opt.fans });
  root.children = []; S.lid = false; S.on = true; reseed(opt.seed || 7); fn(); const flows = S.flows, first = root.children; root.children = []; S.flows = null; const base = await bakeSoft(first);
  S.lid = true; S.on = false; S.room = null; S.order = 0; reseed(opt.seed || 7); fn(); const second = root.children; root.children = []; const lid = await bakeSoft(second); S.lid = false; return { base, lid, flows, idx };
}
