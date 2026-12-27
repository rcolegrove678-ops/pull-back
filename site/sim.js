// Pull-Back physics. Pure numbers, shared by the game and the table checker.
// Table space: x to the right, y away from the player, z up.
export const R = .38, DT = 1 / 120, VMAX = 16.5, DRIFT = .75, G = 19;
const ROLL = 5.2, DRAG = .16;

export const onTable = (L, x, y) => L.surf.some(s => Math.abs(x - s.x) < s.w / 2 && Math.abs(y - s.y) < s.d / 2);
export const moverAt = (m, t) => ({ x: m.x + Math.cos(m.a) * m.amp * Math.sin(t * m.w), y: m.y + Math.sin(m.a) * m.amp * Math.sin(t * m.w) });
export const newCar = (x, y, h = Math.PI / 2) => ({ x, y, z: 0, vx: 0, vy: 0, vz: 0, h, air: false, ramp: null, fall: false, drift: DRIFT, state: 'rest', skid: 0, ev: [] });
export function launch(c, ang, pow) {
  const v = 2.2 + pow * (VMAX - 2.2); c.vx = Math.cos(ang) * v; c.vy = Math.sin(ang) * v; c.h = ang; c.state = 'roll'; c.drift = DRIFT; c.still = 0;
}
function bounce(c, nx, ny, depth, e, kind) {
  c.x += nx * depth; c.y += ny * depth;
  const vn = c.vx * nx + c.vy * ny; if (vn >= 0) return;
  c.vx -= (1 + e) * vn * nx; c.vy -= (1 + e) * vn * ny;
  if (vn < -.8) c.ev.push(['hit', -vn, kind]);
}
function boxHit(c, b, e, kind) {
  const cs = Math.cos(b.a || 0), sn = Math.sin(b.a || 0), dx = c.x - b.x, dy = c.y - b.y, lx = dx * cs + dy * sn, ly = -dx * sn + dy * cs, hw = b.w / 2, hd = b.d / 2;
  const qx = Math.max(-hw, Math.min(hw, lx)), qy = Math.max(-hd, Math.min(hd, ly)); let nx = lx - qx, ny = ly - qy, d = Math.hypot(nx, ny), pen;
  if (d >= R) return;
  if (d > 1e-6) { nx /= d; ny /= d; pen = R - d; }
  else { const px = hw - Math.abs(lx), py = hd - Math.abs(ly); if (px < py) { nx = Math.sign(lx) || 1; ny = 0; pen = px + R; } else { nx = 0; ny = Math.sign(ly) || 1; pen = py + R; } }
  bounce(c, nx * cs - ny * sn, nx * sn + ny * cs, pen, e, kind);
}
const REST = { book: .5, pencil: .55, eraser: 1.05, rim: .55, mug: .55, can: .7, mouse: .8 };

