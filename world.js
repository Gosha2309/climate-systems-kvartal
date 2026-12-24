// The world behind the page: a quarter of four buildings in the middle of a city, its weather and its engineering systems.
// Everything is drawn by code, no models or textures are loaded.
// createWorld(canvas, { low, progress }) -> { state, frame(dt), resize() }
import * as THREE from 'three';
import { town } from './city/town.js?v=89';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { build, bake, state as S, root, M as MT, LOW, car, reseed, rnd } from './city/kit.js?v=89';
import { whiteLines, CY } from './city/wl.js?v=89';
import { commercial, factory, logistics } from './city/three.js?v=89';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
// the quarter in scene metres: x to the east, z to the south
const QX0 = -134, QX1 = 54, QZ0 = -42, QZ1 = 98, QCX = -40, QCZ = 28, BW = 94, BD = 70;

// ---------------------------------------------------------------- shared shader code
const U = {
  uT: { value: 0 }, uTop: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uGlow: { value: new THREE.Color() }, uSun: { value: new THREE.Vector3(-.6, .22, .5).normalize() },
  uFog: { value: .002 }, uSnow: { value: 1 }, uLeaf: { value: 0 }, uNight: { value: 1 }, uHeat: { value: 0 }, uBlue: { value: 0 }, uTherm: { value: 0 }, uFlow: { value: 0 }, uWarm: { value: new THREE.Color('#ffb066') },
  uLite: { value: 0 }, uLM: { value: null }, uReg: { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) }, uOp: { value: new THREE.Vector4() }, uAct: { value: new THREE.Vector4(1, 1, 1, 1) }, uPxm: { value: .001 }, uCS: { value: null }, uCM: { value: new THREE.Matrix4() }, uSunC: { value: new THREE.Color() }, uEnv: { value: null }
};
const COMMON = /* glsl */`
uniform float uT, uFog, uSnow, uLeaf, uNight, uHeat, uBlue, uTherm, uFlow; uniform vec3 uTop, uHor, uGlow, uSun, uWarm, uSunC; uniform samplerCube uEnv;
vec3 mirror(vec3 d, float blur){ return min(textureLod(uEnv, d, blur).rgb, vec3(6.)); }
float h11(float p){ p = fract(p * .1031); p *= p + 33.33; p *= p + p; return fract(p); }
float h21(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p){ return vn(p) * .55 + vn(p * 2.1 + 7.) * .28 + vn(p * 4.3 + 3.) * .17; }
vec3 skyc(vec3 d){
  float h = max(d.y, 0.); vec3 c = mix(uHor, uTop, pow(clamp(h * 1.9, 0., 1.), .62));
  float s = max(dot(normalize(d), uSun), 0.); return c + uGlow * (pow(s, 3.) * .34 + pow(s, 24.) * .5 + pow(s, 400.) * 3.) * (1. - .5 * h);
}
vec3 thermal(float t){
  t = clamp(t, 0., 1.);
  vec3 c = mix(vec3(.012, .012, .07), vec3(.16, .02, .38), smoothstep(0., .25, t));
  c = mix(c, vec3(.75, .04, .16), smoothstep(.22, .5, t)); c = mix(c, vec3(1., .38, .02), smoothstep(.48, .74, t));
  return mix(c, vec3(1.3, 1.05, .45), smoothstep(.74, 1., t));
}
vec3 finish(vec3 c, vec3 w, vec3 cam, float heat, float edge){
  if (!(c.x >= 0. && c.y >= 0. && c.z >= 0. && c.x + c.y + c.z < 200.)) c = vec3(.05); // one bad pixel would spread through the glow
  vec3 v = w - cam; float d = length(v); v /= d;
  float scan = smoothstep(-1., 1., uTherm * 105. - w.y - 14.);
  c = mix(c, thermal(heat), scan * step(.001, uTherm));
  float line = exp(-abs(uTherm * 105. - w.y - 14.) * 1.6) * step(.001, uTherm) * step(uTherm, .98); c += vec3(1.2, .35, .1) * line * .6;
  c = mix(c, vec3(.010, .020, .040) + vec3(.02, .06, .12) * edge, uBlue);
  float f = 1. - exp(-pow(d * uFog, 2.4)); f *= mix(1., .72, smoothstep(0., 110., w.y));
  vec3 fc = skyc(vec3(v.x, .03, v.z)); fc = mix(fc, vec3(.03, .012, .1), uTherm); fc = mix(fc, vec3(.012, .022, .04), uBlue);
  return mix(c, fc, clamp(f, 0., 1.));
}
`;

