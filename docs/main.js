import * as THREE from 'three';
import { DT, DRIFT, newCar, launch, step, moverAt } from './sim.js';
import { makeTable, WARMUP } from './tables.js';
import { DAYS } from './days.js';
import { THEMES, buildTable, toyCar, giftBox, mouseToy, drop } from './look.js';
import { ITEMS, SLOTS, byId, pickItem } from './items.js';
import { makeSound } from './sound.js';
import { makeAccount, say } from './account.js';
import { WINTER, paintValley, makeGlobe, makeSnow } from './scene.js';
import { CLOUD, CONTACT } from './config.js';

const $ = id => document.getElementById(id), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), CAP = 12, HOLES = 9, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const load = () => { try { return JSON.parse(localStorage.getItem('pullback') || '{}'); } catch { return {}; } };
const save = { days: {}, warm: 0, mute: 0, music: 1, gifts: 1, own: [], wear: {}, ...load() }, store = () => { try { localStorage.setItem('pullback', JSON.stringify(save)); } catch { } cloud?.touch(); };
let cloud = null;

// ---------- which day ----------
const EPOCH = Date.UTC(2026, 11, 27);
const dayNo = () => { const d = new Date(); return Math.max(1, Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - EPOCH) / 864e5) + 1); };
const dayTables = n => { const q = DAYS[(n - 1) % DAYS.length]; return Array.from({ length: HOLES }, (_, i) => i).map(i => ({ ...makeTable(q[i * 2]), par: q[i * 2 + 1] })); };
let today = dayNo();
const record = n => save.days[n];
const fresh = n => { const r = save.days[n]; if (!r) return save.days[n] = { s: [], f: 0, t: HOLES }; if (!r.t) save.days[n] = { s: [], f: 0, t: HOLES, had: finished(r) ? 1 : 0 }; return save.days[n]; };
const finished = r => !!r?.s && r.s.length === (r.t || 3), played = r => finished(r) || !!r?.had;   // days from before nine tables had three
function streak() { let n = played(record(today)) ? today : today - 1, k = 0; while (played(record(n))) { k++; n--; } return k; }

// ---------- scene ----------
const renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true }); renderer.shadowMap.enabled = true; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 1, 200), sun = new THREE.DirectionalLight('#fff4e0', 2.5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = .03; sun.shadow.bias = -.0008;
Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 17, bottom: -17, near: 1, far: 60 }); sun.position.set(-9, 22, -3); sun.target.position.set(0, 0, -8); scene.add(sun, sun.target, new THREE.HemisphereLight('#fff', '#b9a6a0', 1.7));
let model = toyCar('#e23b2e'); scene.add(model);
const arrow = new THREE.InstancedMesh(new THREE.CircleGeometry(.13, 16).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fff' }), 14); arrow.frustumCulled = false; scene.add(arrow);
const band = new THREE.Mesh(new THREE.PlaneGeometry(1, .16).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: .55 })); scene.add(band);
const reach = new THREE.Mesh(new THREE.RingGeometry(.5, .68, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ff2e88', depthTest: false, transparent: true })); reach.renderOrder = 5; reach.visible = false; scene.add(reach);
const pool = (geo, n, m) => { const o = new THREE.InstancedMesh(geo, m, n); o.frustumCulled = false; o.i = 0; const z = new THREE.Matrix4().makeScale(0, 0, 0); o.clear = () => { for (let i = 0; i < n; i++) o.setMatrixAt(i, z); o.instanceMatrix.needsUpdate = true; }; for (let i = 0; i < n; i++) o.setColorAt(i, new THREE.Color('#333')); o.clear(); scene.add(o); return o; };
const marks = pool(new THREE.PlaneGeometry(.22, .1).rotateX(-Math.PI / 2), 700, new THREE.MeshBasicMaterial({ transparent: true, opacity: .5, depthWrite: false }));
const bits = pool(new THREE.BoxGeometry(.18, .03, .12), 160, new THREE.MeshLambertMaterial()), puffs = pool(new THREE.SphereGeometry(.16, 8, 6), 60, new THREE.MeshLambertMaterial({ transparent: true, opacity: .75 }));
const parts = [], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(), E = new THREE.Euler(), C = new THREE.Color();
function spray(p, n, x, y, z, speed, up, cols, life) { for (let k = 0; k < n; k++) { const a = Math.random() * 7, v = speed * (.3 + Math.random()); parts.push({ p, i: p.i = (p.i + 1) % p.count, x, y, z, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: up * (.5 + Math.random()), r: Math.random() * 6, t: 0, life: life * (.7 + Math.random() * .6) }); p.setColorAt(p.i, C.set(cols[k % cols.length])); } p.instanceColor.needsUpdate = true; }

// ---------- showroom: the menu, the garage and gifts ----------
const room = new THREE.Scene(), rcam = new THREE.PerspectiveCamera(28, 1, .1, 120), stand = new THREE.Group(), globe = makeGlobe(), sceneCv = document.createElement('canvas'), sceneTx = new THREE.CanvasTexture(sceneCv); sceneTx.colorSpace = THREE.SRGBColorSpace; sceneTx.generateMipmaps = false; sceneTx.minFilter = THREE.LinearFilter; room.background = sceneTx;
{ const sh = new THREE.Mesh(new THREE.PlaneGeometry(30, 30).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ color: WINTER ? '#24478f' : '#2c5a2c', opacity: .34 })), l = new THREE.DirectionalLight(WINTER ? '#fff1de' : '#fff4e0', 2.7); sh.receiveShadow = true;
  l.position.set(4, 7, 3.4); l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.normalBias = .02; Object.assign(l.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4 }); room.add(sh, l, new THREE.HemisphereLight('#fff', WINTER ? '#a9bfe6' : '#d9b9a0', 1.9), globe.G, stand); stand.position.y = globe.floor; }
