// Builds a long table from a seed: a start, two to four different sections, then the parking spot.
// Fairness rules: every gap is at least 2.6 wide (the car is .76), bouncy things only stand beside the way through,
// and every jump has a bridge as well.
export function rng(seed) { return () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const UP = Math.PI / 2, W = 4.6;
export const KINDS = ['gate', 'mugs', 'spill', 'jump', 'patrol', 'bridge', 'dogleg', 'bumpers', 'pencils'];

export function makeTable(seed) {
  const r = rng(seed), f = (a, b) => a + r() * (b - a), n = 2 + seed % 3, bag = [...KINDS], kinds = [];
  while (kinds.length < n) kinds.push(bag.splice(r() * bag.length | 0, 1)[0]);
  const L = { seed, kinds, surf: [], obs: [], ramps: [], patches: [], movers: [], start: { x: f(-2.6, 2.6), y: 1.5 }, spot: { x: 0, y: 0 } };
  const surf = (x0, x1, y0, y1) => L.surf.push({ x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: x1 - x0, d: y1 - y0 });
  const book = (x0, x1, y, d = .9) => x1 - x0 > .5 && L.obs.push({ k: 'book', x: (x0 + x1) / 2, y, w: x1 - x0, d, a: 0, h: .62 }), pencil = (x, y, w, a) => L.obs.push({ k: 'pencil', x, y, w, d: .22, a, h: .25 });
  const eraser = (x, y, a) => L.obs.push({ k: 'eraser', x, y, w: 1.9, d: .7, a, h: .55 }), round = (x, y, k = r() < .6 ? 'mug' : 'can') => L.obs.push({ k, x, y, r: k === 'mug' ? .62 : .5, h: 1.3 });
  const rims = (y0, y1, p = .8) => { for (const s of [-1, 1]) if (r() < p) L.obs.push({ k: 'rim', x: s * (W - .15), y: (y0 + y1) / 2, w: .22, d: y1 - y0, a: 0, h: .4 }); };
  const patch = (k, x, y, rx, ry, a = 0) => L.patches.push({ k, x, y, rx, ry, a });
  let y = 0, side = r() < .5 ? -1 : 1; const floor = (h, p) => { surf(-W, W, y - .03, y + h + .03); rims(y, y + h, p); };
  const wall = (yy, gap) => { side = -side; const c = side * f(.6, 2.6); book(-W + .3, c - gap / 2, yy); book(c + gap / 2, W - .3, yy); return c; };
  floor(3.4, 1); y = 3.4;
  for (const k of kinds) {
    let h = 8;
    if (k === 'gate') { h = 9.5; floor(h, 1); wall(y + 2.4, f(2.8, 3.6)); wall(y + 7, f(2.8, 3.6)); }
    else if (k === 'mugs') { h = 9.5; floor(h); const at = []; for (let i = 0; i < 90 && at.length < 6; i++) { const x = f(-3.6, 3.6), q = y + f(1.4, h - 1.2); if (at.every(o => Math.hypot(o[0] - x, o[1] - q) > 2.75)) { at.push([x, q]); round(x, q); } } }
    else if (k === 'spill') { floor(h, 1); const s = r() < .5 ? -1 : 1; patch('juice', s * 1.5, y + 4, 2.9, f(1.4, 2.1)); if (r() < .6) patch('butter', -s * 3.1, y + f(3.4, 4.6), .9, 2.4); }
    else if (k === 'jump') { const g = f(2.2, 3), s = r() < .5 ? -1 : 1; h = 8 + g; surf(-W, W, y - .03, y + 4); surf(-W, W, y + 4 + g, y + h + .03); rims(y, y + 4); rims(y + 4 + g, y + h); L.ramps.push({ x: s * f(.8, 2.4), y: y + 3.1, a: UP, l: 1.7, w: 2, h: .75 }); surf(-s * 3.3 - 1.2, -s * 3.3 + 1.2, y + 3.9, y + 4.1 + g); }
    else if (k === 'patrol') { h = 9; floor(h, 1); wall(y + 2.6, f(3, 3.6)); L.movers.push({ x: 0, y: y + 6, a: 0, amp: 3.2, w: f(.9, 1.4) }); }
    else if (k === 'bridge') { h = 9; const c = f(-2.8, 2.8), w = f(2.8, 3.4) / 2; surf(-W, W, y - .03, y + 2); surf(c - w, c + w, y + 1.9, y + 7.1); surf(-W, W, y + 7, y + h + .03); }
    else if (k === 'dogleg') { h = 12; const s = r() < .5 ? -1 : 1, half = (q, a, b) => q < 0 ? surf(-W, -.6, a, b) : surf(.6, W, a, b); half(s, y - .03, y + 4.1); surf(-W, W, y + 4, y + 8); half(-s, y + 7.9, y + h + .03); eraser(s * 3.7, y + 7.2, -s * .75); eraser(-s * 3.7, y + 4.8, -s * .75); }
    else if (k === 'bumpers') { floor(h, 1); const s = r() < .5 ? -1 : 1; eraser(s * 3.3, y + 2, s * .6); eraser(-s * 3.3, y + 4.1, -s * .6); eraser(s * 3.3, y + 6.2, s * .6); }
    else { floor(h); for (let i = 0; i < 3; i++) pencil((i % 2 ? 1 : -1) * f(1.9, 2.7), y + 1.6 + i * 2.4, f(2.4, 3.2), f(-.45, .45)); }
    y += h;
  }
  surf(-W, W, y - .03, y + 6.2); rims(y, y + 5.8, 1); L.spot = { x: f(-2.9, 2.9), y: y + f(3.2, 4.4) }; book(-W + .2, W - .2, y + 5.9, .5);
  if (r() < .45) round(L.spot.x + (L.spot.x > 0 ? -1 : 1) * f(1.7, 2), L.spot.y - f(.6, 1.6));
  L.len = y + 6.2; return L;
}
export const WARMUP = { seed: 0, kind: 'warmup', surf: [{ x: 0, y: 6.5, w: 7.6, d: 13 }], obs: [{ k: 'rim', x: -3.65, y: 6.5, w: .22, d: 13, a: 0, h: .4 }, { k: 'rim', x: 3.65, y: 6.5, w: .22, d: 13, a: 0, h: .4 }, { k: 'book', x: -1.4, y: 6.4, w: 4.2, d: .9, a: 0, h: .62 }], ramps: [], patches: [], movers: [], start: { x: -1.2, y: 1.6 }, spot: { x: -1.6, y: 10.8 }, par: 3 };
