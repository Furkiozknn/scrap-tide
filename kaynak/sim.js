// The rules of the game, free of pictures and sound: the view reads `foes`, `shells`, `scrap` and drains `ev`.
// Everything is in world units; the ship lies still at (SX, 0), turned by YAW, bow to the right.
export const SX = -4.2, YAW = -.24, TIDES = 7;
export const DIFF = [{ hp: 7, sp: 1.05, n: 1.35, boss: 26 }, { hp: 5, sp: 1.42, n: 2.3, boss: 36 }, { hp: 5, sp: 1.8, n: 3.05, boss: 46 }];
export const KIND = {
  raft: { hp: 1, sp: 1.5, r: 1.0, pts: 10, fuel: 7 }, runner: { hp: 1, sp: 2.75, r: .85, pts: 15, fuel: 8 }, balloon: { hp: 1, sp: 1.25, r: 1.15, pts: 20, fuel: 9, y: 4.9 },
  iron: { hp: 3, sp: .95, r: 1.4, pts: 30, fuel: 16 }, drill: { hp: 2, sp: 1.35, r: 1.1, pts: 25, fuel: 12, y: -2.3 }, keg: { hp: 1, sp: .16, r: .75, pts: 5, fuel: 2 },
  ball: { hp: 1, sp: 0, r: .85, pts: 5, fuel: 3 }, boss: { hp: 22, sp: 0, r: 2.6, pts: 500, fuel: 0, y: 1.9 },
};
export const CARDS = ['reload', 'big', 'armor', 'shark', 'bite', 'furnace', 'gunner', 'pilot', 'powder', 'tar'];
export const CAP = { raft: 16, runner: 10, balloon: 8, iron: 7, drill: 7, keg: 5, ball: 6 };
export const MAXL = { reload: 2, big: 2, armor: 3, shark: 2, bite: 1, furnace: 2, gunner: 2, pilot: 2, powder: 1, tar: 2 };
const cs = Math.cos(YAW), sn = Math.sin(YAW), clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t;
export const toShip = (x, z) => [(x - SX) * cs - z * sn, (x - SX) * sn + z * cs]; export const toWorld = (x, z) => [SX + x * cs + z * sn, -x * sn + z * cs];
export function hullDist(x, z) { const p = toShip(x, z), q = clamp(p[0], -8.6, 7.6), d = Math.hypot(p[0] - q, p[1]); return d - (q > -5.6 && q < -.2 ? 4.5 : 2.95); }

