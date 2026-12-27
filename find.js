// node find.js <core> <cores> <seconds> [first seed]: the shaky player goes round each table ten times; keep those it always finishes
import { makeTable, rng } from './site/tables.js'; import { distances, round } from './bot.js';
const [k, n, sec, s0 = 1] = process.argv.slice(2).map(Number), end = Date.now() + sec * 1000, out = [], bad = {}; let tried = 0;
for (let s = s0 + k; Date.now() < end; s += n) {
  const L = makeTable(s), far = distances(L), r = rng(s * 7 + 1), a = []; tried++; let ok = far(L.start.x, L.start.y) < 90;
  for (let i = 0; ok && i < 10; i++) { const q = round(L, far, 10, r); a.push(q); if (q > 10) ok = false; }
  const m = a.reduce((x, y) => x + y, 0) / a.length, par = Math.round(m) + 1; if (ok && Math.max(...a) > par + 3) ok = false;
  if (ok) out.push([s, par, +m.toFixed(1), Math.max(...a), L.kinds.join('+')]); else for (const q of L.kinds) bad[q] = (bad[q] || 0) + 1;
}
console.log(JSON.stringify({ tried, bad, out }));