const runner = mouseToy(), snow = makeSnow($('snow'), calm); runner.scale.setScalar(.5); room.add(runner);
const show3d = { hop: 0, run: 0, spin: .6, vel: 0, drag: null, car: null, box: null, open: 0, pop: 0 };
const inRoom = () => mode === 'home' || mode === 'garage' || mode === 'gift';
function roomCar(wear = save.wear) { if (show3d.car) drop(show3d.car); stand.add(show3d.car = toyCar('#e23b2e', wear)); show3d.pop = 1; }
function aimRoom(top, bottom) {
  const W = $('app').clientWidth, H = $('app').clientHeight, free = Math.max(120, bottom - top), tall = globe.top + .8, ppu = Math.min(W / 3.3, free / tall, 230), d = H / (ppu * 2 * Math.tan(rcam.fov * Math.PI / 360));
  show3d.roomy = free > 210; rcam.aspect = W / H; const my = globe.top / 2; rcam.position.set(0, my + d * .24, d * .97); rcam.lookAt(0, my, 0); rcam.setViewOffset(W, H, 0, H / 2 - (top + bottom) / 2, W, H);
  const hy = Math.round((top + bottom) / 2 + ppu * .3), key = [W, H, hy].join(); if (key !== show3d.key) { show3d.key = key; paintValley(sceneCv, W, H, hy, Math.min(2, devicePixelRatio || 1)); sceneTx.dispose(); sceneTx.needsUpdate = true; }
  snow.ledges(mode === 'home' ? [$('card'), $('play')] : mode === 'garage' ? [$('garfoot')] : [...$('gbuttons').children]);
}
function layRoom() { const y = id => $(id).getBoundingClientRect(); if (mode === 'home') aimRoom(y('fronthead').bottom, y('frontfoot').top); else if (mode === 'garage') aimRoom(y('garhead').bottom, y('garfoot').top); else if (mode === 'gift') aimRoom(y('gifthead').bottom, y('giftfoot').top); }
function drawRoom(dt) {
  const s = show3d; if (!s.drag) { s.vel += ((mode === 'gift' && s.box ? 0 : .5) - s.vel) * Math.min(1, dt * 2); } s.spin += s.vel * dt; stand.rotation.y = s.spin; s.pop = Math.max(0, s.pop - dt * 3.2); const k = 1 + Math.sin(s.pop * 9) * s.pop * .16;
  globe.move(calm ? 0 : dt, s.vel); s.run += dt * (s.hop > 0 ? 2.6 : .9); runner.visible = mode === 'home' && show3d.roomy; runner.position.set(Math.cos(s.run) * 1.8, Math.abs(Math.sin(s.run * 9)) * .05, -Math.sin(s.run) * 1.8); runner.rotation.y = s.run + Math.PI / 2;
  s.hop = Math.max(0, s.hop - dt * 1.5); if (s.car) { const q = 1 - s.hop; s.car.position.y = s.hop ? Math.sin(q * Math.PI) * .75 : 0; s.car.rotation.x = s.hop ? q * Math.PI * 2 : 0; }
  if (s.car) { s.car.visible = !s.box; s.car.scale.set(k, 2 - k, k); const u = s.car.userData; u.key.rotation.x += dt * 2; if (u.prop) u.prop.rotation.y += dt * 9; }
  if (s.box) { const b = s.box, t = s.open; if (t > 0) { s.open += dt; const q = Math.min(1, t / .75); b.rotation.z = Math.sin(t * 42) * .13 * q; b.scale.setScalar(1.7 * (1 + q * .14)); b.userData.lid.position.y = .46 + Math.abs(Math.sin(t * 21)) * .09 * q; if (t > .8) reveal(); } else { b.rotation.z = Math.max(0, Math.sin(U += dt * 5) - .6) * .16 * Math.sin(U * 6); } }
  flyParts(dt); snow.draw(dt, 34, true); renderer.render(room, rcam);
}
let U = 0;
function honk() { if (show3d.hop || !show3d.car) return; show3d.hop = 1; show3d.vel = 3.5; globe.stir(2.2); snow.knock(0, 1); sound.horn(); spray(puffs, 10, 0, 0, globe.floor + .1, 1.8, 1.2, byId[save.wear.trail]?.v || ['#fff'], .6); }
// a striped sweep between the menu and the table
function wipe(f) { if (calm) return f(); const w = $('wipe'); if (w.dataset.on) return; w.dataset.on = 1; setTimeout(f, 300); setTimeout(() => delete w.dataset.on, 680); }