// Ways from the fortress to the hull: start, bend, end (ship space for the end).
const WAY = [[[13.4, 3.2], [10.6, 6.0], [8.3, 1.8]], [[13.6, 3.0], [10.4, 7.6], [4.6, 3.0]], [[13.8, 3.2], [8.6, 9.4], [.9, 3.1]], [[15.4, 6.6], [6.4, 10.2], [-2.9, 4.8]], [[15.6, 7.2], [2.4, 10.6], [-7.2, 2.8]]];
// [second, kind, how many, gap, ways]: groups overlap, so there is always something to choose between
const PLAN = [
  [[.4, 'raft', 1, 0, [1]], [4.8, 'raft', 1, 0, [2]], [8, 'raft', 2, 1.3, [1, 3]], [12.5, 'raft', 3, 1.1, [2, 1, 0]], [17.5, 'raft', 3, .9, [1, 2, 3]], [22, 'raft', 4, .8, [2, 1, 0, 3]], [27, 'raft', 4, .6, [1, 2, 1, 2]]],
  [[.5, 'raft', 3, 1, [1, 2, 3]], [4, 'keg', 1, 0, [2]], [5, 'raft', 4, .5, [2, 2, 2, 1]], [10, 'runner', 1, 0, [3]], [12.5, 'runner', 2, 1.2, [2, 1]], [15, 'raft', 3, .7, [0, 1, 3]], [18, 'keg', 1, 0, [1]], [19, 'raft', 4, .5, [1, 1, 2, 1]], [24, 'runner', 3, .9, [1, 3, 2]], [28, 'raft', 4, .7, [0, 1, 2, 3]], [32, 'runner', 3, .6, [2, 1, 3]]],
  [[.5, 'raft', 3, .8, [1, 2, 0]], [3, 'balloon', 1, 0, [1]], [7, 'runner', 3, .9, [2, 1, 3]], [11, 'balloon', 2, 1.8, [0, 2]], [13, 'raft', 3, .7, [1, 2, 3]], [17, 'keg', 1, 0, [2]], [18, 'raft', 5, .45, [2, 2, 1, 2, 1]], [23, 'balloon', 2, 1.2, [1, 2]], [25, 'runner', 4, .8, [1, 2, 3, 1]], [30, 'balloon', 2, .8, [0, 1]], [32, 'raft', 4, .6, [1, 3, 2, 0]]],
  [[.5, 'raft', 3, .7, [2, 1, 3]], [3, 'iron', 1, 0, [2]], [7, 'raft', 4, .6, [1, 2, 0, 1]], [10, 'runner', 2, .8, [1, 3]], [13, 'keg', 1, 0, [2]], [14, 'iron', 2, 2, [3, 1]], [19, 'balloon', 2, 1.3, [1, 0]], [22, 'runner', 4, .7, [2, 1, 3, 2]], [26, 'iron', 2, 1.3, [1, 2]], [29, 'raft', 4, .55, [0, 1, 2, 1]], [33, 'balloon', 2, .8, [1, 2]], [35, 'iron', 1, 0, [2]]],
  [[.5, 'raft', 4, .6, [1, 2, 3, 1]], [3, 'drill', 1, 0, [2]], [7, 'runner', 3, .7, [1, 2, 3]], [10, 'drill', 2, 1.5, [1, 3]], [14, 'keg', 2, 3, [1, 2]], [15, 'raft', 5, .45, [2, 1, 2, 1, 2]], [20, 'iron', 2, 1.4, [2, 0]], [24, 'drill', 3, 1.2, [2, 1, 3]], [28, 'balloon', 3, .9, [0, 1, 2]], [31, 'runner', 4, .6, [1, 2, 1, 3]], [35, 'raft', 4, .5, [1, 2, 0, 3]]],
  [[.5, 'runner', 4, .6, [1, 2, 3, 0]], [3.5, 'balloon', 2, .9, [1, 0]], [6.5, 'iron', 2, 1.2, [2, 1]], [10, 'raft', 5, .45, [1, 2, 1, 2, 0]], [13, 'keg', 2, 2.2, [2, 1]], [14.5, 'drill', 3, .9, [1, 2, 3]], [19, 'balloon', 3, .8, [0, 1, 2]], [22, 'iron', 3, 1.2, [3, 1, 2]], [27, 'runner', 5, .5, [2, 1, 3, 1, 2]], [30, 'keg', 1, 0, [2]], [31, 'raft', 6, .4, [1, 0, 2, 1, 2, 3]], [35, 'drill', 2, .7, [2, 1]], [37, 'balloon', 2, .7, [1, 2]]],
  [[2, 'raft', 3, .9, [1, 2, 3]]],
];
export function planOf(n) { // tides after the seventh are made up on the spot, harder and harder
  if (n <= TIDES) return PLAN[n - 1]; const k = n - TIDES, P = [], T = ['raft', 'runner', 'balloon', 'iron', 'drill']; let s = n * 7919; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; for (let t = .5; t < 40; t += Math.max(1.7, 3.6 - k * .16)) { const q = T[r() * 5 | 0], m = Math.min(7, (q === 'raft' ? 4 : q === 'runner' ? 3 : 2) + (k / 3 | 0)); P.push([t, q, m, .55, Array.from({ length: m }, () => r() * 5 | 0)]); if (r() < .3) P.push([t + 1, 'keg', 1, 0, [1 + (r() * 2 | 0)]]); } return P;
}

