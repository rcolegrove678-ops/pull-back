// Original tunes, played by the synth as the game goes. The first is "Third Floor, Toys", a lounge bossa (AABA).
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
function bossa(c, out, n, t) {
  const bar = n >> 3, k = n & 7, two = CHORDS[bar].split(' '), [root, keys] = CH[k >= 4 && two[1] ? two[1] : two[0]], m = TUNE[bar][k], solo = bar >= 16 && bar < 24;
  if (m) { const f = hz(m), l = .9; note(c, out, t, f, l, .2); note(c, out, t, f * 4, .16, .045); if (solo) note(c, out, t, f * 2, .5, .05); }   // vibraphone
  if (COMP[bar & 1][k]) for (const [i, q] of keys.entries()) { note(c, out, t + i * .007, hz(q), .42, .05, 'triangle'); }                                 // guitar
  if (k === 0 || k === 4) note(c, out, t, hz(k ? (two[1] ? root : root + 7 > 48 ? root - 5 : root + 7) : root), .42, .24, 'triangle', .01); if (k === 3 || k === 7) note(c, out, t, hz(root), .2, .11, 'triangle', .01);
  hiss(c, out, t, .045, k % 2 ? .022 : .038, 6500); if (CLAVE[bar & 1][k]) note(c, out, t, 1750, .035, .05, 'triangle', .001);
}

