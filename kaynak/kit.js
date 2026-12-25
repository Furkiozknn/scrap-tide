import * as THREE from 'three';
import { TAU, clamp, lerp, rng } from './core.js';

// Geometry kit. Every model in the game is built from these primitives and merged into one indexed buffer:
// position, normal, colour + occlusion, material (metal, glow, painted edge, kind) and the bone that moves it.
export const K = { hazard: 1, checker: 2, plank: 3, flesh: 4, fire: 5, lamp: 6, rock: 7, coral: 8, cork: 9, eye: 10, ivory: 11, sand: 12, evil: 13, molten: 14, glassy: 15 };
const tmp = new THREE.Color(), cache = new Map();
export const lin = c => { if (Array.isArray(c)) return c; let v = cache.get(c); if (!v) { tmp.set(c); cache.set(c, v = [tmp.r, tmp.g, tmp.b]); } return v; };
const eu = new THREE.Euler(), qu = new THREE.Quaternion(), ps = new THREE.Vector3(), sc = new THREE.Vector3(), M = new THREE.Matrix4(), a = new THREE.Vector3(), b = new THREE.Vector3(), c3 = new THREE.Vector3(), n3 = new THREE.Vector3();
const sub = (p, q) => [p[0] - q[0], p[1] - q[1], p[2] - q[2]], cross = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
export const unit = p => { const l = Math.hypot(p[0], p[1], p[2]) || 1; return [p[0] / l, p[1] / l, p[2] / l]; };

// For every corner the first one that carries the same data. `W` are 32-bit views, `S` how many words of each belong to a corner.
export function firsts(n, W, S) {
  let m = 16; while (m < n * 2) m *= 2; const T = new Int32Array(m).fill(-1), F = new Uint32Array(n); m--;
  for (let i = 0; i < n; i++) { let h = 0; for (let w = 0; w < W.length; w++) for (let k = 0; k < S[w]; k++) { h = Math.imul(h ^ W[w][i * S[w] + k], 0x9e3779b1); h ^= h >>> 15; } h &= m;
    for (; ; h = h + 1 & m) { const j = T[h]; if (j < 0) { T[h] = i; F[i] = i; break; } let eq = true; for (let w = 0; eq && w < W.length; w++) for (let k = 0; k < S[w]; k++) if (W[w][i * S[w] + k] !== W[w][j * S[w] + k]) { eq = false; break; } if (eq) { F[i] = j; break; } } }
  return F;
}

