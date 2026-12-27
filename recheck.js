// node recheck.js <core> <cores> <days>: play the coming days again with fresh wobbles
import { makeTable } from './site/tables.js'; import { DAYS } from './site/days.js'; import { distances, round } from './bot.js';
const [k, n, d] = process.argv.slice(2).map(Number), t = DAYS.slice(0, d).flatMap((q, i) => q.filter((_, j) => j % 2 === 0).map((s, j) => [i + 1, j + 1, s, q[j * 2 + 1]])).filter((_, i) => i % n === k); let plays = 0, over = 0;
for (const [day, j, s, par] of t) { const L = makeTable(s), far = distances(L); for (let i = 0; i < 3; i++) { const q = round(L, far, 12); plays++; if (q > 12) console.log('NOT FINISHED day', day, 'table', j); if (q > par) over++; } }
console.log('tables', t.length, 'plays', plays, 'over par', over);