// ---------- the tunes you unlock ----------
// Melodies are one string per bar, one mark per step: a note such as e5 or f#4, or a dot for nothing.
const SEMI = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 }, midi = w => w === '.' ? 0 : SEMI[w[0]] + (w[1] === '#' ? 1 : w[1] === 'b' ? -1 : 0) + 12 * (+w.at(-1) + 1);
const lines = a => a.map(l => l.trim().split(/\s+/).map(midi)), fold = (m, lo) => { while (m < lo) m += 12; while (m >= lo + 12) m -= 12; return m; };
const QUAL = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], maj7: [0, 4, 7, 11], m7: [0, 3, 7, 10] };
const chord = q => { const [, r, k] = q.match(/^([A-G][#b]?)(.*)$/), p = SEMI[r[0].toLowerCase()] + (r[1] === '#' ? 1 : r[1] === 'b' ? -1 : 0); return { bass: fold(p, 36), keys: QUAL[k].map(i => fold(p + i, 55)).sort((x, y) => x - y), fifth: fold(p + 7, 36), tones: QUAL[k].map(i => fold(p, 36) + i) }; };
const kick = (c, o, t, v = .4) => { const s = c.createOscillator(), g = c.createGain(); s.frequency.setValueAtTime(150, t); s.frequency.exponentialRampToValueAtTime(45, t + .11); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + .2); s.connect(g).connect(o); s.start(t); s.stop(t + .22); };
const snare = (c, o, t, v = .13) => { hiss(c, o, t, .13, v, 1800); note(c, o, t, 190, .08, v * .7, 'triangle', .001); }, hat = (c, o, t, v = .035) => hiss(c, o, t, .04, v, 7500);
const STYLE = {
  chip(c, o, t, k, m, h) { if (m) note(c, o, t, hz(m), .2, .085, 'square', .002); note(c, o, t, hz(h.keys[k % h.keys.length] + 12), .08, .028, 'square', .001); if (k % 2 === 0) note(c, o, t, hz(k % 4 ? h.bass + 12 : h.bass), .16, .2, 'triangle', .002); if (k % 4 === 0) kick(c, o, t, .22); if (k % 4 === 2) hiss(c, o, t, .07, .07, 3500); },
  lofi(c, o, t, k, m, h, bar) { if (m) { note(c, o, t, hz(m), 1.1, .17); note(c, o, t, hz(m) * 2, .35, .03); } if (k === 0 || (k === 5 && bar % 2)) h.keys.forEach((q, i) => { note(c, o, t + i * .014, hz(q), k ? .8 : 1.7, .055); note(c, o, t + i * .014, hz(q) * 1.004, k ? .8 : 1.7, .03, 'triangle'); }); if (k === 0 || k === 5) { kick(c, o, t, .38); note(c, o, t, hz(h.bass + (h.bass < 41 ? 12 : 0)), .7, .2, 'triangle', .01); } if (k === 2 || k === 6) snare(c, o, t, .1); hat(c, o, t, k % 2 ? .014 : .026); },
  swing(c, o, t, k, m, h, bar) { if (m) { note(c, o, t, hz(m), .6, .16, 'triangle', .003); note(c, o, t, hz(m) * 2, .3, .06); note(c, o, t, hz(m) * 3, .12, .025); } if ([[3, 6], [1, 4]][bar % 2].includes(k)) h.keys.forEach(q => { note(c, o, t, hz(q), .24, .045, 'triangle'); note(c, o, t, hz(q) * 2, .14, .014); }); if (k % 2 === 0) note(c, o, t, hz([h.tones[0], h.tones[1], h.tones[2], h.tones[1] + (bar % 2 ? 1 : -1)][k / 2]), .34, .25, 'triangle', .008); if (k % 2 === 0 || k === 3 || k === 7) hiss(c, o, t, .1, .026, 7000); if (k === 2 || k === 6) hat(c, o, t, .05); },
  surf(c, o, t, k, m, h) { if (m) for (const d of [0, .055]) { note(c, o, t + d, hz(m), .24, d ? .05 : .09, 'sawtooth', .002); note(c, o, t + d, hz(m) * 1.006, .2, d ? .02 : .04, 'square', .002); } if (k % 2) h.keys.forEach(q => note(c, o, t, hz(q), .09, .032, 'sawtooth', .002)); note(c, o, t, hz(k % 4 === 3 ? h.fifth : h.bass), .14, .17, 'triangle', .003); if (k === 0 || k === 4 || k === 5) kick(c, o, t, .32); if (k === 2 || k === 6) snare(c, o, t, .14); hat(c, o, t, .03); },
  box(c, o, t, k, m, h) { if (m) { note(c, o, t, hz(m), 1.5, .19, 'sine', .001); note(c, o, t, hz(m) * 2.76, .3, .035, 'sine', .001); note(c, o, t, hz(m) * 5.4, .08, .02, 'sine', .001); } if (k === 0) note(c, o, t, hz(h.bass + 24), 1.4, .11, 'sine', .001); else if (k % 2 === 0) h.keys.forEach(q => note(c, o, t, hz(q + 12), .9, .035, 'sine', .001)); hiss(c, o, t, .012, .02, 4000); },
  disco(c, o, t, k, m, h) { if (m) { note(c, o, t, hz(m), .3, .075, 'sawtooth', .012); note(c, o, t, hz(m) * 1.007, .3, .055, 'sawtooth', .012); note(c, o, t, hz(m) * 2, .3, .03, 'triangle'); } note(c, o, t, hz(k % 2 ? h.bass + 12 : h.bass), .17, .22, 'triangle', .003); if ([1, 3, 4, 6].includes(k)) h.keys.forEach(q => note(c, o, t, hz(q + 12), .07, .03, 'square', .002)); if (k % 2 === 0) kick(c, o, t, .4); else hiss(c, o, t, .09, .055, 6500); if (k === 2 || k === 6) snare(c, o, t, .13); },
};
const song = (style, bpm, swing, vol, chords, tune, bar = 8) => { const T = lines(tune); return { bar, step: 60 / bpm / 2, swing, vol, steps: T.length * bar, chords: chords.trim().split(/\s+/).map(chord), T, style }; };
const twice = (a, end1, end2) => [...a, ...end1, ...a, ...end2];
export const SONGS = {
  '': { step: 60 / 128 / 2, swing: 0, vol: 1, steps: 256, bossa: 1 },
  'tune-chip': song('chip', 152, 0, .85, 'C G Am F C G F G C G Am F C G F C  Am F C G Am F G G C G Am F C G F C', [
    ...twice(['c5 . e5 g5 . e5 c6 .', 'b5 . g5 d5 . g5 b5 .', 'a5 . c6 a5 . e5 a5 .', 'g5 f5 . a5 . . c6 .', 'e6 . d6 c6 . g5 e5 .', 'd5 . g5 b5 . d6 b5 .'], ['c6 . a5 . f5 . a5 .', 'g5 . a5 . b5 . d6 .'], ['c6 . a5 . b5 . d6 .', 'c6 . g5 . c6 . . .']),
    'e6 . . c6 a5 . c6 .', 'f6 . . c6 a5 . c6 .', 'e6 . . c6 g5 . c6 .', 'd6 . b5 . g5 . . .', 'e6 . . c6 a5 . c6 .', 'f6 . e6 . d6 . c6 .', 'b5 . d6 . g6 . d6 .', 'b5 c6 d6 e6 f6 e6 d6 b5',
    'c5 . e5 g5 . e5 c6 .', 'b5 . g5 d5 . g5 b5 .', 'a5 . c6 a5 . e5 a5 .', 'g5 f5 . a5 . . c6 .', 'e6 . d6 c6 . g5 e5 .', 'd5 . g5 b5 . d6 b5 .', 'c6 . a5 . b5 . d6 .', 'c6 . g5 . c6 . . .']),
  'tune-lofi': song('lofi', 76, .16, .9, 'Fmaj7 Em7 Dm7 Cmaj7 Fmaj7 Em7 Dm7 G7 Fmaj7 Em7 Dm7 Cmaj7 Bbmaj7 Am7 Dm7 G7', [
    'a4 . c5 . e5 . . c5', 'b4 . . g4 . . . .', 'f4 . a4 . c5 . . d5', 'e5 . . . . . g4 .', 'a4 . c5 . e5 . . g5', 'e5 . d5 b4 . . . .', 'c5 . a4 . f4 . a4 .', 'b4 . . . d5 . . .',
    'e5 . . c5 a4 . c5 .', 'd5 . . b4 g4 . . .', 'c5 . . a4 f4 . a4 .', 'g4 . . . e5 . d5 .', 'd5 . . a4 bb4 . d5 .', 'c5 . . e4 a4 . . .', 'f4 . a4 . c5 . e5 .', 'd5 . . . b4 . . .']),
  'tune-swing': song('swing', 144, .3, 1, 'Bb G7 Cm7 F7 Bb G7 Cm7 F7 Bb Bb7 Eb Ebm Bb G7 Cm7 F7  D7 D7 G7 G7 C7 C7 F7 F7 Bb Bb7 Eb Ebm Bb G7 F7 Bb', [
    'd5 . f5 d5 . bb4 . .', 'b4 . d5 f5 . . . .', 'eb5 . g5 eb5 . c5 . .', 'a4 . c5 eb5 . . f5 f#5', 'g5 . f5 d5 . bb4 . .', 'd5 . b4 g4 . . b4 .', 'c5 . eb5 g5 . bb5 a5 g5', 'f5 . . c5 . . a4 .',
    'bb4 . d5 f5 . bb5 . .', 'ab5 . f5 d5 . . . .', 'g5 . bb5 g5 . eb5 . .', 'gb5 . eb5 bb4 . . . .', 'f5 . d5 bb4 . d5 . .', 'f5 . d5 b4 . . . .', 'c5 eb5 g5 . eb5 . c5 .', 'f5 . . a5 . . c6 .',
    'f#5 . a5 . f#5 . . d5', '. . a4 . d5 . f#5 .', 'g5 . b5 . g5 . . f5', '. . d5 . b4 . g4 .', 'e5 . g5 . bb5 . . g5', '. . e5 . c5 . e5 .', 'f5 . a5 . c6 . . a5', 'eb6 d6 c6 a5 f5 . . .',
    'bb4 . d5 f5 . bb5 . .', 'ab5 . f5 d5 . . . .', 'g5 . bb5 g5 . eb5 . .', 'gb5 . eb5 bb4 . . . .', 'f5 . d5 bb4 . d5 . .', 'g5 . f5 d5 . b4 . .', 'c5 . eb5 . a4 . c5 .', 'bb4 . . f5 . . bb5 .']),
  'tune-surf': song('surf', 164, 0, .85, 'Am Am G G F F E7 E7 Am Am G G F E7 Am Am  Dm Dm Am Am Dm Dm E7 E7 Am Am G G F E7 Am Am', [
    'a4 a4 c5 a4 e5 . c5 a4', 'a4 a4 c5 a4 e5 . d5 c5', 'g4 g4 b4 g4 d5 . b4 g4', 'g4 g4 b4 g4 d5 . c5 b4', 'f4 f4 a4 f4 c5 . a4 f4', 'f4 a4 c5 f5 . e5 d5 c5', 'b4 . e4 . g#4 . b4 .', 'e5 . . . d5 c5 b4 .',
    'a4 a4 c5 a4 e5 . c5 a4', 'a4 a4 c5 e5 a5 . g5 e5', 'g4 g4 b4 g4 d5 . b4 g4', 'g4 b4 d5 g5 . f5 d5 b4', 'c5 . a4 f4 c5 . a4 f4', 'b4 . g#4 e4 b4 . d5 .', 'c5 b4 a4 . e4 . a4 .', 'a4 . . . . . . .',
    'd5 . f5 . a5 . . f5', 'd5 . f5 . a5 . g5 f5', 'e5 . . c5 a4 . . .', 'c5 . e5 . a5 . . .', 'd5 . f5 . a5 . . f5', 'bb5 . a5 . g5 . f5 .', 'e5 . g#5 . b5 . g#5 .', 'e5 . d5 . c5 . b4 .',
    'a4 a4 c5 a4 e5 . c5 a4', 'a4 a4 c5 e5 a5 . g5 e5', 'g4 g4 b4 g4 d5 . b4 g4', 'g4 b4 d5 g5 . f5 d5 b4', 'c5 . a4 f4 c5 . a4 f4', 'b4 . g#4 e4 b4 . d5 .', 'c5 b4 a4 . e4 . a4 .', 'a4 . e5 . a5 . . .']),
  'tune-box': song('box', 132, 0, 1.1, 'G D Em C G D C D G D Em C G D G G  Em C G D Em C D D G D Em C G D G G', [
    'd5 . g5 . b5 .', 'a5 . f#5 . d5 .', 'e5 . g5 . b5 .', 'c6 . b5 . a5 .', 'b5 . g5 . d5 .', 'a5 . . . f#5 .', 'g5 . e5 . c5 .', 'd5 . . . . .',
    'd5 . g5 . b5 .', 'a5 . f#5 . d5 .', 'e5 . g5 . b5 .', 'c6 . d6 . e6 .', 'd6 . b5 . g5 .', 'a5 . b5 . f#5 .', 'g5 . . . d5 .', 'g5 . . . . .',
    'e6 . b5 . g5 .', 'e6 . c6 . g5 .', 'd6 . b5 . g5 .', 'a5 . . . . .', 'e6 . b5 . g5 .', 'e6 . f#6 . g6 .', 'f#6 . d6 . a5 .', 'd6 . c6 . a5 .',
    'd5 . g5 . b5 .', 'a5 . f#5 . d5 .', 'e5 . g5 . b5 .', 'c6 . d6 . e6 .', 'd6 . b5 . g5 .', 'a5 . b5 . f#5 .', 'g5 . . . d5 .', 'g5 . . . . .'], 6),
  'tune-disco': song('disco', 120, 0, .8, 'Am7 D7 Gmaj7 Cmaj7 Am7 D7 Gmaj7 E7 Am7 D7 Gmaj7 Cmaj7 Am7 B7 Em7 E7', [
    'e5 . . g5 . a5 . .', 'f#5 . . a5 . c6 . .', 'b5 . a5 g5 . d5 . .', 'e5 . g5 . b5 . g5 .', 'c6 . . a5 . e5 . .', 'c6 . . a5 . f#5 . .', 'b5 . d6 b5 . g5 . .', 'g#5 . b5 . e6 . d6 .',
    'c6 . c6 b5 . a5 . .', 'c6 . c6 b5 . a5 . f#5', 'b5 . b5 a5 . g5 . .', 'b5 . b5 a5 . g5 . e5', 'a5 . c6 . e6 . . c6', 'd#6 . b5 . a5 . f#5 .', 'g5 . . b5 . e6 . .', 'd6 . b5 . g#5 . . .']),
};
export function playStep(c, out, s, n, t) {
  if (s.bossa) return bossa(c, out, n, t);
  const bar = n / s.bar | 0, k = n % s.bar; STYLE[s.style](c, out, t, k, s.T[bar][k], s.chords[bar % s.chords.length], bar);
}
export const stepLength = (s, n) => s.step * (1 + (n % 2 ? -s.swing : s.swing));