export class Kit {
  constructor(seed = 1) { this.n = 0; this.t = 0; this.grow(6000, 12000); this.m = new THREE.Matrix4(); this.st = []; this.bone = 0; this.r = rng(seed); this.d = { c: 0x888888, m: 0, g: 0, k: 0, v: .06 }; }
  grow(v, i) { const up = (o, T, n) => { const q = new T(n); if (o) q.set(o); return q; }; this.vc = v; this.ic = i; this.p = up(this.p, Float32Array, v * 3); this.q = up(this.q, Float32Array, v * 3); this.c = up(this.c, Float32Array, v * 4); this.x = up(this.x, Float32Array, v * 4); this.b = up(this.b, Uint8Array, v); this.i = up(this.i, Uint32Array, i); }
  need(v, i) { if (this.n + v > this.vc || this.t + i > this.ic) this.grow(Math.max(this.vc * 2, this.n + v), Math.max(this.ic * 2, this.t + i)); }
  // ---- transform stack ----
  push(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) { this.st.push(this.m.clone()); this.m.multiply(M.compose(ps.set(x, y, z), qu.setFromEuler(eu.set(rx, ry, rz, 'YXZ')), sc.set(s, s, s))); return this; }
  basis(o, X, Y, Z) { this.st.push(this.m.clone()); M.set(X[0], Y[0], Z[0], o[0], X[1], Y[1], Z[1], o[1], X[2], Y[2], Z[2], o[2], 0, 0, 0, 1); this.m.multiply(M); return this; }
  pop() { this.m.copy(this.st.pop()); return this; }
  at(x, y, z, rx, ry, rz, f) { this.push(x, y, z, rx, ry, rz); f(this); return this.pop(); }
  // Parts of a bone are modelled around its joint.
  on(bone, f) { const o = this.bone, m = this.m.clone(); this.bone = bone; this.m.identity(); f(this); this.bone = o; this.m.copy(m); return this; }
  use(o) { const d = this.d, c = lin(o.c === undefined ? d.c : o.c), v = o.v === undefined ? d.v : o.v, j = 1 + (this.r() - .5) * 2 * v, h = (this.r() - .5) * v * .5; this.C = [clamp(c[0] * j + c[0] * h), clamp(c[1] * j), clamp(c[2] * j - c[2] * h)]; this.X = [o.m === undefined ? d.m : o.m, o.g === undefined ? d.g : o.g, 0, (o.k === undefined ? d.k : o.k) / 255]; }
  vert(x, y, z, nx, ny, nz, e = 0) {
    const i = this.n++, m = this.m.elements; a.set(m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]); n3.set(m[0] * nx + m[4] * ny + m[8] * nz, m[1] * nx + m[5] * ny + m[9] * nz, m[2] * nx + m[6] * ny + m[10] * nz).normalize();
    this.p[i * 3] = a.x; this.p[i * 3 + 1] = a.y; this.p[i * 3 + 2] = a.z; this.q[i * 3] = n3.x; this.q[i * 3 + 1] = n3.y; this.q[i * 3 + 2] = n3.z; const C = this.C, X = this.X; this.c[i * 4] = C[0]; this.c[i * 4 + 1] = C[1]; this.c[i * 4 + 2] = C[2]; this.c[i * 4 + 3] = 1; this.x[i * 4] = X[0]; this.x[i * 4 + 1] = X[1]; this.x[i * 4 + 2] = e; this.x[i * 4 + 3] = X[3]; this.b[i] = this.bone; return i;
  }
  tri(i, j, k) { const t = this.t; this.i[t] = i; this.i[t + 1] = j; this.i[t + 2] = k; this.t += 3; }
  // Flat polygon from points; `out` is a point inside the solid used to turn the face outwards.
  face(P, e = 0, out) {
    let n = [0, 0, 0]; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; n[0] += (p[1] - q[1]) * (p[2] + q[2]); n[1] += (p[2] - q[2]) * (p[0] + q[0]); n[2] += (p[0] - q[0]) * (p[1] + q[1]); } const l = Math.hypot(...n); if (l < 1e-9) return; n = [n[0] / l, n[1] / l, n[2] / l];
    let flip = false; if (out) { const m = [0, 0, 0]; for (const p of P) { m[0] += p[0] / P.length; m[1] += p[1] / P.length; m[2] += p[2] / P.length; } flip = dot(n, sub(m, out)) < 0; if (flip) n = [-n[0], -n[1], -n[2]]; }
    this.need(P.length, P.length * 3); const s = this.n; for (const p of P) this.vert(p[0], p[1], p[2], n[0], n[1], n[2], e); for (let i = 1; i + 1 < P.length; i++) flip ? this.tri(s, s + i + 1, s + i) : this.tri(s, s + i, s + i + 1);
  }
  // ---- solids ----
  // Chamfered box, centred. tx, tz scale the top, ox, oz shift it, fn bends it, ch is the bevel (its faces catch the light like painted edges).
  box(x, y, z, w, h, d, o = {}) {
    this.use(o); const r = o.r || [0, 0, 0]; this.push(x, y, z, r[0], r[1], r[2]); const lo = Math.min(w, h, d), ch = Math.min(LOD.s > 1 && lo < .3 ? 0 : o.ch === undefined ? Math.min(.07, lo * .22) : o.ch, w * .45, h * .45, d * .45), tx = o.tx === undefined ? 1 : o.tx, tz = o.tz === undefined ? 1 : o.tz, ox = o.ox || 0, oz = o.oz || 0, X = w / 2, Y = h / 2, Z = d / 2;
    const T = (px, py, pz) => { const k = (py + Y) / h, p = [px * lerp(1, tx, k) + ox * k, py, pz * lerp(1, tz, k) + oz * k]; return o.fn ? o.fn(p) : p; }, O = T(0, 0, 0);
    if (ch < .006) { const P = []; for (const sy of [-1, 1]) for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) P.push(T(sx * X, sy * Y, sz * Z)); for (const f of [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]) if (!(o.nob && f[0] === 0 && f[1] === 1 && f[2] === 2)) this.face(f.map(i => P[i]), 0, O); return this.pop(); }
    const P = {}; for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) { const k = sx + ',' + sy + ',' + sz; P[k + 'x'] = T(sx * X, sy * (Y - ch), sz * (Z - ch)); P[k + 'y'] = T(sx * (X - ch), sy * Y, sz * (Z - ch)); P[k + 'z'] = T(sx * (X - ch), sy * (Y - ch), sz * Z); } const g = (i, j, k, ax) => P[i + ',' + j + ',' + k + ax];
    for (const s of [-1, 1]) { this.face([g(s, -1, -1, 'x'), g(s, 1, -1, 'x'), g(s, 1, 1, 'x'), g(s, -1, 1, 'x')], 0, O); if (!(o.nob && s < 0)) this.face([g(-1, s, -1, 'y'), g(1, s, -1, 'y'), g(1, s, 1, 'y'), g(-1, s, 1, 'y')], 0, O); if (!(o.flat && s < 0)) this.face([g(-1, -1, s, 'z'), g(1, -1, s, 'z'), g(1, 1, s, 'z'), g(-1, 1, s, 'z')], 0, O);
      for (const t of [-1, 1]) { this.face([g(s, t, -1, 'x'), g(s, t, 1, 'x'), g(s, t, 1, 'y'), g(s, t, -1, 'y')], 1, O); if (!(o.flat && t < 0)) { this.face([g(s, -1, t, 'x'), g(s, 1, t, 'x'), g(s, 1, t, 'z'), g(s, -1, t, 'z')], 1, O); this.face([g(-1, s, t, 'y'), g(1, s, t, 'y'), g(1, s, t, 'z'), g(-1, s, t, 'z')], 1, O); } } }
    if (!o.flat) for (const i of [-1, 1]) for (const j of [-1, 1]) for (const k of [-1, 1]) this.face([g(i, j, k, 'x'), g(i, j, k, 'y'), g(i, j, k, 'z')], 1, O); return this.pop();
  }
  // Plate lying on a surface: p centre, T along, U up along the surface, N outward normal.
  plate(p, T, U, w, h, t, o = {}) { const N = unit(cross(T, U)); this.basis(p, T, U, N); this.box(0, 0, t / 2, w, h, t, { flat: true, ch: Math.min(.05, t * .6), ...o }); if (o.rv) { const q = o.rv, X = w / 2 - .12, Y = h / 2 - .12; for (const [i, j] of w > 1.5 ? [[-X, -Y], [X, -Y], [X, Y], [-X, Y], [0, Y], [0, -Y]] : [[-X, -Y], [X, -Y], [X, Y], [-X, Y]]) this.rivet(i, j, t, q); } return this.pop(); }
  rivet(x, y, z, r = .05, c = 0xb9a98c) { this.use({ c, m: 1 }); const h = r * .8, P = [[x - r, y, z], [x, y - r, z], [x + r, y, z], [x, y + r, z]], T = [x, y, z + h]; for (let i = 0; i < 4; i++) this.face([P[i], P[(i + 1) % 4], T], 1, [x, y, z - .1]); return this; }
  // Cylinder or cone. axis y by default, r2 is the far radius; bevelled rims.
  cyl(x, y, z, r, h, o = {}) {
    this.use(o); const n = o.flat ? o.n || 12 : seg(o.n || 12), r2 = o.r2 === undefined ? r : o.r2, R = o.r || [0, 0, 0]; this.push(x, y, z, R[0], R[1], R[2]); if (o.ax === 'x') this.push(0, 0, 0, 0, 0, -Math.PI / 2); else if (o.ax === 'z') this.push(0, 0, 0, Math.PI / 2, 0, 0); const bv = o.bv === undefined ? Math.min(.06, Math.max(r, r2) * .16, h * .25) : o.bv, sl = (r - r2) / h, nl = Math.hypot(1, sl), flat = o.flat, ph = o.ph || 0;
    const ring = (R1, y1, R2, y2, ny1, ny2, e) => { this.need(n * 4 + 4, n * 6); if (flat) { for (let i = 0; i < n; i++) { const p = (i + ph) / n * TAU, q = (i + 1 + ph) / n * TAU; this.face([[Math.cos(p) * R1, y1, Math.sin(p) * R1], [Math.cos(q) * R1, y1, Math.sin(q) * R1], [Math.cos(q) * R2, y2, Math.sin(q) * R2], [Math.cos(p) * R2, y2, Math.sin(p) * R2]], e, [0, (y1 + y2) / 2 - (ny1 + ny2) * .5, 0]); } return; } const s = this.n; for (let i = 0; i <= n; i++) { const p = i / n * TAU, C = Math.cos(p), S = Math.sin(p), k1 = Math.sqrt(1 - ny1 * ny1), k2 = Math.sqrt(1 - ny2 * ny2); this.vert(C * R1, y1, S * R1, C * k1, ny1, S * k1, e); this.vert(C * R2, y2, S * R2, C * k2, ny2, S * k2, e); } for (let i = 0; i < n; i++) { const q = s + i * 2; this.tri(q, q + 1, q + 3); this.tri(q, q + 3, q + 2); } };
    const cap = (R1, y1, up) => { if (R1 < .004) return; this.need(n + 1, n * 3); const s = this.n; for (let i = 0; i < n; i++) { const p = (i + (flat ? ph : 0)) / n * TAU; this.vert(Math.cos(p) * R1, y1, Math.sin(p) * R1, 0, up, 0, 0); } for (let i = 1; i + 1 < n; i++) up > 0 ? this.tri(s, s + i + 1, s + i) : this.tri(s, s + i, s + i + 1); };
    const Y = h / 2, ny = sl / nl; if (bv > .004) { const b1 = Math.min(bv, r * .6), b2 = Math.min(bv, r2 * .6), y1 = -Y + (b1 ? bv : 0), y2 = Y - (b2 ? bv : 0); ring(lerp(r, r2, (y1 + Y) / h), y1, lerp(r, r2, (y2 + Y) / h), y2, ny, ny, 0); if (!o.open) { if (b1) ring(r - b1, -Y, lerp(r, r2, (y1 + Y) / h), y1, -.7, -.5, 1); if (b2) ring(lerp(r, r2, (y2 + Y) / h), y2, r2 - b2, Y, .5, .7, 1); cap(r - b1, -Y, -1); cap(r2 - b2, Y, 1); } } else { ring(r, -Y, r2, Y, ny, ny, 0); if (!o.open) { cap(r, -Y, -1); cap(r2, Y, 1); } }
    if (o.ax === 'x' || o.ax === 'z') this.pop(); return this.pop();
  }
  spike(x, y, z, r, h, o = {}) { return this.cyl(x, y + h / 2, z, r, h, { n: 4, r2: 0, bv: 0, flat: true, m: 1, c: 0xa9a49a, ...o }); }
  // Cone from p towards d.
  tooth(p, d, r, h, o = {}) { const Y = unit(d), Q = Math.abs(Y[1]) > .9 ? [1, 0, 0] : [0, 1, 0], X = unit(cross(Q, Y)), Z = cross(X, Y); this.basis(p, X, Y, Z); this.cyl(0, h / 2, 0, r, h, { n: 4, r2: r * .06, bv: 0, flat: true, m: 1, c: 0xb8b2a4, ...o }); return this.pop(); }
  rod(p, q, r, o = {}) { const d = sub(q, p), l = Math.hypot(...d), Y = unit(d), Q = Math.abs(Y[1]) > .9 ? [1, 0, 0] : [0, 1, 0], X = unit(cross(Q, Y)), Z = cross(X, Y); this.basis([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2], X, Y, Z); if (o.sq) this.box(0, 0, 0, r * 2, l, r * 2 * (o.wz || 1), { ch: 0, ...o }); else this.cyl(0, 0, 0, r, l, { n: 6, bv: 0, ...o }); return this.pop(); }
  ball(x, y, z, rx, ry = rx, rz = rx, o = {}) {
    this.use(o); const n = seg(o.n || 12), m = o.mm ? seg(o.mm, 3) : Math.max(LOD.s > 1 ? 3 : 4, n * .6 | 0), R = o.r || [0, 0, 0], t0 = o.t0 || 0, t1 = o.t1 === undefined ? Math.PI : o.t1; this.push(x, y, z, R[0], R[1], R[2]); this.need((n + 1) * (m + 1), n * m * 6); const s = this.n;
    for (let j = 0; j <= m; j++) { const t = lerp(t0, t1, j / m), y1 = Math.cos(t), k = Math.sin(t); for (let i = 0; i <= n; i++) { const p = i / n * TAU, cx = Math.cos(p) * k, cz = Math.sin(p) * k; this.vert(cx * rx, y1 * ry, cz * rz, cx / rx, y1 / ry, cz / rz); } }
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const q = s + j * (n + 1) + i, w = q + n + 1; if (j > 0 || t0 > 0) this.tri(q, q + 1, w + 1); if (j < m - 1 || t1 < Math.PI) this.tri(q, w + 1, w); } return this.pop();
  }
  // Tube along points; r is a number or a function of 0..1, flat squashes it.
  tube(P, r, o = {}) {
    this.use(o); const n = seg(o.n || 8), L = P.length, f = typeof r === 'function' ? r : () => r, sq = o.sq || 1; let X = null; const S0 = this.n; this.need((n + 1) * L + 2, n * (L - 1) * 6 + n * 6);
    for (let i = 0; i < L; i++) { const T = unit(sub(P[Math.min(L - 1, i + 1)], P[Math.max(0, i - 1)])); if (!X) X = unit(cross(Math.abs(T[1]) > .9 ? [1, 0, 0] : [0, 1, 0], T)); X = unit(sub(X, [T[0] * dot(X, T), T[1] * dot(X, T), T[2] * dot(X, T)])); const Y = cross(T, X), q = Math.max(f(i / (L - 1)), .001); for (let j = 0; j <= n; j++) { const t = j / n * TAU, C = Math.cos(t), S = Math.sin(t) * sq; this.vert(P[i][0] + (X[0] * C + Y[0] * S) * q, P[i][1] + (X[1] * C + Y[1] * S) * q, P[i][2] + (X[2] * C + Y[2] * S) * q, X[0] * C + Y[0] * S, X[1] * C + Y[1] * S, X[2] * C + Y[2] * S); } }
    for (let i = 0; i < L - 1; i++) for (let j = 0; j < n; j++) { const q = S0 + i * (n + 1) + j, w = q + n + 1; this.tri(q, q + 1, w + 1); this.tri(q, w + 1, w); }
    if (!o.open) for (const e of [0, L - 1]) { const s = S0 + e * (n + 1), T = unit(e ? sub(P[L - 1], P[L - 2]) : sub(P[0], P[1])), k = this.vert(P[e][0], P[e][1], P[e][2], ...T); for (let j = 0; j < n; j++) e ? this.tri(s + j, s + j + 1, k) : this.tri(s + j + 1, s + j, k); } return this;
  }
  torus(x, y, z, R, r, o = {}) { const n = seg(o.n || 16, 8), P = [], q = o.r || [0, 0, 0], t0 = o.t0 || 0, t1 = o.t1 === undefined ? TAU : o.t1; for (let i = 0; i <= n; i++) { const t = lerp(t0, t1, i / n); P.push([Math.cos(t) * R, Math.sin(t) * R, 0]); } this.push(x, y, z, q[0], q[1], q[2]); this.tube(P, r, { open: t1 - t0 > 6.28, ...o, n: o.m2 || 8 }); return this.pop(); }
  // Surface of revolution around x. prof: [[x, r], ...]
  lathe(prof, o = {}) { this.use(o); const n = seg(o.n || 24, 8), L = prof.length; for (let i = 0; i < L - 1; i++) { const [x1, r1] = prof[i], [x2, r2] = prof[i + 1], dx = x2 - x1, dr = r2 - r1, l = Math.hypot(dx, dr) || 1, nx = -dr / l, nr = dx / l; this.need((n + 1) * 2, n * 6); const s = this.n; for (let j = 0; j <= n; j++) { const t = j / n * TAU, C = Math.cos(t), S = Math.sin(t); this.vert(x1, r1 * C, r1 * S, nx, nr * C, nr * S, o.e && o.e.includes(i) ? 1 : 0); this.vert(x2, r2 * C, r2 * S, nx, nr * C, nr * S, o.e && o.e.includes(i) ? 1 : 0); } for (let j = 0; j < n; j++) { const q = s + j * 2; this.tri(q, q + 3, q + 1); this.tri(q, q + 2, q + 3); } } return this; }
  // Toothed wheel in the xy plane, t thick along z.
  gear(x, y, z, R, N, t, o = {}) {
    this.use(o); const r = o.r || [0, 0, 0], h = o.th || R * .16, ri = o.ri === undefined ? R * .62 : o.ri, O = [], I = []; this.push(x, y, z, r[0], r[1], r[2]); const s = TAU / N; for (let i = 0; i < N; i++) for (const [k, q] of [[-.27, R - h], [-.15, R], [.15, R], [.27, R - h]]) { const u = (i + k) * s; O.push([Math.cos(u) * q, Math.sin(u) * q]); I.push([Math.cos(u) * ri, Math.sin(u) * ri]); }
    const L = O.length, Z = t / 2; for (let i = 0; i < L; i++) { const j = (i + 1) % L, m = [(O[i][0] + O[j][0]) * .49, (O[i][1] + O[j][1]) * .49, 0]; for (const e of [1, -1]) this.face([[...O[i], Z * e], [...O[j], Z * e], [...I[j], Z * e], [...I[i], Z * e]], 0, [m[0], m[1], 0]); this.face([[...O[i], -Z], [...O[j], -Z], [...O[j], Z], [...O[i], Z]], 1, m); this.face([[...I[i], -Z], [...I[j], -Z], [...I[j], Z], [...I[i], Z]], 0, [I[i][0] * 1.3, I[i][1] * 1.3, 0]); }
    const sp = o.sp === undefined ? 5 : o.sp; for (let i = 0; i < sp; i++) { const u = i / sp * TAU; this.box(Math.cos(u) * ri * .55, Math.sin(u) * ri * .55, 0, ri * 1.05, R * .14, t * .7, { ...o, r: [0, 0, u], ch: 0 }); } this.cyl(0, 0, 0, R * .2, t * 1.7, { ...o, r: undefined, ax: 'z', n: 8 }); return this.pop();
  }
  // Skin between sections (arrays of points of equal length). close joins last to first, cap closes the ends.
  loft(S, o = {}) { this.use(o); const mid = s => s.reduce((q, p) => [q[0] + p[0] / s.length, q[1] + p[1] / s.length, q[2] + p[2] / s.length], [0, 0, 0]); for (let i = 0; i + 1 < S.length; i++) { const A = S[i], B = S[i + 1], c1 = mid(A), c2 = mid(B), O = [(c1[0] + c2[0]) / 2, (c1[1] + c2[1]) / 2, (c1[2] + c2[2]) / 2], n = A.length; if (o.pc) this.use({ ...o, c: o.pc(i) }); for (let j = 0; j < (o.close ? n : n - 1); j++) { const k = (j + 1) % n; this.face([A[j], A[k], B[k], B[j]], 0, o.O || O); } } if (o.cap) for (const e of [0, S.length - 1]) { const m = mid(S[e]), m2 = mid(S[e ? e - 1 : 1]); this.face(S[e], 0, m2.map((v, i) => v * .5 + m[i] * .5)); } return this; }
  // Smooth mesh from sculpt(). paint(p, n) may return a colour.
  mesh(g, o = {}, paint) { this.use(o); const n = g.p.length / 3, s = this.n, base = this.C, X = [...this.X]; this.need(n, g.i.length); for (let i = 0; i < n; i++) { const p = [g.p[i * 3], g.p[i * 3 + 1], g.p[i * 3 + 2]], q = [g.n[i * 3], g.n[i * 3 + 1], g.n[i * 3 + 2]]; if (paint) { const c = paint(p, q); this.C = c ? lin(c) : base; } this.vert(...p, ...q); } this.X = X; for (const i of g.i) this.i[this.t++] = s + i; return this; }
  // Everything after a mark belongs to that part, so hidden parts can be skipped.
  mark(name) { (this.marks = this.marks || []).push([name, this.t]); return this; }
  get tris() { return this.t / 3; }
  build() {
    const g = new THREE.BufferGeometry(), n = this.n, P = this.p.slice(0, n * 3), N = new Int8Array(n * 4), C = new Uint8Array(n * 4), X = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) { N[i * 4 + k] = Math.round(this.q[i * 3 + k] * 127); C[i * 4 + k] = Math.round(Math.sqrt(clamp(this.c[i * 4 + k])) * 255); X[i * 4 + k] = Math.round(clamp(this.x[i * 4 + k]) * 255); } C[i * 4 + 3] = Math.round(clamp(this.c[i * 4 + 3]) * 255); X[i * 4 + 3] = Math.round(this.x[i * 4 + 3] * 255); }
    const wd = a => new Int32Array(a.buffer, a.byteOffset, a.byteLength >> 2), B = Int32Array.from(this.b.subarray(0, n)), F = firsts(n, [wd(this.p), wd(N), wd(C), wd(X), B], [3, 1, 1, 1, 1]), to = new Uint32Array(n); let m = 0; for (let i = 0; i < n; i++) if (F[i] === i) { to[i] = m; if (m < i) { P.copyWithin(m * 3, i * 3, i * 3 + 3); N.copyWithin(m * 4, i * 4, i * 4 + 4); C.copyWithin(m * 4, i * 4, i * 4 + 4); X.copyWithin(m * 4, i * 4, i * 4 + 4); B[m] = B[i]; } m++; } else to[i] = to[F[i]];
    const I = this.i.slice(0, this.t); for (let i = 0; i < I.length; i++) I[i] = to[I[i]]; g.setAttribute('position', new THREE.BufferAttribute(P.slice(0, m * 3), 3)); g.setAttribute('aN', new THREE.BufferAttribute(N.slice(0, m * 4), 4, true)); g.setAttribute('aC', new THREE.BufferAttribute(C.slice(0, m * 4), 4, true)); g.setAttribute('aX', new THREE.BufferAttribute(X.slice(0, m * 4), 4, true)); g.setAttribute('aB', new THREE.BufferAttribute(Uint8Array.from(B.subarray(0, m)), 1)); g.setIndex(new THREE.BufferAttribute(I, 1)); return g;
  }
}

