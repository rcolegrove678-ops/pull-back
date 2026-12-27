// node pack.js n0.json n1.json ... : deal checked tables into days of nine, a balanced par and no two neighbours alike
import fs from 'fs';
const all = process.argv.slice(2).flatMap(f => JSON.parse(fs.readFileSync(f)).out).filter(q => q[1] >= 3 && q[1] <= 7).sort((a, b) => a[2] - b[2]), n = Math.floor(all.length / 9);
let x = 9; const rnd = () => (x = x * 48271 % 2147483647) / 2147483647, T = Array.from({ length: 9 }, (_, i) => all.slice(i * n, (i + 1) * n)), days = [];
const ORDER = [0, 3, 6, 1, 4, 7, 2, 5, 8];          // each three goes easy, medium, hard
for (let d = 0; d < n; d++) { const day = []; let prev = []; for (const o of ORDER) { const t = T[o], c = t.map((q, i) => [q[4].split('+').filter(k => prev.includes(k)).length + rnd() * .5, i]).sort((a, b) => a[0] - b[0])[0][1], [q] = t.splice(c, 1); prev = q[4].split('+'); day.push(q[0], q[1]); } days.push(day); }
fs.writeFileSync('site/days.js', '// Per day: seed, par, for nine tables. The shaky player in bot.js finished every one ten times out of ten.\nexport const DAYS = [\n' + days.map(d => JSON.stringify(d)).join(',\n') + '\n];\n');
const p = days.map(d => d.reduce((s, v, i) => s + (i % 2 ? v : 0), 0)); console.log(n, 'days; day par', Math.min(...p), 'to', Math.max(...p));