const VSH = `attribute vec4 aM, aX; attribute vec2 aR; varying vec4 vM, vX; varying vec2 vR; varying vec3 vW; uniform float uBuilt; uniform float uLeaf, uT;`;
// One material for everything solid. Per vertex: roughness, metal, light, kind; order, -, tone, cell; floor level and height of the room it stands in.
function solidMat(kind, own = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, side: kind === 'car' ? THREE.FrontSide : THREE.DoubleSide });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, { uBuilt: own.uBuilt || { value: 1 }, uI: { value: own.i ?? 0 }, uWipe: own.uWipe || { value: 999 } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VSH).replace('#include <begin_vertex>', `vec3 transformed = position; vM = aM; vX = aX; vR = aR;
        if (aX.x > 0.) { float k = clamp((uBuilt * 1.18 - aX.x) / .16, 0., 1.); k = 1. - pow(1. - k, 3.); transformed.y += (1. - k) * 6.; if (k <= 0.) transformed = vec3(0., -500., 0.); }
        ${kind === 'leaf' ? 'transformed.y -= (1. - uLeaf) * 60.; transformed.x += sin(uT * 1.3 + position.y * 2.) * .04;' : ''}`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        vec4 wq = vec4(transformed, 1.);
        #ifdef USE_INSTANCING
          wq = instanceMatrix * wq;
        #endif
        vW = (modelMatrix * wq).xyz;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vM, vX; varying vec2 vR; varying vec3 vW; uniform vec4 uReg[4], uOp; uniform sampler2D uLM; uniform float uWipe, uLite; uniform int uI;\n${COMMON}`)
      .replace('#include <color_fragment>', `diffuseColor.rgb = vColor.rgb * vColor.rgb; float burn = 0.;
        ${kind === 'lid' ? `{ vec4 q = uReg[uI]; if (vW.x > q.x - .004 || vW.z < q.y + .004 || vW.y < q.z) discard; float w = uWipe + (vn(vW.xz * .35) - .5) * mix(5., .5, uLite); if (vW.y > w) discard; burn = smoothstep(w - .9, w, vW.y) * step(uWipe, q.w); burn *= 1. - smoothstep(.4, .8, abs(normalize(cross(dFdx(vW), dFdy(vW))).y)); }` : ''}
        ${kind === 'car' ? `for (int i = 0; i < 4; i++) { vec4 q = uReg[i]; if (vW.x < q.x && vW.z > q.y && vW.x > q.x - 60. && vW.z < q.y + 48. && q.z < -1. && uOp[i] > .3) discard; }` : `if (uLite > .5) { // photos lie on this surface: cheap light is enough
          { vec3 n = normalize(cross(dFdx(vW), dFdy(vW))); if (dot(n, cameraPosition - vW) < 0.) n = -n; float ins = mod(floor(vM.w * 255. + .5), 20.) > 5. ? 1. : 0.; vec3 c = diffuseColor.rgb;
            vec3 lm = texture2D(uLM, (vW.xz - vec2(${QX0}., ${QZ0}.)) / vec2(${QX1 - QX0}., ${QZ1 - QZ0}.)).rgb; lm *= lm; vec3 l = ins > .5 ? vec3(1., .8, .58) * .55 : uSunC * (.35 + .9 * max(dot(n, uSun), 0.)) + mix(uHor, uTop, .5 + .5 * n.y) * 1.1 + lm * uNight * exp(-max(vW.y, 0.) / 6.5) * (.55 + .6 * max(n.y, 0.)) * 1.75 * step(-1., vW.y);
            c = c * l + vColor.rgb * vColor.rgb * vM.z * 12.1 * mix(.7, 1., uNight); float eg = 1. - abs(dot(normalize(cameraPosition - vW), n)); gl_FragColor = vec4(finish(c, vW, cameraPosition, ins > .5 ? .5 : .15, eg * eg), 1. - min(burn * 1.6, 1.)); if (burn > 0.) gl_FragColor.rgb += vec3(1.6, .95, .5) * burn; return; } }`}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vM.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vM.y;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        float kk = floor((vM.w * 255. + .5) / 20.), inside = mod(floor(vM.w * 255. + .5), 20.) > 5. ? 1. : 0.;
        { vec3 gn = inverseTransformDirection(normal, viewMatrix), an = abs(gn); vec2 tu = an.y > .6 ? vW.xz : an.x > .6 ? vec2(vW.y, vW.z) : vec2(vW.y, vW.x); float px = length(fwidth(vW)), H = 0., far = smoothstep(.16, .03, px), mid = smoothstep(.6, .12, px);
          if (kk > 5.5 && kk < 6.5) { // wood: boards with their own tone, long grain, thin joints
            float w = .19, b = floor(tu.y / w), t = h11(b * 1.7 + 3.), e = abs(fract(tu.y / w) - .5) * 2., L = 1.9 + t, bt = h11(floor(tu.x / L + t * 9.) + b * 7.); float g = fbm(vec2(tu.x * 1.3 + b * 13., tu.y * 34.)), ring = .5 + .5 * sin((tu.y * 26. + fbm(vec2(tu.x * .9 + b * 5., tu.y * 5.)) * 9.));
            diffuseColor.rgb *= mix(1., (.72 + .42 * bt) * (.8 + .32 * g + .12 * ring), mid) * mix(1., 1. - .55 * smoothstep(.93, .99, e), far); roughnessFactor = mix(roughnessFactor, clamp(roughnessFactor * (.62 + .7 * g), .12, 1.), far); H = (g * .0016 - .003 * smoothstep(.9, 1., e)) * far;
          } else if (kk > 6.5 && kk < 7.5) { // stone: clouds, veins, large plates
            vec2 q = tu * .75; float f = fbm(q + fbm(q * 1.9 + 4.) * 1.6), v = 1. - smoothstep(0., .07, abs(f - .5)), v2 = 1. - smoothstep(0., .035, abs(fbm(q * 2.3 + 9.) - .52)); vec2 pl = tu / vec2(1.2, 1.2), pf = abs(fract(pl) - .5) * 2.; float pid = h21(floor(pl)), j = smoothstep(.985, .996, max(pf.x, pf.y));
            diffuseColor.rgb *= mix(1., (.86 + .24 * f) * (1. - .2 * v - .08 * v2) * (.93 + .12 * pid) * (1. - .4 * j * far), mid); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.04, .98, .9), v * .6); roughnessFactor = clamp(roughnessFactor * (.8 + .4 * f), .1, 1.); H = -.002 * j * far;
          } else if (kk > 7.5 && kk < 8.5) { // cast concrete: stains, formwork sheets, tie holes
            float st = fbm(tu * .55 + 3.), sp = vn(tu * 26.), dr = vn(vec2(tu.x * .5, tu.y * 5.)); vec2 pl = tu / vec2(1.5, 3.), pf = fract(pl); float j = smoothstep(.988, .997, max(abs(pf.x - .5), abs(pf.y - .5)) * 2.), hole = smoothstep(.045, .03, length((abs(pf - .5) - vec2(.28, .38)) * vec2(1.5, 3.))); float wall = step(an.y, .6);
            diffuseColor.rgb *= mix(1., (.8 + .36 * st) * (.95 + .1 * sp * far) * (1. - .1 * dr * wall) * (1. - (.34 * j + .4 * hole * wall) * far), mid); roughnessFactor = clamp(roughnessFactor * (.72 + .5 * st), .1, 1.); H = (sp * .0007 - .003 * j - .004 * hole * wall) * far;
          } else if (kk > 8.5 && kk < 9.5) { // sheet metal: folded seams, a slight wave, brushed gloss
            float w = .62, e = abs(fract(tu.y / w) - .5) * 2., wv = vn(tu * vec2(1.1, 2.3)), id = h11(floor(tu.y / w)); diffuseColor.rgb *= mix(1., (.93 + .12 * id) * (1. - .42 * smoothstep(.94, .985, e) * far), mid); roughnessFactor = clamp(roughnessFactor * (.75 + .5 * vn(tu * vec2(3., 60.))), .08, 1.); H = (wv * .012 + .006 * smoothstep(.9, 1., e)) * far;
          } else if (kk > 1.5 && kk < 2.5) { // crowns: torn edges, clumps of leaves, dark inside
            vec2 q = vW.xz * 3.1 + vW.y * vec2(2.3, -1.9); float a = vn(q), b = vn(q * 2.9 + 5.), eg = 1. - abs(dot(normalize(cameraPosition - vW), gn)); if (a * .55 + b * .45 < eg * .62 - .1) discard; float t = a * .5 + b * .5; diffuseColor.rgb *= vec3(.62, .66, .5) * (.45 + 1.1 * t); gn = normalize(gn + (vec3(vn(q * 1.7 + 9.), t, vn(q * 1.7 + 21.)) - .5) * 1.7); normal = normalize((viewMatrix * vec4(gn, 0.)).xyz); }
          else if (kk < .5) { float n = fbm(tu * 1.9); diffuseColor.rgb *= mix(1., 1. + (n - .5) * .22 * smoothstep(.5, .85, roughnessFactor), mid); roughnessFactor = clamp(roughnessFactor * (.82 + .36 * n), .06, 1.); }
          else if (kk > 3.5 && kk < 4.5) { float n = fbm(tu * .35), w = smoothstep(.3, .75, n); roughnessFactor = mix(.6, .3, w * (1. - .6 * uLeaf)); diffuseColor.rgb *= mix(1.06, .88, w) * (.9 + .2 * vn(tu * 30.) * far); H = vn(tu * 30.) * .0016 * far * (1. - w); }
          if (H != 0. || far > 0.) { vec3 dx = dFdx(vW), dy = dFdy(vW), r1 = cross(dy, gn), r2 = cross(gn, dx); float dt = dot(dx, r1); vec3 gr = sign(dt) * (dFdx(H) * r1 + dFdy(H) * r2); vec3 nn = abs(dt) * gn - gr; if (dot(nn, nn) > 1e-20) normal = normalize((viewMatrix * vec4(normalize(nn), 0.)).xyz); }
        }`)
      .replace('#include <emissivemap_fragment>', `
        vec3 wn = inverseTransformDirection(normal, viewMatrix);
        if (kk > 1.5 && kk < 2.5 && inside < .5) { diffuseColor.rgb = mix(diffuseColor.rgb * vec3(.72, .6, .5), diffuseColor.rgb, .35 + .65 * uLeaf); }
        if (kk > 2.5 && kk < 3.5) { diffuseColor.rgb = mix(vec3(.085, .07, .04), diffuseColor.rgb, .25 + .75 * uLeaf) * (.7 + .6 * fbm(vW.xz * .8)); }
        float grain = vn(vW.xz * 1.7 + vW.y) * .5 + vn(vW.xz * 7. + vW.y * 5.) * .5; if (inside < .5) diffuseColor.rgb *= .86 + .28 * grain;
        if (inside < .5) { float sl = kk > 3.5 && kk < 4.5 ? .52 : 1.; float sn = smoothstep(.5, .85, wn.y) * smoothstep(1. - uSnow * 1.1, 1.3 - uSnow * 1.1, .2 + .55 * fbm(vW.xz * .23 + vW.y * .1) + .2 * vn(vW.xz * 2.3)); sn *= (1. - step(.02, vM.z)) * step(-1., vW.y) * mix(.34, .93, step(.9, sl));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86, .88, .92), sn); roughnessFactor = mix(roughnessFactor, .85, sn); metalnessFactor *= 1. - sn; }`)
      .replace('#include <opaque_fragment>', `float hv = .13;
        if (inside > .5) { // the lamp under the ceiling of the room this point belongs to
          float C = max(vX.w * 25.5, 2.), h = max(vR.y, 2.); vec2 cid = floor(vW.xz / C); vec3 lp = vec3((cid.x + .5) * C, vR.x + h - .35, (cid.y + .5) * C), tl = lp - vW; float d2 = dot(tl, tl), id = h21(cid + floor(vR.x) * 7.7), home = 1. - step(.05, vX.z);
          float lt = mix(1., mix(.3, 1., step(.14, id)), home); vec3 tint = mix(mix(vec3(1., .74, .5), vec3(1., .85, .68), home > .5 ? id : .6), vec3(.96, .97, 1.), vX.z);
          float fall = 1. / (1. + d2 * 3.2 / (h * h + C * C * .5)); vec3 room, rl = tint * lt * (fall * (.42 + 1.25 * max(dot(wn, normalize(tl)), 0.)) + .10);
          float up = clamp((vW.y - vR.x) / h, 0., 1.); rl *= mix(.5, 1., smoothstep(0., .16, up)) * mix(1., .8, smoothstep(.86, 1., up)); { vec3 rv = reflect(-normalize(cameraPosition - vW), wn); float gl = 1. - roughnessFactor, sp = pow(max(dot(rv, normalize(tl)), 0.), mix(6., 90., gl * gl)); float fz = .04 + .5 * pow(1. - max(dot(-rv, -wn), 0.), 5.); room = tint * lt * (sp * gl * gl * 1.1 + (smoothstep(-.5, .9, rv.y) * .34 + .7 * smoothstep(.35, .6, rv.y) * smoothstep(.34, .5, abs(fract((vW.x + rv.x * 3.) / C) - .5))) * gl) * mix(vec3(fz), diffuseColor.rgb, metalnessFactor); }
          outgoingLight = outgoingLight * mix(.8, .3, uNight) + (diffuseColor.rgb * rl * (1. - .55 * metalnessFactor) + room) * mix(1.1, 1.75, uNight); hv = .46 + .26 * fall + .1 * up;
        } else {
          vec3 lm = texture2D(uLM, (vW.xz - vec2(${QX0}., ${QZ0}.)) / vec2(${QX1 - QX0}., ${QZ1 - QZ0}.)).rgb; lm *= lm; outgoingLight += diffuseColor.rgb * lm * uNight * exp(-max(vW.y, 0.) / 6.5) * (.55 + .6 * max(wn.y, 0.)) * 1.75 * step(-1., vW.y);
          outgoingLight += diffuseColor.rgb * uSunC * (.11 * (.5 - .5 * wn.y) + .05); vec3 cw = vec3(.8, .62, .46); outgoingLight += diffuseColor.rgb * cw * uNight * .10 * (.5 - .5 * wn.y + .3); if (vW.y < -.4) { float st = .8 + .35 * vn(vec2((vW.x + vW.z) * .25, vW.y * 2.4)); outgoingLight += diffuseColor.rgb * vec3(1., .82, .62) * st * 1.05 * exp((vW.y + .4) / 16.); } hv = .1 + .12 * max(lm.r, 0.) + .08 * (1. - abs(wn.y));
        }
        outgoingLight += vColor.rgb * vColor.rgb * vM.z * 12.1 * mix(.7, 1., uNight); hv = max(hv, min(vM.z * 6., .9)); if (kk > 4.5 && kk < 5.5) hv = .66 + .16 * vn(vW.xz * .9 + vW.y * .6); outgoingLight += vec3(.5, 1.1, 2.) * burn * 1.8;
        ${QX0};
        vec3 vv = normalize(cameraPosition - vW); float eg = 1. - abs(dot(vv, wn)); eg *= eg; outgoingLight = finish(outgoingLight, vW, cameraPosition, hv, eg);
        #include <opaque_fragment>
        ${kind === 'lid' ? 'gl_FragColor.a = 1. - min(burn * 1.6, 1.);' : ''}`.replace(`${QX0};`, ''));
  };
  m.customProgramCacheKey = () => 'solid' + kind; return m;
}
// Glass mirrors the weather at a slant and shows the rooms straight on
const glassMat = (lid, i, uWipe) => new THREE.ShaderMaterial({
  uniforms: { ...U, uWipe, uI: { value: i } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
  vertexShader: `attribute vec4 color; varying vec4 vC; varying vec3 vW, vN; void main(){ vC = color; vN = normal; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: `${COMMON} uniform vec4 uReg[4]; uniform float uWipe, uLite; uniform int uI; varying vec4 vC; varying vec3 vW, vN; void main(){
    ${lid ? 'vec4 q = uReg[uI]; if (vW.x > q.x || vW.z < q.y || vW.y < q.z) discard; float w = uWipe + (vn(vW.xz * .35) - .5) * mix(5., .5, uLite); if (vW.y > w) discard; float burn = smoothstep(w - .9, w, vW.y) * step(uWipe, q.w);' : 'float burn = 0.;'}
    vec3 V = normalize(vW - cameraPosition), N = normalize(vN); if (dot(V, N) > 0.) N = -N; float fr = .07 + .93 * pow(clamp(1. - dot(-V, N), 0., 1.), 4.2); vec3 R = reflect(V, N); R += (vec3(h21(floor(vW.xz * .7) + floor(vW.y / 3.1)), 0., h21(floor(vW.zx * .7) + 3.)) - .5) * .05;
    R.xz += (vn(vW.xz * .9 + vW.y * .7) - .5) * .02; R = normalize(R); vec3 sk = mirror(R, 0.) * 1.1; sk += uSunC * pow(max(dot(R, uSun), 0.), 700.) * 14.;
    vec3 c = mix(vC.rgb * vC.rgb * sk, sk, fr); float a = clamp(vC.a + fr * .9, 0., .95); a = mix(a, .85, uTherm); a = mix(a, .05, uBlue); c = finish(c, vW, cameraPosition, .5 + .12 * vn(vW.xz * .6 + vW.y), fr); c += vec3(.5, 1.1, 2.) * burn * 1.6; a = max(a, burn); gl_FragColor = vec4(c, a); }`
});

