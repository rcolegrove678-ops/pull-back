// node find.js <core> <cores> <seconds>: search seeds, keep the good tables
import { makeTable } from './site/tables.js'; import { solve } from './site/sim.js';
const [k, n, sec] = process.argv.slice(2).map(Number), end = Date.now() + sec * 1000, out = []; let tried = 0;
for (let s = k + 1; Date.now() < end; s += n) { const L = makeTable(s), q = solve(L, 3); tried++; if (q && !(q.n === 1 && q.frac > .045)) out.push([s, q.n, +q.frac.toFixed(4), L.kind]); }
console.log(JSON.stringify({ tried, out }));
