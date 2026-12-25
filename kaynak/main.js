import { G, LOOP, R, clamp, loadSave, rng, save, writeSave } from './core.js';
import { W, animate, build, render, resize } from './world.js';
import { Run, Y, begin, leave, newRun, pick, poseShell, retry, shark, shootAt, stepGame, toScreen, volley, wire } from './game.js';
import { Toy, captain, clear, flares, leap, mood, poke, stepToy, stopToy, wireToy } from './toy.js';
import { cam, follow, go, orbit, resized, stepCam, zoom } from './view.js';
import { UI, hidden, initUI, layout, show, texts, time, toast, toy, ui } from './ui.js';
import { audio } from './audio.js';
import { setMood } from './mat.js';
import { L } from './lang.js';
import { Sim, TIDES } from './sim.js';

const boot = document.getElementById('boot'), cv = document.getElementById('gl'), test = /test/.test(location.hash), bar = u => { boot.querySelector('u').style.width = u * 100 + '%'; };
const small = matchMedia('(pointer: coarse)').matches || /small/.test(location.hash); let ready = false;
const dead = x => { boot.classList.remove('out'); boot.innerHTML = '<b>SCRAP TIDE</b><p></p>'; boot.lastChild.textContent = x; };

async function start() {
  loadSave(); G.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches || !save.shake; document.documentElement.lang = save.lang; boot.querySelector('p').textContent = L().load; audio.prepare(); await new Promise(r => setTimeout(r, 30));
  try { await build(cv, { small, hq: !small && !/lowq/.test(location.hash), keep: test && !small, aa: !/noaa/.test(location.hash) }, bar); } catch (e) { if (/webgl|context/i.test(String(e && e.message))) { dead(L().noGl); return; } throw e; }
  cv.addEventListener('webglcontextlost', e => e.preventDefault()); cv.addEventListener('webglcontextrestored', () => location.reload()); initUI(); wire(ui, audio); wireToy(audio); W.fx.onStrike = () => audio.play('thunder', .8); orders(); input(); show('title'); size(); go('title', 0); addEventListener('resize', size); toy(state());
  G.storm = .2; frame(0, 1 / 60); W.fleet.begin(); for (const k in W.fleet.T) W.fleet.put(k); W.fleet.end(); render(true); G.storm = 0; W.fleet.begin(); W.fleet.end(); frame(0, 1 / 60); bar(1); document.fonts.ready.then(() => { layout(); if (cam.name === 'title') go('title', 0); }); ready = true; boot.classList.add('out'); setTimeout(() => boot.remove(), 500); requestAnimationFrame(loop);
  if (test) window.ST = { G, R, W, Run, Toy, UI, P, Sim, audio, begin, cam, captain, clear, follow, frame, go, leap, leave, mood, newRun, orbit, resize, pick, poke, poseShell, rng, save, setMood, shark, shootAt, show, size, stepCam, toScreen, texts, ui, volley, zoom, Y };
}

// ---------- picture size, kept smooth by measuring ----------
const P = { pr: 1, max: 1, w: 0, h: 0, acc: 0, n: 0, bad: 0, hold: 3, fps: 60, lvl: 0, off: false }, mp = v => Math.sqrt(v * 1e6 / (P.w * P.h));
function size() { const w = innerWidth, h = innerHeight; if (!w || !h) return; const first = !P.w; P.w = w; P.h = h; const m = Math.min(devicePixelRatio || 1, 2, mp(small ? .98 : W.weak ? 1.5 : 3)); P.pr = first ? m : Math.min(m, P.lvl ? P.pr : m); P.max = m; P.hold = 2; resize(w, h, P.pr); layout(); resized(w, h); if (ready && G.paused) render(true); }
function adapt(dt) { // aims at 60: coarser edges, fewer pixels, no mirror image in the water, then fewer pixels still
  if (P.off || document.hidden) return; P.acc += dt; P.n++; if (P.acc < .9) return; const ms = P.acc / P.n * 1000; P.fps = 1000 / ms; P.acc = P.n = 0; if (P.hold-- > 0) return; if (ms < 19) { P.bad = 0; return; } if (++P.bad < 2) return; P.bad = 1; const cut = v => { const q = Math.min(P.max, mp(v)); if (P.pr <= q + .01) return false; P.pr = Math.max(q, P.pr * clamp(Math.sqrt(16.5 / ms), .72, .93)); P.lvl++; resize(P.w, P.h, P.pr); P.hold = 1; return true; };
  if (W.post && W.samples > 2) { W.samples = 2; resize(P.w, P.h, P.pr); P.hold = 1; return; } if (cut(small ? .6 : 1.25)) return; if (W.mirror && !W.noMirror) { W.noMirror = true; P.hold = 1; return; } cut(ms > 24 ? (small ? .36 : .7) : small ? .48 : .95);
}