// ---------------------------------------------------------------- moving air and water: every run is a chain of flat ribbons that face the camera
const FL = { // colour, width in metres, dash length, speed, fades to the end, system (0 heating, 1 cooling, 2 ventilation, 3 car park)
  sup: ['#2f9dff', .1, 3.2, 3.4, 0, 2], exh: ['#ff8a35', .1, 3.2, 3.4, 0, 2], ref: ['#5fe0ff', .07, 2.2, 2.6, 0, 1], heat: ['#ff3a22', .09, 2.6, 2.6, 0, 0], ret: ['#2f78ff', .09, 2.6, 2.6, 0, 0], air: ['#8fd6ff', .06, 1.2, 1.9, 1, 2], cold: ['#a9ecff', .05, 1, 1.6, 1, 1], jet: ['#b8dcff', .1, 1.8, 4.2, 1, 3], rise: ['#ff8248', .05, 1.1, 1.2, 1, 0], floorX: ['#ff7030', .035, 1.6, .9, 0, 0], steam: ['#e8e8ee', .05, .8, .9, 1, 2], curtain: ['#bfe8ff', .06, 1.1, 3, 1, 0], supR: ['#2f9dff', .16, 2.6, 3, 0, 2], exhR: ['#ff8a35', .16, 2.6, 3, 0, 2], freshR: ['#5fe89a', .16, 2.6, 3, 0, 2], exhUp: ['#ffa050', .06, 1.1, 1.6, 1, 2], geo: ['#7fc4a0', .08, 2, 1.5, 0, 0], plume: ['#ffcfa8', .12, 1.8, 2.2, 1, 2]
};
// moving things mark their pixels in alpha, there skin.js shows them instead of the photo
const GLOW = { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor }, MOVE = { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.ZeroFactor };
const flowMat = (i, uBuilt, over) => new THREE.ShaderMaterial({
  uniforms: { ...U, uI: { value: i }, uBuilt }, transparent: true, depthWrite: false, depthTest: !over, ...GLOW, side: THREE.DoubleSide,
  vertexShader: `attribute vec3 a, b; attribute vec4 info, look; attribute vec3 col; uniform float uPxm; varying vec4 vI; varying vec2 vU; varying vec3 vC; varying float vS;
    void main(){ vec3 p = mix(a, b, position.x), d = normalize(b - a), v = cameraPosition - p; float dist = length(v); vec3 s = normalize(cross(d, v / dist)); float w = max(look.x, dist * uPxm * 1.5); p += s * position.y * w + d * (position.x - .5) * w * .6; vU = vec2(mix(info.x, info.y, position.x), position.y); w *= .7; vI = vec4(info.z, look.yzw); vC = col; vS = info.w; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
  fragmentShader: `uniform float uT, uFlow, uBuilt; uniform vec4 uOp, uAct; uniform int uI; varying vec4 vI; varying vec2 vU; varying vec3 vC; varying float vS;
    void main(){ float k = fract(vU.x / vI.y * .55 - uT * vI.z / vI.y * .55 + vI.x * 7.3); float a = pow(k, 3.) * smoothstep(1., .94, k) + .13; float sy = abs(vI.w), t = vU.x / max(vS, .01); if (vI.w < 0.) a *= smoothstep(1., .35, t); int g = int(sy - .5); a *= .55 * uAct[g] * uFlow * smoothstep(.35, 1., uOp[uI]) * smoothstep(.9, 1., uBuilt); a *= smoothstep(1., .3, abs(vU.y)); if (a < .004) discard; gl_FragColor = vec4(vC * a * 2.6 * ${over ? '.5' : '1.'}, min(a * ${over ? '2.' : '4.'}, 1.)); }`
});
function flowMesh(list, ox, oz, mat) {
  const P = [], Q = [], I = [], L = [], K = [], c = new THREE.Color();
  for (const f of list) { const s = FL[f.type]; if (!s) continue; let len = 0; const pts = f.pts.map(p => [p[0] + ox, p[2], oz - p[1]]), sg = []; for (let i = 0; i + 1 < pts.length; i++) { const l = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1], pts[i + 1][2] - pts[i][2]); if (l < .01) continue; sg.push([i, len, len + l]); len += l; } const ph = rnd(); c.set(s[0]); for (const [i, a, b] of sg) { P.push(...pts[i]); Q.push(...pts[i + 1]); I.push(a, b, ph, len); L.push(s[1], s[2], s[3], (s[4] ? -1 : 1) * (s[5] + 1)); K.push(c.r, c.g, c.b); } }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); for (const [n, v, k] of [['a', P, 3], ['b', Q, 3], ['info', I, 4], ['look', L, 4], ['col', K, 3]]) g.setAttribute(n, new THREE.InstancedBufferAttribute(new Float32Array(v), k)); g.instanceCount = P.length / 3; const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = 6; return m;
}

// ---------------------------------------------------------------- trees
function paintGeo(g, k) { const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }
function tree(lite) { // one bare tree, reused many times; leaves are a second mesh that grows with the warmth
  const wood = [], leaf = [], v = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const grow = (p, d, len, r, lv) => {
    const e = p.clone().addScaledVector(d, len), g = new THREE.CylinderGeometry(r * .66, r, len, lite ? 3 : lv < 2 ? 7 : 4, 1, true);
    g.translate(0, len / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, d)); g.translate(p.x, p.y, p.z); wood.push(g);
    if (lv >= (lite ? 2 : 3)) for (let i = 0; i < (lite ? 5 : 11); i++) { const q = new THREE.PlaneGeometry(.46, .32), s = (.7 + rnd() * .7) * (lite ? 2.5 : 1); q.scale(s, s, s); q.rotateX(rnd() * 6); q.rotateY(rnd() * 6); const c = p.clone().lerp(e, rnd()).add(v.set(rnd() - .5, rnd() - .5, rnd() - .5).multiplyScalar(1.35)); q.translate(c.x, c.y, c.z); leaf.push(paintGeo(q, new THREE.Color().setHSL(.25 + rnd() * .06, .4, .12 + rnd() * .12))); }
    if (lv > (lite ? 2 : 3)) return; const n = lv ? 3 : 4;
    for (let i = 0; i < n; i++) { const a = i / n * 6.28 + rnd() * 1.2, t = .42 + rnd() * .3, nd = d.clone().multiplyScalar(Math.cos(t)).add(v.set(Math.cos(a), .25, Math.sin(a)).multiplyScalar(Math.sin(t))).normalize(); grow(p.clone().lerp(e, i ? .55 + rnd() * .45 : 1), nd, len * (.62 + rnd() * .16), r * .6, lv + 1); }
  };
  grow(new THREE.Vector3(), up.clone(), 2.5, .16, 0); return { wood: mergeGeometries(wood), leaf: mergeGeometries(leaf) };
}

// ---------------------------------------------------------------- weather by temperature
const C = s => new THREE.Color(s), SKY = [ // temperature, top, horizon, glow, sun colour, sun power, fill, fog, night
  [-20, C('#050d1c'), C('#2c4464'), C('#8a5a48'), C('#9dbdf0'), 1.0, .34, .0062, 1],
  [-5, C('#060f22'), C('#33496b'), C('#e07a48'), C('#a4c0f2'), 1.15, .34, .0046, 1],
  [6, C('#071226'), C('#3a4d6c'), C('#f0823f'), C('#a8c2ee'), 1.15, .34, .0040, 1],
  [18, C('#0a1a34'), C('#4a5a78'), C('#ff9a50'), C('#b0c6ea'), 1.3, .38, .0032, .98],
  [38, C('#0d2040'), C('#5d6280'), C('#ff9448'), C('#bccbe8'), 1.45, .4, .0028, .94]
];
function weather(t) {
  let i = 0; while (i < SKY.length - 2 && t > SKY[i + 1][0]) i++; const a = SKY[i], b = SKY[i + 1], k = clamp((t - a[0]) / (b[0] - a[0]));
  return a.map((v, j) => typeof v === 'number' ? mix(v, b[j], k) : v.clone().lerp(b[j], k));
}


// The four corners of the quarter: how each building is placed and which part of it opens
const SITES = [
  { fn: whiteLines, ox: 0, oy: 0, cut: { x: 0, y: CY }, top: 98, bottom: -14 },
  { fn: commercial, ox: -87, oy: 7, cut: { x: 6, y: 0 }, top: 66, bottom: -8, auto: true },
  { fn: factory, ox: 7, oy: -63, cut: { x: -36 + 5 * 64 / 7, y: 10, z: .3 }, top: 22, bottom: 0, auto: true },
  { fn: logistics, ox: -87, oy: -63, cut: { x: 10.4, y: 14, z: .3 }, top: 20, bottom: 0, auto: true }
];
// photos are unpacked off the main thread while the city is being built; boot.files: already on their way since the first line of the page
const phoneView = () => matchMedia('(max-width: 760px)').matches, partOf = (s, shots) => phoneView() && s !== shots[0] ? Math.min(.28, Math.max(0, s.cx - .36)) : -1; // a phone gets 72% of the photo's width, all it can show
export function decode(shots, VER, low) {
  const get = f => (window.boot && boot.files[f]) || fetch(`photo/${f}?v=${VER}`).then(r => { if (!r.ok) throw Error(f); return r.blob(); });
  const one = async s => { const m = partOf(s, shots) >= 0, f = s.name + (m ? '-m' : ''), o = { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none', ...(low && !m ? { resizeWidth: 2160, resizeHeight: 1290, resizeQuality: 'high' } : {}) }; try { return await createImageBitmap(await get(f + '.avif'), o); } catch { return createImageBitmap(await get(f + '.webp'), o); } };
  const lanes = Array.from({ length: low ? 2 : 3 }, () => Promise.resolve()); return shots.map((s, i) => { const k = i % lanes.length, p = lanes[k].then(() => one(s)); lanes[k] = p.catch(() => {}); return p; });
}
export async function createWorld(canvas, { low = false, fixed = false, breathe = () => new Promise(r => setTimeout(r)), progress = () => {} } = {}) {
  LOW.on = low; const ph = matchMedia('(max-width: 760px)').matches;
  const R = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  R.toneMapping = THREE.AgXToneMapping; R.toneMappingExposure = 1.4; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.shadowMap.autoUpdate = false; let shKey = '';
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 3, 1600);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1200, 32, 20), new THREE.ShaderMaterial({ uniforms: U, side: THREE.BackSide, depthWrite: false,
    vertexShader: `varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `${COMMON} varying vec3 vD; void main(){ vec3 d = normalize(vD); vec3 c = skyc(d); vec2 q = d.xz / (abs(d.y) + .22); float cl = fbm(q * 1.4 + uT * .006); c = mix(c, uHor * 1.05 + uGlow * .1, smoothstep(.45, .85, cl) * smoothstep(.02, .3, d.y) * .5);
      vec2 g = floor(d.xz / (d.y + .4) * 620.); c += step(.9988, h21(g)) * smoothstep(.12, .5, d.y) * uNight * .35 * (1. - smoothstep(.4, .7, cl));
      c = mix(c, vec3(.03, .012, .1) * (1. + d.y), uTherm); c = mix(c, vec3(.012, .022, .04), uBlue); gl_FragColor = vec4(c, 1.); }` }));
  sky.frustumCulled = false; scene.add(sky);

  const sun = new THREE.DirectionalLight(0xffffff, 1), fill = new THREE.HemisphereLight(0xffffff, 0x222222, 1); sun.castShadow = true; sun.shadow.mapSize.set(low ? 1024 : 4096, low ? 1024 : 4096);
  Object.assign(sun.shadow.camera, { left: -150, right: 150, top: 130, bottom: -110, near: 10, far: 520 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .3; sun.shadow.radius = 2.6; scene.add(sun, sun.target, fill); sun.target.position.set(QCX, 10, QCZ);

  // the four buildings
  const fans = [], own = []; S.trees = []; S.lamps = [];
  for (const [i, s] of SITES.entries()) {
    const b = await build(i, s.fn, s.ox, s.oy, s.cut, { auto: s.auto, fans, seed: 7 + i }); const o = { uBuilt: { value: 1 }, uWipe: { value: 999 }, i, s }; own.push(o);
    U.uReg.value[i].set(s.cut.x + s.ox, -s.cut.y - s.oy, s.cut.z ?? -50, s.top);
    const put = (g, m, cast, ro) => { if (!g.i) return null; const q = new THREE.Mesh(g.geo(), m); q.castShadow = cast; q.receiveShadow = cast; q.renderOrder = ro || 0; scene.add(q); return q; };
    o.base = put(b.base.solid, solidMat('base', o), true); put(b.base.glass, glassMat(false, i, o.uWipe), false, 3);
    o.lid = [put(b.lid.solid, solidMat('lid', o), true), put(b.lid.glass, glassMat(true, i, o.uWipe), false, 4)].filter(Boolean);
    o.flows = [flowMesh(b.flows.filter(f => !f.on), s.ox, -s.oy, flowMat(i, o.uBuilt, false)), flowMesh(b.flows.filter(f => f.on), s.ox, -s.oy, flowMat(i, o.uBuilt, true))]; scene.add(...o.flows); o.tris = (b.base.solid.i + b.base.glass.i + b.lid.solid.i + b.lid.glass.i) / 3; progress((i + 1) / 6); await breathe();
  }

  // light that street lamps and shop windows throw on the ground, painted once from above
  { const c = document.createElement('canvas'), k = 8; c.width = (QX1 - QX0) * k; c.height = (QZ1 - QZ0) * k; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); x.globalCompositeOperation = 'lighter';
    for (const [a, b, r, col, al] of S.lamps) { const X = (a - QX0) * k, Y = (-b - QZ0) * k, g = x.createRadialGradient(X, Y, 0, X, Y, r * k); g.addColorStop(0, `rgba(${col},${al})`); g.addColorStop(.35, `rgba(${col},${al * .5})`); g.addColorStop(1, `rgba(${col},0)`); x.fillStyle = g; x.fillRect(X - r * k, Y - r * k, r * 2 * k, r * 2 * k); }
    const t = new THREE.CanvasTexture(c); t.flipY = false; t.anisotropy = 4; U.uLM.value = t; }

  // the city around: the same grid of blocks, simpler houses, street light in lines
  const city = (geo, frag, extra) => { const m = new THREE.ShaderMaterial({ uniforms: U, vertexShader: `varying vec3 vW, vN, vS, vD; varying vec4 vC;
      #ifdef USE_INSTANCING
        attribute vec4 iC;
      #endif
      void main(){ vec4 q = vec4(position, 1.); vN = normal; vS = vD = vec3(0.); vC = vec4(0.);
      #ifdef USE_INSTANCING
        q = instanceMatrix * q; vS = vec3(instanceMatrix[3].x, instanceMatrix[3].y + instanceMatrix[1].y, instanceMatrix[3].z); mat3 im = mat3(instanceMatrix); vD = vec3(length(im[0]), length(im[1]), length(im[2])); vC = iC; vN = normalize(im * (normal / (vD * vD)));
      #endif
      vW = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }`, fragmentShader: `${COMMON} varying vec3 vW, vN, vS, vD; varying vec4 vC; uniform sampler2D uCS; uniform mat4 uCM; float shade(vec3 p){ vec3 k = (uCM * vec4(p, 1.)).xyz * .5 + .5; if (k.x < 0. || k.x > 1. || k.y < 0. || k.y > 1.) return 1.; float an = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 6.283, zb = 0., n = 0.;
        for (int i = 0; i < 4; i++) { float t = an + float(i) * 2.4, r = sqrt((float(i) + .5) / 4.) * .0045; float z = texture2D(uCS, k.xy + vec2(cos(t), sin(t)) * r).x; if (z < k.z - .0012) { zb += z; n++; } } if (n < .5) return 1.; float w = clamp((k.z - zb / n) * .05, .0003, .0045), a = 0.;
        for (int i = 0; i < 7; i++) { float t = an + float(i) * 2.4, r = sqrt((float(i) + .5) / 7.) * w; a += step(k.z - .0012, texture2D(uCS, k.xy + vec2(cos(t), sin(t)) * r).x); } return a / 7.; } void main(){ vec3 N = normalize(vN); vec3 amb = mix(uHor, uTop, .62 + .2 * N.y) * .74 + uSunC * .045 * (1. - .6 * N.y), sn = vec3(.84, .86, .9); float dl = max(dot(N, uSun), 0.) * (1. - uBlue); if (dl > .001) dl *= shade(vW + N * .35); ${frag} vec3 vv = normalize(cameraPosition - vW); float eg = 1. - abs(dot(vv, N)); gl_FragColor = vec4(finish(c, vW, cameraPosition, hv, eg), 1.); }` }); const o = extra(geo, m); o.frustumCulled = false; scene.add(o); return o; };
  city(new THREE.PlaneGeometry(2400, 2400).rotateX(-Math.PI / 2).translate(0, -.04, 0), `if (vW.x > ${QX0}. && vW.x < ${QX1}. && vW.z > ${QZ0}. && vW.z < ${QZ1}.) discard;
      vec2 q = abs(fract((vW.xz - vec2(${QX0}., ${QZ0}.)) / vec2(${BW}., ${BD}.) + .5) - .5) * vec2(${BW}., ${BD}.); float rd = min(q.x, q.y); float road = 1. - smoothstep(6.2, 6.5, rd), walk = (1. - smoothstep(9.4, 9.8, rd)) * (1. - road); float n = fbm(vW.xz * .13);
      vec3 yard = mix(vec3(.07, .06, .045), vec3(.09, .13, .04), uLeaf) * (.7 + .6 * n); vec3 g = mix(yard, vec3(.17, .165, .16), walk); float s = smoothstep(1. - uSnow * 1.1, 1.15 - uSnow * 1.1, .3 + n * .8 - road * .85 - walk * .1); g = mix(mix(g, vec3(.022, .024, .027), road), sn, s * .95);
      float ln = road * step(abs(rd), .12) * step(.4, fract((q.x < q.y ? vW.z : vW.x) / 6.)); g = mix(g, vec3(.6), ln * .6);
      float zb = step(6.9, max(q.x, q.y)) * step(max(q.x, q.y), 9.9) * step(min(q.x, q.y), 5.8) * step(.5, fract((q.x < q.y ? vW.x : vW.z) / 1.1)); g = mix(g, vec3(.55), zb * road * .8);
      float sp = 23.5; vec2 l1 = vec2((abs(fract(vW.z / sp) - .5) - .5) * sp, q.x - 7.6), l2 = vec2((abs(fract(vW.x / sp) - .5) - .5) * sp, q.y - 7.6); float lamp = smoothstep(17., 7., q.x) / (1. + dot(l1, l1) * .075) + smoothstep(17., 7., q.y) / (1. + dot(l2, l2) * .075) + .10 * smoothstep(24., 4., rd);
      vec3 c = g * (amb + dl * uSunC) + g * uWarm * lamp * uNight * 1.25; { vec3 V = normalize(vW - cameraPosition), Rr = reflect(V, N); float wet = road * smoothstep(.25, .8, fbm(vW.xz * .09 + 3.)) * (1. - .75 * uLeaf) * (1. - s * .5); c = mix(c, mirror(normalize(Rr + vec3(0., .02, 0.)), 3.), wet * (.05 + .75 * pow(1. - abs(V.y), 4.))); } float hv = .1 + lamp * .1;`, (g, m) => new THREE.Mesh(g, m));
  const TW = town({ QX0, QZ0, BW, BD, low }), many = (_, list, at) => (g, m) => { g.setAttribute('iC', new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap(o => [...o[6], o[7]])), 4)); const q = new THREE.InstancedMesh(g, m, list.length), X = new THREE.Matrix4(), T = new THREE.Matrix4(); list.forEach((o, i) => { X.makeScale(o[3], o[4], o[5]); if (at) at(X, o); q.setMatrixAt(i, X.setPosition(o[0], o[1], o[2])); }); q.castShadow = true; q.layers.enable(1); return q; };
  const unit = new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0), SNOWY = `float s = smoothstep(.5, .8, N.y) * smoothstep(1. - uSnow, 1.25 - uSnow, .35 + .5 * fbm(vW.xz * .3));`, LITE = `(amb * (.74 + .3 * N.y + .06 * N.x) + dl * uSunC)`;
  // houses: every window has a room behind it, worked out for each pixel from the direction of the look
  city(unit.clone(), `float st = floor(vC.w + .5), top = vS.y, y0 = top - vD.y, side = 1. - step(.5, abs(N.y)), g0 = y0 < 1. ? 4.2 : 0.; bool ew = abs(N.x) > .5; vec3 Tn = ew ? vec3(0., 0., 1.) : vec3(1., 0., 0.); float sz = ew ? vD.z : vD.x, al = (ew ? vW.z - vS.z : vW.x - vS.x) + sz * .5, id = h21(floor(vS.xz * 3.)), ground = step(vW.y - y0, g0);
      vec2 cell = st < 1. ? vec2(3., 3.) : st < 2. ? vec2(4.2, 3.4) : st < 3. ? vec2(1.8, 3.5) : st < 4. ? vec2(2.6, 3.4) : vec2(3.2, 3.2); float nc = max(1., floor(sz / cell.x + .5)); cell.x = sz / nc; vec2 uv = vec2(al / cell.x, (vW.y - y0 - g0) / cell.y), cc = floor(uv), f = fract(uv); float r = h21(cc + floor(vS.xz) + N.xz * 9.), cur = h21(cc * 3.1 + vS.x);
      vec4 wb = st < 1. ? vec4(.2, .8, .28, .82) : st < 2. ? vec4(.02, .98, .3, .88) : st < 3. ? vec4(.05, .95, .05, .9) : st < 4. ? vec4(.27, .73, .2, .84) : (h21(cc + id) > .5 ? vec4(.08, .92, .06, .86) : vec4(.3, .7, .06, .86)); vec2 aa = fwidth(uv) * .75 + .001; float dst = smoothstep(.5, .16, max(aa.x, aa.y));
      float win = smoothstep(wb.x - aa.x, wb.x + aa.x, f.x) * smoothstep(wb.y + aa.x, wb.y - aa.x, f.x) * smoothstep(wb.z - aa.y, wb.z + aa.y, f.y) * smoothstep(wb.w + aa.y, wb.w - aa.y, f.y) * side * (1. - ground) * step(vW.y, top - .7);
      vec2 wp = (f - wb.xz) / (wb.yw - wb.xz); float bars = st < 3. && st > 1. ? smoothstep(.0, .02, wp.y) : smoothstep(.02, .035, abs(wp.x - .5)) * smoothstep(.03, .05, abs(wp.y - .72) + step(4., st)) * smoothstep(.02, .05, min(min(wp.x, 1. - wp.x), min(wp.y, 1. - wp.y))); bars = mix(1., bars, dst);
      vec3 base = vC.rgb * (.84 + .3 * fbm(vec2(al, vW.y) * .35)); if (side > .5) { base *= 1. - .3 * dst * (st < 1. ? max(smoothstep(.02, .008, min(f.x, 1. - f.x)), smoothstep(.02, .008, min(f.y, 1. - f.y))) : 0.); if (st > 2.5 && st < 3.5) base *= 1. - .16 * dst * step(.5, fract(vW.y * 3.2)) * smoothstep(.12, .05, aa.y); base *= 1. - .22 * exp(-max(vW.y - y0, 0.) * .5); vec2 o = max(wb.xz - f, f - wb.yw) * cell; float fr = smoothstep(.22, .16, max(o.x, o.y)) * (1. - win) * dst * (1. - ground) * step(vW.y, top - .7); base = mix(base, base * 1.55 + .02, fr * step(2.5, st) * step(st, 3.5)); }
      float roof = step(.5, N.y); ${SNOWY} vec3 c = mix(mix(base, vec3(.07, .072, .076) * (.8 + .4 * fbm(vW.xz * .5)), roof), sn * .8, s) * ${LITE}; c += base * uWarm * uNight * .6 * exp(-vW.y / 7.) * side;
      vec3 V = normalize(vW - cameraPosition), Rf = reflect(V, normalize(N + (vec3(h21(cc), 0., h21(cc + 7.)) - .5) * .018)), gl = (mirror(Rf, 0.) + uSunC * pow(max(dot(Rf, uSun), 0.), 900.) * 9.) * (.16 + .84 * pow(1. - abs(dot(V, N)), 3.) + .22 * step(1.5, st) * step(st, 2.5)), rd = vec3(dot(V, Tn), V.y, max(-dot(V, N), .04)), p = vec3(f * cell, 0.), rm = vec3(cell, 4.2); vec3 th = vec3(rd.x > 0. ? (rm.x - p.x) / max(rd.x, 1e-3) : p.x / max(-rd.x, 1e-3), rd.y > 0. ? (rm.y - p.y) / max(rd.y, 1e-3) : p.y / max(-rd.y, 1e-3), rm.z / rd.z); float t = min(th.x, min(th.y, th.z)); vec3 q = p + rd * t;
      vec3 warm = mix(vec3(1., .68, .42), vec3(1., .84, .64), h21(cc + 5.)); bool office = st > .5 && st < 2.5; if (office) warm = mix(vec3(1., .82, .6), vec3(.85, .93, 1.), step(.5, id)); float on = office ? step(.45, h21(vec2(cc.y, id * 90.))) * step(.2, r) : step(.56, r); if (st < 1. && abs(mod(cc.x, 7.) - 3.) < .1) { on = 1.; cur = 0.; warm = vec3(.9, .85, .7) * .6; }
      vec3 wall = mix(vec3(.75, .68, .58), mix(vec3(.45, .55, .6), vec3(.7, .5, .38), h21(cc + 2.)), step(.5, cur)); if (t == th.y) wall = rd.y < 0. ? vec3(.34, .22, .14) : vec3(.95); else { float fu = step(q.y, .75 + 1.1 * step(.6, h21(vec2(floor(q.x / .9 + q.z), r * 50.)))) * step(.25, h21(vec2(floor(q.x / 1.3 + q.z * .7), cur * 30.))); wall = mix(wall, mix(vec3(.12, .1, .09), vec3(.4, .2, .12), h21(vec2(floor(q.x / .5), r))), fu); }
      vec3 lp = vec3(rm.x * .5, rm.y - .5, 2.) - q; vec3 room = wall * warm * (.12 + 1.5 / (1. + dot(lp, lp) * .7)); room = mix(room, warm * vec3(.6, .56, .5) * (.75 + .25 * sin(wp.x * 46.)), st > 2.5 || st < 1. ? step(.45, cur) * step(min(wp.x, 1. - wp.x), .1 + .3 * fract(cur * 7.)) * .85 : 0.); room = mix(warm * .32, room, dst); float up = office ? 1.9 : 2.2;
      vec3 day = wall * (.05 + .22 * exp(-q.z * .7)) * (amb + .3 * (1. - uNight)); vec3 look = mix(gl + day * .6, room * up + gl * .25, on * uNight * .95); float shd = smoothstep(1., .86, wp.y); c = mix(c, look * mix(1., .55 + .45 * shd, dst), win * mix(1., bars, .85));
      float sc = floor(al / 5.5), so = h21(vec2(sc, id)); vec2 sp = vec2(fract(al / 5.5) * 5.5, vW.y - y0); float shop = ground * side * step(.25, so) * step(.5, sp.y) * step(sp.y, 3.2) * step(.3, sp.x) * step(st, 3.5 - 0.) * step(4.1, g0); vec3 qs = vec3(sp, 0.) + rd * min(3.5 / rd.z, rd.y < 0. ? sp.y / max(-rd.y, 1e-3) : 9.); vec3 goods = mix(vec3(.6, .5, .4), .2 + .8 * vec3(h21(floor(qs.xy * 2.2) + so), h21(floor(qs.xy * 2.2) + 3.), h21(floor(qs.xy * 2.2) + 8.)), step(.4, qs.y) * step(qs.y, 2.2) * .7); c = mix(c, gl * .4 + goods * mix(vec3(1., .72, .45), vec3(.85, .95, 1.), step(.7, so)) * mix(.1, .62, uNight), shop * mix(1., step(.06, abs(fract(sp.x / 2.6) - .5) - .0), dst)); float hv = .12 + win * on * .3 + side * .05 + shop * .2;`, many(unit, TW.H));
  const PART = `${SNOWY} float lm = step(.01, vC.w); vec3 c = mix(vC.rgb * (.9 + .2 * vn(vW.xz * 1.3 + vW.y)), sn * .8, s * (1. - lm)) * ${LITE}; c += vC.rgb * uWarm * uNight * .7 * exp(-max(vW.y, 0.) / 6.) * (1. - lm); c = mix(c, vC.rgb * vC.w * mix(.35, 1., uNight), lm); float hv = .13 + min(vC.w, 1.) * .5;`;
  city(unit.clone(), PART, many(unit, TW.B)); city(new THREE.CylinderGeometry(.5, .5, 1, low ? 8 : 14).translate(0, .5, 0), PART, many(null, TW.C));
  { const s = new THREE.Shape([new THREE.Vector2(-.5, 0), new THREE.Vector2(.5, 0), new THREE.Vector2(0, 1)]), g = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }).translate(0, 0, -.5); g.deleteAttribute('uv'); // pitched roofs with tiles
    city(g, PART.replace('.9 + .2 * vn(vW.xz * 1.3 + vW.y)', '.7 + .5 * step(.25, fract(vW.y * 2.6))').replace('float lm = step(.01, vC.w);', 'float lm = 0.;'), many(null, TW.R, (X, o) => { if (!o[7]) { X.makeRotationY(Math.PI / 2).multiply(new THREE.Matrix4().makeScale(o[5], o[4], o[3])); } })); }

  
  // trees: bare in the cold, leaves come with the warmth
  const X = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), Z = new THREE.Vector3(), E = new THREE.Euler();
  const dress = (g, hex, k) => { const n = g.attributes.position.count, c = new THREE.Color(hex), has = g.attributes.color, col = new Uint8Array(n * 4), am = new Uint8Array(n * 4), ax = new Uint8Array(n * 4), r = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const v = has ? [has.getX(i), has.getY(i), has.getZ(i)] : [c.r, c.g, c.b]; col.set([Math.sqrt(v[0]) * 255, Math.sqrt(v[1]) * 255, Math.sqrt(v[2]) * 255, 255], i * 4); am.set([235, 0, 0, k * 20], i * 4); } g.setAttribute('color', new THREE.BufferAttribute(col, 4, true)); g.setAttribute('aM', new THREE.BufferAttribute(am, 4, true)); g.setAttribute('aX', new THREE.BufferAttribute(ax, 4, true)); g.setAttribute('aR', new THREE.BufferAttribute(r, 2)); g.deleteAttribute('uv'); return g; };
  const tr = tree(), wood0 = dress(tr.wood, '#4a4038', 0), leaf0 = dress(tr.leaf, '#fff', 2), tl = tree(true), plant = (list, a, b, wood = wood0, leaf = leaf0) => { if (!list.length) return []; const w = new THREE.InstancedMesh(wood, a, list.length), l = new THREE.InstancedMesh(leaf, b, list.length); list.forEach((t, i) => { const s = t.h / 6.2; X.compose(P.set(t.x, t.z, -t.y), Q.setFromEuler(E.set(0, i * 2.4, 0)), Z.set(s, s * .95, s)); w.setMatrixAt(i, X); l.setMatrixAt(i, X); }); w.castShadow = l.castShadow = true; w.frustumCulled = l.frustumCulled = false; scene.add(w, l); return [w, l]; };
  const woodM = solidMat('base'), leafM = solidMat('leaf'); const crowns = plant(S.trees.filter(t => t.lid < 0), woodM, leafM), grove = plant(TW.T, woodM, leafM, dress(tl.wood, '#4a4038', 0), dress(tl.leaf, '#fff', 2)); grove.forEach(g => g.layers.enable(1)); own.forEach((o, i) => { o.trees = plant(S.trees.filter(t => t.lid === i), woodM, leafM); });

  // traffic: cars go round every block, always turning right, so they never cross
  Object.assign(S, { ox: 0, oy: 0, on: false, auto: false, room: null, lid: false, order: 0, mir: false }); const loops = [], cars = []; for (const s of SITES) { const [cx, cz] = s.fn === whiteLines ? [7, -7] : [s.ox, -s.oy]; for (const [off, v] of [[2, 8.5], [4.6, 6.5]]) loops.push({ cx, cz, a: BW / 2 - off, b: BD / 2 - off, r: 7 - off * .6, v }); }
  for (const l of TW.loops) loops.push({ ...l, a: BW / 2 - 2.6, b: BD / 2 - 2.6, r: 5.4, v: 7 + rnd() * 2, n: low ? 1 : 3 });
  const NC = low ? 4 : 8, carGeo = MT.car.map(c => { root.children = []; car(0, 0, 0, 'x', 1, c); return bake(root.children).solid.geo(); }); root.children = [];
  const beam = new THREE.PlaneGeometry(9, 4.2).rotateX(-Math.PI / 2).translate(6.6, .07, 0), beamM = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, ...GLOW, vertexShader: `varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(position, 1.); }`, fragmentShader: `varying vec2 v; uniform float uNight, uBlue, uTherm; void main(){ float a = smoothstep(0., .12, v.x) * pow(1. - v.x, 1.6) * smoothstep(.5, .12, abs(v.y - .5)); gl_FragColor = vec4(vec3(1., .88, .66) * a * .34 * uNight * (1. - max(uBlue, uTherm)), a * .7); }` });
  const total = loops.reduce((a, l) => a + (l.n || NC), 0), beams = new THREE.InstancedMesh(beam, beamM, total), byCar = carGeo.map((g, i) => { const n = Math.ceil((total - i) / 6), q = new THREE.InstancedMesh(g, Object.assign(solidMat('car'), MOVE), n); q.frustumCulled = false; scene.add(q); return q; }); beams.frustumCulled = false; beams.renderOrder = 2; scene.add(beams);
  loops.forEach((l, i) => { l.len = 4 * (l.a + l.b) - 8 * l.r + 2 * Math.PI * l.r; const n = l.n || NC; for (let k = 0; k < n; k++) cars.push({ l, s: (k + .3 * rnd()) / n * l.len }); });
  const onLoop = (l, s) => { // clockwise seen from above, from the middle of the north side
    const w = 2 * (l.a - l.r), h = 2 * (l.b - l.r), q = Math.PI * l.r / 2; s = ((s % l.len) + l.len) % l.len; const side = [[w, -l.a + l.r, -l.b, 1, 0], [h, l.a, -l.b + l.r, 0, 1], [w, l.a - l.r, l.b, -1, 0], [h, -l.a, l.b - l.r, 0, -1]];
    for (const [L, x, z, dx, dz] of side) { if (s < L) return [l.cx + x + dx * s, l.cz + z + dz * s, Math.atan2(-dz, dx)]; s -= L; if (s < q) { const t = s / l.r, ex = x + dx * L, ez = z + dz * L, nx = -dz, nz = dx, c = Math.cos(t), n = Math.sin(t); return [l.cx + ex + dx * l.r * n + nx * l.r * (1 - c), l.cz + ez + dz * l.r * n + nz * l.r * (1 - c), Math.atan2(-dz, dx) - t]; } s -= q; } return [l.cx, l.cz, 0]; };

  // fans
  const bl = []; for (let i = 0; i < 5; i++) bl.push(new THREE.BoxGeometry(.92, .02, .26).translate(.5, 0, 0).rotateX(.45).rotateY(i / 5 * 6.2832)); const fanMesh = new THREE.InstancedMesh(dress(mergeGeometries(bl), '#b9b6ae', 5), Object.assign(solidMat('base'), MOVE), Math.max(1, fans.length)); fanMesh.frustumCulled = false; scene.add(fanMesh);

  // snow
  const NS = low ? 3500 : 11000, sp = new Float32Array(NS * 3), ss = new Float32Array(NS); for (let i = 0; i < NS; i++) { sp.set([rnd(), rnd(), rnd()], i * 3); ss[i] = .35 + Math.pow(rnd(), 3) * 1.4; }
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); fg.setAttribute('s', new THREE.BufferAttribute(ss, 1)); const uPx = { value: 1 }, uFall = { value: 1 }, uWind = { value: 1 }, uClock = { value: 0 }, uDrift = { value: new THREE.Vector3() };
  const snow = new THREE.Points(fg, new THREE.ShaderMaterial({ uniforms: { ...U, uPx, uFall, uDrift }, transparent: true, depthWrite: false,
    vertexShader: `uniform float uPx, uT, uFall; uniform vec3 uDrift; attribute float s; varying float vA; void main(){ vec3 b = vec3(150., 90., 150.); vec3 p = position * b + uDrift * (.6 + s * .5) + vec3(sin(uT * .7 + position.y * 40.), 0., cos(uT * .6 + position.x * 40.)) * .6; p = mod(p - cameraPosition, b) - b * .5 + cameraPosition;
      vec4 m = viewMatrix * vec4(p, 1.); float d = -m.z; gl_PointSize = clamp(s * uPx / max(d, .1), 0., uPx * .06); vA = smoothstep(6., 14., d) * smoothstep(74., 40., d) * step(position.z, uFall) * mix(.42, .95, smoothstep(5., 16., d)); gl_Position = projectionMatrix * m; }`,
    fragmentShader: `varying float vA; uniform float uTherm, uBlue; void main(){ float r = length(gl_PointCoord - .5); float a = smoothstep(.5, .1, r) * vA * (1. - max(uTherm, uBlue)); if (a < .01) discard; gl_FragColor = vec4(vec3(.86, .91, 1.) * .85, a); }` })); snow.frustumCulled = false; snow.renderOrder = 9; scene.add(snow);


  // picture: the scene with its depth, soft contact shadows, drawing lines from the depth, glow, tone
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }); rt.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType); const uInv = { value: new THREE.Matrix4() }, uPx2 = { value: new THREE.Vector2() }, uNF = { value: new THREE.Vector2(3, 1600) };
  const VQ = `varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }`, LIN = `uniform sampler2D tDepth; uniform vec2 uNF, uPx2; uniform mat4 uInv; float lin(vec2 p){ float z = texture2D(tDepth, p).x * 2. - 1.; return 2. * uNF.x * uNF.y / (uNF.y + uNF.x - z * (uNF.y - uNF.x)); } vec3 pos(vec2 p){ vec4 q = uInv * vec4(p * 2. - 1., texture2D(tDepth, p).x * 2. - 1., 1.); return q.xyz / q.w; }`, du = { tDepth: { value: rt.depthTexture }, uNF, uPx2, uInv };
  const uW = { value: new THREE.Matrix4() }, tHM = { value: null }, uFocus = { value: new THREE.Vector2(300, 0) };
  const HB = [-330, -290, 580, 580], hRt = new THREE.WebGLRenderTarget(1024, 1024); hRt.depthTexture = new THREE.DepthTexture(1024, 1024, THREE.UnsignedIntType); const hCam = new THREE.OrthographicCamera(-HB[2] / 2, HB[2] / 2, HB[3] / 2, -HB[3] / 2, 0, 330); hCam.up.set(0, 0, -1); hCam.position.set(HB[0] + HB[2] / 2, 320, HB[1] + HB[3] / 2); hCam.lookAt(HB[0] + HB[2] / 2, 0, HB[1] + HB[3] / 2); hCam.layers.set(1); hCam.updateMatrixWorld();
  const aoRt = [0, 1].map(() => new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false })), aoQ = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: { ...du, uP: { value: new THREE.Matrix4() }, uW, tHM }, vertexShader: VQ, fragmentShader: `${LIN} uniform mat4 uP, uW; uniform sampler2D tHM; varying vec2 v; float hgt(vec2 q){ vec2 k = vec2(q.x - (${HB[0]}.), ${HB[1] + HB[3]}. - q.y) / vec2(${HB[2]}., ${HB[3]}.); if (min(k.x, k.y) < 0. || max(k.x, k.y) > 1.) return -99.; return 320. - texture2D(tHM, k).x * 330.; }
       void main(){ float d = lin(v); if (d > 700.) { gl_FragColor = vec4(1.); return; } vec3 p = pos(v); vec2 e = uPx2 * 2.; vec3 a = pos(v + vec2(e.x, 0.)) - p, a2 = p - pos(v - vec2(e.x, 0.)), b = pos(v + vec2(0., e.y)) - p, b2 = p - pos(v - vec2(0., e.y)); if (abs(a2.z) < abs(a.z)) a = a2; if (abs(b2.z) < abs(b.z)) b = b2; vec3 n = cross(a, b); float nl = length(n); if (!(nl > 0.)) { gl_FragColor = vec4(1.); return; } n /= nl;
      float r = clamp(d * .012, .5, 2.6), o = 0., an = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 6.283; for (int i = 0; i < 12; i++) { float f = (float(i) + .5) / 12., t = an + float(i) * 2.4; vec3 s = vec3(cos(t) * sqrt(f), sin(t) * sqrt(f), 0.); s.z = sqrt(max(0., 1. - f)) ; s = normalize(s) * (.25 + .75 * f); vec3 up = abs(n.z) < .95 ? vec3(0., 0., 1.) : vec3(1., 0., 0.), tx = normalize(cross(up, n)), ty = cross(n, tx); vec3 q = p + (tx * s.x + ty * s.y + n * s.z) * r + n * .03; vec4 c = uP * vec4(q, 1.); vec2 w = c.xy / c.w * .5 + .5; float z = -pos(w).z; float df = -q.z - z; o += step(.03 + d * .0006, df) * smoothstep(r * 2.2, r * .5, df); } float sv = 0.; { vec3 P = (uW * vec4(p, 1.)).xyz, Nw = mat3(uW) * n; P += Nw * 1.1; if (hgt(P.xz) - P.y > 1.4) sv = .86; else { for (int i = 0; i < 6; i++) { float t = an + float(i) * 1.0472, m = 0.; vec2 e2 = vec2(cos(t), sin(t)); for (int j = 0; j < 4; j++) { float q = 2.4 * pow(2.5, float(j)) * (.75 + .5 * fract(an * 3.7 + float(j) * .37)); m = max(m, (hgt(P.xz + e2 * q) - P.y) / q); } float w = max(.25, dot(vec3(e2.x, .8, e2.y), Nw)); sv += (1. - m / sqrt(1. + m * m)) * w; t = w; } float ws = 0.; for (int i = 0; i < 6; i++) { float t = an + float(i) * 1.0472; ws += max(.25, dot(vec3(cos(t), .8, sin(t)), Nw)); } sv /= ws; } } gl_FragColor = vec4(1. - o / 12., clamp(sv, 0., 1.), 0., 1.); }` }));
  const blQ = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: { ...du, tA: { value: aoRt[0].texture } }, vertexShader: VQ, fragmentShader: `${LIN} uniform sampler2D tA; varying vec2 v; void main(){ float d = lin(v), w = 0.; vec2 s = vec2(0.); for (int i = -2; i < 2; i++) for (int j = -2; j < 2; j++) { vec2 p = v + (vec2(i, j) + .5) * uPx2 * 2.; float k = max(.001, 1. - abs(lin(p) - d) / (d * .012 + .15)); s += texture2D(tA, p).xy * k; w += k; } gl_FragColor = vec4(s / w, 0., 1.); }` }));
  const comp = new EffectComposer(R); const lookM = new THREE.ShaderMaterial({ uniforms: { ...du, tColor: { value: rt.texture }, tA: { value: aoRt[1].texture }, uAO: { value: 1 }, uBlue: U.uBlue, uTherm: U.uTherm }, vertexShader: VQ, fragmentShader: `${LIN} uniform sampler2D tColor, tA; uniform float uAO, uBlue, uTherm; varying vec2 v; void main(){ vec3 c = texture2D(tColor, v).rgb; if (!(c.x + c.y + c.z < 400. && c.x + c.y + c.z >= 0.)) c = vec3(.03); if (uAO > .5) { vec2 av = texture2D(tA, v).xy; float a = av.x, sv = av.y; if (!(a >= 0. && a <= 1.)) a = 1.; if (!(sv >= 0. && sv <= 1.)) sv = 1.; float l = dot(c, vec3(.3, .6, .1)); a = mix(a, 1., smoothstep(.6, 1.8, l)); float on = (1. - uBlue) * (1. - uTherm * .5); c *= mix(vec3(1.), pow(vec3(a), vec3(1.45, 1.6, 1.7)), .9 * on);
        float dd = lin(v); if (dd < 700.) { c *= mix(vec3(1.), mix(vec3(.25, .28, .34), vec3(1.08), smoothstep(.05, .85, sv)), on * (1. - smoothstep(.5, 1.6, l)));
          vec2 e = uPx2; float cv = (lin(v + vec2(e.x, 0.)) + lin(v - vec2(e.x, 0.)) + lin(v + vec2(0., e.y)) + lin(v - vec2(0., e.y)) - 4. * dd) / dd; c *= 1. + .22 * on * smoothstep(.0002, .0016, cv) * (1. - smoothstep(.006, .02, cv)); } }
      if (uBlue > .002) { vec2 e = uPx2; float d = lin(v), x = lin(v + vec2(e.x, 0.)) + lin(v - vec2(e.x, 0.)) - 2. * d, y = lin(v + vec2(0., e.y)) + lin(v - vec2(0., e.y)) - 2. * d; float g = smoothstep(.0009, .006, (abs(x) + abs(y)) / d); c += vec3(.16, .5, 1.) * g * uBlue * mix(1., .15, smoothstep(250., 700., d)) * .95; } gl_FragColor = vec4(c, 1.); }` });
  const look = new ShaderPass(lookM); comp.addPass(look); const dof = new ShaderPass({ uniforms: { tDiffuse: { value: null }, ...du, uFocus }, vertexShader: VQ, fragmentShader: `${LIN} uniform sampler2D tDiffuse; uniform vec2 uFocus; varying vec2 v;
    float coc(float d){ return clamp(max(abs(d - uFocus.x) - uFocus.x * .16, 0.) / d * uFocus.y, 0., 1.); }
    void main(){ vec3 c = texture2D(tDiffuse, v).rgb; float d = lin(v), me = coc(d); vec3 s = c; float w = 1., R = .013; vec2 asp = vec2(uPx2.x / uPx2.y, 1.); float an = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 6.283;
      if (uFocus.y > .02) for (int i = 0; i < 18; i++) { float f = sqrt((float(i) + .5) / 18.), t = an + float(i) * 2.39996; vec2 p = v + vec2(cos(t), sin(t)) * f * R * asp; float e = lin(p), k = coc(e); if (e > d) k = min(k, me * 1.6); float a = smoothstep(f - .12, f + .12, k); s += min(texture2D(tDiffuse, p).rgb, vec3(5.)) * a; w += a; }
      gl_FragColor = vec4(s / w, 1.); }` }); Object.assign(dof.uniforms, du, { uFocus }); comp.addPass(dof); const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), .34, .8, 1); comp.addPass(bloom); comp.addPass(new OutputPass());
  const grade = new ShaderPass({ uniforms: { tDiffuse: { value: null }, uT: U.uT }, vertexShader: VQ, fragmentShader: `uniform sampler2D tDiffuse; uniform float uT; varying vec2 v; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); } void main(){ vec3 c = texture2D(tDiffuse, v).rgb; vec2 q = v - .5; float l = dot(c, vec3(.2126, .7152, .0722)); c = mix(vec3(l), c, 1.14); c = mix(c, c * c * (3. - 2. * c), .85); l = dot(c, vec3(.2126, .7152, .0722));
      c += mix(vec3(-.006, .0, .010), vec3(.008, .003, -.006), smoothstep(.08, .7, l)); c *= 1. - dot(q, q) * .42; c += (h(v * 900. + fract(uT)) - .5) * .014; gl_FragColor = vec4(c, 1.); }` }); grade.uniforms.uT = U.uT; comp.addPass(grade);
  const sT = new THREE.WebGLRenderTarget(low ? 1024 : 2600, low ? 1024 : 2600); sT.depthTexture = new THREE.DepthTexture(sT.width, sT.height, THREE.UnsignedIntType); const sCam = new THREE.OrthographicCamera(-340, 340, 300, -300, 10, 1100), sMat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }); sCam.layers.set(1); own.forEach(o => [o.base, ...o.lid.slice(0, 1)].forEach(q => q.layers.enable(1)));
  const pm = new THREE.PMREMGenerator(R), envScene = new THREE.Scene(), envSky = sky.clone(); envScene.add(envSky); let envT = 999, env, cubeI = 0, cubeT = 999, calmT = 0; const blank = new THREE.WebGLCubeRenderTarget(4), cube = new THREE.WebGLCubeRenderTarget(low ? 256 : 512, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), cc = new THREE.CubeCamera(1, 1500, cube); cc.position.set(-44, 34, 24); cc.coordinateSystem = R.coordinateSystem; cc.updateCoordinateSystem(); cc.updateMatrixWorld(true); U.uEnv.value = blank.texture;
  const face = i => { const b = U.uBlue.value, t = U.uTherm.value, f = U.uFlow.value, sn = snow.visible; U.uEnv.value = blank.texture; U.uBlue.value = U.uTherm.value = U.uFlow.value = 0; snow.visible = false; sky.position.copy(cc.position); R.setRenderTarget(cube, i); R.clear(); R.render(scene, cc.children[i]); U.uEnv.value = cube.texture; U.uBlue.value = b; U.uTherm.value = t; U.uFlow.value = f; snow.visible = sn; sky.position.copy(cam.position); };

  const st = { az: -40, el: 16, dist: 330, tx: QCX, ty: 26, tz: QCZ, ox: .1, oy: 0, o0: 0, o1: 0, o2: 0, o3: 0, blue: 0, real: 1, built: 1, therm: 0, flow: 0, temp: -5, a0: 1, a1: 0, a2: 1, a3: 1, lift: 0, dof: 0, zoom: 1 };
  let cubeNext = -5; let w = 1, h = 1, dpr = 1, mx = 0, my = 0, tmx = 0, tmy = 0, scale = 1, still = false, skin = null, photos = [], lite = false, slow = 0, avg = 0, was = 0, wait = 0, hold = false;
  const size = () => { dpr = Math.min(devicePixelRatio || 1, ph ? 2.6 : low ? 1.6 : 2) * scale; R.setPixelRatio(dpr); R.setSize(w, h, false); comp.setPixelRatio(dpr); comp.setSize(w, h); const W = Math.round(w * dpr), H = Math.round(h * dpr); if (rt.width !== W || rt.height !== H) { rt.dispose(); rt.depthTexture.dispose(); rt.depthTexture = new THREE.DepthTexture(W, H, THREE.UnsignedIntType); rt.setSize(W, H); du.tDepth.value = rt.depthTexture; } aoRt.forEach(r => r.setSize(W >> 1, H >> 1)); uPx2.value.set(1 / W, 1 / H); cam.aspect = w / h; uPx.value = h * dpr * .2; };
  addEventListener('pointermove', e => { tmx = e.clientX / innerWidth - .5; tmy = e.clientY / innerHeight - .5; }, { passive: true });
  return {
    state: st, renderer: R, comp, scene, bloom, own, cam,
    resize(nw, nh) { w = nw; h = nh; size(); },
    // lays photos on the scene (skin.js): each photo gets the camera it was made with and a map of what that camera sees
    async skin(shots, pics, view, air, all, dev, progress = () => {}) {
      const { skinShader, SLOTS } = await import('./skin.js?v=89'), W = low ? 2160 : 2880, H = W * 860 / 1440, part = s => partOf(s, shots);
      const load = async i => { const p = new THREE.Texture(await pics[i]); p.flipY = false; p.colorSpace = THREE.NoColorSpace; p.anisotropy = 8; p.generateMipmaps = true; p.minFilter = THREE.LinearMipmapLinearFilter; p.needsUpdate = true; R.initTexture(p); return p; };
      const first = [await load(0)]; progress(.1); await breathe();
      const pass = new ShaderPass(skinShader(SLOTS)), u = pass.uniforms, keep = { ...st }, size0 = [w, h], hide = [...byCar, beams, snow, fanMesh];
      u.uInv = pass.material.uniforms.uInv = uInv; u.uW = pass.material.uniforms.uW = uW; u.uReg.value = U.uReg.value; still = true; w = 1440; h = 860;
      photos = shots.map((s, i) => { const v = view(s.view); Object.assign(st, v, { az: v.az + s.az, el: v.el + s.el, lift: 0, built: 1, blue: 0, therm: 0, flow: 0, dof: 0, temp: air }); this.frame(0); const x0 = part(s), tw = x0 < 0 ? W : Math.round(W * .72); if (x0 >= 0) { cam.setViewOffset(1440, 860, (x0 - v.ox) * 1440, v.oy * 860, 1440 * .72, 860); cam.updateProjectionMatrix(); }
        const t = new THREE.WebGLRenderTarget(tw, H, { format: THREE.RedFormat }); t.depthTexture = new THREE.DepthTexture(tw, H, THREE.UnsignedIntType); const was = hide.map(o => o.visible); hide.forEach(o => o.visible = false); R.setRenderTarget(t); R.clear(); R.render(scene, cam); R.setRenderTarget(null); hide.forEach((o, j) => o.visible = was[j]);
        const eye = cam.position.clone(), d = dev(s.view), a = (d.az + s.az) * Math.PI / 180, e = (d.el + s.el) * Math.PI / 180, r = d.dist * .94; // lead: where the page's camera stands on this screen when the photo is its own
        return { name: s.name, pic: first[i], depth: t.depthTexture, M: new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse), eye, lead: new THREE.Vector3(d.tx + Math.sin(a) * Math.cos(e) * r, d.ty + Math.sin(e) * r, d.tz + Math.cos(a) * Math.cos(e) * r), open: new THREE.Vector4(v.o0, v.o1, v.o2, v.o3), on: 1 }; }); progress(.3); await breathe();
      let n = 1; await Promise.all(shots.map(async (s, i) => { if (!i) return; try { photos[i].pic = await load(i); } catch (e) { console.warn('photo is missing:', s.name); } progress(.3 + .5 * ++n / shots.length); })); performance.mark('all photos'); await breathe();
      [w, h] = size0; still = false; comp.addPass(pass); skin = pass; rt.samples = 2; rt.dispose(); size(); for (const [j, k] of all.entries()) { Object.assign(st, view(k)); this.frame(0); progress(.8 + .2 * (j + 1) / all.length); await breathe(); } // every view once behind the first picture, so no flight has to wait
      Object.assign(st, keep); this.frame(0); return pass;
    },
    // at the start: draw a few frames, see how long the graphics card needs, pick the sharpness it can hold
    tune() {
      if (fixed) return; const gl = R.getContext(), px = new Uint8Array(4), rd = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); for (let i = 0; i < 6; i++) this.frame(.016); rd(); let ms = 1e3; // the card wakes up slowly, so the best of three tries counts
      for (let k = 0; k < 3; k++) { const t = performance.now(); for (let i = 0; i < 4; i++) this.frame(.016); rd(); ms = Math.min(ms, (performance.now() - t) / 4); } if (ms > 21) { scale = Math.max(ph ? .75 : .6, Math.sqrt(21 / ms)); size(); } return ms;
    },
    frame(dt) {
      // a slow machine gets fewer pixels instead of a jerky picture
      if (!fixed && !hold && dt < .07) { avg += (dt - avg) * .06; slow = dt > .026 ? slow + 1 : Math.max(0, slow - .5);
        if (wait && !--wait && avg > was * .9) { scale += .15; hold = true; size(); } // fewer pixels did not help, so the wait is not in the picture: sharpness comes back
        else if (!wait && slow > 40 && scale > (ph ? .76 : .62)) { was = avg; scale -= .15; slow = 0; wait = 70; size(); } }
      dt = Math.min(dt, .05); U.uT.value += dt; const T = st.temp, W = weather(T);
      U.uTop.value.copy(W[1]); U.uHor.value.copy(W[2]); U.uGlow.value.copy(W[3]); sun.color.copy(W[4]); sun.intensity = W[5] * (1 - st.blue); U.uSunC.value.copy(W[4]).multiplyScalar(W[5] * .3 * (1 - st.blue)); fill.intensity = W[6] * 1.5 * (1 - st.blue * .7); fill.color.copy(W[2]).lerp(W[1], .6); fill.groundColor.copy(W[2]).multiplyScalar(.35); U.uFog.value = W[7] * .3; U.uNight.value = W[8];
      U.uSnow.value = 1 - smooth(-2, 7, T); U.uLeaf.value = smooth(7, 17, T); U.uHeat.value = smooth(14, 34, T); uFall.value = (1 - smooth(-3, 4, T)) * (T < -10 ? 1 : .62); snow.visible = uFall.value > .01; const wind = 1.4 + smooth(-6, -20, T) * 11; uDrift.value.x += wind * dt; uDrift.value.y -= (2.4 + wind * .25) * dt; uDrift.value.z += wind * .3 * dt;
      const sa = mix(-2.35, -2.05, smooth(0, 30, T)), se = mix(.34, .44, smooth(4, 26, T)); U.uSun.value.set(Math.sin(sa) * Math.cos(se), Math.sin(se), Math.cos(sa) * Math.cos(se)); sun.position.copy(U.uSun.value).multiplyScalar(240).add(sun.target.position);
      if (Math.abs(T - envT) > 3 && !(skin && env)) { envT = T; const o = pm.fromScene(envScene, 0, 1, 1500); env?.dispose(); env = o; scene.environment = o.texture; scene.environmentIntensity = .62; }
      U.uBlue.value = st.blue; U.uTherm.value = st.therm; U.uFlow.value = st.flow; U.uOp.value.set(st.o0, st.o1, st.o2, st.o3); U.uAct.value.set(st.a0, st.a1, st.a2, st.a3);
      crowns[1].visible = grove[1].visible = U.uLeaf.value > .02;
      own.forEach((o, i) => { const v = st['o' + i]; o.uWipe.value = mix(o.s.top + 5, o.s.bottom - 4, v); o.uBuilt.value = i === 2 ? st.built : 1; o.lid.forEach((l, k) => { l.visible = v < .999; if (!k) l.castShadow = v < .5; }); o.trees.forEach((t, k) => t.visible = v < .8 && (!k || U.uLeaf.value > .02)); o.flows.forEach(f => f.visible = v > .3 && st.flow > .01); });
      cars.forEach((c, i) => { c.s += c.l.v * dt; const [x, z, r] = onLoop(c.l, c.s); X.compose(P.set(x, 0, z), Q.setFromEuler(E.set(0, r, 0)), Z.set(1, 1, 1)); byCar[i % 6].setMatrixAt(Math.floor(i / 6), X); beams.setMatrixAt(i, X); }); byCar.forEach(b => b.instanceMatrix.needsUpdate = true); beams.instanceMatrix.needsUpdate = true;
      const painted = skin && photos.some(p => p.name === 't3' && p.pic); // the photo of the warehouse has its own big fans
      fans.forEach((f, i) => { const a = U.uT.value * (7 + i % 3); E.set(f.axis === 'y' ? Math.PI / 2 : 0, 0, f.axis === 'x' ? Math.PI / 2 : 0); X.makeRotationFromEuler(E).multiply(new THREE.Matrix4().makeRotationY(a)).scale(f.r > 2 && painted && st.blue + st.therm < .01 ? Z.set(1e-4, 1e-4, 1e-4) : Z.set(f.r, 1, f.r)).setPosition(f.c); fanMesh.setMatrixAt(i, X); }); fanMesh.instanceMatrix.needsUpdate = true;
      mx += (tmx - mx) * dt * 2.5; my += (tmy - my) * dt * 2.5; if (still) mx = my = 0; const calm = skin ? Math.min(.4, .06 + st.dist / 260) : 1, sway = still ? 0 : Math.sin(U.uT.value * .16) * 1.3 * calm, az = (st.az + mx * 6 * calm + sway) * Math.PI / 180, el = (st.el + my * 3 * calm + st.lift * 9) * Math.PI / 180, D = st.dist * (1 + st.lift * .32);
      cam.position.set(st.tx + Math.sin(az) * Math.cos(el) * D, Math.max(mix(1.6, -6, smooth(0, -3, st.ty)), st.ty + Math.sin(el) * D), st.tz + Math.cos(az) * Math.cos(el) * D); cam.lookAt(st.tx, st.ty, st.tz); cam.zoom = st.zoom; cam.setViewOffset(w, h, -st.ox * w, st.oy * h, w, h); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); sky.position.copy(cam.position); uInv.value.copy(cam.projectionMatrixInverse); aoQ.material.uniforms.uP.value.copy(cam.projectionMatrix); U.uPxm.value = 2 * Math.tan(cam.fov * Math.PI / 360) / (h * dpr);
      const key = [T.toFixed(0), st.o0 < .5, st.o1 < .5, st.o2 < .5, st.o3 < .5, st.built > .99].join(); if (key !== shKey && !(skin && shKey)) { shKey = key; { sCam.position.copy(U.uSun.value).multiplyScalar(520).add(sun.target.position); sCam.lookAt(sun.target.position); sCam.updateMatrixWorld(); U.uCS.value = null; scene.overrideMaterial = sMat; R.setRenderTarget(sT); R.clear(); R.render(scene, sCam); scene.overrideMaterial = null; U.uCS.value = sT.depthTexture; U.uCM.value.multiplyMatrices(sCam.projectionMatrix, sCam.matrixWorldInverse); scene.overrideMaterial = sMat; tHM.value = null; R.setRenderTarget(hRt); R.clear(); R.render(scene, hCam); scene.overrideMaterial = null; tHM.value = hRt.depthTexture; } R.shadowMap.needsUpdate = true; }
      calmT = Math.abs(T - cubeT) > 1.5 && !(skin && cubeI > 5) ? calmT + dt : 0; if (cubeI < 6) { face(cubeI++); if (cubeT === 999) while (cubeI < 6) face(cubeI++); if (cubeI > 5) cubeT = cubeT === 999 ? T : cubeNext; } else if (cubeT === 999 || calmT > .25) { cubeI = 0; cubeNext = T; calmT = 0; }
      uW.value.copy(cam.matrixWorld); uFocus.value.set(st.dist * (1 + st.lift * .32), st.dof * (1 - st.blue) * (1 - st.therm)); dof.enabled = uFocus.value.y > .02;
      if (skin) { const u = skin.uniforms; u.tDepth.value = rt.depthTexture; u.uCam.value.copy(cam.position); { const all = photos.filter(p => p.pic); let m = 1e9; for (const p of all) { p.on = Math.min(1, p.on + dt * 2); p.g = cam.position.distanceTo(p.lead); m = Math.min(m, p.g); }
          all.sort((a, b) => a.g - b.g); const pick = all.slice(0, 4), h0 = photos[0]; if (!pick.includes(h0)) pick[3] = h0;
          for (let i = 0; i < 4; i++) { const p = pick[i]; u.uGo.value[i] = p ? Math.max(1e-5, Math.exp((m - p.g) / 3)) * p.on : 0; if (!p) continue; u['tP' + i].value = p.pic; u['tZ' + i].value = p.depth; u['uM' + i].value = p.M; u['uE' + i].value = p.eye; u['uO' + i].value = p.open; } u.uSnowy.value = U.uSnow.value; }  // one photo leads, the others only fill what it does not see
        u.uOn.value = still ? 0 : (1 - st.blue) * (1 - st.therm) * st.real; u.tLive.value = rt.texture; skin.enabled = u.uOn.value > .001; const all = u.uOn.value > .999; const cheap = all || st.blue > .001; bloom.enabled = !cheap; if (cheap) dof.enabled = false; lite = cheap; U.uLite.value = cheap ? 1 : 0; } else { lite = false; U.uLite.value = 0; }
      R.setRenderTarget(rt); R.render(scene, cam); const ao = !lite && !(skin && st.blue > .3); look.uniforms.uAO.value = ao ? 1 : 0; if (ao) { R.setRenderTarget(aoRt[0]); aoQ.render(R); R.setRenderTarget(aoRt[1]); blQ.render(R); } R.setRenderTarget(null); comp.render(dt);
    }
  };
}
