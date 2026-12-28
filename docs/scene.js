// The painted valley behind the menu, the snow globe, and the snow that settles on the interface.
import * as THREE from 'three';
export const WINTER = document.documentElement.dataset.season === 'winter';
const P = WINTER ? { sky: ['#173a8c', '#4c86d9', '#ffd3bd'], orb: '#fff4dc', glow: '255,226,190', far: ['#7fa3df', '#a9c3ee'], cap: '#e9f1ff', near: ['#5b86cc', '#86a9e2'], tree: ['#17476b', '#23658a'], snow: '#f3f8ff', hill: [['#e4eefd', '#bdd2f3'], ['#ffffff', '#cfe0f8']], wall: '#a8382f', roof: '#f7fbff' }
  : { sky: ['#ff9d2e', '#ffc93c', '#fff0b8'], orb: '#fffbe6', glow: '255,250,210', far: ['#f6a54a', '#ffc873'], cap: null, near: ['#5fae6b', '#86c878'], tree: ['#1f7a5a', '#34a06c'], snow: null, hill: [['#8fd07a', '#5fae5c'], ['#a8dd7f', '#69b85a']], wall: '#fff3dc', roof: '#d8402f' };
const rnd = s => () => (s = s * 16807 % 2147483647) / 2147483647;
export function paintValley(c, W, H, hy, scale) {      // hy: where the far hills meet the ground
  c.width = Math.round(W * scale); c.height = Math.round(H * scale); const g = c.getContext('2d'), r = rnd(77); g.scale(scale, scale); const u = Math.min(W, 620) / 390, cx = W / 2;
  const grad = (y0, y1, l) => { const q = g.createLinearGradient(0, y0, 0, y1); l.forEach((k, i) => q.addColorStop(i / (l.length - 1), k)); return q; };
  g.fillStyle = grad(0, hy, P.sky); g.fillRect(0, 0, W, H);
  if (WINTER) for (let i = 0; i < 46; i++) { g.fillStyle = `rgba(255,255,255,${.25 + r() * .6})`; g.beginPath(); g.arc(r() * W, r() * hy * .55, .6 + r() * 1.1, 0, 7); g.fill(); }
  const ox = cx + 118 * u, oy = hy - 150 * u, og = g.createRadialGradient(ox, oy, 0, ox, oy, 150 * u); og.addColorStop(0, `rgba(${P.glow},.75)`); og.addColorStop(1, `rgba(${P.glow},0)`); g.fillStyle = og; g.fillRect(0, 0, W, H); g.fillStyle = P.orb; g.beginPath(); g.arc(ox, oy, 30 * u, 0, 7); g.fill();
  const range = (base, amp, step, cols, seed) => { const q = rnd(seed), pts = []; for (let x = -step; x < W + step * 2; x += step) pts.push([x + (q() - .5) * step * .5, base - amp * (.45 + q() * .55)]);
    for (const [x, y] of pts) { const w = step * .95; g.fillStyle = cols[1]; g.beginPath(); g.moveTo(x - w, hy + 8); g.quadraticCurveTo(x - w * .25, y + amp * .3, x, y); g.quadraticCurveTo(x + w * .3, y + amp * .35, x + w, hy + 8); g.fill(); g.fillStyle = cols[0]; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + w * .3, y + amp * .35, x + w, hy + 8); g.lineTo(x + w * .1, hy + 8); g.quadraticCurveTo(x + w * .16, y + amp * .5, x, y); g.fill();
      if (P.cap) { g.fillStyle = P.cap; g.beginPath(); g.moveTo(x, y - 1); g.quadraticCurveTo(x - w * .12, y + amp * .14, x - w * .26, y + amp * .3); g.lineTo(x - w * .12, y + amp * .25); g.lineTo(x - w * .02, y + amp * .36); g.lineTo(x + w * .08, y + amp * .22); g.lineTo(x + w * .2, y + amp * .3); g.quadraticCurveTo(x + w * .1, y + amp * .12, x, y - 1); g.fill(); } } };
  range(hy, 120 * u, 92 * u, P.far, 5); range(hy, 62 * u, 66 * u, P.near, 11);
  const pine = (x, y, s) => { g.fillStyle = '#5a3a2e'; g.fillRect(x - s * .05, y - s * .12, s * .1, s * .14); for (let i = 0; i < 3; i++) { const b = y - s * (.08 + i * .27), w = s * (.36 - i * .085), t = b - s * .42; g.fillStyle = P.tree[1]; g.beginPath(); g.moveTo(x, t); g.quadraticCurveTo(x - w * .35, b - s * .12, x - w, b); g.quadraticCurveTo(x, b + s * .07, x + w, b); g.quadraticCurveTo(x + w * .35, b - s * .12, x, t); g.fill(); g.fillStyle = P.tree[0]; g.beginPath(); g.moveTo(x, t); g.quadraticCurveTo(x + w * .35, b - s * .12, x + w, b); g.quadraticCurveTo(x + w * .4, b + s * .05, x + w * .1, b + s * .035); g.quadraticCurveTo(x + w * .16, b - s * .16, x, t); g.fill();
    if (P.snow) { g.fillStyle = P.snow; g.beginPath(); g.moveTo(x, t - 1); g.quadraticCurveTo(x - w * .3, b - s * .16, x - w * .78, b - s * .035); g.quadraticCurveTo(x - w * .42, b - s * .09, x - w * .3, b - s * .03); g.quadraticCurveTo(x - w * .1, b - s * .15, x + w * .08, b - s * .09); g.quadraticCurveTo(x + w * .12, b - s * .22, x, t - 1); g.fill(); } } };
  for (let i = 0; i < 17; i++) pine((i + r() * .7) / 16 * W, hy + 6 + r() * 8, (34 + r() * 26) * u);
  const hill = (y, a, k, cols) => { g.fillStyle = grad(y - a, y + 150 * u, cols); g.beginPath(); g.moveTo(0, y + a * k); g.bezierCurveTo(W * .3, y - a, W * .62, y + a * 1.2, W, y - a * .4 * k); g.lineTo(W, H); g.lineTo(0, H); g.fill(); };
  hill(hy + 14 * u, 16 * u, .6, P.hill[0]);
  { const x = cx - 134 * u, y = hy + 34 * u, s = 58 * u, glow = g.createRadialGradient(x, y - s * .25, 0, x, y - s * .2, s * 1.5); glow.addColorStop(0, WINTER ? 'rgba(255,190,90,.6)' : 'rgba(255,190,90,0)'); glow.addColorStop(1, 'rgba(255,190,90,0)');   // the cabin
    g.fillStyle = P.wall; g.fillRect(x - s * .42, y - s * .5, s * .84, s * .52); g.fillStyle = 'rgba(20,20,60,.22)'; g.fillRect(x + s * .12, y - s * .5, s * .3, s * .52); g.fillStyle = '#6b2a26'; g.fillRect(x + s * .16, y - s * 1.06, s * .13, s * .34);
    g.fillStyle = P.roof; g.beginPath(); g.moveTo(x - s * .58, y - s * .43); g.quadraticCurveTo(x - s * .6, y - s * .53, x - s * .48, y - s * .6); g.lineTo(x - s * .04, y - s * .97); g.quadraticCurveTo(x, y - s, x + s * .05, y - s * .97); g.lineTo(x + s * .5, y - s * .6); g.quadraticCurveTo(x + s * .62, y - s * .52, x + s * .57, y - s * .42); g.quadraticCurveTo(x, y - s * .56, x - s * .58, y - s * .43); g.fill();
    g.fillStyle = '#ffd76a'; for (const d of [-.3, -.02]) g.fillRect(x + s * d, y - s * .36, s * .18, s * .18); g.fillStyle = '#5a2a20'; g.fillRect(x + s * .22, y - s * .34, s * .14, s * .36); g.fillStyle = glow; g.fillRect(x - s * 1.6, y - s * 1.8, s * 3.2, s * 3); g.fillStyle = 'rgba(255,255,255,.5)'; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(x + s * (.24 + i * .13), y - s * (1.16 + i * .2), s * (.06 + i * .035), 0, 7); g.fill(); } }
  hill(hy + 48 * u, 20 * u, -.7, P.hill[1]);
  g.strokeStyle = WINTER ? 'rgba(120,155,215,.35)' : 'rgba(60,120,60,.25)'; g.lineWidth = 4 * u; for (const d of [-9, 9]) { g.beginPath(); g.moveTo(cx - 112 * u + d * .4, hy + 44 * u); g.bezierCurveTo(cx - 60 * u + d, hy + 70 * u, cx - 90 * u + d * 2, hy + 110 * u, cx - 20 * u + d * 2.4, hy + 170 * u); g.stroke(); }
  pine(cx - 186 * u, hy + 118 * u, 128 * u); pine(cx + 178 * u, hy + 104 * u, 150 * u); if (W > 700) for (let i = 0; i < 6; i++) pine(i % 2 ? r() * (cx - 330) : cx + 330 + r() * (cx - 330), hy + 90 + r() * 60, 150 + r() * 60);
}

