import * as THREE from 'three';
import { BOT, WAVES, LOOP, TAU, V, clamp, lerp, rng, G } from './core.js';

// One light rig, one paint shader for everything solid, and the numbers they share.
export const NPL = 7;   // furnace, fortress, slime, two flashes, flare, spare
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
export const U = {
  uTau: { value: 0 }, uTime: { value: 0 }, uSwell: { value: 1 }, uNoise: { value: null }, uBones: { value: null }, uShadow: { value: null }, uShM: { value: new THREE.Matrix4() }, uShOn: { value: 1 },
  uKey: { value: v3(.45, .8, .4).normalize() }, uKeyC: { value: v3(1, 1, 1) }, uSky: { value: v3(.3, .4, .5) }, uGnd: { value: v3(.1, .1, .1) }, uRim: { value: v3(-.6, .35, -.7).normalize() }, uRimC: { value: v3(.3, .5, .6) },
  uPL: { value: Array.from({ length: NPL }, () => new THREE.Vector4(0, 0, 0, 1)) }, uPC: { value: Array.from({ length: NPL }, () => v3(0, 0, 0)) }, uNL: { value: NPL },
  uWatD: { value: v3(.01, .12, .16) }, uWatL: { value: v3(.05, .5, .5) }, uCaus: { value: 1 }, uFire: { value: 1 }, uEvil: { value: 1 }, uEye: { value: 1 }, uLamp: { value: 1 }, uExpo: { value: 1 }, uHurt: { value: 0 },
};

const f = n => n.toFixed(4);
export const COMMON = /* glsl */`
uniform highp float uTau, uTime, uSwell; uniform mediump float uExpo, uCaus; uniform mediump vec3 uKey, uKeyC, uSky, uGnd, uRim, uRimC, uWatD, uWatL; uniform sampler2D uNoise;
highp float wv(highp vec2 p) { highp float w = uTau * ${f(TAU / LOOP)}; return ${WAVES.map(([a, b, h, n], i) => `${f(h)} * sin(${f(a)} * p.x + ${f(b)} * p.y - w * ${f(n)} + ${f(i * 1.7)}) * ${i < 2 ? 'uSwell' : 'mix(1., uSwell, .5)'}`).join(' + ')}; }
vec2 dwv(highp vec2 p) { highp float w = uTau * ${f(TAU / LOOP)}; return ${WAVES.map(([a, b, h, n], i) => `vec2(${f(a * h)}, ${f(b * h)}) * cos(${f(a)} * p.x + ${f(b)} * p.y - w * ${f(n)} + ${f(i * 1.7)}) * ${i < 2 ? 'uSwell' : 'mix(1., uSwell, .5)'}`).join(' + ')}; }
#ifdef LITE
vec3 tone(vec3 c) { c *= uExpo; float x = min(c.r, min(c.g, c.b)); c -= x < .08 ? x - 6.25 * x * x : .04; float p = max(c.r, max(c.g, c.b)); if (p > .72) { float d = .28, q = 1. - d * d / (p + d - .72); c *= q / p; c = mix(vec3(q), c, 1. / (.13 * (p - q) + 1.)); } c = sqrt(max(c, 0.)); c = max(c * (1.2 - .18 * c) - .02, 0.); return c * (.78 + .22 * c * (3. - 2. * c)); }
#else
vec3 tone(vec3 c) { c *= uExpo; float x = min(c.r, min(c.g, c.b)), o = x < .08 ? x - 6.25 * x * x : .04; c -= o; float p = max(c.r, max(c.g, c.b)); if (p > .72) { float d = .28, q = 1. - d * d / (p + d - .72); c *= q / p; c = mix(vec3(q), c, 1. / (.13 * (p - q) + 1.)); } c = max(c, 0.); c = mix(c * 12.92, 1.055 * pow(c, vec3(.41667)) - .055, step(.0031308, c)); return mix(c, c * c * (3. - 2. * c), .22); }
#endif
float dith(highp vec2 p) { return (fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))) - .5) / 255.; }
// How much water lies between a point and the eye: out through the surface or through the glass.
float wpath(highp vec3 P, highp vec3 V) { highp float t1 = V.y > .001 ? -P.y / V.y : 60., a = dot(V.yz, V.yz), b = dot(P.yz, V.yz), c = dot(P.yz, P.yz) - ${f(BOT.Ri * BOT.Ri)}, t2 = (-b + sqrt(max(b * b - a * c, 0.))) / max(a, .001); return clamp(min(t1, t2), 0., 26.); }
vec3 seaCol(float y) { return mix(uWatD, uWatL, exp(y * .23)); }
vec3 sea(vec3 c, highp vec3 P, vec3 V, float k) { float d = wpath(P, V); return c * exp(-d * vec3(.085, .03, .026) * k) + seaCol(P.y) * (1. - exp(-d * .062 * k)); }
float caus(highp vec2 p) { highp vec2 q = p * .11; float a = texture2D(uNoise, q + vec2(uTime * .011, uTime * .007)).r, b = texture2D(uNoise, q * 1.27 - vec2(uTime * .009, -uTime * .012)).r; return pow(clamp(1. - abs(a + b - 1.) * 3.4, 0., 1.), 5.); }
`;