// The shadow map only needs places and bones: the same triangles over far fewer corners.
export function bare(g) { const p = g.attributes.position, b = g.attributes.aB, F = firsts(p.count, [new Int32Array(p.array.buffer, p.array.byteOffset, p.array.length), b.array], [3, 1]), q = new THREE.BufferGeometry(); q.setAttribute('position', p); q.setAttribute('aB', b); q.setIndex(new THREE.BufferAttribute(g.index.array.map(i => F[i]), 1)); return q; }

// ---- soft shapes: signed distance fields turned into smooth meshes (surface nets) ----
export const smin = (p, q, k) => { const h = Math.max(k - Math.abs(p - q), 0) / k; return Math.min(p, q) - h * h * k * .25; }, smax = (p, q, k) => -smin(-p, -q, k);
export const sEll = (x, y, z, cx, cy, cz, rx, ry, rz) => { const u = (x - cx) / rx, v = (y - cy) / ry, w = (z - cz) / rz, k = Math.sqrt(u * u + v * v + w * w), l = Math.sqrt(u * u / (rx * rx) + v * v / (ry * ry) + w * w / (rz * rz)); return l < 1e-6 ? -Math.min(rx, ry, rz) : k * (k - 1) / l; };
export const sCap = (x, y, z, A, B, r, r2 = r) => { const dx = B[0] - A[0], dy = B[1] - A[1], dz = B[2] - A[2], h = clamp(((x - A[0]) * dx + (y - A[1]) * dy + (z - A[2]) * dz) / (dx * dx + dy * dy + dz * dz)); return Math.hypot(x - A[0] - dx * h, y - A[1] - dy * h, z - A[2] - dz * h) - lerp(r, r2, h); };
export const sBox = (x, y, z, cx, cy, cz, w, h, d, r) => { const qx = Math.abs(x - cx) - w / 2 + r, qy = Math.abs(y - cy) - h / 2 + r, qz = Math.abs(z - cz) - d / 2 + r; return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - r; };
export const LOD = { s: 1 };   // small devices sculpt with a coarser grid and use fewer sides
const seg = (n, lo = 5) => LOD.s > 1 && n > lo ? Math.max(lo, Math.round(n * .68)) : n;
export function sculpt(f, lo, hi, step) {
  step *= LOD.s; const nx = Math.ceil((hi[0] - lo[0]) / step) + 1, ny = Math.ceil((hi[1] - lo[1]) / step) + 1, nz = Math.ceil((hi[2] - lo[2]) / step) + 1, D = new Float32Array(nx * ny * nz), id = (i, j, k) => (k * ny + j) * nx + i, B = 4, far = step * (B - 1) * .87 * 1.5 + step;
  for (let k0 = 0; k0 < nz; k0 += B) for (let j0 = 0; j0 < ny; j0 += B) for (let i0 = 0; i0 < nx; i0 += B) { const h = (B - 1) / 2 * step, d = f(lo[0] + i0 * step + h, lo[1] + j0 * step + h, lo[2] + k0 * step + h), skip = Math.abs(d) > far, k1 = Math.min(nz, k0 + B), j1 = Math.min(ny, j0 + B), i1 = Math.min(nx, i0 + B); for (let k = k0; k < k1; k++) for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) D[id(i, j, k)] = skip ? d : f(lo[0] + i * step, lo[1] + j * step, lo[2] + k * step); }
  const cell = new Int32Array(nx * ny * nz).fill(-1), P = [], I = []; const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { const v = []; let m = 0; for (let q = 0; q < 8; q++) { const d = D[id(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; v.push(d); if (d < 0) m |= 1 << q; } if (m === 0 || m === 255) continue; let x = 0, y = 0, z = 0, c = 0; for (const [p, q] of E) if ((v[p] < 0) !== (v[q] < 0)) { const t = v[p] / (v[p] - v[q]); x += (p & 1) + ((q & 1) - (p & 1)) * t; y += (p >> 1 & 1) + ((q >> 1 & 1) - (p >> 1 & 1)) * t; z += (p >> 2) + ((q >> 2) - (p >> 2)) * t; c++; } cell[id(i, j, k)] = P.length / 3; P.push(lo[0] + (i + x / c) * step, lo[1] + (j + y / c) * step, lo[2] + (k + z / c) * step); }
  const quad = (p, q, r, s, fl) => { if (p < 0 || q < 0 || r < 0 || s < 0) return; fl ? I.push(p, r, q, p, s, r) : I.push(p, q, r, p, r, s); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const d = D[id(i, j, k)] < 0; if (d !== D[id(i + 1, j, k)] < 0) quad(cell[id(i, j - 1, k - 1)], cell[id(i, j, k - 1)], cell[id(i, j, k)], cell[id(i, j - 1, k)], !d); if (d !== D[id(i, j + 1, k)] < 0) quad(cell[id(i - 1, j, k - 1)], cell[id(i, j, k - 1)], cell[id(i, j, k)], cell[id(i - 1, j, k)], d); if (d !== D[id(i, j, k + 1)] < 0) quad(cell[id(i - 1, j - 1, k)], cell[id(i, j - 1, k)], cell[id(i, j, k)], cell[id(i - 1, j, k)], !d); }
  const n = P.length / 3, N = new Float32Array(n * 3), e = step * .5; for (let i = 0; i < n; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], g = unit([f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)]); N.set(g, i * 3); }
  return { p: P, n: N, i: I };
}

