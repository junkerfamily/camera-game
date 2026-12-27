// The instruments, made from scratch with Web Audio. Nothing is downloaded.
const SCALE = [0, 2, 4, 5, 7, 9, 11], CHORD = { C:[0, 4, 7], F:[5, 9, 12], G:[-5, -1, 2], Bb:[-2, 2, 5] };
// Notes are numbered up the C major scale: 0 is middle C, 7 is the next C, and it carries on in both directions. `flat` turns B into B flat.
export const freq = (pad, flat) => { const n = (pad % 7 + 7) % 7; return 261.63 * 2 ** (Math.floor(pad / 7) + (SCALE[n] - (flat && n === 6 ? 1 : 0)) / 12); };
let ac, squash, room, out, strings = {};
// Call this after a click, with the game's AudioContext. Every sound goes through `out`, then a little echo and a limiter.
export function open(ctx){
  if (ac === ctx) return; ac = ctx; strings = {}; squash = ac.createDynamicsCompressor(); room = ac.createConvolver();
  const wet = ac.createGain(), n = ac.sampleRate * 1.4 | 0, b = ac.createBuffer(2, n, ac.sampleRate);
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3; }
  room.buffer = b; wet.gain.value = .16; room.connect(wet).connect(squash); squash.connect(ac.destination); fresh();
}
function fresh(){ out = ac.createGain(); out.gain.value = .8; out.connect(squash); out.connect(room); }
function ring(f, t, vol, len, type = 'sine', rise = .004){
  const o = ac.createOscillator(), v = ac.createGain(); o.type = type; o.frequency.value = f; v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(vol, t + rise); v.gain.exponentialRampToValueAtTime(.0008, t + len);
  o.connect(v).connect(out); o.start(t); o.stop(t + len + .02);
}
function string(f){ // a plucked string: a burst of noise that smooths itself out as it goes around
  const key = Math.round(f); if (strings[key]) return strings[key]; const sr = ac.sampleRate, n = sr * 2.2 | 0, p = Math.round(sr / f - .5), b = ac.createBuffer(1, n, sr), d = b.getChannelData(0);
  let low = 0; for (let i = 0; i < p; i++) { low += ((Math.random() * 2 - 1) - low) * .45; d[i] = low; }
  for (let i = p; i < n; i++) d[i] = .4985 * (d[i - p] + d[i - p + (i > p ? -1 : 0)]);
  const top = d.reduce((m, x) => Math.max(m, Math.abs(x)), 0); for (let i = 0; i < n; i++) d[i] /= top; b.hz = sr / (p + .5); return strings[key] = b; // its true pitch, so playing it can tune it exactly
}
export const INSTRUMENTS = {
  chimes:{ name:'Chimes', play(f, t, v){ ring(f * 2, t, .34 * v, 2.2); ring(f * 5.52, t, .1 * v, .7); ring(f * 10.8, t, .05 * v, .25); ring(f, t, .1 * v, 1.4); } },
  piano:{ name:'Piano', play(f, t, v){ [[1, .36, 1.7], [2, .17, 1.2], [3, .09, .8], [4, .05, .5], [5, .03, .35]].forEach(([k, a, l]) => ring(f * k * (1 + k * k * .0002), t, a * v, l)); ring(f, t, .06 * v, .5, 'triangle'); } },
  harp:{ name:'Harp', play(f, t, v){ const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = string(f); s.playbackRate.value = f / s.buffer.hz; g.gain.value = .55 * v; s.connect(g).connect(out); s.start(t); } },
  trumpet:{ name:'Trumpet', play(f, t, v){ const o = ac.createOscillator(), l = ac.createBiquadFilter(), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * .985, t); o.frequency.linearRampToValueAtTime(f, t + .05); l.type = 'lowpass'; l.Q.value = 1.5; l.frequency.setValueAtTime(f * 1.5, t); l.frequency.linearRampToValueAtTime(f * 6, t + .07); l.frequency.linearRampToValueAtTime(f * 3, t + .4);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.2 * v, t + .04); g.gain.setValueAtTime(.17 * v, t + .3); g.gain.exponentialRampToValueAtTime(.001, t + .62); o.connect(l).connect(g).connect(out); o.start(t); o.stop(t + .65); } }
};
// note('harp', 4) plays a G now. `vol` is 0 to 1, and `at` is a time from now().
export const note = (kind, pad, flat, vol = 1, at = ac.currentTime) => INSTRUMENTS[kind].play(freq(pad, flat), at, vol);
export const thud = () => ring(110, ac.currentTime, .05, .12);
export function cheer(){ [0, 4, 7, 12, 16, 19].forEach((n, i) => ring(523.25 * 2 ** (n / 12), ac.currentTime + i * .08, .16, 1.1, 'triangle')); }
// The band plays a whole song from songs.js: band(song, read(song), 'piano'). A bass note on the first beat of each chord, light chords after it.
// Returns the time the song starts, so (now() - start) / song.beat is the beat you're on.
export function band(song, tune, kind){
  const t0 = ac.currentTime + .25, b = song.beat, step = song.per === 6 ? 3 : 1;
  tune.list.forEach(n => note(kind, n.pad, song.flat, .95, t0 + n.at * b));
  song.chords.split(' ').forEach((c, i) => { const t = t0 + (song.pickup + i * song.per) * b, f = CHORD[c].map(s => 130.81 * 2 ** (s / 12)); ring(f[0] / (f[0] > 120 ? 2 : 1), t, .3, song.per * b * 1.1, 'triangle'); for (let k = step; k < song.per; k += step) f.forEach(x => ring(x * 2, t + k * b, .05, .4, 'triangle')); });
  return t0;
}
export const now = () => ac.currentTime;
// Fades out everything, including notes that were set to play later.
export function stop(){ if (!ac) return; const old = out; old.gain.setTargetAtTime(0, ac.currentTime, .04); setTimeout(() => old.disconnect(), 300); fresh(); }
