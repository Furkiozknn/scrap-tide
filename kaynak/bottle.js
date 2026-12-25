import * as THREE from 'three';
import { BOT, TAU, clamp, lerp, rOut, rIn, rng, V } from './core.js';
import { U, COMMON, NPL, blendMix, blendAdd, shader } from './mat.js';
import { K } from './kit.js';

// ---- glass: two shells, visible only along their silhouettes ----
const OUTER = (() => { const P = []; for (let i = 0; i <= 26; i++) { const t = i / 26, x = BOT.base + (BOT.foot - BOT.base) * (1 - Math.cos(t * Math.PI / 2)); P.push([x, rOut(x + 1e-4)]); } for (let i = 1; i <= 8; i++) P.push([lerp(BOT.foot, BOT.sh, i / 8), BOT.R]); for (let i = 1; i <= 22; i++) { const x = lerp(BOT.sh, BOT.neck, i / 22); P.push([x, rOut(x)]); } P.push([26.5, BOT.Rn], [29.2, BOT.Rn], [29.7, 4.35], [30.6, 4.5], [31.4, 4.3], [31.6, 3.8], [31.6, BOT.Rni]); return P; })();
const INNER = (() => { const P = [], b = BOT.base + 1.5; for (let i = 0; i <= 26; i++) { const t = i / 26, x = b + (BOT.foot - b) * (1 - Math.cos(t * Math.PI / 2)); P.push([x, rIn(x + 1e-4)]); } for (let i = 1; i <= 8; i++) P.push([lerp(BOT.foot, BOT.sh, i / 8), BOT.Ri]); for (let i = 1; i <= 22; i++) { const x = lerp(BOT.sh, BOT.neck, i / 22); P.push([x, rIn(x)]); } P.push([27, BOT.Rni], [31.6, BOT.Rni]); return P; })();
function shell(prof, n) { // smooth lathe around x
  const L = prof.length, p = [], q = [], I = []; for (let i = 0; i < L; i++) { const a = prof[Math.max(0, i - 1)], b = prof[Math.min(L - 1, i + 1)], dx = b[0] - a[0], dr = b[1] - a[1], l = Math.hypot(dx, dr) || 1; for (let j = 0; j <= n; j++) { const t = j / n * TAU, C = Math.cos(t), S = Math.sin(t); p.push(prof[i][0], prof[i][1] * C, prof[i][1] * S); q.push(-dr / l, dx / l * C, dx / l * S); } }
  for (let i = 0; i < L - 1; i++) for (let j = 0; j < n; j++) { const a = i * (n + 1) + j, b = a + n + 1; I.push(a, b + 1, a + 1, a, b, b + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(q, 3)); g.setIndex(I); return g;
}
export function makeGlass(scene, small) {
  const mk = (a, tint) => shader({ ...blendMix, uniforms: { ...U, uA: { value: a }, uT: { value: tint } }, vertexShader: 'varying vec3 vN, vV; void main() { vN = normal; vV = (cameraPosition - position) * .05; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
    fragmentShader: COMMON + `varying vec3 vN, vV; uniform float uA; uniform vec3 uT; void main() { float g = dot(vN, vV); if (g * g > .31 * dot(vV, vV) * dot(vN, vN)) discard; vec3 N = normalize(vN), V = normalize(vV); float f = 1. - abs(dot(N, V)), e = smoothstep(.70, 1., f); e *= e * e; vec3 H = normalize(uKey + V); float s = pow(abs(dot(N, H)), 260.) * smoothstep(.45, .85, f); vec3 c = uT * (uSky * .55 + uRimC * .35 + .06) * e * uA + (uKeyC * .4 + .1) * s * .22 * uA; float a = e * uA * .2; if (a < .003 && s < .01) discard; gl_FragColor = vec4(tone(c), a); }` });
  const g1 = shell(OUTER, small ? 40 : 72), g2 = shell(INNER, small ? 36 : 60), add = (g, m, side, o) => { const q = m.clone(); q.uniforms = m.uniforms; q.side = side; const h = new THREE.Mesh(g, q); h.renderOrder = o; h.frustumCulled = false; h.matrixAutoUpdate = false; scene.add(h); return h; };
  const m1 = mk(.85, V(.9, 1, 1.05)), m2 = mk(.34, V(.75, .98, 1)); const R1 = rims(g1), R2 = rims(g2), at = V(1e9, 0, 0); return { m: [add(g1, m1, THREE.BackSide, 4), add(g2, m2, THREE.BackSide, 5), add(g2, m2, THREE.FrontSide, 41), add(g1, m1, THREE.FrontSide, 42)], eye(p) { if (p.distanceToSquared(at) < SLACK * SLACK) return; at.copy(p); R1(p); R2(p); } };
}
// The shader throws away all glass that faces the eye, which is most of it. Triangles that would vanish completely are not even sent:
// a corner is `clear` when nothing in the triangles around it can reach the angle where glass starts to show (g * g = .31, 56 degrees).
const SLACK = .3;   // how far the eye may move before the choice is made again
function rims(g) {
  const p = g.attributes.position.array, q = g.attributes.normal.array, I = g.index.array.slice(), n = p.length / 3, A = new Float32Array(n), E = new Float32Array(n), ok = new Uint8Array(n), out = g.index; out.setUsage(THREE.DynamicDrawUsage);
  for (let t = 0; t < I.length; t += 3) for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) { const i = I[t + a] * 3, j = I[t + b] * 3; A[i / 3] = Math.max(A[i / 3], Math.acos(clamp((q[i] * q[j] + q[i + 1] * q[j + 1] + q[i + 2] * q[j + 2]) / (Math.hypot(q[i], q[i + 1], q[i + 2]) * Math.hypot(q[j], q[j + 1], q[j + 2]) || 1), -1, 1))); E[i / 3] = Math.max(E[i / 3], Math.hypot(p[i] - p[j], p[i + 1] - p[j + 1], p[i + 2] - p[j + 2])); }
  const lim = Math.acos(Math.sqrt(.31)) - .02; return e => {
    for (let i = 0; i < n; i++) { const x = e.x - p[i * 3], y = e.y - p[i * 3 + 1], z = e.z - p[i * 3 + 2], l = Math.sqrt(x * x + y * y + z * z), s = (E[i] + SLACK) / l, w = lim - A[i] - s * (1 + s * s); ok[i] = s < .5 && w > 0 && Math.abs(q[i * 3] * x + q[i * 3 + 1] * y + q[i * 3 + 2] * z) > l * Math.cos(w) ? 1 : 0; }
    const O = out.array; let m = 0; for (let t = 0; t < I.length; t += 3) { const a = I[t], b = I[t + 1], c = I[t + 2]; if (ok[a] || ok[b] || ok[c]) continue; O[m++] = a; O[m++] = b; O[m++] = c; } g.setDrawRange(0, m); out.clearUpdateRanges(); out.addUpdateRange(0, m); out.needsUpdate = true;
  };
}
// Cork and collar are ordinary solids.
export function cork(k) {
  const c = 0xb98046; k.lathe([[27.4, 0], [27.4, 3.05], [27.65, 3.3], [31.7, 3.34], [32.1, 3.52], [35.6, 3.6], [36.05, 3.36], [36.1, 0]], { n: 40, c, k: K.cork, v: 0 });
  k.lathe([[28.9, 4.52], [28.9, 4.78], [29.1, 4.86], [31.95, 4.86], [32.15, 4.78], [32.15, 3.5]], { n: 44, c: 0xb01e16, m: .5, v: 0, e: [1, 3] }); for (const x of [28.95, 32.1]) { k.push(x, 0, 0, 0, Math.PI / 2, 0); k.torus(0, 0, 0, 4.84, .13, { n: 44, m2: 8, c: 0xd9a13a, m: 1, v: 0 }); k.pop(); }
}