// ---------- state ----------
const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), ndc = new THREE.Vector2(), hitP = new THREE.Vector3();
let mode = 'home', gift = null, run = null, L = null, T = THEMES[0], built = null, car = null, from = null, count = 0, falls = 0, clock = 0, acc = 0, aim = null, finger = null, shake = 0, squash = 0, wait = 0, demo = 0, bestZoom = null;
const sound = makeSound();
function show(table, theme) {
  if (built) { scene.remove(built.g); built.dispose(); }
  L = table; T = THEMES[theme]; built = buildTable(L, T); scene.add(built.g); scene.background = new THREE.Color(T.bg); document.documentElement.style.setProperty('--bg', T.bg);
  drop(model); scene.add(model = toyCar(T.car, save.wear)); scene.add(bits, puffs); if (gift) { drop(gift.o); gift = null; } marks.clear(); bits.clear(); puffs.clear(); parts.length = 0; car = newCar(L.start.x, L.start.y); from = { ...L.start }; count = 0; falls = 0; clock = 0; aim = finger = null; fit();
}
// The camera shows one stretch of the table and slides along it with the car.
const cam = { y: 0, near: 0, far: 0, lo: 0, hi: 0, tour: 0, peek: 0 }, TILT = 1.02;
function aimCam(y, d = cam.d) { camera.position.set(0, Math.sin(TILT) * d, Math.cos(TILT) * d - y); camera.lookAt(0, 0, -y); camera.updateMatrixWorld(); }
const groundAt = v => { ndc.set(0, v); ray.setFromCamera(ndc, camera); return ray.ray.intersectPlane(plane, hitP) ? -hitP.z : 60; };
const camGoal = () => clamp((cam.tour > 0 || cam.peek > 0 ? L.spot.y - (cam.far - cam.near) * .4 : car.y - (cam.far - cam.near) * .25) - cam.near, cam.lo, cam.hi);
function fit() {
  const W = $('app').clientWidth, H = $('app').clientHeight; if (!W || !L) return;
  renderer.setSize(W, H, false); if (inRoom()) layRoom(); camera.aspect = W / H; camera.updateProjectionMatrix();
  const pad = getComputedStyle($('probe')), st = parseFloat(pad.paddingTop) || 0, sb = parseFloat(pad.paddingBottom) || 0;
  const x = Math.max(...L.surf.map(s => Math.abs(s.x) + s.w / 2)), y0 = Math.min(...L.surf.map(s => s.y - s.d / 2)), y1 = Math.max(...L.surf.map(s => s.y + s.d / 2)), open = !$('sheet').hidden && W < 700, top = 1 - 2 * (st + (open ? 24 : 84)) / H, bot = -1 + 2 * (open ? Math.min($('sheet').offsetHeight, H * .7) + 14 : 92 + sb) / H, side = 1 - 12 / W;
  let lo = 8, hi = 120; for (let i = 0; i < 24; i++) { const d = (lo + hi) / 2; aimCam(0, d); const n = groundAt(bot), f = groundAt(top); (V.set(x, 0, -n).project(camera).x > side || (!open && f - n < 17)) ? lo = d : hi = d; }
  cam.d = hi; aimCam(0); cam.near = groundAt(bot); cam.far = groundAt(top); cam.lo = y0 - .5 - cam.near; cam.hi = y1 + 1 - cam.far; if (cam.lo > cam.hi) cam.lo = cam.hi = (cam.lo + cam.hi) / 2; cam.y = camGoal(); aimCam(cam.y);
}
function moveCam(dt) {
  if (cam.tour > 0) cam.tour -= dt; if (cam.peek > 0) cam.peek -= dt;
  cam.y += (camGoal() - cam.y) * (1 - Math.exp(-dt * (mode === 'roll' ? 6 : 3.6))); const sh = calm ? 0 : shake; aimCam(cam.y); camera.position.x += (Math.random() - .5) * sh; camera.position.y += (Math.random() - .5) * sh; camera.updateMatrixWorld();
  const k = Math.round(cam.y + (cam.near + cam.far) / 2); if (k !== cam.sun) { cam.sun = k; sun.position.set(-9, 22, 5 - k); sun.target.position.set(0, 0, -k); }
  const off = L.spot.y - (cam.y + cam.far); $('far').hidden = !(off > -.6 && (mode === 'aim' || mode === 'roll')); if (off > -.6) $('far').textContent = `▲ P is ${Math.round(L.spot.y - car.y)} away`;
}
function begin(kind) {
  sound.start(); for (const id of ['front', 'garage', 'gift', 'sheet']) $(id).hidden = true; $('hud').hidden = false; mode = 'aim';
  if (kind === 'warm') run = { kind, tables: [WARMUP], i: 0, s: [] };
  else if (kind === 'daily') { today = dayNo(); const r = fresh(today); run = { kind, day: today, tables: dayTables(today), i: r.s.length, s: [...r.s] }; }
  else if (kind === 'replay') run = { kind, day: today, tables: dayTables(today), i: 0, s: [] };
  else { let d; do d = 1 + Math.random() * DAYS.length | 0; while (d === (today - 1) % DAYS.length + 1); run = { kind, day: d, tables: dayTables(d), i: 0, s: [] }; }
  table();
}
function table() {
  show(run.tables[run.i], run.kind === 'warm' ? 0 : run.i / 3 | 0); mode = 'aim';
  const r = run.kind === 'daily' && save.days[run.day]; if (r?.now) { count = r.now.n; falls = r.now.f || 0; car.x = r.now.x; car.y = r.now.y; from = { x: car.x, y: car.y }; }
  cam.peek = 0; cam.tour = run.kind === 'warm' || r?.now ? 0 : 1.25; cam.y = camGoal();
  dropGift(r); hint(run.kind === 'warm' ? 'Drag back anywhere, then let go' : ''); hud();
  banner(run.kind === 'warm' ? 'Warm-up' : `Table ${run.i + 1}`, `${run.kind === 'warm' ? 'This one doesn’t count' : T.name}, par ${L.par}`);
}
// A gift parachutes onto some tables. It never blocks the car, so scores stay comparable.
const today0 = () => (save.extra?.d === today ? save.extra : save.extra = { d: today, n: 0 });
function dropGift(r) {
  if (run.kind === 'warm' || run.kind === 'replay' || save.own.length + save.gifts >= ITEMS.length) return;
  if (r) { if (!r.drops) { r.drops = Array.from({ length: HOLES }, () => Math.random() < .2 ? 1 : 0); store(); } if (!r.drops[run.i]) return; } else if (today0().n >= 2 || Math.random() > .12) return;
  for (let k = 0; k < 80; k++) {
    const s = L.surf[Math.random() * L.surf.length | 0], x = s.x + (Math.random() - .5) * (s.w - 2), y = s.y + (Math.random() - .5) * (s.d - 2), far = (o, d) => Math.hypot(o.x - x, o.y - y) > d;
    if (s.w < 3 || !far(car, 3) || !far(L.spot, 1.9) || !L.ramps.every(o => far(o, 1.7)) || !L.movers.every(o => Math.abs(o.y - y) > 1.2) || !L.obs.every(o => { if (o.r) return far(o, o.r + .8); const c = Math.cos(o.a), n = Math.sin(o.a), dx = x - o.x, dy = y - o.y; return Math.abs(dx * c + dy * n) > o.w / 2 + .75 || Math.abs(-dx * n + dy * c) > o.d / 2 + .75; })) continue;
    gift = { x, y, t: -.7, o: giftBox(true) }; gift.o.position.set(x, 20, -y); scene.add(gift.o); return;
  }
}
function takeGift() {
  save.gifts++; if (run.kind === 'daily') save.days[run.day].drops[run.i] = 0; else today0().n++; store(); spray(bits, 40, gift.x, gift.y, .4, 3, 6, ['#ffd21f', '#9466d6', '#fff'], 1.1); sound.gift(); drop(gift.o); gift = null; banner('Gift!', 'Open it in the garage');
}
const hint = t => { $('hint').textContent = t; $('hint').hidden = !t; };
let bt; function banner(a, b = '') { $('b1').textContent = a; $('b2').textContent = b; const e = $('banner'); e.dataset.on = 1; clearTimeout(bt); bt = setTimeout(() => delete e.dataset.on, 1500); }
function hud() {
  $('where').textContent = run.kind === 'warm' ? 'Warm-up' : `Table ${run.i + 1} of ${HOLES}`; $('par').textContent = `Par ${L.par}`; if ($('count').textContent !== String(count)) { $('count').textContent = count; if (count && !calm) $('count').animate([{ transform: 'scale(1.7) rotate(-8deg)' }, { transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.3,1.8,.5,1)' }); }
  const pd = sum(run.s) - sum(run.tables.slice(0, run.s.length).map(t => t.par)); $('tag').textContent = (run.s.length && run.kind !== 'warm' ? `Round ${pd ? (pd > 0 ? '+' : '−') + Math.abs(pd) : 'level'} · ` : '') + { daily: `Daily #${run.day}`, replay: 'Replay', random: 'Practice', warm: 'Not scored' }[run.kind]; $('retry').hidden = run.kind === 'daily';
}
function keep() { if (run.kind === 'daily') { const r = save.days[run.day]; r.now = { n: count, f: falls, x: from.x, y: from.y }; store(); } }
function fire(ang, pow) {
  cam.tour = cam.peek = 0; launch(car, ang, pow); count++; mode = 'roll'; acc = 0; demo = 0; sound.go(pow); keep(); hud(); hint(run.kind === 'warm' && count === 2 ? 'Now hold a finger where you want to drift' : '');
  spray(puffs, 6, car.x - Math.cos(ang) * .6, car.y - Math.sin(ang) * .6, .1, 1.4, 1, dust(), .5);
}
function rested() {
  from = { x: car.x, y: car.y }; keep(); mode = 'aim'; hud();
  if (count >= CAP) return complete(false);
  if (run.kind === 'warm') hint(count === 1 ? 'While it rolls, hold a finger anywhere. The car curves toward it' : 'Park inside the dashed square');
}
const NAMES = d => d <= -2 ? 'Unreal!' : d === -1 ? 'Under par!' : d === 0 ? 'Parked!' : d === 1 ? 'Just over' : 'Got there';
function complete(ok) {
  mode = 'won'; wait = ok ? 1.7 : 1.5; hint('');
  if (ok) { spray(bits, 90, L.spot.x, L.spot.y, .5, 3.4, 8, ['#ff4f6b', '#ffd23f', '#35c9a5', '#4aa8ff', '#fff'], 1.6); sound.win(count - L.par); banner(NAMES(count - L.par), `${count} ${count === 1 ? 'launch' : 'launches'}, par ${L.par}`); } else banner('Out of launches', `Scored as ${CAP}`);
  if (run.kind === 'warm') return; run.s.push(count);
  if (run.kind === 'daily') { const r = save.days[run.day]; r.s = [...run.s]; r.p = run.tables.map(t => t.par); r.f = (r.f || 0) + falls; delete r.now; if (finished(r) && !r.paid) { r.paid = 1; if (save.own.length + save.gifts < ITEMS.length) { save.gifts++; run.bonus = 1; } } store(); }
}
function next() {
  if (run.kind === 'warm') { save.warm = 1; store(); return finished(record(today)) ? home() : begin('daily'); }
  if (++run.i < HOLES) table(); else results();
}

// ---------- sheets ----------
const dots = (s, p) => s.map((n, i) => n < p[i] ? '🟢' : n === p[i] ? '🟡' : '🔴'), sum = a => a.reduce((x, y) => x + y, 0);
const shareText = (n, r) => `Par Car #${n} 🚗 ${sum(r.s)} (par ${sum(r.p)})\n${dots(r.s, r.p).map((d, i) => d).join('')}${streak() > 1 ? `\n🔥 ${streak()} days` : ''}${location.hostname.endsWith('.github.io') && location.pathname === '/' ? `\n${location.origin}` : ''}`;
function sheet(title, text, buttons, extra = '') {
  mode = 'menu'; for (const id of ['front', 'garage', 'gift', 'hud']) $(id).hidden = true; hint(''); $('sheet').hidden = false; $('title').textContent = title; $('text').textContent = text; $('score').hidden = !extra; $('buttons').replaceChildren(...buttons.map(([t, f, c]) => { const b = document.createElement('button'); b.textContent = t; b.className = c || ''; b.onclick = () => f(b); return b; })); fit();
}
const parsOf = n => DAYS[(n - 1) % DAYS.length].filter((_, i) => i % 2), tag = (t, x, c = '') => { const e = document.createElement(t); e.textContent = x; e.className = c; return e; };
// A golf scorecard: circles for under par, squares for over, as golfers mark them.
function scoreRows(s, p, el = $('score'), next = -1) {
  const col = (c, ...r) => { const d = document.createElement('div'); d.className = c; d.append(...r); return d; };
  el.replaceChildren(col('key', tag('small', 'Table'), tag('b', 'You'), tag('span', 'Par')), ...p.map((q, i) => col(i === next ? 'next' : '', tag('small', i + 1), tag('b', s[i] ?? '', s[i] === undefined ? '' : s[i] < q ? 'under' : s[i] === q ? 'even' : 'over'), tag('span', q))));
  el.setAttribute('role', 'img'); el.setAttribute('aria-label', s.length ? 'Scorecard. ' + s.map((n, i) => `Table ${i + 1}: ${n}, par ${p[i]}`).join('. ') : `Scorecard, par ${sum(p)}, not started`);
}
function untilNext() { const n = new Date(), m = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1), s = (m - n) / 6e4 | 0; return `${s / 60 | 0}\u00a0h ${s % 60}\u00a0min`; }
const SHARE = navigator.share && matchMedia('(display-mode: standalone)').matches ? 'Share result' : 'Copy result';
async function share(b, n, r) { const t = shareText(n, r); if (navigator.share && matchMedia('(display-mode: standalone)').matches) { try { await navigator.share({ text: t }); return; } catch { } } try { await navigator.clipboard.writeText(t); b.textContent = 'Copied'; } catch { $('text').textContent = t; b.textContent = 'Select the text above to copy'; } setTimeout(() => { b.textContent = SHARE; }, 1800); }
function results() {
  if (run.kind !== 'daily') { const p = run.tables.map(t => t.par), a = sum(run.s), d = a - sum(p); scoreRows(run.s, p); return sheet(`${a} launches`, `${d === 0 ? 'Right on par' : `${Math.abs(d)} ${d < 0 ? 'under' : 'over'} par`}. This run was just for fun.`, [['Another practice set', () => begin('random'), 'go'], ...(save.gifts ? [['Open a gift', openGift]] : []), ['Main menu', home]], 1); }
  menu();
}
function menu() {          // the result card over the last table
  today = dayNo(); const r = record(today); if (!finished(r)) return home(); const d = sum(r.s) - sum(r.p), k = streak(); scoreRows(r.s, r.p);
  sheet(`${sum(r.s)} launches`, `${d === 0 ? 'Right on par' : `${Math.abs(d)} ${d < 0 ? 'under' : 'over'} par`} on #${today}${k > 1 ? `, ${k} days in a row` : ''}.${run?.bonus ? ' You earned a gift for finishing.' : ''}`, [...(save.gifts ? [['Open your gift', openGift, 'go']] : []), [SHARE, b => share(b, today, r), save.gifts ? '' : 'go'], ['Main menu', home]], 1);
}
function enter(id, m) { mode = m; for (const q of ['front', 'garage', 'gift', 'sheet', 'hud']) $(q).hidden = q !== id; hint(''); delete $('banner').dataset.on; if (bits.parent !== room) { parts.length = 0; bits.clear(); puffs.clear(); room.add(bits, puffs); } }
const badge = () => { const n = save.gifts; for (const id of ['giftn', 'giftn2']) { $(id).textContent = n; $(id).hidden = !n; } };
function home(quiet) {
  today = dayNo(); if (quiet !== 1) enter('front', 'home'); if (show3d.box) { drop(show3d.box); show3d.box = null; } roomCar(); badge();
  if (save.days[today] && !save.days[today].t) { fresh(today); store(); } const r = record(today), r_p = r?.p || [], done = finished(r), k = streak(), all = Object.values(save.days).filter(played), full = all.filter(q => q.t && finished(q)), best = full.length ? Math.min(...full.map(q => sum(q.s) - sum(q.p))) : null;
  $('streak').textContent = k; $('stats').setAttribute('aria-label', `${k} day streak`); $('stats').classList.toggle('lit', k > 0); $('daily').textContent = `Daily #${today}`; $('best').textContent = best === null ? `Par ${sum(parsOf(today))}` : `Your best ${best > 0 ? '+' + best : best < 0 ? '−' + -best : 'par'}`;
  $('playt').textContent = done ? 'Replay today' : r?.s.length || r?.now ? `Carry on with #${today}` : 'Play today’s tables'; $('play').onclick = () => (snow.knock($('play')), wipe)(() => begin(done ? 'replay' : save.warm || r ? 'daily' : 'warm'));
  $('today').textContent = done ? `${sum(r.s)} launches, par ${sum(r.p)}. New tables in ${untilNext()}.` : r?.s.length ? `${r.s.length} of ${HOLES} tables done` : 'Nine tables, one scored run'; $('again').hidden = !done; $('again').textContent = SHARE; $('again').onclick = e => share(e.currentTarget, today, r);
scoreRows(r?.s || [], done ? r_p : parsOf(today), $('run'), done ? -1 : r?.s.length || 0); layRoom();
}
const tuneIn = () => sound.song(save.wear.tune);
let tab = 'paint'; const thumbs = {};
function thumb(id, kind) {          // photograph the real car wearing the item
  const key = id || kind; if (thumbs[key]) return thumbs[key]; const it = byId[id], c = document.createElement('canvas'); c.width = c.height = 144; const g = c.getContext('2d');
  if (kind === 'trail') { const cs = it?.v || ['#fff']; for (let i = 0; i < 9; i++) { g.fillStyle = cs[i % cs.length]; g.beginPath(); g.arc(30 + (i * 37) % 90, 34 + (i * 53) % 80, 10 + (i * 7) % 12, 0, 7); g.fill(); } return thumbs[key] = c.toDataURL(); }
  if (kind === 'tune') { const ring = (r, f) => { g.fillStyle = f; g.beginPath(); g.arc(72, 72, r, 0, 7); g.fill(); }; ring(66, '#1c2340'); g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 2; for (const r of [58, 50, 42, 34]) { g.beginPath(); g.arc(72, 72, r, 0, 7); g.stroke(); } ring(27, it?.v || '#ffce45'); ring(6, '#fff'); return thumbs[key] = c.toDataURL(); }
  const pr = renderer.getPixelRatio(), n = Math.min(144, renderer.domElement.width, renderer.domElement.height), s = new THREE.Scene(), k = new THREE.PerspectiveCamera(24, 1, .1, 20), o = toyCar('#e23b2e', id ? { [kind]: id } : {}), l = new THREE.DirectionalLight('#fff', 2.6); s.background = new THREE.Color('#fff'); l.position.set(-3, 6, 4); s.add(o, l, new THREE.HemisphereLight('#fff', '#d9b9a0', 1.9));
  if (kind === 'wheels') { k.position.set(.2, .75, 3); k.lookAt(.02, .3, 0); k.fov = 20; } else if (kind === 'topper') { k.position.set(1.7, 1.75, 2.6); k.lookAt(-.02, .65, 0); } else { k.position.set(1.5, 2.6, 2); k.lookAt(0, .3, 0); } k.updateProjectionMatrix();
  renderer.setViewport(0, 0, n / pr, n / pr); renderer.setScissor(0, 0, n / pr, n / pr); renderer.setScissorTest(true); renderer.render(s, k); g.drawImage(renderer.domElement, 0, renderer.domElement.height - n, n, n, 0, 0, 144, 144); renderer.setScissorTest(false); renderer.setViewport(0, 0, $('app').clientWidth, $('app').clientHeight); drop(o); return thumbs[key] = c.toDataURL();
}
function garage() {
  tuneIn(); enter('garage', 'garage'); if (show3d.box) { drop(show3d.box); show3d.box = null; } roomCar(); badge(); $('open').hidden = !save.gifts; $('owned').textContent = `${save.own.length} of ${ITEMS.length} collected`; shelf(); layRoom();
}
function shelf() {
  $('tabs').replaceChildren(...SLOTS.map(([k, n]) => { const b = document.createElement('button'); b.textContent = n; b.setAttribute('aria-pressed', k === tab); b.onclick = () => { tab = k; shelf(); }; return b; }));
  const list = ITEMS.filter(i => i.kind === tab), have = list.filter(i => save.own.includes(i.id)), tile = (id, name) => { const b = document.createElement('button'), m = document.createElement('img'), s = document.createElement('span'); m.src = thumb(id, tab); m.alt = ''; s.textContent = name; if (byId[id]?.rare) b.className = 'rare'; b.append(m, s); b.setAttribute('aria-pressed', (save.wear[tab] || '') === id); b.onclick = () => { if (id) save.wear[tab] = id; else delete save.wear[tab]; store(); if (tab === 'tune') { tuneIn(); if (!save.music) music(1); } else { sound.click(.6); roomCar(); } shelf(); }; return b; };
  const lock = list.length - have.length; $('shelf').replaceChildren(tile('', tab === 'paint' ? 'Table match' : tab === 'topper' ? 'Nothing' : tab === 'tune' ? 'Elevator' : 'Classic'), ...have.map(i => tile(i.id, i.name)), ...Array.from({ length: lock }, () => { const d = document.createElement('div'), b = document.createElement('b'), s = document.createElement('span'); b.innerHTML = '<svg viewBox="0 0 26 26" aria-hidden="true"><path d="M4 11h18v11H4zM3 7h20v4H3zM13 7v15M13 7C9 7 7 5 8.500 3.500S13 4 13 7c0-3 3-5 4.500-3.500S17 7 13 7"/></svg>'; s.textContent = 'In a gift'; d.append(b, s); return d; }));
}
function openGift() {
  if (!save.gifts) return garage(); tuneIn(); enter('gift', 'gift'); if (show3d.box) drop(show3d.box); stand.add(show3d.box = giftBox()); show3d.box.scale.setScalar(1.7); show3d.open = 0; show3d.vel = 0; show3d.spin = .5; $('gtitle').textContent = 'A gift!'; $('gtext').textContent = 'What’s inside?'; giftButtons([['Open it', shakeGift, 'go'], ['Later', garage]]); layRoom();
}
const giftButtons = l => $('gbuttons').replaceChildren(...l.map(([t, f, c]) => { const b = document.createElement('button'); b.textContent = t; b.className = c || ''; b.onclick = f; return b; }));
function shakeGift() { if (show3d.box && !show3d.open) { show3d.open = .001; sound.rattle(); } }
function reveal() {
  const it = pickItem(save.own); drop(show3d.box); show3d.box = null; show3d.open = 0; if (!it) { save.gifts = 0; store(); return garage(); }
  save.gifts--; save.own.push(it.id); store(); badge(); roomCar({ ...save.wear, [it.kind]: it.id }); show3d.vel = 5; spray(bits, 110, 0, 0, 1.1, 2.2, 6, ['#ff4f6b', '#ffd23f', '#35c9a5', '#4aa8ff', '#fff'], 1.5); if (it.kind === 'trail') spray(puffs, 40, 0, 0, .9, 1.5, 1.5, it.v, 1.6); sound.win(it.rare ? -1 : 0);
  $('gtitle').textContent = it.name; $('gtext').textContent = `${it.rare ? 'Rare! ' : ''}New ${{ paint: 'paint', pattern: 'pattern', topper: 'roof topper', wheels: 'wheels', trail: 'dust trail', tune: 'music' }[it.kind]}`; tab = it.kind; if (it.kind === 'tune') { sound.song(it.id); if (!save.music) music(1); }
  giftButtons([[it.kind === 'tune' ? 'Play this one' : 'Put it on', () => { save.wear[it.kind] = it.id; store(); save.gifts ? openGift() : garage(); }, 'go'], [save.gifts ? 'Keep it, open the next' : 'Keep it for later', () => save.gifts ? openGift() : garage()]]); layRoom();
}
$('togarage').onclick = garage; $('open').onclick = openGift; $('gardone').onclick = home; $('practice').onclick = () => wipe(() => begin(save.warm ? 'random' : 'warm')); $('how').onclick = () => $('help').showModal(); $('warmup').onclick = () => { $('help').close(); begin('warm'); };

// ---------- moving progress to another phone or address ----------
const saveData = () => { const { days, warm, gifts, own, wear } = save; return { days, warm, gifts, own, wear }; }, packSave = () => 'PB1.' + btoa(JSON.stringify(saveData()));
function mergeSave(d) {          // adds to what is here, so nothing already earned can be lost
  if (!d || typeof d.days !== 'object' || !d.days || !Array.isArray(d.own)) return false;
  const nums = (a, n) => Array.isArray(a) && a.length <= n && a.every(Number.isFinite), theirs = new Set(d.own.filter(i => byId[i])), got = Math.max(save.own.length + save.gifts, theirs.size + clamp(d.gifts | 0, 0, ITEMS.length));   // gifts ever earned, opened or not
  for (const [k, r] of Object.entries(d.days)) { const m = save.days[k]; if (+k >= 1 && +k <= today && nums(r?.s, HOLES) && (!r.p || nums(r.p, HOLES)) && (!m || (!finished(m) && (r.s.length > m.s.length || (r.s.length === m.s.length && (r.now?.n || 0) > (m.now?.n || 0)))))) save.days[k] = r; }
  save.own = [...new Set([...save.own, ...theirs])]; save.gifts = clamp(got - save.own.length, 0, ITEMS.length - save.own.length); if (d.warm) save.warm = 1;
  for (const [k] of SLOTS) if (!save.wear[k] && save.own.includes(d.wear?.[k])) save.wear[k] = d.wear[k]; store(); return true;
}
function unpackSave(code) { try { return mergeSave(JSON.parse(atob(code.replace(/\s/g, '').replace(/^PB1\./, '')))); } catch { return false; } }
$('move').onclick = () => { $('help').close(); $('code').value = ''; $('moved').textContent = ''; $('mover').showModal(); };
$('copycode').onclick = async () => { const c = packSave(); try { await navigator.clipboard.writeText(c); $('moved').textContent = 'Copied. Paste it into the other app.'; } catch { $('code').value = c; $('code').select(); $('moved').textContent = 'Copy the code in the box.'; } };
$('usecode').onclick = () => { const ok = unpackSave($('code').value); $('moved').textContent = ok ? 'Done! Your streak and garage are here.' : 'That code doesn’t look right. Copy it again and paste all of it.'; if (ok) { $('code').value = ''; tuneIn(); home(); } };

// ---------- account ----------
const refresh = () => { if (mode === 'home') home(1); };
const acct = makeAccount(CONTACT ? CLOUD : null, { pack: saveData, merge: d => { if (mode === 'aim' || mode === 'roll' || mode === 'won') { const now = save.days[today]; mergeSave(d); if (now) save.days[today] = now; } else { mergeSave(d); refresh(); } }, changed: () => drawAcct() });
function drawAcct() { const e = acct?.email; $('me').hidden = !acct?.on; $('me').textContent = e ? e[0].toUpperCase() : 'Sign in'; $('me').classList.toggle('in', !!e); $('me').setAttribute('aria-label', e ? 'Your account' : 'Sign in'); $('out').hidden = !!e; $('in').hidden = !e; $('acctname').textContent = e || ''; $('acctstate').textContent = acct?.state || ''; }
const acctSay = t => { $('acctmsg').textContent = t; };
const acctDo = (id, f) => { $(id).onclick = async () => { const all = $('acct').querySelectorAll('button'); all.forEach(b => b.disabled = true); acctSay('One moment…'); try { acctSay(await f() || ''); } catch (e) { acctSay(say(e)); } all.forEach(b => b.disabled = false); drawAcct(); }; };
const creds = () => [$('email').value.trim(), $('pass').value], done = t => { $('pass').value = ''; if (mode === 'home') sound.gift(); return t; };
for (const e of document.querySelectorAll('.legal')) e.hidden = !CONTACT;
$('me').onclick = () => { $('delbox').hidden = true; acctSay(''); drawAcct(); $('acct').showModal(); };
$('acctform').onsubmit = e => { e.preventDefault(); $('signin').click(); };
acctDo('signin', async () => { await acct.signIn(...creds()); return done('You’re in. Your progress is here.'); });
// Asked once, checked here, never stored or sent. Someone turned away can't just try another year.
const YOUNG = 'pullback-young', young = () => { try { return localStorage.getItem(YOUNG); } catch { return null; } }, tooYoung = 'You can’t make an account yet, but you can play everything without one.';
let ageOk = false;
acctDo('signup', async () => {
  if (young()) return tooYoung;
  if (!ageOk) {
    if ($('agebox').hidden) { $('agebox').hidden = false; $('born').focus(); return 'First, what year were you born? Then tap Create account again.'; }
    const y = +$('born').value, now = new Date().getFullYear(); if (!/^\d{4}$/.test($('born').value.trim()) || y < now - 120 || y > now) return 'Type the year as four numbers.';
    $('born').value = ''; if (now - y < 14) { try { localStorage.setItem(YOUNG, '1'); } catch { } $('email').value = $('pass').value = ''; $('agebox').hidden = true; return tooYoung; } ageOk = true; $('agebox').hidden = true;
  }
  if (creds()[1].length < 8) return 'Use at least 8 characters for the password.'; await acct.create(...creds()); return done('Account made. Your progress saves by itself now.'); });
acctDo('forgot', async () => { await acct.reset(creds()[0]); return 'If that email has an account, a reset link is on its way.'; });
acctDo('signout', async () => { if (!await acct.signOut()) return 'Your latest progress hasn’t saved yet, so you’re still signed in. Try again when you’re online.'; Object.assign(save, { days: {}, gifts: 1, own: [], wear: {} }); store(); tuneIn(); refresh(); return 'Signed out. Your progress is safe in your account.'; });
$('del').onclick = () => { $('delbox').hidden = false; $('delpass').focus(); };
acctDo('delgo', async () => { await acct.remove($('delpass').value); $('delpass').value = ''; return 'Account deleted. Your progress is still on this phone.'; });

// ---------- input ----------
function ground(e) { const b = $('view').getBoundingClientRect(); ndc.set((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2); ray.setFromCamera(ndc, camera); return ray.ray.intersectPlane(plane, hitP) ? { x: hitP.x, y: -hitP.z - cam.y } : null; }   // measured from the camera, so it stays under the finger as the view slides
const view = $('view');
view.addEventListener('pointerdown', e => { if (inRoom()) { view.setPointerCapture(e.pointerId); show3d.drag = { x: e.clientX, m: 0 }; return; } if (mode === 'won') { wait = Math.min(wait, .15); return; } const p = ground(e); if (!p) return; view.setPointerCapture(e.pointerId); if (mode === 'aim') { cam.tour = cam.peek = 0; aim = { x0: p.x, y0: p.y, pow: 0, ang: car.h, click: 0 }; sound.start(); } else if (mode === 'roll') finger = p; });
view.addEventListener('pointermove', e => { const g = show3d.drag; if (g) { const dx = e.clientX - g.x; g.x = e.clientX; g.m += Math.abs(dx); show3d.spin += dx * .011; show3d.vel = dx * .35; return; } const p = ground(e); if (!p) return; if (finger) finger = p; if (aim && !aim.key) { const dx = aim.x0 - p.x, dy = aim.y0 - p.y, d = Math.hypot(dx, dy); aim.pow = clamp((d - .35) / 4.4, 0, 1); if (d > .25) aim.ang = Math.atan2(dy, dx); const k = Math.floor(aim.pow * 14); if (k !== aim.click) { aim.click = k; sound.click(aim.pow); } } });
const up = ok => { finger = null; if (aim && !aim.key) { const a = aim; aim = null; if (ok && mode === 'aim' && a.pow > .04) fire(a.ang, a.pow); } };
view.addEventListener('pointerup', () => { const g = show3d.drag; show3d.drag = null; if (g) { if (g.m < 9) mode === 'gift' && show3d.box ? shakeGift() : honk(); return; } up(true); }); view.addEventListener('pointercancel', () => { show3d.drag = null; up(false); }); view.addEventListener('contextmenu', e => e.preventDefault());
const held = {};
addEventListener('keydown', e => { if (!/^Arrow| $/.test(e.key) || $('hud').hidden) return; if (document.activeElement?.tagName === 'BUTTON') document.activeElement.blur(); e.preventDefault(); held[e.key] = 1; if (e.key === ' ' && !e.repeat && mode === 'aim' && aim?.key) { const a = aim; aim = null; fire(a.ang, Math.max(.05, a.pow)); } });
addEventListener('keyup', e => { delete held[e.key]; }); addEventListener('blur', () => { for (const k in held) delete held[k]; up(false); });
$('retry').onclick = () => { if (run && mode !== 'menu' && mode !== 'won') { table(); } }; $('far').onclick = () => { if (mode === 'aim') { cam.tour = 0; cam.peek = cam.peek > 0 ? 0 : 2.2; } }; $('home').onclick = () => { up(false); wipe(home); };
const label = (id, t, off) => { $(id).querySelector('span').textContent = t; $(id).classList.toggle('off', !!off); };
const mute = m => { save.mute = m ? 1 : 0; store(); sound.mute(m); for (const id of ['mute', 'mute2']) label(id, m ? 'Sound off' : 'Sound on', m); }; $('mute').onclick = $('mute2').onclick = () => { sound.start(); mute(!save.mute); if (!save.mute) sound.gift(); };
const music = on => { save.music = on ? 1 : 0; store(); sound.music(on); label('music', on ? 'Music on' : 'Music off', !on); }; $('music').onclick = () => { sound.start(); const on = !save.music || !!save.mute; if (on && save.mute) mute(0); music(on); };
for (const t of ['touchend', 'pointerup', 'click', 'keydown']) addEventListener(t, () => sound.start(), { capture: true, passive: true });

document.addEventListener('pointerdown', e => { if (e.target.closest?.('button')) { sound.start(); sound.click(.35); } }, { capture: true, passive: true });
$('logo').onclick = () => { if (!calm) [...$('logo').children].forEach((e, i) => e.animate([{ transform: 'none' }, { transform: 'translateY(-26%) rotate(-7deg)' }, { transform: 'none' }], { duration: 420, delay: i * 45, easing: 'ease-out' })); honk(); };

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
    acc += dt; while (acc >= DT && car.state === 'roll') { acc -= DT; let s = null; if (finger) s = Math.atan2(finger.y + cam.y - car.y, finger.x - car.x); else { const kx = (held.ArrowRight || 0) - (held.ArrowLeft || 0), ky = (held.ArrowUp || 0) - (held.ArrowDown || 0); if (kx || ky) s = Math.atan2(ky, kx); }
      step(L, car, clock - acc, s);
      if (car.patch === 'juice' || car.patch === 'butter') car.wet = [car.patch, .9]; else if (car.wet && (car.wet[1] -= DT) <= 0) car.wet = null;
      if (!car.air && !car.fall && (Math.abs(car.skid) > .1 || car.wet) && ++markT % 4 === 0) { for (const sd of [-.26, .26]) { const i = marks.i = (marks.i + 1) % marks.count; M.compose(V.set(car.x - Math.sin(car.h) * sd - Math.cos(car.h) * .3, .016, -(car.y + Math.cos(car.h) * sd - Math.sin(car.h) * .3)), Q.setFromAxisAngle(S.set(0, 1, 0), Math.atan2(car.vy, car.vx)), S.set(1, 1, 1)); marks.setMatrixAt(i, M); marks.setColorAt(i, C.set(car.wet ? car.wet[0] === 'juice' ? '#f0602a' : '#fff3a8' : '#2a2320')); } marks.instanceMatrix.needsUpdate = marks.instanceColor.needsUpdate = true; } }
    if (gift && gift.t > 1 && car.z < 1 && !car.fall && Math.hypot(car.x - gift.x, car.y - gift.y) < .85) takeGift();
    if (save.wear.trail && !car.air && !car.fall && Math.hypot(car.vx, car.vy) > 1.5 && Math.random() < .45) spray(puffs, 1, car.x - Math.cos(car.h) * .6, car.y - Math.sin(car.h) * .6, .12, .5, .7, dust(), .55);
    events(); const v = Math.hypot(car.vx, car.vy); sound.roll(car.air || car.fall ? 0 : v, Math.abs(car.skid));
    if (Math.abs(car.skid) > .3 && Math.random() < .3) spray(puffs, 1, car.x - Math.cos(car.h) * .5, car.y - Math.sin(car.h) * .5, .08, .5, .6, dust(), .4);
    if (car.state === 'parked') complete(true); else if (car.state === 'rest') rested(); else if (car.state === 'fell') { count++; falls++; const h = car.h; car = newCar(from.x, from.y, h); squash = 1; count >= CAP ? (hud(), complete(false)) : rested(); }
  } else sound.roll(0, 0);
  if (mode === 'aim') { if (held.ArrowLeft || held.ArrowRight || held.ArrowUp || held.ArrowDown) { aim ||= { key: 1, ang: car.h, pow: .5 }; if (aim.key) { aim.ang += ((held.ArrowLeft || 0) - (held.ArrowRight || 0)) * dt * 1.7; aim.pow = clamp(aim.pow + ((held.ArrowUp || 0) - (held.ArrowDown || 0)) * dt * .7, .05, 1); } } demo += dt; }
  if (mode === 'won' && (wait -= dt) <= 0) next();
}
const dust = () => { const c = byId[save.wear.trail]?.v; return c ? [c[Math.random() * c.length | 0]] : ['#fff']; };
function flyParts(dt) {
  for (let i = parts.length - 1; i >= 0; i--) { const q = parts[i]; q.t += dt; q.vz -= (q.p === bits ? 14 : 1.5) * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z = Math.max(.03, q.z + q.vz * dt); const k = q.t > q.life ? 0 : q.p === bits ? Math.min(1, (q.life - q.t) * 3) : 1 - q.t / q.life; M.compose(V.set(q.x, q.z, -q.y), Q.setFromEuler(E.set(q.r + q.t * 7, q.r, q.t * 5)), S.setScalar(k * (inRoom() ? .5 : 1))); q.p.setMatrixAt(q.i, M); q.p.instanceMatrix.needsUpdate = true; if (!k) parts.splice(i, 1); }
}
function draw(dt) {
  if (inRoom()) return drawRoom(dt);
  if (gift) { gift.t += dt; const t = gift.t, o = gift.o; o.position.y = t < 1.1 ? Math.max(0, 1.1 - t) * 7 : Math.abs(Math.sin(t * 3)) * .1; o.rotation.set(0, t * .7, t < 1.1 ? Math.sin(t * 5) * .12 : 0); o.userData.chute.visible = t < 1.25; o.userData.chute.scale.y = t < 1.1 ? 1 : Math.max(.05, 1 - (t - 1.1) * 6); }
  if (model.userData.prop) model.userData.prop.rotation.y += dt * (4 + Math.hypot(car.vx, car.vy) * 3);
  const u = model.userData, v = Math.hypot(car.vx, car.vy), pull = aim ? aim.pow : 0, showDemo = mode === 'aim' && !aim && run?.kind === 'warm' && count === 0 && demo > .8, dp = showDemo ? clamp(((demo - .8) % 2.4) / 1.5, 0, 1) * .6 : 0, dang = Math.PI / 2 - .55, P = aim ? pull : dp, A = aim ? aim.ang : showDemo ? dang : car.h;
  if (mode === 'aim' && P) car.h = A;
  model.position.set(car.x - Math.cos(car.h) * P * .55, car.z, -(car.y - Math.sin(car.h) * P * .55)); model.rotation.set(0, car.h, 0);
  if (car.fall) model.rotation.z = -Math.min(2.4, -car.vz * .16); else if (car.ramp) model.rotation.z = .4; else if (car.air) model.rotation.z = clamp(car.vz * .06, -.3, .4);
  squash = Math.max(0, squash - dt * 5); u.body.scale.set(1 + squash * .08, 1 - squash * .22, 1 + squash * .1); u.body.rotation.x = car.skid * .16; if (mode === 'aim' && P > .85 && !calm) model.position.x += Math.sin(clock * 90) * .012;
  u.wheels.forEach(w => { w.children.forEach(q => q.rotation.z -= v * dt * 5 - (P ? dt * P * 3 : 0)); }); u.key.rotation.x += mode === 'roll' ? v * dt * 1.6 : 0; if (P) u.key.rotation.x = -P * 9;
  arrow.count = P > .03 ? Math.round(3 + P * 11) : 0; for (let i = 0; i < arrow.count; i++) { const d = .95 + i * .5; M.compose(V.set(car.x + Math.cos(A) * d, .04, -(car.y + Math.sin(A) * d)), Q.identity(), S.setScalar(1.15 - i * .05)); arrow.setMatrixAt(i, M); } arrow.instanceMatrix.needsUpdate = true; arrow.material.color.set(P > .85 ? '#ff3b4e' : T.line);
  band.visible = P > .03; band.scale.set(Math.max(.01, P * 2.2), 1, 1); band.position.set(car.x - Math.cos(A) * (.9 + P * 1.4), .03, -(car.y - Math.sin(A) * (.9 + P * 1.4))); band.rotation.y = A; band.material.color.copy(arrow.material.color);
  const pulling = mode === 'roll' && finger && car.drift > 0 && !car.air && !car.fall; reach.visible = !!pulling; if (pulling) { const fx = finger.x - car.x, fy = finger.y + cam.y - car.y, d = Math.hypot(fx, fy), a = Math.atan2(fy, fx); band.visible = true; band.scale.set(d, 1, 1); band.position.set(car.x + fx / 2, .05, -(car.y + fy / 2)); band.rotation.y = a; band.material.color.set('#ff2e88'); reach.position.set(finger.x, .06, -(finger.y + cam.y)); }
  L.movers.forEach((m, i) => { const p = moverAt(m, clock), o = built.movers[i]; o.position.set(p.x, 0, -p.y); o.rotation.y = m.a + (Math.cos(clock * m.w) > 0 ? 0 : Math.PI); });
  const s = 1 + ((clock * .8) % 1) * .35; built.ring.scale.set(s, 1, s); built.ring.material.opacity = mode === 'won' ? 0 : 1 - ((clock * .8) % 1);
  flyParts(dt);
  shake = Math.max(0, shake - dt * 1.8); moveCam(dt);
  const pulled = aim && mode === 'aim', m = pulled ? aim.pow : mode === 'roll' ? car.drift / DRIFT : 1, label = pulled ? `Power ${Math.round(aim.pow * 100)}%` : 'Drift'; if ($('mlabel').textContent !== label) $('mlabel').textContent = label; $('drift').style.background = pulled ? `hsl(${130 - 130 * aim.pow} 80% 58%)` : ''; $('drift').style.transform = `scaleX(${clamp(m, 0, 1).toFixed(3)})`; $('meter').dataset.on = mode === 'roll' || pulled ? 1 : 0;
  snow.draw(dt, T.outdoors ? 20 : 9, mode !== 'menu');
  renderer.render(scene, camera);
}
let last = 0; function frame(t) { requestAnimationFrame(frame); const dt = Math.min((t - last) / 1000 || 0, .05); last = t; if (document.hidden) return; sound.duck(!inRoom()); tick(dt); draw(dt); }
function boot() {
  for (const k of Object.keys(save.days)) if (+k > today) delete save.days[k];
  const ts = dayTables(today), i = Math.min(HOLES - 1, record(today)?.t ? record(today).s.length : 0); show(ts[i], i / 3 | 0); mute(save.mute); music(save.music); tuneIn(); cloud = acct; home(); drawAcct(); acct.sync(); new ResizeObserver(fit).observe($('app')); { const o = new ResizeObserver(() => { if (inRoom()) layRoom(); }); for (const id of ['fronthead', 'frontfoot', 'garfoot', 'giftfoot']) o.observe($(id)); } $('load')?.remove(); requestAnimationFrame(frame);
}
document.fonts?.load('150px "Lilita One"').catch(() => { }).finally(boot);
document.addEventListener('visibilitychange', () => { sound.hush(document.hidden); if (!document.hidden && dayNo() !== today && mode === 'home') home(); });
window.__pb = { begin, fire, tick, draw, menu, home, garage, openGift, shakeGift, ITEMS, get gift() { return gift; }, fit, cam, packSave, unpackSave, acct, honk, save, show, dayTables, get L() { return L; }, get car() { return car; }, get mode() { return mode; }, get count() { return count; }, get run() { return run; }, set aim(a) { aim = a; }, set finger(f) { finger = f; }, get clock() { return clock; }, shareText };