export class Sim {
  constructor(o = {}) { this.diff = o.diff || 0; this.D = DIFF[this.diff]; this.up = { ...(o.up || {}) }; for (const c of CARDS) this.up[c] = this.up[c] || 0; this.r = o.rand || Math.random; this.hpMax = this.D.hp + this.up.armor; this.hp = o.hp || this.hpMax; this.score = o.score || 0; this.sunk = o.sunk || 0; this.fuel = o.fuel || 0; this.id = 1; this.ev = []; this.foes = []; this.shells = []; this.scrap = []; this.tide = 0; this.state = 'idle'; this.t = 0; this.stat = { shots: 0, hits: 0, kills: 0 }; this.reset(); }
  reset() { this.gun = [0, 0]; this.next = 0; this.want = null; this.cd = 0; this.combo = 0; this.comboT = 0; this.gunT = 1.5; this.pilT = 4; this.foes.length = this.shells.length = this.scrap.length = 0; this.timers = []; this.boss = null; }
  emit(k, o) { this.ev.push({ k, ...o }); }
  later(t, f) { this.timers.push([t, f]); }
  // ---- derived numbers ----
  get reload() { return .62 * Math.pow(.78, this.up.reload); } get blast() { return 1.0 + this.up.big * .55; } get sharkCd() { return 9 * Math.pow(.7, this.up.shark); } get slow() { return Math.pow(.85, this.up.tar); }
  start(n) {
    this.reset(); if (n !== this.tide) this.ease = 0; this.tide = n; this.state = 'play'; this.t = 0; this.q = []; const k = this.D.n; for (const [t, type, m, gap, ways] of planOf(n)) { const c = type === 'keg' || (n === 1 && t < 12) ? m : Math.max(1, Math.round(m * (n === 1 ? .55 + k * .45 : k * (.72 + Math.min(n, 7) * .07)))); for (let i = 0; i < c; i++) this.q.push([t + i * gap, type, i < m ? ways[i % ways.length] : this.r() * 5 | 0]); } this.q.sort((a, b) => a[0] - b[0]); this.total = this.q.filter(e => e[1] !== 'keg').length; this.done = 0; this.hp0 = this.hp; this.score0 = this.score; this.fuel0 = this.fuel; if (n === TIDES) { const b = this.spawn('boss', 0); b.max = b.hp = Math.round(this.D.boss * (1 - .07 * (this.ease || 0))); this.boss = b; this.bt = 3.5; b.open = 0; b.round = 0; this.total = b.hp; } this.emit('tide', { n });
  }
  retry() { this.sunk++; this.ease = Math.min(5, (this.ease || 0) + 1); this.hp = this.hpMax; this.score = this.score0 || 0; this.fuel = Math.max(40, this.fuel0 || 0); this.start(this.tide); }
  spawn(type, way, o = {}) {
    const K = KIND[type], f = { id: this.id++, type, hp: K.hp, max: K.hp, r: K.r, x: 0, y: K.y || 0, z: 0, s: 0, t: 0, dir: Math.PI, seed: this.r(), locks: 0, flash: 0, ...o };
    if (type === 'boss') { f.x = 14.55; f.z = 2.1; f.r = K.r; } else if (type === 'ball') { /* placed by the caller */ } else {
      const W = WAY[way], j = () => (this.r() - .5), P = [[W[0][0] + j() * .8, W[0][1] + j() * .8], [W[1][0] + j() * 1.4, W[1][1] + j() * .9], null], e = toWorld(W[2][0] + j() * 1.6, W[2][1]); if (type === 'balloon') { P[0] = [15.2 + j(), -1.5 + way * 1.7 + j()]; P[1] = [7, 1 + way * 1.8]; const q = toWorld(4.5 - way * 3.4, .4 + j()); P[2] = q; f.y = K.y + j() * .7; f.bomb = 1.0; } else { P[2] = e; if (type === 'keg') { P[2] = [P[1][0] - 1.5, Math.min(8.2, P[1][1] - .6)]; P[0] = [13.5, 6.4]; } } f.P = P; let L = 0, a = P[0]; for (let i = 1; i <= 24; i++) { const b = this.bez(P, i / 24); L += Math.hypot(b[0] - a[0], b[1] - a[1]); a = b; } f.L = L; f.v = K.sp * (type === 'keg' ? 6 : this.D.sp * (1 - .055 * (this.ease || 0)) * (1 + Math.min(this.tide - 1, 14) * .025) * (.94 + this.r() * .12)); [f.x, f.z] = P[0];
    }
    this.foes.push(f); this.emit('spawn', { f }); return f;
  }
  bez(P, t) { const u = 1 - t; return [u * u * P[0][0] + 2 * u * t * P[1][0] + t * t * P[2][0], u * u * P[0][1] + 2 * u * t * P[1][1] + t * t * P[2][1]]; }
  // Seconds until this foe hurts the ship: what the shark, the volley and the helpers go for first.
  eta(f) { if (f.type === 'boss') return 60; if (f.type === 'keg') return 90; if (f.type === 'ball') return f.T - f.t; if (f.type === 'balloon') return (1 - f.s) * f.L / f.v + 2.2 + f.bomb; return (1 - f.s) * f.L / (f.v * this.slow); }
  threat(ok, skip) { let b = null, m = 1e9; for (const f of this.foes) if (f.hp > 0 && (!skip || !skip.has(f.id)) && (!ok || ok(f))) { const e = this.eta(f); if (e < m) { m = e; b = f; } } return b; }
  count(type) { let n = 0; for (const f of this.foes) if (f.type === type) n++; return n; }
  foe(id) { return this.foes.find(f => f.id === id && f.hp > 0); }

