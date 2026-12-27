// Small synthesised toy sounds, and the music player.
import { playStep, stepLength, SONGS } from './music.js';
export function makeSound() {
  let c, out, rg, rf, sg, muted = false, hushed = false; const now = () => c.currentTime, level = () => { if (c) out.gain.setTargetAtTime(muted || hushed ? 0 : 1, now(), .02); };
  const tone = (f0, f1, len, vol, type = 'triangle', at = 0) => { if (!c) return; const o = c.createOscillator(), g = c.createGain(), t = now() + at; o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len); };
  let mg, reel, song = SONGS[''], tune = true, quiet = false, at = 0, n = 0;
  const thread = () => { if (reel) { const old = reel; old.gain.setTargetAtTime(0, now(), .05); setTimeout(() => old.disconnect(), 700); } reel = c.createGain(); reel.gain.value = song.vol; reel.connect(mg); };
  const vol = () => { if (mg) mg.gain.setTargetAtTime(tune ? quiet ? .7 : 1.2 : 0, now(), .25); };
  const play = () => { if (!c || c.state !== 'running' || !tune || muted || hushed) return; if (at < now()) at = now() + .06; while (at < now() + .5) { playStep(c, reel, song, n, at); at += stepLength(song, n); n = (n + 1) % song.steps; } };
  return {
    song(id) { const s = SONGS[id || ''] || SONGS['']; if (s === song) return; song = s; n = 0; if (c) { at = now() + .08; thread(); play(); } },
    music(on) { if (on && !tune) n = 0; tune = !!on; vol(); play(); }, duck(q) { if (q !== quiet) { quiet = q; vol(); } },
    start() {
      // iOS: count as media, so the ring/silent switch does not mute the game, and wake a context the system has paused
      try { if (navigator.audioSession) navigator.audioSession.type = muted ? 'ambient' : 'playback'; } catch { }
      if (c) { if (c.state !== 'running' && !hushed) c.resume().catch(() => { }); return; } try { c = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; } c.resume().catch(() => { }); out = c.createGain(); out.gain.value = 0; out.connect(c.destination); const b = c.createBuffer(1, c.sampleRate, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const n = c.createBufferSource(); n.buffer = b; n.loop = true; rf = c.createBiquadFilter(); rf.type = 'bandpass'; rf.Q.value = 2; rg = c.createGain(); rg.gain.value = 0; const sf = c.createBiquadFilter(); sf.type = 'bandpass'; sf.frequency.value = 2600; sf.Q.value = 7; sg = c.createGain(); sg.gain.value = 0; n.connect(rf).connect(rg).connect(out); n.connect(sf).connect(sg).connect(out); n.start(); mg = c.createGain(); mg.gain.value = 0; mg.connect(out); thread(); vol(); setInterval(play, 120); level(); },
    mute(m) { muted = !!m; level(); try { if (navigator.audioSession) navigator.audioSession.type = muted ? 'ambient' : 'playback'; } catch { } }, hush(h) { hushed = h; level(); },
    roll(v, skid) { if (!c) return; rf.frequency.setTargetAtTime(220 + v * 75, now(), .03); rg.gain.setTargetAtTime(Math.min(.5, v * .035), now(), .04); sg.gain.setTargetAtTime(skid * .5, now(), .03); },
    click(p) { tone(900 + p * 900, 500 + p * 500, .035, .22, 'square'); }, go(p) { tone(160 + p * 120, 520 + p * 500, .22, .3, 'sawtooth'); }, gift() { [784, 988, 1319].forEach((f, i) => tone(f, f * 1.01, .2, .3, 'triangle', i * .07)); }, rattle() { for (let i = 0; i < 9; i++) tone(240 + i * 45, 180 + i * 40, .07, .3, 'triangle', i * .085); }, get state() { return c?.state; }, horn() { for (const t of [0, .16]) { tone(466, 464, .13, .16, 'square', t); tone(587, 585, .13, .16, 'square', t); } }, jump() { tone(320, 880, .25, .3); }, fall() { tone(900, 110, .7, .3); },
    hit(v, k) { const f = { mug: 1500, can: 800, eraser: 260, mouse: 1900, pencil: 620 }[k] || 170, q = Math.min(.5, .08 + v * .035); tone(f, k === 'eraser' ? f * 2.2 : k === 'mouse' ? f * 1.4 : f * .55, k === 'mug' ? .25 : .11, q, k === 'mug' ? 'sine' : 'triangle'); },
    win(d) { const n = d < 0 ? [523, 659, 784, 1047, 1319] : d === 0 ? [523, 659, 784, 1047] : [523, 659, 784]; n.forEach((f, i) => tone(f, f, .26, .28, 'triangle', i * .085)); },
  };
}
