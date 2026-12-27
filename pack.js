// node pack.js f0.json f1.json ... : group checked tables into days of easy, medium, hard
import fs from 'fs';
const all = process.argv.slice(2).flatMap(f => JSON.parse(fs.readFileSync(f)).out).sort((a, b) => a[1] - b[1] || b[2] - a[2]);
const n = Math.floor(all.length / 3), T = [0, 1, 2].map(i => all.slice(i * n, (i + 1) * n)), days = [];
let x = 9; const rnd = () => (x = x * 48271 % 2147483647) / 2147483647; for (const t of T) for (let i = t.length - 1; i > 0; i--) { const j = rnd() * (i + 1) | 0; [t[i], t[j]] = [t[j], t[i]]; }
for (let d = 0; d < n; d++) { const day = [], used = new Set(); for (const t of T) { let i = t.findIndex(q => !used.has(q[3])); if (i < 0) i = 0; const [q] = t.splice(i, 1); used.add(q[3]); day.push(q[0], q[1] + 1); } days.push(day); }
fs.writeFileSync('site/days.js', '// Per day: seed, par, for three tables. Every one was beaten by the solver in find.js.\nexport const DAYS = [\n' + days.map(d => JSON.stringify(d)).join(',\n') + '\n];\n');
console.log(n, 'days; pars', days.slice(0, 5).map(d => d[1] + d[3] + d[5]));