  // ---- orders ----
  fire(id, x, y, z) { if (this.state !== 'play') return; this.want = { id: id || 0, x, y, z, t: .3 }; this.shoot(); }
  shoot() { const w = this.want; if (!w) return; const g = this.gun[this.next] <= 0 ? this.next : this.gun[1 - this.next] <= 0 ? 1 - this.next : -1; if (g < 0) return; this.want = null; this.gun[g] = this.reload; this.next = 1 - g; this.stat.shots++; this.launch(g, w.id, w.x, w.y, w.z, 1, this.blast); }
  launch(g, id, x, y, z, dmg, r, o = {}) { const f = id && this.foe(id); if (f) { x = f.x; y = f.y; z = f.z; f.locks++; } const [mx, mz] = toWorld(6, g === 0 ? 1.3 : -1.3), d = Math.hypot(x - mx, z - mz), s = { id: this.id++, g, foe: f ? f.id : 0, x, y, z, t: 0, T: clamp(.34 + d * .026, .42, .82) * (o.tm || 1), dmg, r, fx: mx, fy: 4.4, fz: mz, ...o }; this.shells.push(s); this.emit('shot', { s }); return s; }
  shark(id) { if (this.state !== 'play' || this.cd > 0) return false; const ok = f => f.type !== 'boss' && f.type !== 'ball' && f.type !== 'keg', f = (id && this.foe(id) && ok(this.foe(id)) ? this.foe(id) : null) || this.threat(ok); if (!f) return false; this.cd = this.sharkCd; this.bite(f, 0); return true; }
  bite(f, n) { const T = 1.05, x0 = f.x, z0 = f.z; this.emit('shark', { f, n, T, x: f.x, z: f.z, h: f.type === 'balloon' ? 5.2 : f.type === 'drill' ? .8 : 2.9 }); f.held = T + .3; this.later(T, () => { const g = this.foe(f.id), x = g ? g.x : x0, z = g ? g.z : z0; this.emit('bite', { x, z, y: g ? g.y : 0, n }); if (g) this.hurt(g, 9, 'shark'); for (const q of [...this.foes]) if (q !== f && q.hp > 0 && q.type !== 'boss' && q.type !== 'balloon' && q.type !== 'keg' && Math.hypot(q.x - x, q.z - z) < 1.7) this.hurt(q, 2, 'shark'); if (n === 0 && this.up.bite) { const w = this.threat(q => !['boss', 'ball', 'keg'].includes(q.type)); if (w) this.later(.55, () => this.foe(w.id) && this.bite(w, 1)); } }); }
  volley() { if (this.state !== 'play' || this.fuel < 100) return false; this.fuel = 0; this.emit('volley', {}); const used = new Set(), n = 10; for (let i = 0; i < n; i++) this.later(.28 + i * .11, () => { let f = this.threat(q => q.type !== 'keg' && q.type !== 'boss', used); if (!f) { used.clear(); f = this.boss && this.boss.hp > 0 ? this.boss : this.threat(q => q.type !== 'keg'); } if (f) { used.add(f.id); this.launch(i & 1, f.id, f.x, f.y, f.z, f.type === 'boss' ? 1 : 2, this.blast + .5, { big: 1, tm: 1.1 }); } else this.launch(i & 1, 0, 3 + this.r() * 8, 0, 5 + this.r() * 3.5, 2, this.blast + .5, { big: 1, tm: 1.1 }); }); return true; }

