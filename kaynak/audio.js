import CODE from 'virtual:synth';
import { clamp, rnd, save } from './core.js';

// Mixer. The samples are computed in a worker while the title is on screen.
const S = { sfx: {}, bed: {}, mus: [], raw: [], ctx: null, last: {}, mix: [.55, .5, 0], ready: false };
export const audio = {
  S,
  prepare() { const take = m => { if (m.k === 'done') { S.done = true; return; } S.raw.push(m); if (S.ctx) S.unpack(); }; try { const u = URL.createObjectURL(new Blob([CODE], { type: 'text/javascript' })), w = new Worker(u); w.onmessage = e => { take(e.data); if (e.data.k === 'done') { w.terminate(); URL.revokeObjectURL(u); } }; w.onerror = () => { S.fail = true; }; } catch (e) { S.fail = true; } },
  // Browsers only allow sound after a touch or a key.
  unlock() { if (!S.ctx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; try { S.ctx = new C({ latencyHint: 'interactive' }); } catch (e) { return; } const c = S.ctx, g = (v, to) => { const q = c.createGain(); q.gain.value = v; q.connect(to); return q; }; S.comp = c.createDynamicsCompressor(); S.comp.threshold.value = -13; S.comp.knee.value = 14; S.comp.ratio.value = 6; S.comp.attack.value = .003; S.comp.release.value = .18; S.master = g(save.mute ? 0 : .85, c.destination); S.comp.connect(S.master); S.fx = g(.8, S.comp); S.duckG = g(1, S.comp); S.lay = [0, 1, 2].map(() => g(0, S.duckG)); S.bedG = { sea: g(.34, S.comp), engine: g(.2, S.comp) }; S.unpack(); audio.levels(.1); } if (S.ctx.state === 'suspended' && !document.hidden) S.ctx.resume().catch(() => {}); },
  play(n, v = 1, x) { const c = S.ctx, b = S.sfx[n]; if (!c || !b || save.mute || c.state !== 'running') return; const t = c.currentTime, k = Math.floor(t / .035); if (S.last[n] === k) return; S.last[n] = k; const s = c.createBufferSource(); s.buffer = b; s.playbackRate.value = ['clear', 'win', 'sunk', 'combo', 'pick', 'horn2', 'tick'].includes(n) ? 1 : rnd(.93, 1.07); const g = c.createGain(); g.gain.value = v; s.connect(g); if (x !== undefined && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = clamp(x / 19, -.75, .75); g.connect(p); p.connect(S.fx); } else g.connect(S.fx); s.start(); },
  mood(n, m) { S.mix = !n ? [.55, .5, 0] : m === 'siege' ? [.5, .62, .78] : n === 1 ? [.55, .5, .32] : [.52, .56, .34 + Math.min(.3, n * .05)]; audio.levels(1.2); },
  look() { S.mix = [.42, .34, 0]; audio.levels(1); },
  levels(s = .5) { if (!S.ctx) return; const t = S.ctx.currentTime; S.lay.forEach((g, i) => g.gain.setTargetAtTime(S.mix[i], t, s)); S.duckG.gain.setTargetAtTime(1, t, s); },
  duck(v) { if (S.ctx) S.duckG.gain.setTargetAtTime(v, S.ctx.currentTime, .15); }, engine(v) { if (S.ctx && S.bedG) S.bedG.engine.gain.setTargetAtTime(v, S.ctx.currentTime, .3); },
  mute(m) { save.mute = m; if (S.ctx) S.master.gain.setTargetAtTime(m ? 0 : .85, S.ctx.currentTime, .03); }, hide(h) { if (!S.ctx) return; if (h) S.ctx.suspend().catch(() => {}); else S.ctx.resume().catch(() => {}); },
};
S.unpack = () => { const c = S.ctx; for (const m of S.raw.splice(0)) { const b = c.createBuffer(1, m.d.length, m.SR); b.copyToChannel(m.d, 0); if (m.k === 'sfx') S.sfx[m.n] = b; else if (m.k === 'bed') { const s = c.createBufferSource(); s.buffer = b; s.loop = true; s.connect(S.bedG[m.n]); s.start(); } else { S.mus[m.n] = b; if (S.mus[0] && S.mus[1] && S.mus[2]) { const t = c.currentTime + .12; S.src = S.mus.map((q, i) => { const s = c.createBufferSource(); s.buffer = q; s.loop = true; s.connect(S.lay[i]); s.start(t); return s; }); } } } };