// ---- occlusion: triangles are dropped into a coarse voxel grid, vertices look around in it ----
export function occlude(kits, rest, size = .3, amount = 1) {
  let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; const W = []; for (const k of kits) { const w = new Float32Array(k.n * 3); for (let i = 0; i < k.n; i++) { const r = rest[k.b[i]] || [0, 0, 0]; for (let q = 0; q < 3; q++) { const v = w[i * 3 + q] = k.p[i * 3 + q] + r[q]; if (v < lo[q]) lo[q] = v; if (v > hi[q]) hi[q] = v; } } W.push(w); }
  lo = lo.map(v => v - size); const N = hi.map((v, q) => Math.ceil((v - lo[q]) / size) + 2), G = new Uint8Array(N[0] * N[1] * N[2]), id = (x, y, z) => { const i = (x - lo[0]) / size | 0, j = (y - lo[1]) / size | 0, k = (z - lo[2]) / size | 0; return i < 0 || j < 0 || k < 0 || i >= N[0] || j >= N[1] || k >= N[2] ? -1 : (k * N[1] + j) * N[0] + i; };
  kits.forEach((k, s) => { const w = W[s]; for (let t = 0; t < k.t; t += 3) { const A = k.i[t] * 3, B = k.i[t + 1] * 3, C = k.i[t + 2] * 3, l = Math.max(Math.hypot(w[A] - w[B], w[A + 1] - w[B + 1], w[A + 2] - w[B + 2]), Math.hypot(w[A] - w[C], w[A + 1] - w[C + 1], w[A + 2] - w[C + 2]), Math.hypot(w[C] - w[B], w[C + 1] - w[B + 1], w[C + 2] - w[B + 2])), m = Math.min(60, Math.ceil(l / size * 1.3)); for (let u = 0; u <= m; u++) for (let v = 0; v <= m - u; v++) { const p = u / m, q = v / m, r = 1 - p - q, g = id(w[A] * r + w[B] * p + w[C] * q, w[A + 1] * r + w[B + 1] * p + w[C + 1] * q, w[A + 2] * r + w[B + 2] * p + w[C + 2] * q); if (g >= 0) G[g] = 1; } } });
  const D = []; for (let i = 0; i < 22; i++) { const y = 1 - (i + .5) / 11, r = Math.sqrt(1 - y * y), t = i * 2.39996; D.push([Math.cos(t) * r, y, Math.sin(t) * r]); } const S = [1.5, 2.6, 4.2, 6.6].map(v => v * size), wt = [1, .8, .55, .3];
  kits.forEach((k, s) => { const w = W[s], seen = new Map(); for (let i = 0; i < k.n; i++) { const x = w[i * 3], y = w[i * 3 + 1], z = w[i * 3 + 2], nx = k.q[i * 3], ny = k.q[i * 3 + 1], nz = k.q[i * 3 + 2]; let o = 0, n = 0; const ox = x + nx * size * .9, oy = y + ny * size * .9, oz = z + nz * size * .9; for (const d of D) { const c = d[0] * nx + d[1] * ny + d[2] * nz; if (c < .15) continue; n += c; for (let q = 0; q < 4; q++) { const g = id(ox + d[0] * S[q], oy + d[1] * S[q], oz + d[2] * S[q]); if (g >= 0 && G[g]) { o += c * wt[q]; break; } } } k.c[i * 4 + 3] = Math.pow(clamp(1 - o / n * amount, .12, 1), 1.25); } });
}

// ---- bones: plain Object3Ds whose matrices go to one small texture ----
export class Rig {
  constructor(max = 256) { this.max = max; this.data = new Float32Array(max * 16); this.tex = new THREE.DataTexture(this.data, 4, max, THREE.RGBAFormat, THREE.FloatType); this.root = new THREE.Object3D(); this.b = []; this.rest = []; this.name = {}; this.add('world'); }
  // x, y, z: joint position in the space of the parent's own rest frame
  add(name, parent, x = 0, y = 0, z = 0) { const o = new THREE.Object3D(), i = this.b.length; if (i >= this.max) throw Error('bones'); o.position.set(x, y, z); o.i = i; o.home = o.position.clone(); o.rotation.order = 'YXZ'; const p = parent === undefined ? null : typeof parent === 'string' ? this.name[parent] : parent; (p || this.root).add(o); const r = p ? this.rest[p.i] : [0, 0, 0]; this.rest.push([r[0] + x, r[1] + y, r[2] + z]); this.b.push(o); this.name[name] = o; return o; }
  update() { this.root.updateMatrixWorld(true); for (let i = 0; i < this.b.length; i++) { this.b[i].matrixWorld.toArray(this.data, i * 16); } this.tex.needsUpdate = true; }
}