// steer: null, or the angle the finger is asking for
export function step(L, c, t, steer) {
  if (c.state !== 'roll') return;
  c.x += c.vx * DT; c.y += c.vy * DT; c.skid = 0;
  let v = Math.hypot(c.vx, c.vy);
  if (c.fall) { c.vz -= G * DT; c.z += c.vz * DT; if (c.z < -7) c.state = 'fell'; return; }
  if (c.air) { c.vz -= G * DT; c.z += c.vz * DT; if (c.z <= 0) { if (onTable(L, c.x, c.y)) { c.air = false; c.z = 0; c.vz = 0; c.vx *= .86; c.vy *= .86; c.ev.push(['land', v]); } else { c.fall = true; c.ev.push(['fall']); return; } } }
  // ramps
  if (!c.air) {
    let on = null;
    for (const r of L.ramps) {
      const cs = Math.cos(r.a), sn = Math.sin(r.a), dx = c.x - r.x, dy = c.y - r.y, u = dx * cs + dy * sn, w = -dx * sn + dy * cs, vu = c.vx * cs + c.vy * sn;
      if (Math.abs(u) < r.l / 2 + (c.ramp === r ? .02 : 0) && Math.abs(w) < r.w / 2) {
        if (c.ramp === r || (u < -r.l / 2 + .4 && vu > 0)) { on = r; c.z = (u / r.l + .5) * r.h; c.vx -= cs * 7 * DT; c.vy -= sn * 7 * DT; }
      } else if (c.ramp === r && u >= r.l / 2 && vu > 1.5) { c.air = true; c.vz = Math.min(6.2, vu * .44); c.z = r.h; c.ev.push(['jump', v]); }
      if (!on && !c.air && c.ramp !== r && !(u < 0 && vu > 0 && Math.abs(w) < r.w / 2 - .05)) boxHit(c, { x: r.x, y: r.y, w: r.l, d: r.w, a: r.a }, .4, 'rim');
    }
    c.ramp = on; if (!on && !c.air) c.z = 0;
  }
  for (const o of L.obs) { if (c.z > o.h) continue;
    if (o.r) { const dx = c.x - o.x, dy = c.y - o.y, d = Math.hypot(dx, dy) || 1e-6; if (d < R + o.r) bounce(c, dx / d, dy / d, R + o.r - d, REST[o.k], o.k); } else boxHit(c, o, REST[o.k], o.k); }
  for (const m of L.movers) if (c.z < .8) { const p = moverAt(m, t), dx = c.x - p.x, dy = c.y - p.y, d = Math.hypot(dx, dy) || 1e-6; if (d < R + .5) bounce(c, dx / d, dy / d, R + .5 - d, REST.mouse, 'mouse'); }
  v = Math.hypot(c.vx, c.vy);
  if (c.air) return;
  if (!c.ramp && !onTable(L, c.x, c.y)) { c.fall = true; c.vz = 0; c.ev.push(['fall']); return; }
  // rolling, spills and the parking spot
  let f = ROLL + DRAG * v * v * .12; c.patch = null;
  for (const p of L.patches) { const cs = Math.cos(p.a), sn = Math.sin(p.a), dx = c.x - p.x, dy = c.y - p.y; if (((dx * cs + dy * sn) / p.rx) ** 2 + ((-dx * sn + dy * cs) / p.ry) ** 2 < 1) { c.patch = p.k; f = p.k === 'juice' ? 19 : .9; } }
  const ds = Math.hypot(c.x - L.spot.x, c.y - L.spot.y); if (ds < .8 && v < 7) f = 24;
  if (steer != null && c.drift > 0 && v > 1.2 && c.patch !== 'butter') {
    const a = Math.atan2(c.vy, c.vx); let d = steer - a; d = Math.atan2(Math.sin(d), Math.cos(d)); const k = Math.max(-1, Math.min(1, d * 4)) * 3.9 * DT;
    const na = a + k; c.vx = Math.cos(na) * v; c.vy = Math.sin(na) * v; c.drift -= DT; f += 1.5; c.skid = Math.sign(d) * Math.min(1, Math.abs(d) * 2);
  }
  const nv = Math.max(0, v - f * DT); if (v > 0) { c.vx *= nv / v; c.vy *= nv / v; }
  if (nv > .4) { let d = Math.atan2(c.vy, c.vx) + c.skid * .45 - c.h; d = Math.atan2(Math.sin(d), Math.cos(d)); c.h += d * Math.min(1, DT * 16); }
  if (nv < .12 && !c.ramp) { if (++c.still > 4) { c.vx = c.vy = 0; c.state = ds < .8 ? 'parked' : 'rest'; } } else c.still = 0;
}
export function shoot(L, x, y, ang, pow, t = 0) {
  const c = newCar(x, y); launch(c, ang, pow); let n = 0; while (c.state === 'roll' && n++ < 1400) { step(L, c, t + n * DT, null); c.ev.length = 0; }
  return c;
}
// Fewest straight launches that park the car, and the plan that does it.
export function solve(L, max = 4) {
  let layer = [{ x: L.start.x, y: L.start.y, plan: [] }]; const seen = new Set();
  for (let n = 1; n <= max; n++) {
    const next = []; let hits = 0, tries = 0, plan = null;
    for (const s of layer) for (let a = 0; a < 44; a++) for (const p of [.18, .32, .48, .65, .82, 1]) {
      const ang = a / 44 * Math.PI * 2 + .02, c = shoot(L, s.x, s.y, ang, p); tries++;
      if (c.state === 'parked') { hits++; plan ||= [...s.plan, [ang, p]]; } else if (c.state === 'rest') { const k = Math.round(c.x / .9) + ',' + Math.round(c.y / .9); if (!seen.has(k)) { seen.add(k); next.push({ x: c.x, y: c.y, plan: [...s.plan, [ang, p]] }); } }
    }
    if (plan) return { n, frac: hits / tries, plan };
    layer = next;
  }
  return null;
}