// Small devices get a lighter version of every shader: half precision, and more of the work done per corner.
export const shader = o => new THREE.ShaderMaterial(G.small ? { ...o, defines: { ...o.defines, LITE: 1 }, fragmentShader: 'precision mediump float;\n' + o.fragmentShader } : o);

const VERT = /* glsl */`
attribute vec4 aN, aC, aX; attribute float aB; uniform highp sampler2D uBones;
#ifdef INST
attribute vec2 iB; varying float vFl;
#endif
uniform vec4 uPL[${NPL}]; uniform vec3 uPC[${NPL}]; uniform int uNL; varying vec4 vA, vB, vC, vD; varying vec3 vE;
#ifdef LITE
uniform mat4 uShM; uniform mediump vec3 uWatD, uWatL; varying vec3 vS, vF, vG;   // place in the shadow map, light the water takes away, light it adds
#endif
void main() {
  float bi = aB;
#ifdef INST
  bi += iB.x; vFl = iB.y;
#endif
  int r = int(bi + .5); mat4 B = mat4(texelFetch(uBones, ivec2(0, r), 0), texelFetch(uBones, ivec2(1, r), 0), texelFetch(uBones, ivec2(2, r), 0), texelFetch(uBones, ivec2(3, r), 0));
  vec4 w = B * vec4(position, 1.); vec3 N = normalize(mat3(B) * aN.xyz), p = position; float kind = floor(aX.w * 255. + .5);
  vec2 uv = vec2(p.x + p.y * .31 + p.z * .73, p.y + p.z * .57 - p.x * .23); if (kind > .5 && kind < 3.5) { vec3 n = abs(aN.xyz); uv = n.z > n.x && n.z > n.y ? p.xy : n.x > n.y ? p.zy : p.xz; }
  vec3 s = vec3(0.); for (int i = 0; i < ${NPL}; i++) { if (i >= uNL) break; vec3 d = uPL[i].xyz - w.xyz; float l = dot(d, d), a = max(0., 1. - l * uPL[i].w); s += uPC[i] * (a * a * max(0., dot(N, d) * inversesqrt(l + .02) * .72 + .28) / (1. + l * .05)); }
  vA = vec4(w.xyz, aC.w); vB = vec4(N, kind); vC = vec4(aC.rgb * aC.rgb, aX.x); vD = vec4(s, aX.y); vE = vec3(uv, aX.z);
#ifdef LITE
  vS = (uShM * vec4(w.xyz + N * .09, 1.)).xyz * .5 + .5; vS.z -= .0012; vec3 Q = normalize(cameraPosition - w.xyz); float a = dot(Q.yz, Q.yz), b = dot(w.yz, Q.yz), g = dot(w.yz, w.yz) - ${f(BOT.Ri * BOT.Ri)}, l = clamp(min(Q.y > .02 ? -w.y / Q.y : 60., (-b + sqrt(max(b * b - a * g, 0.))) / max(a, .001)), -4., 26.);
  vF = exp(-l * vec3(.085, .03, .026)); vG = mix(uWatD, uWatL, exp(min(w.y, 1.) * .23)) * (1. - exp(-l * .062));
#endif
#ifdef MIR
  w.y = -w.y;
#endif
  gl_Position = projectionMatrix * viewMatrix * vec4(w.xyz, 1.);
}`;
const FRAG = /* glsl */`
varying highp vec4 vA; varying vec4 vB, vC, vD; varying highp vec3 vE; uniform highp sampler2DShadow uShadow; uniform highp mat4 uShM; uniform float uShOn, uFire, uEvil, uEye, uLamp;
#ifdef INST
varying float vFl;
#endif
` + COMMON + /* glsl */`
#ifdef LITE
varying highp vec3 vS; varying vec3 vF, vG;
float shade(vec3 P, vec3 N) { return uShOn < .5 || vS.x < 0. || vS.y < 0. || vS.x > 1. || vS.y > 1. ? 1. : texture(uShadow, vS); }
#else
float shade(vec3 P, vec3 N) { if (uShOn < .5) return 1.; vec4 s = uShM * vec4(P + N * .09, 1.); vec3 q = s.xyz * .5 + .5; q.z -= .0012; if (q.x < 0. || q.y < 0. || q.x > 1. || q.y > 1.) return 1.;
#ifdef SOFT
  float r = 0.; vec2 e = vec2(.00042, .00084); r += texture(uShadow, vec3(q.xy + e * vec2(-.9, -.4), q.z)); r += texture(uShadow, vec3(q.xy + e * vec2(.4, -.9), q.z)); r += texture(uShadow, vec3(q.xy + e * vec2(.9, .4), q.z)); r += texture(uShadow, vec3(q.xy + e * vec2(-.4, .9), q.z)); return r * .25;
#else
  return texture(uShadow, q);
#endif
}
#endif
void main() {
  highp vec3 P = vA.xyz; vec3 N = normalize(vB.xyz), Vw = normalize(cameraPosition - P); float h = 0.; if (abs(P.y) < 1.2) h = wv(P.xz);
#ifdef MIR
  if (P.y < h - .05) discard; Vw.y = -Vw.y;   // only the reflected copy may drop pixels: a discard keeps the graphics chip from skipping hidden ones
#endif
  float ao = vA.w, me = vC.w, gl = vD.w, ed = vE.z; int k = int(vB.w + .5); vec4 n1 = texture2D(uNoise, vE.xy * .16), n2 = texture2D(uNoise, vE.xy * .67 + .31);
  vec3 al = vC.rgb, em = vec3(0.); float met = 0., gs = .18, wrap = 0., bl = 0.;
  if (k == 1) al = mix(al, vec3(.012, .011, .013), smoothstep(-.03, .03, abs(fract((vE.x + vE.y) * .95) - .5) - .25)); else if (k == 2) { vec2 q = step(.5, fract(vE.xy * 1.25)); al = mix(al, vec3(.014, .013, .015), abs(q.x - q.y)); }
  else if (k == 3) { float b = vE.y * 2.3, i = floor(b); al *= .72 + .5 * fract(sin(i * 91.7) * 43.7); al *= .35 + .65 * smoothstep(0., .1, abs(fract(b) - .5) * -2. + 1.); al *= .75 + .5 * texture2D(uNoise, vec2(vE.x * .1, b * .37)).a; }
  if (me > .2 && me < .8) {          // painted steel: chips show bare metal, edges catch the brush
    float ch = smoothstep(.70, .735, n1.g * .34 + n2.g * .66 + ed * .16), ru = smoothstep(.5, .78, n1.a) * .5 * (1. - ed * .6); al *= .78 + .44 * n1.b; al += al * ed * .75 + ed * .018; al = mix(al, vec3(.2, .062, .018), ru); al = mix(al, vec3(.17, .15, .14) * (.55 + n2.r), ch); met = ch * .8; gs = mix(.32, .6, ch);
  } else if (me >= .8) { float ru = smoothstep(.56, .74, n1.b * .55 + n2.r * .45); al *= .7 + .6 * n2.a; al *= 1. + ed * .9; al = mix(al, vec3(.16, .055, .02), ru * .6); met = 1. - ru * .75; gs = .62; }
  else if (k == 4) { wrap = .34; gs = .34; al *= .84 + .32 * n2.r; al = mix(al, al * vec3(1.25, .8, .55), smoothstep(.5, .75, n1.g) * .25); } else if (k == 7) { al *= .55 + .9 * n1.r; al = mix(al, al * vec3(.7, .95, .6), smoothstep(.2, .9, N.y) * smoothstep(.4, .7, n1.b)); } else if (k == 8) { wrap = .5; al *= .75 + .5 * n2.r; em = al * .2; } else if (k == 12) { al *= .72 + .5 * n1.r + .14 * sin(vE.y * 7. + n1.b * 9.); }
  else if (k == 9) { float po = smoothstep(.56, .66, texture2D(uNoise, vE.xy * .52).g), gr = n2.r; al *= .72 + .55 * gr; al = mix(al, vec3(.10, .035, .012), po * .85); al = mix(al, vec3(.62, .36, .17), smoothstep(.6, .8, n1.b) * .35); wrap = .25; } else if (k == 11) { wrap = .3; gs = .5; al *= .82 + .3 * n1.a; } else al *= .84 + .32 * n2.r;
  float sh = shade(P, N), nl = dot(N, uKey), df = max((nl + wrap) / (1. + wrap), 0.) * mix(sh, 1., wrap * .3), a2 = mix(ao, 1., .35), under = step(P.y, h) * step(P.x, 27.36);
  vec3 key = uKeyC; float cz = 0.; if (under > .5) { key *= mix(vec3(.35, .75, .8), vec3(1.), exp(P.y * .28)); 
#ifdef LITE
    if (N.y > .05)
#endif
    cz = caus(P.xz + uKey.xz * -P.y); key *= .55 + cz * 1.55 * uCaus * smoothstep(.05, .7, N.y); }
  vec3 L = mix(uGnd, uSky, N.y * .5 + .5) * ao + key * df * a2 + vD.rgb * a2; float rm = max(dot(N, uRim), 0.);
#ifdef LITE
  L += uRimC * (rm * (.4 + .6 * rm) * ao);
#else
  L += uRimC * pow(rm, 1.5) * ao;
#endif
  if (k == 4) L += key * vec3(.35, .22, .03) * smoothstep(-.35, .1, nl) * (1. - smoothstep(.1, .5, nl)) * mix(sh, 1., .4) * ao;
  vec3 c = al * (1. - met * .72) * L, Rf = reflect(-Vw, N); float nv = max(dot(N, Vw), 0.), rl = max(dot(Rf, uKey), 0.);
#ifdef LITE
  float r2 = rl * rl, r4 = r2 * r2, r5 = r4 * rl, fz = (1. - nv) * (1. - nv), sp = mix(r2, r4 * r4, clamp(gs * 2. - .3, 0., 1.)); fz *= fz;
#else
  float r5 = pow(rl, 5.), fz = pow(1. - nv, 4.), sp = pow(max(dot(N, normalize(uKey + Vw)), 0.), mix(9., 70., gs * gs));
#endif
  sp *= gs * step(0., nl) * sh; vec3 env = mix(uGnd * .8, uSky * 1.5, smoothstep(-.55, .6, Rf.y)) + key * r5 * .55 * mix(sh, 1., .3) + vD.rgb * .8;
  c += mix(vec3(.05), al, met) * (key * sp * 3.2 + env * met * ao * 1.5) + fz * (uSky * .5 + uRimC * .5) * ao * .5;
  if (k == 5) { float q = texture2D(uNoise, vE.xy * .33 + vec2(0., -uTime * .16)).r * .6 + texture2D(uNoise, vE.xy * .9 + vec2(.2, -uTime * .37)).g * .5; em = mix(vec3(.62, .055, .004), vec3(2.3, .78, .10), smoothstep(.28, .85, q)) * uFire * gl; bl = .5; c = al * .02; }
  else if (k == 6) { em = al * gl * 2.1 * uLamp; bl = .5 * uLamp; } else if (k == 10) { em = al * gl * (1.05 + .55 * nv) * uEye; c = al * .1; bl = .42 * uEye * gl; } else if (k == 13) { em = al * gl * 1.9 * uEvil; bl = min(1., .6 * uEvil); } else if (k == 15) { em = al * gl * (.22 + 1.1 * pow(1. - nv, 1.6)); bl = .3; } else if (k == 14) { float q = texture2D(uNoise, vec2(vE.x * .3, vE.y * .12 + uTime * .5)).r; em = mix(al * 1.0, al * 2.1 + .10, q * q) * gl; bl = .6 * gl; } else if (gl > .01) { em = al * gl * 2.2; bl = gl * .7; }
  c += em;
#ifdef INST
  c = mix(c, vec3(3.4, 2.4, 1.6), clamp(vFl, 0., 1.)); bl = max(bl, vFl * .6);
#endif
#ifdef LITE
  if (under > .5) c = c * min(vF, vec3(1.)) + max(vG, vec3(0.)); else if (P.y < 1.2 && P.x < 27.36) { float wl = P.y - h; c *= mix(.62, 1., smoothstep(.0, .34, wl)); c = mix(c, (uKeyC * .5 + uSky * 1.2) * .8, smoothstep(.075 + n2.r * .05, .02, wl) * .85); }
  gl_FragColor = vec4(tone(c), 1.);
#else
  if (under > .5) { c = sea(c, P, Vw, 1.); bl *= exp(-wpath(P, Vw) * .05); } else { float wl = P.y - h; if (P.x < 27.36) c *= mix(.62, 1., smoothstep(.0, .34, wl)); if (P.x < 27.36) { float fo = smoothstep(.075 + n2.r * .05, .02, wl); c = mix(c, (uKeyC * .5 + uSky * 1.2) * .8, fo * .85); } }
#ifdef MIR
  bl = 1.;
#endif
  gl_FragColor = vec4(tone(c) + dith(gl_FragCoord.xy), bl);
#endif
}`;
const DEPTH = /* glsl */`
attribute float aB; uniform highp sampler2D uBones;
#ifdef INST
attribute vec2 iB;
#endif
void main() {
  float bi = aB;
#ifdef INST
  bi += iB.x;
#endif
  int r = int(bi + .5); mat4 B = mat4(texelFetch(uBones, ivec2(0, r), 0), texelFetch(uBones, ivec2(1, r), 0), texelFetch(uBones, ivec2(2, r), 0), texelFetch(uBones, ivec2(3, r), 0));
  gl_Position = projectionMatrix * viewMatrix * B * vec4(position, 1.);
}`;