  // ---- damage ----
  boom(x, y, z, r, dmg, by, main) { let n = 0; for (const f of [...this.foes]) { if (f.hp <= 0) continue; const R = r + f.r * .55; if (f.type === 'boss') { if (main === f.id) { this.hurtBoss(f, dmg, by); n++; } continue; } const dy = Math.abs(f.y - y); if (f.id === main || (Math.hypot(f.x - x, f.z - z) < R && dy < 2.6)) { this.hurt(f, dmg, by); n++; } } return n; }
  hurtBoss(f, dmg, by) { if (f.open > 0 || by === 'volley') { f.hp -= dmg; f.flash = 1; this.done = f.max - Math.max(0, f.hp); this.emit('bosshit', { f, x: f.x, z: f.z }); this.addScore(12, f); if (f.hp <= 0) { f.hp = 0; this.kill(f, by); } } else this.emit('clang', { f, x: f.x, z: f.z }); }
  hurt(f, dmg, by) { if (f.hp <= 0) return; f.hp -= dmg; f.flash = 1; if (f.hp > 0) { f.push = .35; this.emit('dent', { f }); return; } f.hp = 0; this.kill(f, by); }
  addScore(p, f) { const m = Math.min(5, 1 + (this.combo / 4 | 0)); this.score += p * m; return m; }
  kill(f, by) {
    const K = KIND[f.type], i = this.foes.indexOf(f); if (i >= 0) this.foes.splice(i, 1); if (by !== 'ram') { if (f.type !== 'keg') { this.combo++; this.comboT = 2.4; } this.stat.kills++; const m = this.addScore(K.pts, f); this.emit('kill', { f, by, m, p: K.pts * m, combo: this.combo }); if (f.type !== 'boss') this.scrap.push({ id: this.id++, x: f.x, y: f.y, z: f.z, v: K.fuel * (1 + this.up.furnace * .4), t: 0 }); }
    if (f.type !== 'keg' && f.type !== 'ball' && f.type !== 'boss' && this.tide !== TIDES) this.done++; if (f.type === 'keg' && by !== 'ram') { this.emit('blast', { x: f.x, y: 0, z: f.z, r: 3.3 }); this.later(.07, () => this.boom(f.x, 0, f.z, 3.3, 3, 'keg')); } else if (this.up.powder && by !== 'ram' && f.type !== 'ball' && f.type !== 'boss') { this.emit('blast', { x: f.x, y: f.y, z: f.z, r: 1.9 }); this.later(.1, () => this.boom(f.x, f.y, f.z, 1.7, 1, 'powder')); }
    if (f.type === 'boss') { this.boss = null; this.state = 'won'; this.q.length = 0; for (const g of [...this.foes]) this.kill(g, 'win'); this.emit('win', {}); }
  }
  damage(x, z, f) { if (this.state !== 'play') return; this.hp--; this.combo = 0; this.emit('hit', { x, z, f, hp: this.hp }); if (this.hp <= 0) { this.hp = 0; this.state = 'sunk'; this.emit('sunk', {}); } }