// The globe: glass that only shows at its edge and in two highlights, a painted wooden base, and loose snow inside.
export function makeGlobe() {
  const G = new THREE.Group(), R = 1.42, CY = 1.06, FLOOR = .5, lam = (c, o) => new THREE.MeshLambertMaterial({ color: c, ...o }), put = (g, m, cast = 1) => { const o = new THREE.Mesh(g, m); o.castShadow = !!cast; o.receiveShadow = true; G.add(o); return o; };
  const lathe = p => new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(x, y)), 64);
  put(lathe([[0, 0], [1.42, 0], [1.46, .05], [1.44, .12], [1.34, .17], [1.3, .3], [1.34, .4], [1.36, .46], [1.3, .52], [1.26, .53]]), lam('#c22f26')); put(lathe([[1.455, .045], [1.475, .08], [1.455, .115]]), lam('#ffc93c', { emissive: '#4a3200' }), 0); put(lathe([[1.345, .385], [1.375, .43], [1.35, .475]]), lam('#ffc93c', { emissive: '#4a3200' }), 0);
  put(new THREE.SphereGeometry(12, 56, 8, 0, Math.PI * 2, 0, .108).translate(0, FLOOR + .01 - 12, 0), lam(WINTER ? '#f6faff' : '#9ad873'), 0);
  if (!WINTER) return { G, floor: FLOOR + .01, top: 1.75, stir() { }, move() { } };
  for (const [x, z, s] of [[-.82, -.66, .62], [.9, -.6, .5], [.35, -1, .42]]) for (let i = 0; i < 3; i++) { put(new THREE.ConeGeometry(s * (.36 - i * .08), s * .5, 14).translate(x, FLOOR - .06 + s * (.28 + i * .27), z), lam('#1f6a72')); put(new THREE.ConeGeometry(s * (.2 - i * .04), s * .24, 14).translate(x, FLOOR - .055 + s * (.415 + i * .27), z), lam('#fff'), 0); }
  const glass = new THREE.Mesh(new THREE.SphereGeometry(R, 56, 40), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec3 n,v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',
    fragmentShader: `varying vec3 n,v;void main(){vec3 N=normalize(n);float f=pow(1.-max(dot(N,normalize(v)),0.),2.4);
      vec2 a=N.xy-vec2(-.5,.52);a=mat2(.8,-.6,.6,.8)*a;float hi=smoothstep(.3,.2,length(a*vec2(1.,2.6)));vec2 b=N.xy-vec2(.62,-.42);b=mat2(.8,-.6,.6,.8)*b;float lo=smoothstep(.16,.1,length(b*vec2(1.,3.2)))*.5;
      gl_FragColor=vec4(mix(vec3(.80,.91,1.),vec3(1.),hi),clamp(.05+f*.72+hi*.62+lo,0.,.92));}` })); glass.position.y = CY; glass.renderOrder = 9; G.add(glass);
  const N = 190, pos = new Float32Array(N * 3), vel = new Float32Array(N * 3), tex = document.createElement('canvas'); tex.width = tex.height = 32; { const g = tex.getContext('2d'); g.fillStyle = '#fff'; g.beginPath(); g.arc(16, 16, 13, 0, 7); g.fill(); }
  for (let i = 0; i < N; i++) { const a = Math.random() * 6.3, q = Math.sqrt(Math.random()) * 1.15; pos.set([Math.cos(a) * q, FLOOR + .03 + Math.random() * (i % 3 ? 1.4 : .02), Math.sin(a) * q], i * 3); }
  const geo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pos, 3)), pts = new THREE.Points(geo, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(tex), size: .062, transparent: true, depthWrite: false, sizeAttenuation: true })); pts.frustumCulled = false; pts.renderOrder = 8; G.add(pts); let stirred = .6;
  return { G, floor: FLOOR + .01, top: 2.5, stir(k) { stirred = Math.min(3, stirred + k); },
    move(dt, spin) {
      stirred = Math.max(0, stirred - dt * (.5 + stirred * .35)); const e = Math.min(2.4, stirred + Math.min(1.6, Math.max(0, Math.abs(spin) - .8) * .35));
      for (let i = 0; i < N; i++) { const j = i * 3; let x = pos[j], y = pos[j + 1], z = pos[j + 2], a = vel[j], b = vel[j + 1], c = vel[j + 2]; const low = y < FLOOR + .05;
        if (low && Math.random() < dt * (.1 + e * 3)) b = .5 + Math.random() * (.7 + e); const s = Math.sign(spin || 1) * e;
        if (!low || b > 0) { a += (z * s * 1.6 + (Math.random() - .5) * (1 + e * 5)) * dt; c += (-x * s * 1.6 + (Math.random() - .5) * (1 + e * 5)) * dt; b += (-.55 + (Math.random() - .42) * e * 3) * dt; const k = 1 - Math.min(1, dt * 1.5); a *= k; b *= k; c *= k; } else a = b = c = 0;
        x += a * dt; y += b * dt; z += c * dt; const dy = y - CY, d = Math.hypot(x, dy, z), m = R - .07; if (d > m) { x *= m / d; z *= m / d; y = CY + dy * m / d; a *= -.2; c *= -.2; b *= .3; } if (y < FLOOR + .03) { y = FLOOR + .03; if (b < 0) b = 0; }
        pos[j] = x; pos[j + 1] = y; pos[j + 2] = z; vel[j] = a; vel[j + 1] = b; vel[j + 2] = c; } geo.attributes.position.needsUpdate = true;
    } };
}

