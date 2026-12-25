import { G, LOOP, TAU, V, clamp, damp, lerp, rnd, smooth, wrapPi } from './core.js';
import { SX } from './sim.js';

// Cameras. A frame is a yaw, a pitch, a lens and a set of points that must stay inside the safe part of the screen.
const F = V(), Rr = V(), Up = V(), P = V();
const axes = (yaw, pitch) => { const c = Math.cos(pitch); F.set(-Math.sin(yaw) * c, -Math.sin(pitch), -Math.cos(yaw) * c); Rr.set(Math.cos(yaw), 0, -Math.sin(yaw)); Up.crossVectors(Rr, F); };
export function fit(pts, yaw, pitch, fov, asp, m, focus) {
  axes(yaw, pitch); const ty = Math.tan(fov * Math.PI / 360), tx = ty * asp, xl = -1 + 2 * m[3], xr = 1 - 2 * m[1], yb = -1 + 2 * m[2], yt = 1 - 2 * m[0]; let MR = -1e9, ML = -1e9, MT = -1e9, MB = -1e9; for (const p of pts) { const x = p[0] * Rr.x + p[1] * Rr.y + p[2] * Rr.z, y = p[0] * Up.x + p[1] * Up.y + p[2] * Up.z, z = p[0] * F.x + p[1] * F.y + p[2] * F.z; MR = Math.max(MR, x - xr * tx * z); ML = Math.max(ML, -x + xl * tx * z); MT = Math.max(MT, y - yt * ty * z); MB = Math.max(MB, -y + yb * ty * z); }
  const cz = Math.min(-(MR + ML) / ((xr - xl) * tx), -(MT + MB) / ((yt - yb) * ty)), cx = (MR + xr * tx * cz - ML + xl * tx * cz) / 2, cy = (MT + yt * ty * cz - MB + yb * ty * cz) / 2; P.set(0, 0, 0).addScaledVector(Rr, cx).addScaledVector(Up, cy).addScaledVector(F, cz); const d = Math.max(4, (focus[0] - P.x) * F.x + (focus[1] - P.y) * F.y + (focus[2] - P.z) * F.z); return { yaw, pitch, fov, d, t: P.clone().addScaledVector(F, d) };
}
const BOTTLE = []; for (const [x, r] of [[-29.4, 5], [-26, 9.6], [-24, 10.6], [14.5, 10.6], [19, 8.4], [29, 5], [36.1, 3.6]]) for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; BOTTLE.push([x, Math.sin(a) * r, Math.cos(a) * r]); }
const FIGHT = [[-13.2, 0, -1], [-14.1, 7.4, -2], [-12.5, 8.6, -1.6], [-10.6, 0, 5.4], [-4.5, 9.0, .5], [18.6, 5.6, 0], [19.4, .5, 1.5], [15.5, 0, 8.2], [0, -.6, 9.2], [6, -.6, 9.4]], FIGHTP = [[-9.8, 0, 5.6], [-4.6, 9.0, .5], [16.4, 6.6, -1], [17.2, 0, 2.6], [14.6, 0, 7.8], [1.5, -.5, 9.0], [-3, -.5, 7.4], [-8.4, 3, -1]];

