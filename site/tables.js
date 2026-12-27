// Builds a table from a seed. Each layout is a small design with room to vary.
export function rng(seed) { return () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const UP = Math.PI / 2;
export const KINDS = ['slalom', 'jump', 'corner', 'forest', 'spill', 'patrol', 'snake', 'island'];

export function makeTable(seed) {
  const r = rng(seed), f = (a, b) => a + r() * (b - a), kind = KINDS[r() * KINDS.length | 0];
  const L = { seed, kind, surf: [], obs: [], ramps: [], patches: [], movers: [], start: { x: 0, y: 1.6 }, spot: { x: 0, y: 14 } };
  const surf = (x0, x1, y0, y1) => L.surf.push({ x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: x1 - x0, d: y1 - y0 });
  const book = (x, y, w, d = .9, a = 0) => L.obs.push({ k: 'book', x, y, w, d, a, h: .62 }), pencil = (x, y, w, a) => L.obs.push({ k: 'pencil', x, y, w, d: .22, a, h: .25 });
  const eraser = (x, y, a) => L.obs.push({ k: 'eraser', x, y, w: 1.9, d: .7, a, h: .55 }), round = (x, y, k = r() < .6 ? 'mug' : 'can') => L.obs.push({ k, x, y, r: k === 'mug' ? .62 : .5, h: 1.3 });
  const rim = (x, y0, y1) => L.obs.push({ k: 'rim', x, y: (y0 + y1) / 2, w: .22, d: y1 - y0, a: 0, h: .4 });
  const ramp = (x, y, a = UP) => L.ramps.push({ x, y, a, l: 1.7, w: 1.7, h: .75 }), juice = (x, y, rx, ry, a = 0) => L.patches.push({ k: 'juice', x, y, rx, ry, a }), butter = (x, y, rx, ry, a = 0) => L.patches.push({ k: 'butter', x, y, rx, ry, a });
  const clear = (x, y, d) => Math.hypot(x - L.start.x, y - L.start.y) > d && Math.hypot(x - L.spot.x, y - L.spot.y) > d && L.obs.every(o => o.k === 'rim' || Math.hypot(x - o.x, y - o.y) > (o.r || Math.min(1.6, o.w / 2)) + d);

  if (kind === 'slalom') {
    surf(-4.6, 4.6, 0, 16); rim(-4.45, 0, 16); rim(4.45, 0, 16);
    const n = r() < .5 ? 2 : 3; for (let i = 0; i < n; i++) { const w = f(5.2, 6.5), s = i % 2 ? 1 : -1; book(s * (4.3 - w / 2), n === 2 ? 5.4 + i * 4.6 + f(-.5, .5) : 4.4 + i * 3.4, w); }
    L.start.x = f(-3, -1); L.spot.x = n === 2 ? f(-2.8, 0) : f(0, 2.8); if (r() < .5) eraser(f(2.6, 3.2), f(7, 8.4), f(.5, 1.1));
  } else if (kind === 'jump') {
    const g = f(2.4, 3.8), x = f(-2.4, 2.4); surf(-4.6, 4.6, 0, 6.6); surf(-4.6, 4.6, 6.6 + g, 16); ramp(x, 5.7);
    if (r() < .5) { const b = x > 0 ? -3.7 : 3.7; surf(b - .55, b + .55, 6.4, 6.8 + g); }
    L.start.x = f(-3, 3); L.spot.x = f(-3, 3); L.spot.y = f(12.8, 14.4); book(0, 15.7, 8.8, .5);
    if (r() < .7) round(f(-3, 3), 6.6 + g + 1.7); if (r() < .4) book(f(-2, 2), 3.7, f(2, 3.2));
  } else if (kind === 'corner') {
    surf(-4.8, -.4, 0, 16); surf(-.4, 4.8, 10.8, 16); L.start.x = f(-3.6, -1.6); L.spot.x = f(2.6, 3.7); L.spot.y = f(12, 14.6);
    eraser(-3.9, 14.9, .8); rim(-4.65, 0, 13.6); if (r() < .7) round(-1.2 + f(-.5, .5), f(10.6, 12)); if (r() < .6) book(f(-4, -3.2), f(5, 7), 1.8); else juice(-2.6, f(5, 8), 1.6, 1);
    if (r() < .5) pencil(f(.8, 1.4), f(12.4, 14), 2, f(1, 2));
  } else if (kind === 'forest') {
    surf(-4.6, 4.6, 0, 16); L.start.x = f(-3, 3); L.spot.x = f(-3, 3); const n = 7 + (r() * 3 | 0);
    for (let i = 0, k = 0; i < 90 && k < n; i++) { const x = f(-3.7, 3.7), y = f(3.6, 14.6); if (clear(x, y, 1.45)) { round(x, y); k++; } }
    if (r() < .5) rim(-4.45, 0, 16); if (r() < .5) rim(4.45, 0, 16);
  } else if (kind === 'spill') {
    surf(-4.6, 4.6, 0, 16); rim(-4.45, 3, 16); rim(4.45, 3, 16); const s = f(-1.2, 1.2); juice(s, f(6.6, 8.4), f(2.6, 3.3), f(1.5, 2.2), f(-.3, .3)); butter(s > 0 ? -3.2 : 3.2, f(8, 10), .95, 2.6);
    L.start.x = f(-2.5, 2.5); L.spot.x = f(-2.8, 2.8); book(L.spot.x + f(-.6, .6), 11.9, f(2.2, 3.4), .8, f(-.25, .25)); if (r() < .6) round(f(-2.5, 2.5), 4.2);
  } else if (kind === 'patrol') {
    surf(-4.6, 4.6, 0, 16); rim(-4.45, 0, 16); rim(4.45, 0, 16); const c = f(-1.6, 1.6), w = f(1.2, 1.6); book((-4.3 + c - w) / 2, 8, c - w + 4.3); book((4.3 + c + w) / 2, 8, 4.3 - c - w);
    L.movers.push({ x: 0, y: f(9.6, 10.4), a: 0, amp: 3.2, w: f(1.1, 1.7) }); L.start.x = f(-3, 3); L.spot.x = c > 0 ? f(-3, -1) : f(1, 3); round(c + f(-.4, .4), 12.6); if (r() < .5) pencil(f(-2, 2), 4.6, 2.6, f(-.6, .6));
  } else if (kind === 'snake') {
    surf(-4.8, -1.2, 0, 9.4); surf(-1.2, 1.2, 6.2, 9.4); surf(1.2, 4.8, 6.2, 16); L.start.x = -3; L.spot = { x: f(2, 3.9), y: f(13.4, 14.6) }; rim(-4.65, 0, 7.6); rim(4.65, 8, 16); eraser(-4, 8.7, .75); if (r() < .6) eraser(4, 7, .75);
    if (r() < .5) juice(3, f(10.4, 11.6), 1.3, .8); else round(f(2.2, 3.8), f(10.6, 11.6)); if (r() < .5) round(f(-3.8, -2.2), f(4, 5));
  } else {
    const s = r() < .5 ? -1 : 1; surf(-4.6, 4.6, 0, 8.6); L.spot = { x: s * f(1.6, 2.4), y: 13.9 }; surf(L.spot.x - 2.2, L.spot.x + 2.2, 11.4, 16); book(L.spot.x, 15.7, 4, .5);
    const x = f(-2.4, 2.4), y = 7.2; ramp(x, y, Math.atan2(L.spot.y - 1 - y, L.spot.x - x)); L.start.x = f(-3, 3); if (r() < .6) juice(f(-2.5, 2.5), 4.2, 1.5, .8); if (r() < .6) round(-x + f(-.5, .5), f(4, 5.5));
  }
  if (r() < .5) { // mirror
    for (const o of [...L.surf, ...L.obs, ...L.ramps, ...L.patches, ...L.movers, L.start, L.spot]) o.x = -o.x;
    for (const o of [...L.obs, ...L.patches]) if (o.a) o.a = -o.a; for (const o of L.ramps) o.a = Math.PI - o.a;
  }
  return L;
}
export const WARMUP = { seed: 0, kind: 'warmup', surf: [{ x: 0, y: 6.5, w: 7.6, d: 13 }], obs: [{ k: 'rim', x: -3.65, y: 6.5, w: .22, d: 13, a: 0, h: .4 }, { k: 'rim', x: 3.65, y: 6.5, w: .22, d: 13, a: 0, h: .4 }, { k: 'book', x: -1.4, y: 6.4, w: 4.2, d: .9, a: 0, h: .62 }], ramps: [], patches: [], movers: [], start: { x: -1.2, y: 1.6 }, spot: { x: -1.6, y: 10.8 }, par: 3 };