// ---------- what the buttons do ----------
const shake = () => { G.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches || !save.shake; }, state = () => ({ ...Toy, cam: { full: 'all' }[cam.name] || cam.name }), tick = () => audio.play('tick', .7);
function home() { leave(); stopToy(); G.mode = 'title'; G.paused = false; setMood('day', 1.6); audio.mood(0); hidden(false); show('title'); texts(); go('title', 1.5); audio.hide(document.hidden); }
function play() { stopToy(); hidden(false); G.paused = false; const r = save.run; if (r) newRun(r.diff, r.tide, r); else newRun(save.diff, 1); }
function pause(on) { if (G.mode !== 'game' || !['game', 'paused', 'cards'].includes(UI.scr)) return; if (on === undefined) on = !G.paused; if (on === G.paused) return; G.paused = on; Run.hold = null; if (on) { pause.from = UI.scr; show('paused'); audio.duck(.3); } else { show(pause.from || 'game'); audio.levels(.3); prev = performance.now(); } }
function look() { stopToy(); G.mode = 'view'; show('view'); audio.look(); mood(1); toy(state()); go('full', 1.3); }
function full() { const d = document; try { if (d.fullscreenElement) d.exitFullscreen(); else d.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => {}); } catch (e) { /* not allowed in this frame */ } }
function orders() {
  const A = UI.on; UI.sim = () => Run.sim; UI.point = f => toScreen(f.x, Y(f), f.z); UI.best0 = () => Run.best0;
  Object.assign(A, { play: () => { tick(); play(); }, drop: () => { tick(); save.run = null; writeSave(); texts(); }, look: () => { tick(); look(); }, home: () => { tick(); home(); }, retry: () => { tick(); show('game'); retry(); audio.levels(.4); }, more: () => { tick(); const s = Run.sim; s.hp = s.hpMax; show('game'); begin(TIDES + 1); }, pause: () => { tick(); pause(true); }, resume: () => { tick(); pause(false); }, restart: () => { tick(); G.paused = false; const s = Run.sim; s.score0 = s.score0 || 0; show('game'); s.sunk--; retry(); s.sunk = Math.max(0, s.sunk); audio.levels(.4); },
    diff: d => { tick(); save.diff = d; writeSave(); texts(); }, lang: () => { tick(); save.lang = save.lang === 'tr' ? 'en' : 'tr'; writeSave(); texts(); if (Run.sim && UI.scr === 'paused') ui.hud(Run.sim); layout(); if (cam.name === 'title') resized(P.w, P.h); }, mute: () => { audio.mute(!save.mute); writeSave(); texts(); tick(); }, shake: () => { tick(); save.shake = !save.shake; writeSave(); shake(); texts(); }, full, hide: () => { tick(); hidden(true); }, sound: n => audio.play(n, .7),
    pick: (c, b) => { if (A.wait) return; A.wait = 1; if (c) { Run.sim.pick(c); audio.play('pick', .9); b.classList.add('got'); } setTimeout(() => { A.wait = 0; if (G.mode === 'game' && Run.sim) { G.paused = false; begin(Run.sim.tide + 1); } }, c ? 420 : 0); }, shark: () => { audio.unlock(); shark(); }, volley: () => { audio.unlock(); volley(); }, time: v => { G.tau = v % LOOP; UI.scrub = true; skip = true; time(v); },
    cam: n => { tick(); if (n === 'shark') { follow(() => { const s = W.har.shark; return { x: s.pos.x, y: s.pos.y, z: s.pos.z, dx: s.dir.x }; }); } else go(n === 'all' ? 'full' : n, 1.5); toy(state()); },
    toy: n => { const t = L().tip; if (n !== 'play' && n !== 'speed' && UI.touch) toast(t[n], .9); if (n !== 'leap' && n !== 'flare') tick(); if (n === 'leap') leap(); else if (n === 'flare') flares(); else if (n === 'clear') clear(); else if (n === 'speed') Toy.speed = { 1: 2, 2: .25, .25: .5, .5: 1 }[Toy.speed]; else { const k = { day: 'night' }[n] || n; Toy[k] = !Toy[k]; if (n === 'storm' || n === 'day') mood(); } toy(state()); } });
}

