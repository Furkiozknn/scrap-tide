import { BED, SFX, SR, music } from './synth.js';
const send = (k, n, d) => self.postMessage({ k, n, d, SR }, [d.buffer]);
for (const n of ['tick', 'gun', 'boom', 'splash', 'horn2', 'clang', 'scrap', 'yelp', 'order', 'bite', 'roar', 'hit']) send('sfx', n, SFX[n]()); send('bed', 'sea', BED.sea()); send('bed', 'engine', BED.engine());
const g = music(); let r; do r = g.next(); while (!r.done); r.value.forEach((d, i) => send('music', i, d)); for (const n in SFX) if (!['tick', 'gun', 'boom', 'splash', 'horn2', 'clang', 'scrap', 'yelp', 'order', 'bite', 'roar', 'hit'].includes(n)) send('sfx', n, SFX[n]()); self.postMessage({ k: 'done' });
