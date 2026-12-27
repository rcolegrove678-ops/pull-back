import * as THREE from 'three';
import { DT, DRIFT, newCar, launch, step, moverAt, solve } from './sim.js';
import { makeTable, WARMUP } from './tables.js';
import { DAYS } from './days.js';
import { THEMES, buildTable, toyCar } from './look.js';
import { makeSound } from './sound.js';

const $ = id => document.getElementById(id), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), CAP = 9, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const load = () => { try { return JSON.parse(localStorage.getItem('pullback') || '{}'); } catch { return {}; } };
const save = { days: {}, warm: 0, mute: 0, ...load() }, store = () => { try { localStorage.setItem('pullback', JSON.stringify(save)); } catch { } };

// ---------- which day ----------
const EPOCH = Date.UTC(2026, 11, 27);
const dayNo = () => { const d = new Date(); return Math.max(1, Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - EPOCH) / 864e5) + 1); };
const dayTables = n => { const q = DAYS[(n - 1) % DAYS.length]; return [0, 1, 2].map(i => ({ ...makeTable(q[i * 2]), par: q[i * 2 + 1] })); };
let today = dayNo();
const record = n => save.days[n];
const finished = r => r?.s?.length === 3;
function streak() { let n = finished(record(today)) ? today : today - 1, k = 0; while (finished(record(n))) { k++; n--; } return k; }

// ---------- scene ----------
const renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true }); renderer.shadowMap.enabled = true; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 1, 200), sun = new THREE.DirectionalLight('#fff4e0', 2.5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = .03; sun.shadow.bias = -.0008;
Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 13, bottom: -13, near: 1, far: 60 }); sun.position.set(-9, 22, -3); sun.target.position.set(0, 0, -8); scene.add(sun, sun.target, new THREE.HemisphereLight('#fff', '#b9a6a0', 1.7));
let model = toyCar('#e23b2e'); scene.add(model);
const arrow = new THREE.InstancedMesh(new THREE.CircleGeometry(.13, 16).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fff' }), 14); arrow.frustumCulled = false; scene.add(arrow);
const band = new THREE.Mesh(new THREE.PlaneGeometry(1, .16).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: .55 })); scene.add(band);
const pool = (geo, n, m) => { const o = new THREE.InstancedMesh(geo, m, n); o.frustumCulled = false; o.i = 0; const z = new THREE.Matrix4().makeScale(0, 0, 0); o.clear = () => { for (let i = 0; i < n; i++) o.setMatrixAt(i, z); o.instanceMatrix.needsUpdate = true; }; for (let i = 0; i < n; i++) o.setColorAt(i, new THREE.Color('#333')); o.clear(); scene.add(o); return o; };
const marks = pool(new THREE.PlaneGeometry(.22, .1).rotateX(-Math.PI / 2), 700, new THREE.MeshBasicMaterial({ transparent: true, opacity: .5, depthWrite: false }));
const bits = pool(new THREE.BoxGeometry(.18, .03, .12), 160, new THREE.MeshLambertMaterial()), puffs = pool(new THREE.SphereGeometry(.16, 8, 6), 60, new THREE.MeshLambertMaterial({ transparent: true, opacity: .75 }));
const parts = [], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(), E = new THREE.Euler(), C = new THREE.Color();
function spray(p, n, x, y, z, speed, up, cols, life) { for (let k = 0; k < n; k++) { const a = Math.random() * 7, v = speed * (.3 + Math.random()); parts.push({ p, i: p.i = (p.i + 1) % p.count, x, y, z, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: up * (.5 + Math.random()), r: Math.random() * 6, t: 0, life: life * (.7 + Math.random() * .6) }); p.setColorAt(p.i, C.set(cols[k % cols.length])); } p.instanceColor.needsUpdate = true; }