export const cam = { t: V(0, 0, 0), d: 70, yaw: 0, pitch: .12, fov: 30, goal: null, free: null, w: 16, h: 9, name: 'title', ease: 1, sec: 1, from: null, follow: null, safe: null };
const asp = () => cam.w / cam.h, port = () => 1 - smooth(.72, 1.25, asp());
// The interface tells how many pixels it covers at each edge: [top, right, bottom, left].
export function frames(name) {
  const a = asp(), p = port(), q = cam.safe ? cam.safe(name) : [70, 20, 90, 20], m = [clamp(q[0] / cam.h, .02, .42), clamp(q[1] / cam.w, .01, .3), clamp(q[2] / cam.h, .02, .45), clamp(q[3] / cam.w, .01, .3)];
  if (name === 'title') return fit(BOTTLE, lerp(.05, -.98, p), lerp(.13, .3, p), lerp(28, 40, p), a, m, [0, 2, 0]);
  if (name === 'full') return fit(BOTTLE, lerp(.02, -.98, p), lerp(.12, .28, p), lerp(28, 40, p), a, m, [0, 0, 0]);
  if (name === 'game') return p > .5 ? fit(FIGHTP, -.80, .46, 38, a, m, [2, 1, 3]) : fit(FIGHT, lerp(-.12, -.8, p * 2), lerp(.36, .44, p), lerp(30, 36, p), a, m, [2, 1, 3]);
  if (name === 'ship') return fit([[-10.5, 9.3, 0], [-10, -1.5, 3], [10.5, -1.5, 3], [10.8, 5, 3], [0, 9.6, 1], [0, -2, 5]], lerp(.3, .75, p), .17, 32, a, m, [0, 3, 0]);
  if (name === 'captain') return fit([[-3.2, 9.4, .5], [2.4, 9.4, .5], [-2.6, 4.2, 1], [2, 4.2, 1]], .42, .1, 30, a, m, [-.8, 6.6, .6]);
  if (name === 'foundry') return fit([[-27, 8.6, -3], [-13.4, 8, -1], [-26.6, -.6, 4], [-13.2, -.8, 4.6]], lerp(.22, .5, p), .2, 32, a, m, [-20, 3, 0]);
  if (name === 'fortress') return fit([[12.2, 8.6, -4], [20.6, 5.4, 0], [12.4, -.8, 5], [19.6, -.6, 4]], lerp(-.46, -.6, p), .15, 32, a, m, [16.6, 3, 0]);
  return cam.goal;
}
export function go(name, sec = 1.6) { cam.name = name; cam.follow = null; const g = frames(name); if (!g) return; cam.goal = g; if (sec <= 0) { cam.t.copy(g.t); cam.d = g.d; cam.yaw = g.yaw; cam.pitch = g.pitch; cam.fov = g.fov; cam.ease = 1; cam.from = null; } else { cam.from = { t: cam.t.clone(), d: cam.d, yaw: cam.yaw, pitch: cam.pitch, fov: cam.fov }; g.yaw = cam.yaw + wrapPi(g.yaw - cam.yaw); cam.ease = 0; cam.sec = sec; } cam.free = null; }
export function resized(w, h) { cam.w = w; cam.h = h; const g = frames(cam.name); if (g && !cam.free) { cam.goal = g; cam.from = null; cam.ease = 1; cam.t.copy(g.t); cam.d = g.d; cam.yaw = g.yaw; cam.pitch = g.pitch; cam.fov = g.fov; } }
export function orbit(dx, dy) { hold(); cam.yaw -= dx * .0052; cam.pitch = clamp(cam.pitch + dy * .0042, -.42, 1.4); }
export function zoom(k) { hold(); cam.d = clamp(cam.d * k, 6.5, 118); }
function hold() { if (!cam.free) { cam.free = 1; cam.from = null; cam.ease = 1; cam.goal = null; if (!cam.follow) cam.name = 'free'; } }
export function follow(fn) { cam.follow = fn; cam.name = 'shark'; cam.from = null; cam.goal = null; cam.free = null; }

const sway = { x: 0, y: 0 };
export function stepCam(c, dt, shake, spin) {
  if (cam.from && cam.goal) { cam.ease = Math.min(1, cam.ease + dt / cam.sec); const e = cam.ease, k = e < .5 ? 4 * e * e * e : 1 - Math.pow(-2 * e + 2, 3) / 2, a = cam.from, g = cam.goal; cam.t.lerpVectors(a.t, g.t, k); cam.d = lerp(a.d, g.d, k) + Math.sin(k * Math.PI) * 3; cam.yaw = lerp(a.yaw, g.yaw, k); cam.pitch = lerp(a.pitch, g.pitch, k); cam.fov = lerp(a.fov, g.fov, k); if (e >= 1) cam.from = null; }
  if (cam.follow) { const f = cam.follow(); cam.t.x = damp(cam.t.x, f.x, 4, dt); cam.t.y = damp(cam.t.y, f.y, 4, dt); cam.t.z = damp(cam.t.z, f.z, 4, dt); if (!cam.free) { cam.d = damp(cam.d, cam.w < cam.h ? 21 : 14.5, 2, dt); cam.pitch = damp(cam.pitch, .06, 2, dt); cam.yaw = damp(cam.yaw, cam.yaw + wrapPi((f.z < -1 ? Math.PI : 0) + f.dx * .35 - cam.yaw), 1.6, dt); cam.fov = damp(cam.fov, 36, 2, dt); } }
  if (spin) cam.yaw += dt * TAU / LOOP * .5; const w = G.tau / LOOP * TAU, q = G.reduced ? .25 : 1, amp = cam.name === 'game' ? .25 : 1; const yaw = cam.yaw + Math.sin(w) * .022 * q * amp, pitch = cam.pitch + Math.sin(w * 2 + 1) * .008 * q * amp; axes(yaw, pitch); c.position.copy(cam.t).addScaledVector(F, -cam.d); const s = shake * shake * (G.reduced ? .15 : 1) * cam.d * .011; if (s > 1e-4) { c.position.addScaledVector(Rr, (rnd() * 2 - 1) * s).addScaledVector(Up, (rnd() * 2 - 1) * s); } c.fov = cam.fov; c.up.set(0, 1, 0); c.lookAt(P.copy(c.position).add(F)); c.near = Math.max(.6, cam.d * .04); c.far = 640;
}
export { sway, SX };