export function paint(inst, hq, mir) { return shader({ uniforms: U, vertexShader: VERT, fragmentShader: FRAG, side: mir ? THREE.BackSide : THREE.FrontSide, defines: { ...(inst ? { INST: 1 } : {}), ...(hq ? { SOFT: 1 } : {}), ...(mir ? { MIR: 1 } : {}) } }); }
export function depthMat(inst) { return new THREE.ShaderMaterial({ uniforms: U, vertexShader: DEPTH, fragmentShader: 'void main() { gl_FragColor = vec4(1.); }', defines: inst ? { INST: 1 } : {}, side: THREE.DoubleSide }); }
// Blending that keeps the glow mask in the alpha channel usable: 'mix' covers glow, 'add' brings its own.
export const blendMix = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor };
export const blendAdd = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor };

// ---- the only texture: tileable noise. R grain, G chips, B blotches, A streaks ----
export function makeNoise(n) {
  const P = new Uint8Array(65536), r = rng(4242); for (let i = 0; i < 65536; i++) P[i] = r() * 256;
  const vn = (x, y, w, s) => { const xi = Math.floor(x), yi = Math.floor(y); let u = x - xi, v = y - yi; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const q = (a, b) => P[(((b % w + w) % w) * 256 + ((a % w + w) % w) + s * 997) & 65535]; return lerp(lerp(q(xi, yi), q(xi + 1, yi), u), lerp(q(xi, yi + 1), q(xi + 1, yi + 1), u), v) / 255; };
  const fb = (x, y, w, o, s) => { let q = 0, a = .5, m = 0; for (let i = 0; i < o; i++) { q += a * vn(x * w, y * w, w, s + i * 3); m += a; a *= .55; w *= 2; } return q / m; }, sm = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  const d = new Uint8Array(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n, v = y / n, i = (y * n + x) * 4, g = fb(u, v, 24, 3, 1), c = fb(u, v, 9, 4, 11), b = fb(u, v, 4, 3, 23), s = vn(u * 48, v * 5, 48, 31) * .0 + (() => { let q = 0; for (let j = 0; j < 3; j++) q += vn(u * (32 << j), v * (4 << j), 256, 40 + j) * [.5, .3, .2][j]; return q; })(); d[i] = clamp((g - .5) * 1.5 + .5) * 255; d[i + 1] = sm(.3, .75, c) * 255; d[i + 2] = sm(.25, .75, b) * 255; d[i + 3] = clamp((s - .5) * 1.6 + .5) * 255; }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = n > 200 ? 4 : 1; t.needsUpdate = true; U.uNoise.value = t; return t;
}

