// A player with a shaky thumb who never drifts. If this one always gets round, people can too.
import { onTable, newCar, launch, step, DT } from './site/sim.js';
const gauss = r => Math.sqrt(-2 * Math.log(r() + 1e-9)) * Math.cos(6.2832 * r());
export const WOBBLE = [.055, .05];            // aim about 3 degrees out, pull about 5% out, one standard deviation
function hits(L, x, y, pad) { return L.obs.some(o => { if (o.r) return Math.hypot(x - o.x, y - o.y) < o.r + pad; const c = Math.cos(o.a), s = Math.sin(o.a), dx = x - o.x, dy = y - o.y; return Math.hypot(Math.max(0, Math.abs(dx * c + dy * s) - o.w / 2), Math.max(0, Math.abs(-dx * s + dy * c) - o.d / 2)) < pad; }); }
export function distances(L) {                 // way to go to the spot over the table, never across a gap
  const G = .4, nx = 25, ny = Math.ceil(L.surf.reduce((m, s) => Math.max(m, s.y + s.d / 2), 0) / G) + 1, D = new Float64Array(nx * ny).fill(Infinity), X = i => (i - 12) * G, free = new Uint8Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) free[j * nx + i] = [[-.3, 0], [.3, 0], [0, -.3], [0, .3]].every(([a, b]) => onTable(L, X(i) + a, j * G + b)) && !hits(L, X(i), j * G, .42) ? 1 : 0;
  const q = [[0, Math.round(L.spot.y / G) * nx + Math.round(L.spot.x / G) + 12]]; D[q[0][1]] = 0;
  for (let h = 0; h < q.length; h++) { const [d, k] = q[h]; if (d > D[k]) continue; const i = k % nx, j = k / nx | 0; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const I = i + a, J = j + b; if (I < 0 || J < 0 || I >= nx || J >= ny || !free[J * nx + I]) continue; const e = d + G * Math.hypot(a, b); if (e < D[J * nx + I] - 1e-6) { D[J * nx + I] = e; q.push([e, J * nx + I]); } } }
  return (x, y) => { let m = 99; const i = Math.round(x / G) + 12, j = Math.round(y / G); for (let a = -2; a < 3; a++) for (let b = -2; b < 3; b++) { const I = i + a, J = j + b; if (I >= 0 && J >= 0 && I < nx && J < ny) m = Math.min(m, D[J * nx + I] + G * Math.hypot(a, b)); } return m; };
}
function shoot(L, x, y, a, p, t) { const c = newCar(x, y); launch(c, a, Math.max(.04, Math.min(1, p))); let n = 0; while (c.state === 'roll' && n++ < 1200) { step(L, c, t + n * DT, null); c.ev.length = 0; } c.n = n; return c; }
export function choose(L, far, x, y, t, r = Math.random) {
  const here = far(x, y), worth = c => c.state === 'parked' ? -1.2 : c.state === 'rest' ? far(c.x, c.y) / 9 : here / 9 + 1.3, all = [], off = r();
  for (let i = 0; i < 40; i++) for (const p of [.12, .25, .4, .55, .72, .95]) { const a = (i + off) / 40 * 6.2832; all.push([worth(shoot(L, x, y, a, p, t)), a, p]); }
  all.sort((a, b) => a[0] - b[0]); let best = null;
  for (const [, a, p] of all.slice(0, 12)) { let s = 0; for (let i = 0; i < 6; i++) s += worth(shoot(L, x, y, a + gauss(r) * WOBBLE[0], p + gauss(r) * WOBBLE[1], t + r() * 2)); if (!best || s < best[0]) best = [s, a, p]; }
  return [best[1] + gauss(r) * WOBBLE[0], Math.max(.05, Math.min(1, best[2] + gauss(r) * WOBBLE[1]))];
}
export function round(L, far, cap, r = Math.random) {   // launches needed, falls included
  let { x, y } = L.start, n = 0, t = r() * 9;
  while (n < cap) { const c = shoot(L, x, y, ...choose(L, far, x, y, t, r), t); n++; t += c.n * DT + 1 + r() * 2; if (c.state === 'parked') return n; if (c.state === 'rest') { x = c.x; y = c.y; } else n++; }
  return cap + 1;
}