// ---------- state ----------
let mode = 'menu', run = null, L = null, T = THEMES[0], built = null, car = null, from = null, count = 0, falls = 0, clock = 0, acc = 0, aim = null, finger = null, shake = 0, squash = 0, wait = 0, demo = 0, bestZoom = null;
const sound = makeSound();
function show(table, theme) {
  if (built) { scene.remove(built.g); built.dispose(); }
  L = table; T = THEMES[theme]; built = buildTable(L, T); scene.add(built.g); scene.background = new THREE.Color(T.bg); document.documentElement.style.setProperty('--bg', T.bg);
  model.userData.paint.color.set(T.car); marks.clear(); bits.clear(); puffs.clear(); parts.length = 0; car = newCar(L.start.x, L.start.y); from = { ...L.start }; count = 0; falls = 0; clock = 0; aim = finger = null; fit();
}
function fit() {
  const W = $('app').clientWidth, H = $('app').clientHeight; if (!W || !L) return;
  renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix();
  const pad = getComputedStyle($('probe')), st = parseFloat(pad.paddingTop) || 0, sb = parseFloat(pad.paddingBottom) || 0;
  const x = Math.max(...L.surf.map(s => Math.abs(s.x) + s.w / 2)), y0 = Math.min(...L.surf.map(s => s.y - s.d / 2)), y1 = Math.max(...L.surf.map(s => s.y + s.d / 2)), open = !$('sheet').hidden && W < 700, top = 1 - 2 * (st + (open ? 24 : 96)) / H, bot = -1 + 2 * (open ? Math.min($('sheet').offsetHeight, H * .7) + 14 : 92 + sb) / H, side = 1 - 20 / W;
  const tilt = 1.02, dir = new THREE.Vector3(0, Math.sin(tilt), Math.cos(tilt)); let cy = (y0 + y1) / 2, lo = 8, hi = 160;
  const look = d => { camera.position.set(0, 0, -cy).addScaledVector(dir, d); camera.lookAt(0, 0, -cy); camera.updateMatrixWorld(); const a = V.set(x, 0, -y0).project(camera), A = [a.x, a.y], b = V.set(x, .8, -y1).project(camera); return [Math.max(A[0], b.x), A[1], b.y]; };
  for (let k = 0; k < 14; k++) { lo = 8; hi = 160; for (let i = 0; i < 22; i++) { const d = (lo + hi) / 2, q = look(d); (q[0] > side || q[2] - q[1] > top - bot) ? lo = d : hi = d; } const q = look(hi); cy += ((q[1] + q[2]) / 2 - (top + bot) / 2) * hi * .28; }
  look(hi); camera.userData.home = camera.position.clone();
}
function begin(kind) {
  sound.start(); $('sheet').hidden = true; $('hud').hidden = false; mode = 'aim';
  if (kind === 'warm') run = { kind, tables: [WARMUP], i: 0, s: [] };
  else if (kind === 'daily') { today = dayNo(); const r = save.days[today] ||= { s: [], f: 0 }; run = { kind, day: today, tables: dayTables(today), i: r.s.length, s: [...r.s] }; }
  else if (kind === 'replay') run = { kind, day: today, tables: dayTables(today), i: 0, s: [] };
  else { let d; do d = 1 + Math.random() * DAYS.length | 0; while (d === (today - 1) % DAYS.length + 1); run = { kind, day: d, tables: dayTables(d), i: 0, s: [] }; }
  table();
}
function table() {
  show(run.tables[run.i], run.kind === 'warm' ? 0 : run.i); mode = 'aim';
  const r = run.kind === 'daily' && save.days[run.day]; if (r?.now) { count = r.now.n; falls = r.now.f || 0; car.x = r.now.x; car.y = r.now.y; from = { x: car.x, y: car.y }; }
  hint(run.kind === 'warm' ? 'Drag back anywhere, then let go' : ''); hud();
  banner(run.kind === 'warm' ? 'Warm-up' : `Table ${run.i + 1}`, `${run.kind === 'warm' ? 'This one doesn’t count' : T.name}, par ${L.par}`);
}
const hint = t => { $('hint').textContent = t; $('hint').hidden = !t; };
let bt; function banner(a, b = '') { $('b1').textContent = a; $('b2').textContent = b; const e = $('banner'); e.dataset.on = 1; clearTimeout(bt); bt = setTimeout(() => delete e.dataset.on, 1500); }
function hud() {
  $('where').textContent = run.kind === 'warm' ? 'Warm-up' : `Table ${run.i + 1} of 3`; $('par').textContent = `Par ${L.par}`; $('count').textContent = count;
  $('tag').textContent = { daily: `Daily #${run.day}`, replay: 'Replay, just for fun', random: 'Practice', warm: 'Not scored' }[run.kind]; $('retry').hidden = run.kind === 'daily';
}
function keep() { if (run.kind === 'daily') { const r = save.days[run.day]; r.now = { n: count, f: falls, x: from.x, y: from.y }; store(); } }
function fire(ang, pow) {
  launch(car, ang, pow); count++; mode = 'roll'; acc = 0; demo = 0; sound.go(pow); keep(); hud(); hint(run.kind === 'warm' && count === 2 ? 'Now hold a finger where you want to drift' : '');
  spray(puffs, 6, car.x - Math.cos(ang) * .6, car.y - Math.sin(ang) * .6, .1, 1.4, 1, ['#fff'], .5);
}
function rested() {
  from = { x: car.x, y: car.y }; keep(); mode = 'aim'; hud();
  if (count >= CAP) return complete(false);
  if (run.kind === 'warm') hint(count === 1 ? 'While it rolls, hold a finger to drift that way' : 'Park inside the dashed square');
}
const NAMES = d => d <= -2 ? 'Unreal!' : d === -1 ? 'Under par!' : d === 0 ? 'Parked!' : d === 1 ? 'Just over' : 'Got there';
function complete(ok) {
  mode = 'won'; wait = ok ? 1.7 : 1.5; hint('');
  if (ok) { spray(bits, 90, L.spot.x, L.spot.y, .5, 3.4, 8, ['#ff4f6b', '#ffd23f', '#35c9a5', '#4aa8ff', '#fff'], 1.6); sound.win(count - L.par); banner(NAMES(count - L.par), `${count} ${count === 1 ? 'launch' : 'launches'}, par ${L.par}`); } else banner('Out of launches', `Scored as ${CAP}`);
  if (run.kind === 'warm') return; run.s.push(count);
  if (run.kind === 'daily') { const r = save.days[run.day]; r.s = [...run.s]; r.p = run.tables.map(t => t.par); r.f = (r.f || 0) + falls; delete r.now; store(); }
}
function next() {
  if (run.kind === 'warm') { save.warm = 1; store(); return finished(record(today)) ? menu() : begin('daily'); }
  if (++run.i < 3) table(); else results();
}

