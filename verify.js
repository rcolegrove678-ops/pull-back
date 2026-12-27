// node verify.js <core> <cores> n0.json n1.json ... : second exam. Fresh wobbles, eight more rounds, and never more than ten launches
import fs from 'fs'; import { makeTable } from './site/tables.js'; import { distances, round } from './bot.js';
const [k, n] = process.argv.slice(2, 4).map(Number), all = process.argv.slice(4).flatMap(f => JSON.parse(fs.readFileSync(f)).out).filter(q => q[1] >= 3 && q[1] <= 7 && q[3] <= 7), out = []; let failed = 0;
all.forEach((q, i) => { if (i % n !== k) return; const L = makeTable(q[0]), far = distances(L); for (let j = 0; j < 8; j++) if (round(L, far, 10) > 10) { failed++; return; } out.push(q); });
console.log(JSON.stringify({ failed, out }));
