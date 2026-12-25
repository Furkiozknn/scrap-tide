import * as THREE from 'three';

export const TAU = Math.PI * 2, LOOP = 27;   // the ambient loop is exactly 27 seconds long
export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const wrapPi = a => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; };
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
// Cosmetic randomness; the automated checks can seed it.
export const R = { f: Math.random };
export const rnd = (a = 1, b) => (b === undefined ? R.f() * a : a + R.f() * (b - a));

const hash3 = (x, y, z) => { let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1440662683)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export function noise3(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z); let u = x - xi, v = y - yi, w = z - zi; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
  const f = (a, b, c) => hash3(xi + a, yi + b, zi + c);
  return lerp(lerp(lerp(f(0, 0, 0), f(1, 0, 0), u), lerp(f(0, 1, 0), f(1, 1, 0), u), v), lerp(lerp(f(0, 0, 1), f(1, 0, 1), u), lerp(f(0, 1, 1), f(1, 1, 1), u), v), w);
}
export const fbm3 = (x, y, z, o = 3) => { let s = 0, a = .5, n = 0; for (let i = 0; i < o; i++) { s += a * noise3(x, y, z); n += a; a *= .5; x *= 2.03; y *= 2.03; z *= 2.03; } return s / n; };

// ---- the bottle: its axis is the x axis, the calm water level is y = 0 ----
export const BOT = { R: 10.6, Ri: 10, base: -30, foot: -24, sh: 14.5, neck: 24.6, end: 31.5, Rn: 4.0, Rni: 3.35, cork: 27.4 };
const ell = (t, p) => Math.pow(Math.max(0, 1 - Math.pow(t, p)), 1 / p), ease = t => t * t * t * (t * (t * 6 - 15) + 10);
export function rOut(x) { const B = BOT; if (x < B.base || x > B.end) return 0; if (x < B.foot) return B.R * ell((B.foot - x) / (B.foot - B.base), 2.7); if (x < B.sh) return B.R; if (x < B.neck) return lerp(B.R, B.Rn, ease((x - B.sh) / (B.neck - B.sh))); return B.Rn; }
export function rIn(x) { const B = BOT, b = B.base + 1.5; if (x < b || x > B.end) return 0; if (x < B.foot) return B.Ri * ell((B.foot - x) / (B.foot - b), 2.5); if (x < B.sh) return B.Ri; if (x < B.neck) return lerp(B.Ri, B.Rni, ease((x - B.sh) / (B.neck - B.sh))); return B.Rni; }

// ---- waves: whole cycles per loop, so the sea joins up seamlessly ----
export const WAVES = [[.36, .11, .2, 6], [-.22, .47, .15, 8], [.83, -.58, .065, 13], [1.45, 1.2, .03, 21]];
export function wave(x, z, tau, swell = 1) { let h = 0; const w = tau / LOOP * TAU; for (let i = 0; i < 4; i++) { const k = WAVES[i]; h += k[2] * (i < 2 ? swell : lerp(1, swell, .5)) * Math.sin(k[0] * x + k[1] * z - w * k[3] + i * 1.7); } return h; }

// Shared state.
export const G = {
  mode: 'title',      // title | game | view
  t: 0, tau: 0, swell: 1, day: 1, storm: 0, over: 0, flare: 0,
  paused: false, reduced: false, small: false, shake: 0, hq: true,
};

const KEY = 'scraptide.v1';
export const save = { lang: '', mute: false, shake: true, diff: 0, best: [0, 0, 0], tide: [0, 0, 0], stars: [0, 0, 0], seen: 0, run: null };
export function loadSave() {
  try { const o = JSON.parse(localStorage.getItem(KEY) || 'null'); if (o && typeof o === 'object') for (const k in save) if (typeof o[k] === typeof save[k]) save[k] = o[k]; } catch (e) { /* storage blocked: defaults */ }
  for (const k of ['best', 'tide', 'stars']) save[k] = [0, 1, 2].map(i => Math.max(0, +(save[k] && save[k][i]) || 0));
  const r = save.run; if (r && !(r.tide > 1 && r.up && r.hp > 0 && [0, 1, 2].includes(r.diff))) save.run = null;
  if (![0, 1, 2].includes(save.diff)) save.diff = 0; if (save.lang !== 'tr' && save.lang !== 'en') save.lang = /^tr/i.test(navigator.language || '') ? 'tr' : 'en';
}
export function writeSave() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* private mode */ } }