// ---------- sheets ----------
const dots = (s, p) => s.map((n, i) => n < p[i] ? '🟢' : n === p[i] ? '🟡' : '🔴'), sum = a => a.reduce((x, y) => x + y, 0);
const shareText = (n, r) => `Pull-Back #${n} 🚗 ${sum(r.s)} (par ${sum(r.p)})\n${dots(r.s, r.p).map((d, i) => `${d}${r.s[i]}`).join('  ')}${streak() > 1 ? `\n🔥 ${streak()} days` : ''}`;
function sheet(title, text, buttons, extra = '') {
  mode = 'menu'; $('hud').hidden = true; hint(''); $('sheet').hidden = false; $('title').textContent = title; $('text').textContent = text; $('score').hidden = !extra; $('buttons').replaceChildren(...buttons.map(([t, f, c]) => { const b = document.createElement('button'); b.textContent = t; b.className = c || ''; b.onclick = () => f(b); return b; })); fit();
}
function scoreRows(s, p) { $('score').replaceChildren(...s.map((n, i) => { const d = document.createElement('div'), b = document.createElement('b'), q = document.createElement('span'); d.className = n < p[i] ? 'under' : n === p[i] ? 'even' : 'over'; b.textContent = n; q.textContent = `par ${p[i]}`; d.append(b, q); return d; })); }
function untilNext() { const n = new Date(), m = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1), s = (m - n) / 6e4 | 0; return `${s / 60 | 0}\u00a0h ${s % 60}\u00a0min`; }
const SHARE = navigator.share && matchMedia('(display-mode: standalone)').matches ? 'Share result' : 'Copy result';
async function share(b, n, r) { const t = shareText(n, r); if (navigator.share && matchMedia('(display-mode: standalone)').matches) { try { await navigator.share({ text: t }); return; } catch { } } try { await navigator.clipboard.writeText(t); b.textContent = 'Copied'; } catch { $('text').textContent = t; b.textContent = 'Select the text above to copy'; } setTimeout(() => { b.textContent = SHARE; }, 1800); }
function results() {
  if (run.kind !== 'daily') { const p = run.tables.map(t => t.par), a = sum(run.s), d = a - sum(p); scoreRows(run.s, p); return sheet(`${a} launches`, `${d === 0 ? 'Right on par' : `${Math.abs(d)} ${d < 0 ? 'under' : 'over'} par`}. This run was just for fun.`, [['Another practice set', () => begin('random'), 'go'], ['Back to today', menu]], 1); }
  menu();
}
function menu() {
  today = dayNo(); const r = record(today);
  if (finished(r)) {
    const d = sum(r.s) - sum(r.p), k = streak(); scoreRows(r.s, r.p);
    sheet(`${sum(r.s)} launches`, `${d === 0 ? 'Right on par' : `${Math.abs(d)} ${d < 0 ? 'under' : 'over'} par`} on #${today}${k > 1 ? `, ${k} days in a row` : ''}. New tables in ${untilNext()}.`, [[SHARE, b => share(b, today, r), 'go'], ['Replay today', () => begin('replay')], ['Practice tables', () => begin('random')]], 1);
  } else {
    const k = streak(); sheet('Pull-Back', `Pull back the toy car, let go, park it. Three new tables every day.${k ? ` You’re on a ${k}-day streak.` : ''}`, [[r ? `Carry on with #${today}` : `Play today’s tables`, () => begin(save.warm || r ? 'daily' : 'warm'), 'go'], ...(save.warm ? [['Practice tables', () => begin('random')]] : [])]);
  }
}