// ---- stars and two quiet pools of light ----
export function makeSpace(scene, small) {
  const glow = `float pool(vec3 d, vec3 c, float k) { return exp((dot(d, normalize(c)) - 1.) * k); } vec3 glow(vec3 d) { vec3 c = vec3(.0035, .0055, .011); c += vec3(.20, .078, .014) * (pool(d, vec3(-.52, -.10, -.80), 16.) * .42 + pool(d, vec3(.5, -.35, .8), 12.) * .3 + pool(d, vec3(-.95, .1, .3), 14.) * .26); c += vec3(.005, .10, .13) * (pool(d, vec3(.46, .10, -.86), 13.) * .5 + pool(d, vec3(-.55, .4, .7), 10.) * .3 + pool(d, vec3(.97, .1, .2), 12.) * .3); return c; }`;
  const bg = new THREE.Mesh(new THREE.SphereGeometry(300, small ? 56 : 24, small ? 36 : 16), shader({ uniforms: U, side: THREE.BackSide, depthWrite: false, vertexShader: `varying vec3 vD;
#ifdef LITE
varying vec3 vC; ${glow}
#endif
void main() { vD = normalize(position); vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.); gl_Position = p.xyww;
#ifdef LITE
vC = glow(vD);
#endif
}`, fragmentShader: COMMON + `varying vec3 vD;
#ifdef LITE
varying vec3 vC; void main() { vec3 d = vD, c = vC;
#else
${glow} void main() { vec3 d = normalize(vD), c = glow(d);
#endif
float n = texture2D(uNoise, d.xy * .35 + d.z * .2).b; c *= .72 + .55 * n; gl_FragColor = vec4(tone(c * .8) + dith(gl_FragCoord.xy) * 1.6, 0.); }` })); bg.frustumCulled = false; bg.renderOrder = 1; scene.add(bg);
  const r = rng(77), n = small ? 1100 : 2200, p = [], a = []; for (let i = 0; i < n; i++) { const y = r() * 2 - 1, t = r() * TAU, k = Math.sqrt(1 - y * y), m = Math.pow(r(), 5); p.push(Math.cos(t) * k, y, Math.sin(t) * k); a.push(1.3 + m * 2.4, r(), .35 + r() * .55 + m * 1.2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(a, 3)); const st = new THREE.Points(g, shader({ ...blendAdd, uniforms: { ...U, uPx: { value: 1 } }, vertexShader: `attribute vec3 aS; uniform float uPx, uTime; varying vec3 vC; void main() { vec4 q = projectionMatrix * vec4(mat3(viewMatrix) * position * 280., 1.); gl_Position = q.xyww; gl_PointSize = max(1.5, aS.x * uPx); float tw = .78 + .22 * sin(uTime * (.4 + aS.y * 1.3) + aS.y * 60.); vC = mix(vec3(.62, .8, 1.), vec3(1., .82, .58), step(.68, aS.y)) * aS.z * tw; }`, fragmentShader: 'varying vec3 vC; void main() { vec2 q = gl_PointCoord - .5; float a = smoothstep(.5, .05, length(q)); gl_FragColor = vec4(vC * a, 0.); }' })); st.frustumCulled = false; st.renderOrder = 2; scene.add(st); return { bg, st };
}

// ---- water: the far wall of the volume tints the stars, the surface carries waves, foam and reflections ----
const XA = BOT.base + 1.56, XB = BOT.cork;
export function makeWater(scene, small) {
  const nx = small ? 120 : 190, nz = small ? 26 : 40, P = [], Q = [], I = [], X = i => { const t = i / nx; return lerp(XA, XB, t); };
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) { const x = X(i), v = j / nz * 2 - 1; P.push(x, 0, v * rIn(x) * .999); Q.push(v); } for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const a = i * (nz + 1) + j, b = a + nz + 1; I.push(a, a + 1, b + 1, a, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aV', new THREE.Float32BufferAttribute(Q, 1)); g.setIndex(I);
  const un = { ...U, uFoam: { value: null }, uRefl: { value: null }, uReOn: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) }, uWake: { value: 1 } };
  const lamps = `uniform highp vec4 uPL[${NPL}]; uniform mediump vec3 uPC[${NPL}]; uniform highp mat4 uShM;`, m = shader({ ...blendMix, side: THREE.DoubleSide, uniforms: un, vertexShader: COMMON + /* glsl */`attribute float aV; varying vec3 vP; varying float vV;
#ifdef LITE
    ${lamps} varying vec2 vD; varying vec3 vS, vG;   // slope, place in the shadow map, glow of the flashes
#endif
    void main() { vec3 p = position; p.y = wv(p.xz); vP = p; vV = aV; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
#ifdef LITE
      vD = dwv(p.xz); vS = (uShM * vec4(p + vec3(vD.x, 0., vD.y) * .6, 1.)).xyz * .5 + .5; vS.z -= .001; vec3 N = normalize(vec3(-vD.x, 1., -vD.y)), V = normalize(cameraPosition - p); if (V.y < 0.) N = -N; vec3 R = reflect(-V, N); R.y = abs(R.y); vG = vec3(0.);
      for (int i = 4; i < ${NPL}; i++) { if (uPC[i].g <= 0.) continue; vec3 l = uPL[i].xyz - p; float D = dot(l, l), at = max(0., 1. - D * uPL[i].w * .625); l *= inversesqrt(D); vG += uPC[i] * at * (pow(max(dot(l, R), 0.), 12.) * .3 + max(dot(N, l), 0.) * .05 * at); }
#endif
    }`, fragmentShader: COMMON + /* glsl */`
    varying highp vec3 vP; varying float vV; uniform sampler2D uFoam, uRefl; uniform float uReOn, uWake, uFire; uniform vec2 uRes; ${lamps} uniform highp sampler2DShadow uShadow; uniform float uShOn;
#ifdef LITE
    varying vec2 vD; varying highp vec3 vS; varying vec3 vG;
#endif
    void main() {
      highp vec2 q = vP.xz * .17; vec4 a = texture2D(uNoise, q + vec2(uTime * .011, uTime * .017)), b = texture2D(uNoise, q * 1.9 - vec2(uTime * .021, -uTime * .009)); vec2 m = (a.rb + b.br - 1.) * vec2(.34, .3) * (.7 + .3 * uSwell);
#ifdef LITE
      vec2 d = vD + m;
#else
      vec2 d = dwv(vP.xz) + m;
#endif
      vec3 N = normalize(vec3(-d.x, 1., -d.y)), V = normalize(cameraPosition - vP);
      bool up = V.y > 0.; if (!up) N = -N; float nv = max(dot(N, V), 0.02), sh = 1.; vec3 R = reflect(-V, N); R.y = abs(R.y);
#ifdef LITE
      float fr = (1. - nv) * (1. - nv); fr = .025 + .975 * fr * fr; if (uShOn > .5 && vS.x > 0. && vS.x < 1. && vS.y > 0. && vS.y < 1.) sh = texture(uShadow, vS);
#else
      float fr = .025 + .975 * pow(1. - nv, 4.2); if (uShOn > .5) { vec4 s = uShM * vec4(vP + vec3(d.x, 0., d.y) * .6, 1.); vec3 c = s.xyz * .5 + .5; if (c.x > 0. && c.x < 1. && c.y > 0. && c.y < 1.) sh = texture(uShadow, vec3(c.xy, c.z - .001)); }
#endif
      float h = vP.y / (.36 * uSwell), cr = smoothstep(-.7, 1.05, h); vec3 body = mix(uWatD * 1.5 + uWatL * .22, uWatL * 1.05, cr * cr) * (.42 + .58 * sh) * (.7 + dot(uKeyC, vec3(.13)));
      vec3 rf = mix(uSky * .95 + uRimC * .12, uSky * .22, smoothstep(0., .75, R.y));
#ifdef LITE
      vec3 gl = vG; for (int i = 0; i < 4; i++) { highp vec3 l = uPL[i].xyz - vP; highp float D = dot(l, l); float at = 1. - D * uPL[i].w * .625; if (at > 0.) { vec3 n = l * inversesqrt(D); float x = max(dot(n, R), 0.); x *= x; x *= x; x *= x; gl += uPC[i] * at * (x * x * x * .55 + max(dot(N, n), 0.) * .05 * at); } }
      float sp = max(dot(R, uKey), 0.), s2 = sp * sp, s4 = s2 * s2, s8 = s4 * s4; s2 *= s4 * s8 * s8; s4 = s2 * s2; s4 *= s4; sp = s4 * s4 * 5. + s2 * .22;
#else
      if (uReOn > .5) { vec2 uv = gl_FragCoord.xy / uRes + d * vec2(.055, .05); vec4 t = texture2D(uRefl, vec2(uv.x, uv.y)); rf = mix(rf, t.rgb * t.rgb * 1.25, t.a); }
      vec3 gl = vec3(0.); for (int i = 0; i < ${NPL}; i++) { vec3 l = uPL[i].xyz - vP; float D = dot(l, l), at = max(0., 1. - D * uPL[i].w * .625); l *= inversesqrt(D); gl += uPC[i] * at * (pow(max(dot(l, R), 0.), 26.) * .55 + max(dot(N, l), 0.) * .05 * at); }
      float sp = pow(max(dot(R, uKey), 0.), 180.) * 5. + pow(max(dot(R, uKey), 0.), 22.) * .22;
#endif
      vec3 c = mix(body, rf, clamp(fr * .92, 0., .9)) + gl + uKeyC * sp * sh;
      float fm = texture2D(uFoam, vec2((vP.x + 30.) / 60., (vP.z + 10.5) / 21.)).r, nz = a.g * .55 + b.r * .45, w = uTau * ${(TAU / 27).toFixed(5)};
      float ln = smoothstep(.10, .0, abs(fract(fm * 2.6 - w * 3. * .15915 * 6.2832 * .16 + nz * .35) - .5)) * smoothstep(.10, .5, fm) * .55, fo = smoothstep(.62, .95, fm * 1.15 + (nz - .5) * .75) + ln * smoothstep(.35, .6, nz) + smoothstep(.78, 1.25, h + (nz - .5) * 1.5) * .8 * smoothstep(.45, .62, b.g);
      fo = clamp(fo, 0., 1.) * (.55 + .45 * b.r); vec3 fc = (uKeyC * .42 * (.45 + .55 * sh) + uSky * 1.05 + gl * .5) * .9; c = mix(c, fc, fo * .9);
      float ed = smoothstep(.975, 1., abs(vV)); c += (uWatL * .9 + uSky * .5) * ed * .55; float al = clamp(mix(.50, .90, fr) + fo * .5 + ed * .3, 0., 1.); if (!up) al *= .8; gl_FragColor = vec4(tone(c) * al, al);
    }` });
  const s = new THREE.Mesh(g, m); s.renderOrder = 20; s.frustumCulled = false; s.matrixAutoUpdate = false; scene.add(s);
  // lower half of the inner wall
  const wx = small ? 60 : 90, wn = 22, p2 = [], q2 = [], i2 = []; for (let i = 0; i <= wx; i++) for (let j = 0; j <= wn; j++) { const x = lerp(XA, XB, i / wx), r = rIn(x) * .998, t = j / wn * Math.PI; p2.push(x, -Math.sin(t) * r, Math.cos(t) * r); q2.push(j === 0 || j === wn ? 1 : 0); } for (let i = 0; i < wx; i++) for (let j = 0; j < wn; j++) { const a = i * (wn + 1) + j, b = a + wn + 1; i2.push(a, b + 1, a + 1, a, b, b + 1); }
  const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute(p2, 3)); g2.setAttribute('aV', new THREE.Float32BufferAttribute(q2, 1)); g2.setIndex(i2);
  const wall = new THREE.Mesh(g2, shader({ ...blendMix, side: THREE.FrontSide, uniforms: un, vertexShader: COMMON + `attribute float aV; varying vec3 vP;
#ifdef LITE
    varying vec4 vC;
#endif
    void main() { vec3 p = position; p.y += wv(p.xz) * exp(p.y * 1.2); vP = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
#ifdef LITE
      vC = vec4(seaCol(p.y * .85), 1. - exp(-wpath(p, normalize(cameraPosition - p)) * .062));
#endif
    }`, fragmentShader: COMMON + `varying highp vec3 vP;
#ifdef LITE
    varying vec4 vC; void main() { vec3 c = vC.rgb; float a = vC.a;
#else
    void main() { vec3 V = normalize(cameraPosition - vP), c = seaCol(vP.y * .85); float a = 1. - exp(-wpath(vP, V) * .062);
#endif
      c *= .8 + .35 * texture2D(uNoise, vP.xy * vec2(.05, .02) + uTime * .004).b; gl_FragColor = vec4(tone(c) * a, a * .92); }` }));
  wall.renderOrder = 8; wall.frustumCulled = false; wall.matrixAutoUpdate = false; scene.add(wall);
  // bright line where the sea touches the glass
  const p3 = [], q3 = [], i3 = []; for (const z of [1, -1]) { const o = p3.length / 3; for (let i = 0; i <= nx; i++) { const x = X(i), r = rIn(x) * .9995 * z; p3.push(x, 0, r, x, 0, r); q3.push(0, 1); if (i < nx) { const a = o + i * 2; i3.push(a, a + 1, a + 3, a, a + 3, a + 2); } } } const g3 = new THREE.BufferGeometry(); g3.setAttribute('position', new THREE.Float32BufferAttribute(p3, 3)); g3.setAttribute('aV', new THREE.Float32BufferAttribute(q3, 1)); g3.setIndex(i3);
  const line = new THREE.Mesh(g3, shader({ ...blendAdd, side: THREE.DoubleSide, uniforms: un, vertexShader: COMMON + 'attribute float aV; varying float vV; void main() { vec3 p = position; p.y = wv(p.xz) + .035 - aV * .2; vV = aV; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }', fragmentShader: COMMON + 'varying float vV; void main() { float a = smoothstep(0., .25, vV) * smoothstep(1., .3, vV); gl_FragColor = vec4(tone(uWatL * .8 + uSky * .5) * a * .5, 0.); }' })); line.renderOrder = 21; line.frustumCulled = false; line.matrixAutoUpdate = false; scene.add(line);
  return { surf: s, wall, line, un };
}
// Foam mask seen from above: everything that cuts the water line, softened.
export function foamMap(kits, place, un) {
  const W = 480, H = 168, A = new Float32Array(W * H), v = new THREE.Vector3(), put = (x, z, a = 1) => { const i = (x + 30) / 60 * W | 0, j = (z + 10.5) / 21 * H | 0; if (i >= 0 && j >= 0 && i < W && j < H) A[j * W + i] = Math.max(A[j * W + i], a); };
  for (const k of kits) { const w = new Float32Array(k.n * 3); for (let i = 0; i < k.n; i++) { v.set(k.p[i * 3], k.p[i * 3 + 1], k.p[i * 3 + 2]); place(v, k.b[i]); w[i * 3] = v.x; w[i * 3 + 1] = v.y; w[i * 3 + 2] = v.z; }
    for (let t = 0; t < k.t; t += 3) { const a = k.i[t] * 3, b = k.i[t + 1] * 3, c = k.i[t + 2] * 3, lo = Math.min(w[a + 1], w[b + 1], w[c + 1]), hi = Math.max(w[a + 1], w[b + 1], w[c + 1]); if (hi < -.12 || lo > .12) continue; const l = Math.max(Math.hypot(w[a] - w[b], w[a + 2] - w[b + 2]), Math.hypot(w[a] - w[c], w[a + 2] - w[c + 2]), Math.hypot(w[c] - w[b], w[c + 2] - w[b + 2]), hi - lo), m = Math.min(90, Math.ceil(l * 10)); for (let p = 0; p <= m; p++) for (let q = 0; q <= m - p; q++) { const f = p / m, g = q / m, e = 1 - f - g, y = w[a + 1] * e + w[b + 1] * f + w[c + 1] * g; if (y > -.14 && y < .14) put(w[a] * e + w[b] * f + w[c] * g, w[a + 2] * e + w[b + 2] * f + w[c + 2] * g); } } }
  let B = A; for (let s = 0; s < 3; s++) { const r = [2, 3, 5][s], T = new Float32Array(W * H), O = new Float32Array(W * H); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { let q = 0; for (let d = -r; d <= r; d++) q += B[j * W + clamp(i + d, 0, W - 1)]; T[j * W + i] = q / (2 * r + 1); } for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { let q = 0; for (let d = -r; d <= r; d++) q += T[clamp(j + d, 0, H - 1) * W + i]; O[j * W + i] = Math.max(q / (2 * r + 1), s < 2 ? B[j * W + i] * .72 : 0); } B = O; }
  const D = new Uint8Array(W * H * 4); for (let i = 0; i < W * H; i++) D[i * 4] = clamp(B[i] * 1.7) * 255; const t = new THREE.DataTexture(D, W, H); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; un.uFoam.value = t; return t;
}
