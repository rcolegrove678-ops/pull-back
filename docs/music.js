// "Third Floor, Toys": an original lounge bossa, 32 bars (AABA), played by the synth as it goes.
export const BPM = 128, EIGHTH = 60 / BPM / 2, STEPS = 256;
const _ = 0;
const CH = { F: [41, [57, 60, 64, 67]], F6: [41, [57, 60, 62, 67]], Gm: [43, [58, 62, 65, 69]], C7: [36, [58, 62, 64, 69]], Am: [45, [55, 60, 64, 67]], D7: [38, [54, 60, 64, 69]], Bb: [46, [57, 62, 65, 69]], Bbm: [46, [55, 61, 65, 68]] };
const CA = ['F', 'F', 'Gm', 'C7', 'Am', 'D7', 'Gm C7', 'F6'], CB = ['Bb', 'Bbm', 'Am', 'D7', 'Gm', 'C7', 'Gm', 'C7'];
const A = [[81, _, 84, _, 81, 79, _, 77], [_, _, 72, _, 74, _, 77, _], [79, _, 82, _, 79, 77, _, 74], [_, _, 76, _, 77, _, 79, _], [76, _, 79, _, 84, _, 79, 76], [78, _, 81, _, 84, _, _, 81], [82, 81, 79, _, 76, _, 74, 72]];
const B = [[74, _, 77, _, 81, _, 77, _], [73, _, 77, _, 82, _, 77, _], [72, _, 76, _, 79, _, 76, _], [78, _, _, 76, 74, _, _, _], [74, _, 77, _, 82, _, 81, 79], [76, _, 79, _, 82, _, _, _], [81, 79, 77, 74, _, 77, _, 74], [72, 74, 76, 79, _, 84, _, _]];
const TUNE = [...A, [77, _, _, _, _, _, 72, 74], ...A, [77, _, 81, 77, _, _, _, _], ...B, ...A, [77, _, 81, _, 84, _, 89, _]], CHORDS = [...CA, ...CA, ...CB, ...CA];
const COMP = [[1, 0, 0, 1, 0, 0, 1, 0], [0, 0, 1, 0, 0, 1, 0, 0]], CLAVE = [[1, 0, 0, 1, 0, 0, 1, 0], [0, 0, 1, 0, 0, 1, 0, 0]], hz = m => 440 * 2 ** ((m - 69) / 12);
let noise;
function note(c, out, t, f, len, vol, type = 'sine', attack = .004) { const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len + .02); }
function hiss(c, out, t, len, vol, f, type = 'highpass') { if (!noise || noise.sampleRate !== c.sampleRate) { noise = c.createBuffer(1, c.sampleRate / 4, c.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } const s = c.createBufferSource(), q = c.createBiquadFilter(), g = c.createGain(); s.buffer = noise; q.type = type; q.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + len); s.connect(q).connect(g).connect(out); s.start(t); s.stop(t + len); }
export function playStep(c, out, n, t) {
  const bar = n >> 3, k = n & 7, two = CHORDS[bar].split(' '), [root, keys] = CH[k >= 4 && two[1] ? two[1] : two[0]], m = TUNE[bar][k], solo = bar >= 16 && bar < 24;
  if (m) { const f = hz(m), l = .9; note(c, out, t, f, l, .2); note(c, out, t, f * 4, .16, .045); if (solo) note(c, out, t, f * 2, .5, .05); }   // vibraphone
  if (COMP[bar & 1][k]) for (const [i, q] of keys.entries()) { note(c, out, t + i * .007, hz(q), .42, .05, 'triangle'); }                                 // guitar
  if (k === 0 || k === 4) note(c, out, t, hz(k ? (two[1] ? root : root + 7 > 48 ? root - 5 : root + 7) : root), .42, .24, 'triangle', .01); if (k === 3 || k === 7) note(c, out, t, hz(root), .2, .11, 'triangle', .01);
  hiss(c, out, t, .045, k % 2 ? .022 : .038, 6500); if (CLAVE[bar & 1][k]) note(c, out, t, 1750, .035, .05, 'triangle', .001);
}
