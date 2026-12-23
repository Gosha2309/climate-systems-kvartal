// Photos laid on the living quarter: every point of the scene looks up its colour in the photos that really see it.
// The camera, the opening buildings and the engineering lines stay 3D, only the surface comes from the photos.
import * as THREE from 'three';
export const VER = 6; // photo files, raise after replacing one
export const AIR = 5; // the photos were made at +5°, no snow
// view: shot of the page; az, el: how the photo's camera differs from that shot
export const SHOTS = [
  { name: 'hero', view: 'hero', az: 1.12, el: 0 },
  { name: 't0', view: 't0', az: 3.08, el: -.75 },
  { name: 't1', view: 't1', az: .9, el: 0 },
  { name: 't2', view: 't2', az: .675, el: 0 },
  { name: 't3', view: 't3', az: .25, el: 0 },
  { name: 's0', view: 's0', az: 1.95, el: -.8 },
  { name: 's3', view: 's3', az: -.669, el: 0 },
  { name: 's4', view: 's4', az: -.875, el: 0 },
  { name: 'p22', view: 'p22', az: -1.062, el: 0 }
];
export const SLOTS = 4; // photos used in one frame: the graphics card reads at most 16 pictures at once
export function skinShader(n) {
  const each = f => Array.from({ length: n }, (_, i) => f(i)).join('\n');
  return {
    uniforms: { tDiffuse: { value: null }, tDepth: { value: null }, uInv: { value: null }, uW: { value: null }, uCam: { value: new THREE.Vector3() }, uReg: { value: null }, uGo: { value: new Array(n).fill(0) }, uSnowy: { value: 0 }, tLive: { value: null }, uOn: { value: 1 }, uShow: { value: 0 },
      ...Object.fromEntries(Array.from({ length: n }, (_, i) => [['tP' + i, { value: null }], ['tZ' + i, { value: null }], ['uM' + i, { value: new THREE.Matrix4() }], ['uE' + i, { value: new THREE.Vector3() }], ['uO' + i, { value: new THREE.Vector4() }]]).flat()) },
    vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `precision highp float; varying vec2 v; uniform sampler2D tDiffuse, tLive; uniform highp sampler2D tDepth; uniform mat4 uInv, uW; uniform vec3 uCam; uniform float uOn, uShow; uniform vec4 uReg[4]; uniform float uGo[${n}], uSnowy;
      ${each(i => `uniform sampler2D tP${i}; uniform highp sampler2D tZ${i}; uniform mat4 uM${i}; uniform vec3 uE${i}; uniform vec4 uO${i};`)}
      const vec2 NF = vec2(3., 1600.); float lin(float z){ return NF.x * NF.y / (NF.y - z * (NF.y - NF.x)); }
      vec4 sum = vec4(0.), patch_ = vec4(0.); float best = 0.;
      void look(sampler2D tP, highp sampler2D tZ, mat4 M, vec3 E, vec3 X, vec3 dir, float D, bool sky, bool cut, float go){
        vec4 c = M * vec4(X, 1.); if (c.w <= 3.) return; vec2 p = c.xy / c.w * .5 + .5; float air = 1.; if (sky) { vec2 h = clamp(p, .004, .996); if (h != p) { air = .1; h.y = .99; } p = h; } vec2 b = min(p, 1. - p); if (min(b.x, b.y) <= 0.) return;
        vec2 e = vec2(1. / 2880., 1. / 1720.); float far = 0., near = 1e5;
        for (int i = 0; i < 4; i++) { vec2 o = vec2(i < 2 ? -1. : 1., i == 0 || i == 2 ? -1. : 1.); float c0 = lin(texture2D(tZ, p + o * e * 1.5).x); far = max(far, c0); near = min(min(near, c0), min(lin(texture2D(tZ, p + o * e * 3.).x), lin(texture2D(tZ, p + o * e * 7.).x))); }
        vec3 r = X - E; float d = length(r), an = acos(clamp(dot(r / d, dir), -1., 1.)) * 57.3;
        float gap = (.35 + c.w * .0035) * (1. + (cut ? 2. : 10.) * exp(-an * an / 1.2)), over = c.w > 1500. ? 0. : c.w - far - gap, hid = (c.w * .018 + 1.2) * (.08 + .92 * exp(-an * an / 60.)); if (over > hid) { if (go > .5 && an < 16.) patch_ = vec4(textureLod(tP, p, 4.).rgb, 1. - smoothstep(4., 16., an)); return; } // something stands in front of it in this photo
        if (cut && c.w < near - .5 - c.w * .003) return; // this photo looks through it: the wall was already cut away there
        float k = exp(-an * an / 130.) + .004, z = D / d; k *= pow(min(z, 1.), 1.6) * smoothstep(.16, .34, z) / (1. + .4 * max(z - 1., 0.)) * (over > 0. ? .16 * (1. - over / hid) + .002 : 1.);  // same side, enough detail; a thin thing right behind borrows from its front
        float rim = step(near + gap * 2., c.w); k *= mix(1., .06, smoothstep(.4, 2.5, an) * rim); if (rim > .5 && c.w > near * 1.05 && c.w < 1500.) k *= 1. - smoothstep(6., 9., an);     // the rim of a nearer house
        if (sky && far < 1500.) air *= .1; k *= sky ? air : smoothstep(0., .16, min(b.x, b.y)) * .97 + .03; k = pow(k, 7.); best = max(best, k); k *= go; sum += vec4(texture2D(tP, p).rgb, 1.) * k;
      }
      // the opened corner of building i: a photo with this building open looks through its wall
      float corner(vec3 X, vec4 r, float s){ return step(X.x, r.x + .5) * step(r.y - .5, X.z) * step(r.z - .5, X.y) * step(X.y, r.w + 1.) * step(r.x - s, X.x) * step(X.z, r.y + s * .85); }
      void main(){
        vec4 live = texture2D(tDiffuse, v); float z = texture2D(tDepth, v).x; vec4 q = uInv * vec4(v * 2. - 1., z * 2. - 1., 1.); vec3 X = (uW * vec4(q.xyz / q.w, 1.)).xyz, dir = X - uCam; float D = length(dir); dir /= D;
        vec4 cr = vec4(corner(X, uReg[0], 45.), corner(X, uReg[1], 60.), corner(X, uReg[2], 60.), corner(X, uReg[3], 60.));
        ${each(i => `if (uGo[${i}] > 0.) look(tP${i}, tZ${i}, uM${i}, uE${i}, X, dir, D, z >= .99999, dot(cr, uO${i}) > .5, uGo[${i}]);`)}
        float a = smoothstep(1e-19, 1e-17, best); vec3 c = mix(mix(live.rgb * vec3(.7, .68, .7), patch_.rgb, patch_.a), sum.rgb / max(sum.a, 1e-24), a); if (uShow > .5) c = mix(vec3(1., 0., .6), c, a);
        if (uSnowy > .01 && z < .99999 && D < 900.) { vec3 n = normalize(cross(dFdx(X), dFdy(X))); float up = smoothstep(.8, .97, abs(n.y)) * (1. - cr.x) * step(.5, X.y); c = mix(c, vec3(.36, .41, .54) + c * .35, up * uSnowy * .75); } // snow on the roofs
        float go = 1. - clamp(texture2D(tLive, v).a, 0., 1.); gl_FragColor = vec4(mix(live.rgb, c, uOn * (1. - go)), 1.); // cars, fans and flows stay live
      }`
  };
}