// ---------- fingers, mouse, keys ----------
const F = new Map(); let pinch = 0, moved = 0, downT = 0, skip = false;
function input() {
  const touch = e => { const t = e.pointerType !== 'mouse'; if (t !== UI.touch) { UI.touch = t; texts(); layout(); } };
  cv.addEventListener('pointerdown', e => { e.preventDefault(); touch(e); audio.unlock(); if (document.activeElement) document.activeElement.blur(); try { cv.setPointerCapture(e.pointerId); } catch (x) { /* synthetic */ } const x = e.clientX, y = e.clientY; if (UI.scr === 'game') { if (e.button === 0) { Run.hold = { x, y, touch: UI.touch, id: e.pointerId }; Run.held = -.16; shootAt(x, y, UI.touch, true); } return; } if (UI.scr !== 'title' && UI.scr !== 'view') return; F.set(e.pointerId, { x, y }); if (F.size === 1) { moved = 0; downT = performance.now(); } else { moved = 99; pinch = gap(); } });
  cv.addEventListener('pointermove', e => { if (Run.hold && Run.hold.id === e.pointerId) { Run.hold.x = e.clientX; Run.hold.y = e.clientY; return; } const q = F.get(e.pointerId); if (!q) return; const dx = e.clientX - q.x, dy = e.clientY - q.y; q.x = e.clientX; q.y = e.clientY; moved += Math.abs(dx) + Math.abs(dy); if (F.size === 1) { if (moved > 9) { orbit(dx, dy); toy(state()); } } else if (F.size === 2) { const g = gap(); if (pinch > 0 && g > 0) zoom(pinch / g); pinch = g; orbit(dx * .5, dy * .5); } });
  const up = e => { if (Run.hold && Run.hold.id === e.pointerId) Run.hold = null; if (!F.delete(e.pointerId)) return; pinch = F.size === 2 ? gap() : 0; if (F.size === 0 && moved <= 9 && performance.now() - downT < 450 && e.type === 'pointerup') { if (document.body.classList.contains('hid')) { hidden(false); return; } poke(e.clientX, e.clientY); } }; for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) cv.addEventListener(n, up);
  cv.addEventListener('wheel', e => { e.preventDefault(); if (UI.scr === 'title' || UI.scr === 'view') { zoom(Math.exp(clamp(e.deltaY * (e.deltaMode ? 30 : 1), -120, 120) * .0013)); toy(state()); } }, { passive: false }); addEventListener('contextmenu', e => e.preventDefault()); addEventListener('blur', () => { Run.hold = null; F.clear(); }); for (const n of ['pointerdown', 'pointerup', 'touchend', 'keydown']) addEventListener(n, () => audio.unlock(), { passive: true, capture: true }); addEventListener('pointerup', () => { UI.scrub = false; }); document.addEventListener('gesturestart', e => e.preventDefault());
  document.addEventListener('visibilitychange', () => { if (document.hidden && UI.scr === 'game') pause(true); audio.hide(document.hidden); prev = performance.now(); P.hold = 2; });
  addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey || e.repeat && !/^Arrow/.test(e.code)) return; const k = /^[a-z0-9]$/i.test(e.key) ? e.key.toLowerCase() : e.code.replace(/^(Key|Digit|Numpad)/, '').toLowerCase(), A = UI.on, s = UI.scr, focus = document.activeElement && document.activeElement.matches('button:focus-visible'); if ((k === 'enter' || k === 'space') && focus) return; let hit = true;
    if (k === 'm') A.mute(); else if (k === 'f') full(); else if (s === 'title') { if (k === 'enter' || k === 'space') A.play(); else if (k.length === 1 && '123'.includes(k) && !save.run) A.diff(+k - 1); else if (k === 'v') A.look(); else if (k === 'g') captain(); else hit = false; }
    else if (s === 'game') { if (k === 'space' || k === 'g') volley(); else if (k === 'k') shark(); else if (k === 'p' || k === 'escape') A.pause(); else hit = false; } else if (s === 'paused') { if (k === 'p' || k === 'escape' || k === 'enter' || k === 'space') A.resume(); else hit = false; } else if (s === 'cards') { const b = document.querySelectorAll('.card')['123'.indexOf(k)]; if (b && k) b.click(); else if (k === 'escape') pause(true); else hit = false; } else if (s === 'end') { if (k === 'enter' || k === 'space' || k === 'r') document.getElementById('again').click(); else if (k === 'escape') A.home(); else hit = false; }
    else if (s === 'view') { const V = { t: 'storm', b: 'volley', n: 'over', y: 'flare', k: 'leap', w: 'swell', x: 'clear', space: 'play', o: 'orbit', l: 'day' }, C = { q: 'foundry', e: 'fortress', c: 'ship', d: 'shark', r: 'all' }; if (V[k]) A.toy(V[k]); else if (C[k]) A.cam(C[k]); else if (k === 'g') captain(); else if (k === 'h') hidden(!document.body.classList.contains('hid')); else if (k === 'escape') { if (document.body.classList.contains('hid')) hidden(false); else A.home(); } else if (/^arrow/.test(k)) { orbit(k === 'arrowleft' ? -26 : k === 'arrowright' ? 26 : 0, k === 'arrowup' ? 20 : k === 'arrowdown' ? -20 : 0); } else if (e.key === '+' || e.key === '=') zoom(.88); else if (e.key === '-') zoom(1.14); else hit = false; } if (hit) e.preventDefault(); });
}
const gap = () => { const a = [...F.values()]; return a.length > 1 ? Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y) : 0; };

// ---------- frame ----------
let prev = 0, tl = 0; function loop(now) { requestAnimationFrame(loop); if (test && window.HOLD) { prev = now; return; } const raw = (now - prev) / 1000; prev = now; if (raw < .0045) return; frame(now, clamp(raw, .001, .05)); if (!G.paused && ready) adapt(raw); }
function frame(now, dt) {
  if (G.paused) return; let q; const p0 = G.tau;
  if (G.mode === 'game') { q = stepGame(dt); G.t += q; G.tau = (G.tau + q) % LOOP; } else { q = Toy.play ? dt * Toy.speed : 0; G.t += q; G.tau = (G.tau + q) % LOOP; stepToy(q, p0, skip); skip = false; if (UI.scr === 'view' && ++tl % 6 === 0) time(G.tau); }
  animate(q); stepCam(W.cam, dt, W.fx.shake, Toy.orbit && G.mode === 'view' && Toy.play); if (test && window.YON) window.YON(W.cam, dt); if (!(test && window.NOR)) render();
}
start().catch(e => { console.error(e); dead(String(e && e.message || e)); });