// ---- moods. Colours are linear light ----
const mood = (key, dir, sky, gnd, rim, wd, wl, o = {}) => ({ key, dir, sky, gnd, rim, wd, wl, fire: 1, lamp: .55, caus: 1, expo: 1, ...o });
export const MOOD = {
  day: mood([2.5, 2.2, 1.75], [.42, .82, .46], [.30, .44, .56], [.16, .12, .10], [.32, .62, .74], [.006, .11, .15], [.03, .46, .46]),
  gold: mood([2.7, 1.55, .72], [.62, .52, .5], [.36, .33, .44], [.19, .10, .09], [.62, .30, .42], [.008, .09, .14], [.05, .38, .38], { lamp: .75 }),
  night: mood([.62, .86, 1.35], [-.45, .72, .5], [.13, .20, .34], [.10, .085, .09], [.24, .5, .78], [.003, .055, .095], [.015, .24, .32], { fire: 1.35, lamp: 1.25, caus: .7, expo: 1.12 }),
  storm: mood([.55, .78, .95], [-.3, .85, .42], [.17, .24, .30], [.09, .085, .09], [.30, .46, .56], [.004, .06, .085], [.02, .25, .28], { fire: 1.25, lamp: 1.2, caus: .4, expo: 1.1 }),
  siege: mood([1.65, .72, .50], [.5, .66, .55], [.30, .20, .30], [.17, .08, .07], [.85, .24, .16], [.012, .05, .09], [.07, .22, .26], { fire: 1.5, lamp: 1.1, expo: 1.08 }),
};
const cur = JSON.parse(JSON.stringify(MOOD.day)); let from = null, to = MOOD.day, mk = 1, md = 1;
export function setMood(name, sec = 1.6) { const m = MOOD[name]; if (m === to) return; if (sec <= 0) { from = null; to = m; mk = 1; mixMood(m, m, 1); return; } from = JSON.parse(JSON.stringify(cur)); to = m; mk = 0; md = sec; }
function mixMood(p, q, t) { for (const k in q) cur[k] = Array.isArray(q[k]) ? q[k].map((v, i) => lerp(p[k][i], v, t)) : lerp(p[k], q[k], t); }
export const flash = { v: 0 };   // lightning, 0..1
export function stepMood(dt, tau) {
  if (mk < 1 && from) { mk = Math.min(1, mk + dt / md); mixMood(from, to, mk * mk * (3 - 2 * mk)); } const F = flash.v, s = (u, a, b = F) => U[u].value.set(a[0] + b * 2.2, a[1] + b * 2.5, a[2] + b * 3); s('uKeyC', cur.key); s('uSky', cur.sky, F * .35); s('uGnd', cur.gnd, F * .12); s('uRimC', cur.rim, F * .5); s('uWatD', cur.wd, F * .02); s('uWatL', cur.wl, F * .1); U.uKey.value.set(...cur.dir).normalize();
  const w = tau / LOOP * TAU; U.uFire.value = cur.fire * (.92 + .05 * Math.sin(w * 61) + .05 * Math.sin(w * 97 + 1) + .04 * Math.sin(w * 23)); U.uLamp.value = cur.lamp; U.uCaus.value = cur.caus; U.uExpo.value = cur.expo; return cur;
}
export const nightness = () => clamp((cur.lamp - .55) / .7);