// Flakes in front of everything. They land on the edges of panels and buttons, pile up, and fall off when knocked.
export function makeSnow(cv, calm) {
  if (!WINTER) return { ledges() { }, knock() { }, draw() { } }; const g = cv.getContext('2d'); let W = 0, H = 0, L = [], F = [], s = 1; const heaps = new Map();
  const flake = top => ({ x: Math.random() * W, y: top ? -8 : Math.random() * H, r: 1.3 + Math.random() * 2.6, v: 24 + Math.random() * 40, p: Math.random() * 7 });
  const size = () => { const e = cv.parentElement; if (W === e.clientWidth && H === e.clientHeight) return; W = e.clientWidth; H = e.clientHeight; s = Math.min(2, devicePixelRatio || 1); cv.width = W * s; cv.height = H * s; };
  return {
    ledges(els) { size(); const o = cv.getBoundingClientRect(); L = els.filter(e => e?.offsetWidth).map(e => { const b = e.getBoundingClientRect(), n = Math.max(6, Math.round(b.width / 7)), rad = parseFloat(getComputedStyle(e).borderTopLeftRadius) || 0; let h = heaps.get(e); if (!h || h.length !== n + 1) { const q = Math.random() * 7; h = Array.from({ length: n + 1 }, (_, i) => 5 + 3 * Math.sin(i * .5 + q) + 2 * Math.sin(i * 1.13 + q)); heaps.set(e, h); } return { e, x: b.left - o.left, y: b.top - o.top, w: b.width, rad, h }; }); },
    knock(e, all) { for (const l of L) if (all || l.e === e) for (let i = 0; i < l.h.length; i++) { if (l.h[i] > 3 && !calm) F.push({ x: l.x + i * 7, y: l.y - l.h[i], r: 1.5 + Math.random() * 2.5, v: -40 - Math.random() * 90, vx: (Math.random() - .5) * 90, p: 0, loose: 1 }); l.h[i] *= .25; } },
    draw(dt, n, on) {
      size(); const o = cv.getBoundingClientRect(); if (on && n > 20) for (const l of L) { const b = l.e.getBoundingClientRect(); l.x = b.left - o.left; l.y = b.top - o.top; } g.setTransform(s, 0, 0, s, 0, 0); g.clearRect(0, 0, W, H); if (!on) return; if (calm) n = 0; let k = F.filter(f => !f.loose).length; while (k++ < n) F.push(flake(F.length > n * .7)); const land = n > 20 ? L : [];
      g.fillStyle = '#fff'; F = F.filter(f => { const y0 = f.y; if (f.loose) { f.v += 420 * dt; f.x += f.vx * dt; } else { f.p += dt * 1.4; f.x += Math.sin(f.p) * 16 * dt; } f.y += f.v * dt; if (f.y > H + 9) { if (f.loose || k > n + 2) return false; Object.assign(f, flake(1)); }
        if (!f.loose) for (const l of land) { const i = Math.round((f.x - l.x) / 7); if (i > 1 && i < l.h.length - 2 && y0 <= l.y - l.h[i] + 2 && f.y >= l.y - l.h[i]) { if (l.h[i] < 13) { l.h[i] += 1.3; l.h[i - 1] += .6; l.h[i + 1] += .6; } Object.assign(f, flake(1)); break; } }
        if (!f.loose && land.some(l => f.y > l.y && f.x > l.x && f.x < l.x + l.w)) return true; g.globalAlpha = f.r > 2.6 ? .95 : .75; g.beginPath(); g.arc(f.x, f.y, f.r, 0, 7); g.fill(); return true; }); g.globalAlpha = 1;
      if (n > 20 || calm) for (const l of L) { const m = l.h.length - 1, step = l.w / m, top = i => { const x = i * step, d = Math.min(x, l.w - x), r = l.rad, drop = d < r ? r - Math.sqrt(Math.max(0, r * r - (r - d) ** 2)) : 0; return [l.x + x, l.y + drop, l.h[i] * Math.min(1, d / (r * .8 + 6))]; };
        for (const [c, dy, q] of [['#b9d0f2', 5, .55], ['#fff', 2.5, 1]]) { g.fillStyle = c; g.beginPath(); for (let i = 1; i < m; i++) { const [x, y, h] = top(i); i === 1 ? g.moveTo(x, y + 2) : 0; const [X, Y, K] = top(Math.min(m - 1, i + 1)); g.quadraticCurveTo(x, y - h * q, (x + X) / 2, (y + Y) / 2 - (h + K) / 2 * q); } for (let i = m - 1; i > 0; i--) { const [x, y, h] = top(i); g.lineTo(x, y + dy + (i % 5 === 2 ? h * .5 : h * .12)); } g.fill(); } }
    } };
}