// ---------- input ----------
const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), ndc = new THREE.Vector2(), hitP = new THREE.Vector3();
function ground(e) { const b = $('view').getBoundingClientRect(); ndc.set((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2); ray.setFromCamera(ndc, camera); return ray.ray.intersectPlane(plane, hitP) ? { x: hitP.x, y: -hitP.z } : null; }
const view = $('view');
view.addEventListener('pointerdown', e => { if (mode === 'won') { wait = Math.min(wait, .15); return; } const p = ground(e); if (!p) return; view.setPointerCapture(e.pointerId); if (mode === 'aim') { aim = { x0: p.x, y0: p.y, pow: 0, ang: car.h, click: 0 }; sound.start(); } else if (mode === 'roll') finger = p; });
view.addEventListener('pointermove', e => { const p = ground(e); if (!p) return; if (finger) finger = p; if (aim && !aim.key) { const dx = aim.x0 - p.x, dy = aim.y0 - p.y, d = Math.hypot(dx, dy); aim.pow = clamp((d - .35) / 4.4, 0, 1); if (d > .25) aim.ang = Math.atan2(dy, dx); const k = Math.floor(aim.pow * 14); if (k !== aim.click) { aim.click = k; sound.click(aim.pow); } } });
const up = ok => { finger = null; if (aim && !aim.key) { const a = aim; aim = null; if (ok && mode === 'aim' && a.pow > .04) fire(a.ang, a.pow); } };
view.addEventListener('pointerup', () => up(true)); view.addEventListener('pointercancel', () => up(false)); view.addEventListener('contextmenu', e => e.preventDefault());
const held = {};
addEventListener('keydown', e => { if (!/^Arrow| $/.test(e.key) || !$('sheet').hidden) return; if (document.activeElement?.tagName === 'BUTTON') document.activeElement.blur(); e.preventDefault(); held[e.key] = 1; if (e.key === ' ' && !e.repeat && mode === 'aim' && aim?.key) { const a = aim; aim = null; fire(a.ang, Math.max(.05, a.pow)); } });
addEventListener('keyup', e => { delete held[e.key]; }); addEventListener('blur', () => { for (const k in held) delete held[k]; up(false); });
$('retry').onclick = () => { if (run && mode !== 'menu' && mode !== 'won') { table(); } }; $('home').onclick = () => { up(false); menu(); };
const mute = m => { save.mute = m ? 1 : 0; store(); sound.mute(m); $('mute').textContent = m ? 'Sound off' : 'Sound on'; }; $('mute').onclick = () => mute(!save.mute);

// ---------- loop ----------
function events() {
  for (const [k, v, what] of car.ev) {
    if (k === 'hit') { shake = Math.max(shake, Math.min(.5, v * .035)); squash = Math.min(1, v * .1); sound.hit(v, what); if (v > 3) spray(puffs, 4, car.x, car.y, .2, 1.8, 1.4, ['#fff'], .4); }
    else if (k === 'jump') sound.jump(); else if (k === 'land') { squash = 1; shake = .16; sound.hit(4, 'book'); spray(puffs, 8, car.x, car.y, .08, 2.2, .8, ['#fff'], .5); } else if (k === 'fall') { sound.fall(); banner('Off the table!', 'One extra launch'); }
  } car.ev.length = 0;
}
let markT = 0;
function tick(dt) {
  clock += dt;
  if (mode === 'roll') {
    acc += dt; while (acc >= DT && car.state === 'roll') { acc -= DT; let s = null; if (finger) s = Math.atan2(finger.y - car.y, finger.x - car.x); else { const kx = (held.ArrowRight || 0) - (held.ArrowLeft || 0), ky = (held.ArrowUp || 0) - (held.ArrowDown || 0); if (kx || ky) s = Math.atan2(ky, kx); }
      step(L, car, clock - acc, s);
      if (car.patch === 'juice' || car.patch === 'butter') car.wet = [car.patch, .9]; else if (car.wet && (car.wet[1] -= DT) <= 0) car.wet = null;
      if (!car.air && !car.fall && (Math.abs(car.skid) > .1 || car.wet) && ++markT % 4 === 0) { for (const sd of [-.26, .26]) { const i = marks.i = (marks.i + 1) % marks.count; M.compose(V.set(car.x - Math.sin(car.h) * sd - Math.cos(car.h) * .3, .016, -(car.y + Math.cos(car.h) * sd - Math.sin(car.h) * .3)), Q.setFromAxisAngle(S.set(0, 1, 0), Math.atan2(car.vy, car.vx)), S.set(1, 1, 1)); marks.setMatrixAt(i, M); marks.setColorAt(i, C.set(car.wet ? car.wet[0] === 'juice' ? '#f0602a' : '#fff3a8' : '#2a2320')); } marks.instanceMatrix.needsUpdate = marks.instanceColor.needsUpdate = true; } }
    events(); const v = Math.hypot(car.vx, car.vy); sound.roll(car.air || car.fall ? 0 : v, Math.abs(car.skid));
    if (Math.abs(car.skid) > .3 && Math.random() < .3) spray(puffs, 1, car.x - Math.cos(car.h) * .5, car.y - Math.sin(car.h) * .5, .08, .5, .6, ['#fff'], .4);
    if (car.state === 'parked') complete(true); else if (car.state === 'rest') rested(); else if (car.state === 'fell') { count++; falls++; const h = car.h; car = newCar(from.x, from.y, h); squash = 1; count >= CAP ? (hud(), complete(false)) : rested(); }
  } else sound.roll(0, 0);
  if (mode === 'aim') { if (held.ArrowLeft || held.ArrowRight || held.ArrowUp || held.ArrowDown) { aim ||= { key: 1, ang: car.h, pow: .5 }; if (aim.key) { aim.ang += ((held.ArrowLeft || 0) - (held.ArrowRight || 0)) * dt * 1.7; aim.pow = clamp(aim.pow + ((held.ArrowUp || 0) - (held.ArrowDown || 0)) * dt * .7, .05, 1); } } demo += dt; }
  if (mode === 'won' && (wait -= dt) <= 0) next();
}
function draw(dt) {
  const u = model.userData, v = Math.hypot(car.vx, car.vy), pull = aim ? aim.pow : 0, showDemo = mode === 'aim' && !aim && run?.kind === 'warm' && count === 0 && demo > .8, dp = showDemo ? clamp(((demo - .8) % 2.4) / 1.5, 0, 1) * .6 : 0, dang = Math.PI / 2 - .55, P = aim ? pull : dp, A = aim ? aim.ang : showDemo ? dang : car.h;
  if (mode === 'aim' && P) car.h = A;
  model.position.set(car.x - Math.cos(car.h) * P * .55, car.z, -(car.y - Math.sin(car.h) * P * .55)); model.rotation.set(0, car.h, 0);
  if (car.fall) model.rotation.z = -Math.min(2.4, -car.vz * .16); else if (car.ramp) model.rotation.z = .4; else if (car.air) model.rotation.z = clamp(car.vz * .06, -.3, .4);
  squash = Math.max(0, squash - dt * 5); u.body.scale.set(1 + squash * .08, 1 - squash * .22, 1 + squash * .1); u.body.rotation.x = car.skid * .16; if (mode === 'aim' && P > .85 && !calm) model.position.x += Math.sin(clock * 90) * .012;
  u.wheels.forEach(w => { w.children.forEach(q => q.rotation.z -= v * dt * 5 - (P ? dt * P * 3 : 0)); }); u.key.rotation.x += mode === 'roll' ? v * dt * 1.6 : 0; if (P) u.key.rotation.x = -P * 9;
  arrow.count = P > .03 ? Math.round(3 + P * 11) : 0; for (let i = 0; i < arrow.count; i++) { const d = .95 + i * .5; M.compose(V.set(car.x + Math.cos(A) * d, .04, -(car.y + Math.sin(A) * d)), Q.identity(), S.setScalar(1.15 - i * .05)); arrow.setMatrixAt(i, M); } arrow.instanceMatrix.needsUpdate = true; arrow.material.color.set(P > .85 ? '#ff3b4e' : T.line);
  band.visible = P > .03; band.scale.set(Math.max(.01, P * 2.2), 1, 1); band.position.set(car.x - Math.cos(A) * (.9 + P * 1.4), .03, -(car.y - Math.sin(A) * (.9 + P * 1.4))); band.rotation.y = A; band.material.color.copy(arrow.material.color);
  L.movers.forEach((m, i) => { const p = moverAt(m, clock), o = built.movers[i]; o.position.set(p.x, 0, -p.y); o.rotation.y = m.a + (Math.cos(clock * m.w) > 0 ? 0 : Math.PI); });
  const s = 1 + ((clock * .8) % 1) * .35; built.ring.scale.set(s, 1, s); built.ring.material.opacity = mode === 'won' ? 0 : 1 - ((clock * .8) % 1);
  for (let i = parts.length - 1; i >= 0; i--) { const q = parts[i]; q.t += dt; q.vz -= (q.p === bits ? 14 : 1.5) * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z = Math.max(.03, q.z + q.vz * dt); const k = q.t > q.life ? 0 : q.p === bits ? Math.min(1, (q.life - q.t) * 3) : 1 - q.t / q.life; M.compose(V.set(q.x, q.z, -q.y), Q.setFromEuler(E.set(q.r + q.t * 7, q.r, q.t * 5)), S.setScalar(k)); q.p.setMatrixAt(q.i, M); q.p.instanceMatrix.needsUpdate = true; if (!k) parts.splice(i, 1); }
  shake = Math.max(0, shake - dt * 1.8); const h = camera.userData.home; if (h) camera.position.set(h.x + (calm ? 0 : (Math.random() - .5) * shake), h.y + (calm ? 0 : (Math.random() - .5) * shake), h.z);
  const m = mode === 'roll' ? car.drift / DRIFT : 1; $('drift').style.transform = `scaleX(${clamp(m, 0, 1).toFixed(3)})`; $('meter').dataset.on = mode === 'roll' ? 1 : 0;
  renderer.render(scene, camera);
}
let last = 0; function frame(t) { requestAnimationFrame(frame); const dt = Math.min((t - last) / 1000 || 0, .05); last = t; if (document.hidden) return; tick(dt); draw(dt); }
function boot() {
  for (const k of Object.keys(save.days)) if (+k > today) delete save.days[k];
  const ts = dayTables(today), i = Math.min(2, record(today)?.s.length || 0); show(ts[i], i); mute(save.mute); menu(); new ResizeObserver(fit).observe($('app')); $('load')?.remove(); requestAnimationFrame(frame);
}
document.fonts?.load('150px "Lilita One"').catch(() => { }).finally(boot);
document.addEventListener('visibilitychange', () => { sound.hush(document.hidden); if (!document.hidden && !$('sheet').hidden && dayNo() !== today) menu(); });
window.__pb = { begin, fire, tick, draw, menu, fit, solve, save, show, dayTables, get L() { return L; }, get car() { return car; }, get mode() { return mode; }, get count() { return count; }, get run() { return run; }, set aim(a) { aim = a; }, set finger(f) { finger = f; }, get clock() { return clock; }, shareText };