// ---- shadow map ----
export class Shadow {
  constructor(w, h) { const d = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); d.compareFunction = THREE.LessEqualCompare; d.magFilter = d.minFilter = THREE.LinearFilter; this.rt = new THREE.WebGLRenderTarget(w, h, { depthTexture: d, format: THREE.RedFormat, magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter }); this.cam = new THREE.OrthographicCamera(-28, 29, 14, -13, 1, 90); this.scene = new THREE.Scene(); this.scene.matrixAutoUpdate = false; U.uShadow.value = d; }
  add(geo, inst) { const m = new THREE.Mesh(geo, inst ? depthMatI : depthMat0); m.frustumCulled = false; m.matrixAutoUpdate = false; this.scene.add(m); return m; }
  render(rn) { const c = this.cam; c.position.copy(U.uKey.value).multiplyScalar(45); c.position.x -= 1.5; c.up.set(0, 0, -1); c.lookAt(-1.5, 0, 0); c.updateMatrixWorld(); U.uShM.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); rn.setRenderTarget(this.rt); rn.clear(); rn.render(this.scene, c); rn.setRenderTarget(null); }
}
let depthMat0 = null, depthMatI = null; export function initDepth() { depthMat0 = depthMat(false); depthMatI = depthMat(true); }

// ---- glow and final picture ----
const TRI = new THREE.BufferGeometry(); TRI.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
const QV = 'varying vec2 vU; void main() { vU = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }', full = (fs, un) => new THREE.ShaderMaterial({ vertexShader: QV, fragmentShader: fs, uniforms: un, depthTest: false, depthWrite: false });
export class Post {
  constructor() {
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.mesh = new THREE.Mesh(TRI); this.mesh.frustumCulled = false; this.sc = new THREE.Scene(); this.sc.add(this.mesh); this.main = null; this.lv = [];
    this.down = full('varying vec2 vU; uniform sampler2D uT; uniform vec2 uP; uniform float uF; vec4 g(vec2 o) { vec4 c = texture2D(uT, vU + o * uP); return uF > .5 ? vec4(c.rgb * c.a, 1.) : c; } void main() { gl_FragColor = (g(vec2(0.)) * 4. + g(vec2(1., 1.)) + g(vec2(-1., 1.)) + g(vec2(1., -1.)) + g(vec2(-1., -1.))) / 8.; }', { uT: { value: null }, uP: { value: new THREE.Vector2() }, uF: { value: 0 } });
    this.up = full('varying vec2 vU; uniform sampler2D uT; uniform vec2 uP; void main() { vec4 s = texture2D(uT, vU + vec2(-1., 0.) * uP * 2.) + texture2D(uT, vU + vec2(1., 0.) * uP * 2.) + texture2D(uT, vU + vec2(0., 1.) * uP * 2.) + texture2D(uT, vU + vec2(0., -1.) * uP * 2.) + 2. * (texture2D(uT, vU + uP) + texture2D(uT, vU - uP) + texture2D(uT, vU + vec2(1., -1.) * uP) + texture2D(uT, vU + vec2(-1., 1.) * uP)); gl_FragColor = s / 12.; }', { uT: { value: null }, uP: { value: new THREE.Vector2() } }); this.up.blending = THREE.CustomBlending; this.up.blendSrc = THREE.OneFactor; this.up.blendDst = THREE.OneFactor; this.up.transparent = true;
    this.fin = full(`varying vec2 vU; uniform sampler2D uT, uB; uniform float uHurt, uAsp, uK; void main() { vec3 c = texture2D(uT, vU).rgb, b = texture2D(uB, vU).rgb; c = c + b * uK * (1. - c * .55); vec2 q = (vU - .5) * vec2(min(uAsp, 1.25), min(1. / uAsp, 1.25) * 1.0); float v = dot(q, q); c *= 1. - smoothstep(.12, .75, v) * .42; c = mix(c, vec3(.75, .04, .02), clamp(uHurt * smoothstep(.08, .5, v) * 1.3, 0., .8)); gl_FragColor = vec4(c, 1.); }`, { uT: { value: null }, uB: { value: null }, uHurt: U.uHurt, uAsp: { value: 1 }, uK: { value: 1.15 } });
  }
  all() { return [[this.down, 1], [this.up, 1], [this.fin, 0]]; }
  size(w, h, samples) { if (this.main) { this.main.dispose(); this.lv.forEach(t => t.dispose()); } const o = { type: THREE.UnsignedByteType, format: THREE.RGBAFormat, depthBuffer: false, generateMipmaps: false }; this.main = new THREE.WebGLRenderTarget(w, h, { ...o, depthBuffer: true, samples }); this.lv = []; let a = w >> 1, b = h >> 1; for (let i = 0; i < 4; i++) { this.lv.push(new THREE.WebGLRenderTarget(Math.max(2, a), Math.max(2, b), o)); a >>= 1; b >>= 1; } this.fin.uniforms.uAsp.value = w / h; }
  pass(rn, m, src, dst) { this.mesh.material = m; m.uniforms.uT.value = src.texture; if (m.uniforms.uP) m.uniforms.uP.value.set(1 / src.width, 1 / src.height); rn.setRenderTarget(dst); rn.render(this.sc, this.cam); }
  finish(rn) { const L = this.lv, D = this.down; D.uniforms.uF.value = 1; this.pass(rn, D, this.main, L[0]); D.uniforms.uF.value = 0; for (let i = 1; i < L.length; i++) this.pass(rn, D, L[i - 1], L[i]); for (let i = L.length - 1; i > 0; i--) this.pass(rn, this.up, L[i], L[i - 1]); this.fin.uniforms.uB.value = L[0].texture; this.pass(rn, this.fin, this.main, null); }
}