  step(dt) {
    if (this.state !== 'play' && this.state !== 'won') return; this.t += dt; const T = this.timers; for (let i = 0; i < T.length; i++) { T[i][0] -= dt; if (T[i][0] <= 0) { const f = T[i][1]; T.splice(i--, 1); f(); } } if (this.state !== 'play') { this.fly(dt); return; }
    while (this.q.length && this.q[0][0] <= this.t) { const e = this.q.shift(); if (this.count(e[1]) >= CAP[e[1]]) { e[0] = this.t + .6; this.q.push(e); this.q.sort((a, b) => a[0] - b[0]); continue; } this.spawn(e[1], e[2]); } // next group comes early when the sea is empty
    if (this.q.length && !this.foes.some(f => f.type !== 'keg' && f.type !== 'boss') && this.q[0][0] - this.t > 1.1 && this.tide > 1) { const d = this.q[0][0] - this.t - 1.1; for (const e of this.q) e[0] -= d; }
    for (let i = 0; i < 2; i++) this.gun[i] = Math.max(0, this.gun[i] - dt); if (this.want) { this.want.t -= dt; if (this.want.t < 0) this.want = null; else this.shoot(); } this.cd = Math.max(0, this.cd - dt); if (this.comboT > 0 && (this.comboT -= dt) <= 0) this.combo = 0;
    for (const f of [...this.foes]) this.move(f, dt); this.fly(dt); this.crew(dt); if (this.boss) this.bossStep(this.boss, dt);
    if (this.state === 'play' && !this.q.length && !this.boss && !this.foes.some(f => f.type !== 'keg')) { this.state = 'clear'; const b = 40 * this.hp; this.score += b; const heal = Math.min(1, this.hpMax - this.hp); this.hp += heal; this.emit('clear', { n: this.tide, bonus: b, heal }); }
  }
  move(f, dt) {
    f.t += dt; f.flash = Math.max(0, f.flash - dt * 6); if (f.held > 0) f.held -= dt; if (f.type === 'boss') return; if (f.type === 'ball') { const q = Math.min(1, f.t / f.T); f.x = lerp(f.a[0], f.b[0], q); f.z = lerp(f.a[2], f.b[2], q); f.y = lerp(f.a[1], f.b[1], q) + Math.sin(q * Math.PI) * 3.4; if (q >= 1) { this.kill(f, 'ram'); this.damage(f.x, f.z, f); } return; }
    let v = f.v * (f.type === 'keg' ? (f.s < .8 ? 1 : .15) : this.slow); if (f.push > 0) { f.push -= dt; v *= -.5; } if (f.held > 0) v *= .25; const x0 = f.x, z0 = f.z; f.s = clamp(f.s + v * dt / f.L, 0, 1); const p = this.bez(f.P, f.s); if (f.type === 'runner') { const q = this.bez(f.P, Math.min(1, f.s + .02)), dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz) || 1, w = Math.sin(f.t * 3.1 + f.seed * 6) * .95 * (1 - f.s); p[0] -= dz / l * w; p[1] += dx / l * w; } f.x = p[0]; f.z = Math.min(8.9, p[1]); if (Math.hypot(f.x - x0, f.z - z0) > 1e-4 && !(f.push > 0)) { const a = Math.atan2(-(f.z - z0), f.x - x0); let d = ((a - f.dir + Math.PI * 3) % (Math.PI * 2)) - Math.PI; f.dir += d * Math.min(1, dt * 7); }
    if (f.type === 'keg') { if (f.t > 17) this.kill(f, 'ram'); return; } if (f.type === 'balloon') { if (f.s >= 1) { f.bomb -= dt; if (f.bomb <= 0) { f.bomb = 3.4; this.emit('bomb', { f, x: f.x, z: f.z, y: f.y }); this.later(.75, () => this.damage(f.x, f.z, f)); } } return; }
    if (f.s >= 1 || hullDist(f.x, f.z) < f.r * .55) { this.kill(f, 'ram'); this.damage(f.x, f.z, f); }
  }
  fly(dt) { for (let i = 0; i < this.shells.length; i++) { const s = this.shells[i]; s.t += dt; const f = s.foe && this.foe(s.foe); if (f) { s.x = f.x; s.y = f.y; s.z = f.z; } if (s.t >= s.T) { this.shells.splice(i--, 1); const n = this.boom(s.x, s.y, s.z, s.r, s.dmg, s.big ? 'volley' : s.by || 'gun', s.foe); if (!s.by && !s.big && n) this.stat.hits++; this.emit('land', { s, n, x: s.x, y: s.y, z: s.z, r: s.r }); } } for (const f of this.foes) f.locks = 0; for (const s of this.shells) { const f = this.foe(s.foe); if (f) f.locks += s.dmg; } }
  // helper crew: the helicopter gathers scrap, upgrades shoot on their own
  crew(dt) {
    for (let i = 0; i < this.scrap.length; i++) { const s = this.scrap[i]; s.t += dt; if (s.t > 9) this.scrap.splice(i--, 1); } const u = this.up; if (u.gunner && (this.gunT -= dt) <= 0) { const f = this.threat(q => q.type !== 'keg' && q.type !== 'boss' && q.locks < q.hp && this.eta(q) < 9); if (f) { this.gunT = u.gunner > 1 ? 1.5 : 2.5; this.launch(0, f.id, f.x, f.y, f.z, 1, .5, { by: 'crew', tm: .8 }); } else this.gunT = .3; } if (u.pilot && (this.pilT -= dt) <= 0) { const f = this.threat(q => !['keg', 'boss', 'ball', 'balloon'].includes(q.type)); if (f) { this.pilT = u.pilot > 1 ? 4 : 6.5; this.emit('drop', { f, x: f.x, z: f.z }); this.later(1.0, () => { const g = this.foe(f.id), x = g ? g.x : f.x, z = g ? g.z : f.z; this.boom(x, 0, z, 1.7, 2, 'pilot', g ? g.id : 0); this.emit('blast', { x, y: 0, z, r: 1.7 }); }); } else this.pilT = .5; }
  }
  collect(id) { const i = this.scrap.findIndex(s => s.id === id); if (i < 0) return; const s = this.scrap[i], a = this.fuel; this.scrap.splice(i, 1); this.fuel = Math.min(100, this.fuel + s.v); this.emit('fuel', { v: s.v, full: a < 100 && this.fuel >= 100 }); }
  // The fortress: opens its mouth to spit cannonballs, then sends raiders. It can only be hurt while the mouth is open.
  bossStep(b, dt) {
    if (b.open > 0) { b.open -= dt; if (b.open <= 0) { b.open = 0; this.emit('shut', {}); this.bt = [2.6, 2.3, 2][this.diff]; } return; } this.bt -= dt; if (this.bt > 0) return; b.round++; b.open = [4.4, 3.8, 3.4][this.diff]; this.emit('open', { round: b.round }); const n = Math.min(4, 1 + (b.round >> 1)) + (this.diff > 1 ? 1 : 0); for (let i = 0; i < n; i++) this.later(1.0 + i * .55, () => { if (!this.boss || this.state !== 'play') return; const e = toWorld(5 - this.r() * 9, 1.5); this.spawn('ball', 0, { a: [14.2, 2.0, 2.4], b: [e[0], 3, e[1]], T: [3.7, 3.2, 2.8][this.diff] * (1 + .06 * (this.ease || 0)), x: 14.2, y: 2, z: 2.4 }); this.emit('spit', {}); }); const W = [['raft', 3], ['runner', 2], ['raft', 4], ['drill', 2], ['balloon', 2], ['iron', 1], ['runner', 4], ['raft', 5], ['iron', 2]], w = W[(b.round - 1) % W.length], m = Math.max(1, Math.round(w[1] * this.D.n)); for (let i = 0; i < m; i++) this.later(b.open + .3 + i * .7, () => this.boss && this.state === 'play' && this.count(w[0]) < CAP[w[0]] && this.spawn(w[0], 1 + ((i + b.round) % 4)));
  }
  // ---- between tides ----
  offer() { const P = CARDS.filter(c => this.up[c] < MAXL[c]), O = []; const n = this.tide; if (n === 1 && !this.up.gunner) O.push('gunner'); while (O.length < 3 && P.length) { const c = P.splice(this.r() * P.length | 0, 1)[0]; if (!O.includes(c)) O.push(c); } for (let i = O.length - 1; i > 0; i--) { const j = this.r() * (i + 1) | 0; [O[i], O[j]] = [O[j], O[i]]; } return O; }
  pick(c) { this.up[c]++; if (c === 'armor') { this.hpMax++; this.hp = Math.min(this.hpMax, this.hp + 2); } }
  get stars() { return this.sunk === 0 ? 3 : this.sunk <= 2 ? 2 : 1; }
}
