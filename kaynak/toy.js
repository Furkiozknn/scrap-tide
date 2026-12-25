import { G, LOOP, clamp, damp, rIn, rnd, wave } from './core.js';
import { W } from './world.js';
import { setMood } from './mat.js';
import { sharkLeap } from './harbor.js';
import { cheer, gunShot, hitCaptain, hitShark, poseShell, waterAt } from './game.js';

// The living bottle outside of the fight: timed gunfire, orders, weather switches and everything a finger can poke.
export const Toy = { storm: false, volley: false, over: false, swell: false, night: false, orbit: false, play: true, speed: 1, shells: [], queue: [], vt: 0, gun: 0 };
let au; export const wireToy = a => { au = a; };
// [second of the loop, gun, x, z]: the same places at the same moments, so the 27 seconds join up
const SALVO = [[2.6, 0, 8.6, 6.4], [2.95, 1, 10.6, 5.2], [8.9, 1, 6.4, 7.6], [12.2, 0, 11.2, 4.4], [12.55, 1, 9.0, 7.0], [17.6, 0, 9.6, 7.4], [21.4, 1, 7.4, 6.2], [21.75, 0, 10.8, 6.0]];
export function shot(g, x, z, big, vol = .55) { const p = gunShot(g, x, .5, z), d = Math.hypot(x - p.x, z - p.z); Toy.shells.push({ p, x, y: 0, z, t: 0, T: clamp(.5 + d * .034, .5, 1.15), big }); au.play(big ? 'gun2' : 'gun', vol, p.x); }
export function captain() { const S = W.ship; S.clawT = 1.8; S.talk = 1.4; au.play('order', 1); au.play('horn', .55); cheer(1.4); for (let i = 0; i < 8; i++) Toy.queue.push([.35 + i * .13, () => shot(i & 1, 6 + rnd(6.5), 3.5 + rnd(4), true, .8)]); }
export function leap(x, z) { const H = W.har, dir = H.shark.pos.x > 0 ? -1 : 1; if (x === undefined) { x = clamp(H.shark.pos.x + dir * 2.5, -10, 10); z = 7.4; } const at = k => { W.fx.splash(H.shark.pos.x, H.shark.pos.z, k); au.play('splash', .9, H.shark.pos.x); }; if (sharkLeap(H, x, z, { T: 2.1, h: 3.1, dir, rise: () => at(1.6), hit: () => au.play('bite', .55, x), dive: () => at(2.1) })) au.play('roar', .8); }
export function flares() { for (let i = 0; i < 3; i++) Toy.queue.push([i * .32, () => { W.fx.flare(-9 + i * 9 + rnd(-1.5, 1.5), rnd(-3, 2)); au.play('flare', .7); }]); }
export function clear() { Object.assign(Toy, { storm: false, volley: false, over: false, swell: false, night: false }); Toy.queue.length = Toy.shells.length = 0; W.fx.flares.length = 0; mood(); }
export function mood(sec = 1.8) { setMood(Toy.storm ? 'storm' : Toy.night ? 'night' : 'day', sec); }
// A finger on the bottle: the captain gives an order, the shark jumps, the water splashes.
export function poke(px, py) { if (hitCaptain(px, py)) { captain(); return 'captain'; } if (hitShark(px, py)) { leap(clamp(W.har.shark.pos.x, -11, 11), clamp(W.har.shark.pos.z, 5.5, 8)); return 'shark'; } const w = waterAt(px, py); if (w && !w.out) { W.fx.splash(w.x, w.z, 1.15); W.fx.rings.put(w.x, w.z, .3, 3.2, .8, 1.3, 0); W.ship.look.set(clamp(w.x / 12, -1, 1), -.1, 0); au.play('splash', .7, w.x); return 'water'; } return ''; }

export function stepToy(dt, prev, skip) {
  const tau = G.tau, S = W.ship, F = W.fleet; G.storm = damp(G.storm, Toy.storm ? 1 : 0, 1.4, dt); G.swell = damp(G.swell, Toy.swell ? 2.15 : Toy.storm ? 1.7 : 1, .9, dt); G.over = damp(G.over, Toy.over ? 1 : 0, 1.6, dt); if (dt <= 0) { draw(F, 0); return; }
  if (!skip && !Toy.volley) for (const s of SALVO) if (prev <= tau ? prev < s[0] && tau >= s[0] : prev < s[0] || tau >= s[0]) shot(s[1], s[2], s[3], false);
  if (Toy.volley && (Toy.vt -= dt) <= 0) { Toy.vt = .19; Toy.gun ^= 1; shot(Toy.gun, 5.5 + rnd(7.5), 3 + rnd(4.6), rnd() < .3, .6); S.talk = Math.max(S.talk, .3); if (S.clawT <= 0) S.clawT = 1.6; }
  for (let i = 0; i < Toy.queue.length; i++) if ((Toy.queue[i][0] -= dt) <= 0) { Toy.queue.splice(i--, 1)[0][1](); } S.look.x = damp(S.look.x, 0, .7, dt); S.look.y = damp(S.look.y, 0, .7, dt); draw(F, dt);
}
function draw(F, dt) { F.begin(); const L = Toy.shells; for (let i = 0; i < L.length; i++) { const h = L[i]; h.t += dt; if (h.t >= h.T) { L.splice(i--, 1); W.fx.splash(h.x, h.z, h.big ? 1.5 : 1.15); W.fx.rings.put(h.x, h.z, .3, 2.6, .7, 1.1, 0); au.play('splash', .4, h.x); if (h.big) { W.fx.boom(h.x, wave(h.x, h.z, G.tau, G.swell) + .3, h.z, .55); au.play('boom', .45, h.x); } continue; } const b = F.put('shell'); if (b) poseShell(b[0], h, h.big ? 1.5 : 1.15, h.big); } F.end(); }
export function stopToy() { Toy.queue.length = Toy.shells.length = 0; Toy.volley = Toy.storm = Toy.over = Toy.swell = Toy.night = Toy.orbit = false; Toy.play = true; Toy.speed = 1; G.over = 0; }
export { LOOP, rIn };
