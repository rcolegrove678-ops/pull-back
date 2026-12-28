// Everything you see: tables, clutter and the toy car, built from simple shapes.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { byId } from './items.js';
const mat = (color, o) => new THREE.MeshLambertMaterial({ color, ...o });
const box = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z), cyl = (a, b, h, n = 28) => new THREE.CylinderGeometry(a, b, h, n);
const mesh = (g, m, cast = true) => { const o = new THREE.Mesh(g, m); o.castShadow = cast; o.receiveShadow = true; return o; };
function pic(w, h, f, rep) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }

const SNOWY = document.documentElement.dataset.season === 'winter';
export const THEMES = [
  { name: 'Breakfast table', bg: '#2a63b8', edge: '#d98f1f', car: '#e23b2e', books: ['#e23b2e', '#1fa39a', '#7c4bc0'], line: '#1c2340',
    top: () => pic(256, 256, (g) => { g.fillStyle = '#ffce45'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 60; i++) { g.save(); g.translate(Math.random() * 256, Math.random() * 256); g.rotate(Math.random() * 6); g.fillStyle = ['#ffdf85', '#f5b92e', '#fff0bd'][i % 3]; g.fillRect(-7, -1.5, 14, 3); g.restore(); } }, 1),
    floor: () => pic(256, 256, (g) => { g.fillStyle = '#2a63b8'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#3370c9'; g.fillRect(0, 0, 128, 128); g.fillRect(128, 128, 128, 128); }, 1) },
  { name: 'Craft desk', bg: '#5a2f63', edge: '#0f4a3d', car: '#ff8a1f', books: ['#ffcf3f', '#ef4f6b', '#4aa8ff'], line: '#fff',
    top: () => pic(256, 256, (g) => { g.fillStyle = '#1c8069'; g.fillRect(0, 0, 256, 256); g.strokeStyle = 'rgba(255,255,255,.2)'; g.lineWidth = 2; for (let i = 0; i <= 256; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.moveTo(0, i); g.lineTo(256, i); g.stroke(); } g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 3; g.strokeRect(0, 0, 256, 256); }, 1),
    floor: () => pic(256, 256, (g) => { g.fillStyle = '#5a2f63'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#66386f'; for (let i = 0; i < 4; i++) g.fillRect(0, i * 64, 256, 60); }, 1) },
  { name: SNOWY ? 'Snowy picnic' : 'Picnic', outdoors: 1, bg: SNOWY ? '#c9dcf5' : '#4f9a3a', edge: '#b3261f', car: '#2f6df0', books: ['#2f6df0', '#ffcf3f', '#263238'], line: '#1d2a5c',
    top: () => pic(256, 256, (g) => { g.fillStyle = '#fff7f2'; g.fillRect(0, 0, 256, 256); g.fillStyle = 'rgba(224,58,48,.42)'; for (const i of [0, 128]) { g.fillRect(i, 0, 64, 256); g.fillRect(0, i, 256, 64); } }, 1),
    floor: () => SNOWY ? pic(256, 256, (g) => { g.fillStyle = '#dfeafa'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 70; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.55)' : 'rgba(170,196,235,.28)'; g.beginPath(); g.ellipse(20 + Math.random() * 216, 14 + Math.random() * 228, 6 + Math.random() * 14, 3 + Math.random() * 7, 0, 0, 7); g.fill(); } }, 1) : pic(256, 256, (g) => { g.fillStyle = '#4f9a3a'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 260; i++) { g.fillStyle = i % 2 ? '#5aa844' : '#468c33'; g.fillRect(Math.random() * 256, Math.random() * 256, 3, 10); } }, 1) },
];
function worldUV(g, k) { const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv; for (let i = 0; i < p.count; i++) if (Math.abs(n.getY(i)) > .5) u.setXY(i, p.getX(i) / k, p.getZ(i) / k); else u.setXY(i, .02, .02); return g; }

export function toyCar(themeColor, wear = {}) {
  const it = k => byId[wear[k]], color = it('paint')?.v || themeColor, pat = it('pattern')?.id.slice(8), rims = it('wheels')?.v || ['#20242c', '#f4f4f4'];
  const o = new THREE.Group(), body = new THREE.Group(), paint = mat(color, wear.paint === 'paint-chrome' ? { emissive: '#39424d' } : wear.paint === 'paint-gold' ? { emissive: '#5a3a00' } : {}), dark = mat(rims[0]);
  const round = (w, h, d, r) => { const s = new THREE.Shape(); s.moveTo(-w / 2 + r, -d / 2); s.lineTo(w / 2 - r, -d / 2); s.quadraticCurveTo(w / 2, -d / 2, w / 2, -d / 2 + r); s.lineTo(w / 2, d / 2 - r); s.quadraticCurveTo(w / 2, d / 2, w / 2 - r, d / 2); s.lineTo(-w / 2 + r, d / 2); s.quadraticCurveTo(-w / 2, d / 2, -w / 2, d / 2 - r); s.lineTo(-w / 2, -d / 2 + r); s.quadraticCurveTo(-w / 2, -d / 2, -w / 2 + r, -d / 2); return new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelSize: .035, bevelThickness: .035, bevelSegments: 2, curveSegments: 5 }).rotateX(-Math.PI / 2); };
  // the nose points along +x
  body.add(mesh(round(1.12, .2, .6, .16).translate(0, .16, 0), paint), mesh(round(.58, .19, .5, .12).translate(-.08, .42, 0), mat('#d9f2ff')), mesh(round(.44, .03, .42, .1).translate(-.08, .64, 0), paint));
  if (!pat) body.add(mesh(mergeGeometries([box(1.13, .012, .09, 0, .4, .09), box(1.13, .012, .09, 0, .4, -.09)]), mat(color === '#f7f7f4' ? '#e23b2e' : '#fff')));
  else if (pat !== 'plain') { const m = new THREE.MeshLambertMaterial({ map: pattern(pat, color), transparent: true }); body.add(new THREE.Mesh(new THREE.PlaneGeometry(1.14, .62).rotateX(-Math.PI / 2).translate(0, .404, 0), m), new THREE.Mesh(new THREE.PlaneGeometry(.46, .42).rotateX(-Math.PI / 2).translate(-.08, .712, 0), m)); }
  body.add( mesh(mergeGeometries([box(.05, .1, .14, .6, .27, .2), box(.05, .1, .14, .6, .27, -.2)]), mat('#fff6c8', { emissive: '#665c22' })), mesh(mergeGeometries([box(.05, .1, .14, -.6, .27, .2), box(.05, .1, .14, -.6, .27, -.2)]), mat('#c01818')));
  const wheels = []; for (const x of [-.34, .34]) for (const z of [-.33, .33]) { const w = new THREE.Group(); w.add(mesh(cyl(.17, .17, .14, 18).rotateX(Math.PI / 2), dark), mesh(cyl(.08, .08, .16, 6).rotateX(Math.PI / 2), mat(rims[1]))); w.position.set(x, .17, z); wheels.push(w); o.add(w); }
  const key = new THREE.Group(), kg = mergeGeometries([cyl(.035, .035, .26, 8).rotateZ(Math.PI / 2).translate(-.1, 0, 0), new THREE.TorusGeometry(.1, .035, 8, 16).rotateY(Math.PI / 2).translate(-.25, .11, 0), new THREE.TorusGeometry(.1, .035, 8, 16).rotateY(Math.PI / 2).translate(-.25, -.11, 0)]);
  key.add(mesh(kg, mat('#ffd23f'))); key.position.set(-.6, .42, 0); body.add(key); o.add(body);
  let prop = null; if (it('topper')) { const t = TOPPERS[it('topper').id.slice(7)](); t.position.set(-.08, .71, 0); body.add(t); prop = t.userData.prop; }
  o.userData = { body, wheels, key, prop }; return o;
}
function pattern(k, base) {
  const light = ['#ffd21f', '#f7f7f4', '#cfd8e2'].includes(base), a = light ? '#1c2340' : '#fff';
  return pic(256, 140, (g, w, h) => {
    g.fillStyle = g.strokeStyle = a; g.beginPath(); g.roundRect(4, 4, w - 8, h - 8, 34); g.clip(); g.beginPath();
    const star = (x, y, r) => { g.beginPath(); for (let i = 0; i < 10; i++) { const q = i * Math.PI / 5 - 1.57, m = i % 2 ? r * .45 : r; g.lineTo(x + Math.cos(q) * m, y + Math.sin(q) * m); } g.fill(); };
    if (k === 'dots') for (let x = 0; x < 9; x++) for (let y = 0; y < 5; y++) { g.beginPath(); g.arc(x * 34 + (y % 2) * 17, y * 32 + 8, 9, 0, 7); g.fill(); }
    if (k === 'checks') for (let x = 0; x < 11; x++) for (let y = 0; y < 6; y++) if ((x + y) % 2) g.fillRect(x * 24, y * 24, 24, 24);
    if (k === 'stars') for (const [x, y, r] of [[34, 40, 20], [36, 104, 14], [92, 70, 16], [128, 34, 13], [130, 106, 15], [176, 100, 14], [206, 38, 20], [230, 98, 17]]) star(x, y, r);
    if (k === 'zigzag') { g.lineWidth = 15; for (const y of [42, 98]) { g.beginPath(); for (let x = -1; x < 10; x++) g.lineTo(x * 28, y + (x % 2 ? 14 : -14)); g.stroke(); } }
    if (k === 'hearts') for (const [x, y] of [[36, 38], [42, 100], [96, 66], [150, 66], [204, 38], [212, 100]]) { g.fillStyle = light ? '#e23b2e' : '#fff'; g.beginPath(); g.arc(x - 8, y - 5, 10, 0, 7); g.arc(x + 8, y - 5, 10, 0, 7); g.fill(); g.beginPath(); g.moveTo(x - 17, y); g.lineTo(x + 17, y); g.lineTo(x, y + 20); g.fill(); }
    if (k === 'flames') for (const [c, s] of [['#ffd21f', 1], ['#ff7a1a', .72], ['#fff3b0', .4]]) { g.fillStyle = c; g.beginPath(); g.moveTo(256, 0); for (const [x, y] of [[90, 14], [170, 34], [50, 52], [160, 70], [50, 88], [170, 106], [90, 126]]) g.lineTo(256 - (256 - x) * s, y); g.lineTo(256, 140); g.fill(); }
    if (k === 'bolt') { g.fillStyle = light ? '#7c4bc0' : '#ffe14a'; g.beginPath(); for (const [x, y] of [[250, 60], [150, 22], [164, 56], [6, 40], [116, 118], [104, 84]]) g.lineTo(x, y); g.fill(); }
  });
}
const ball = (r, x, y, z, sx = 1, sy = 1, sz = 1) => new THREE.SphereGeometry(r, 18, 14).scale(sx, sy, sz).translate(x, y, z), cone = (r, h, y, n = 24) => new THREE.ConeGeometry(r, h, n).translate(0, y, 0);
const made = (...p) => { const g = new THREE.Group(); for (const [geo, c, o] of p) g.add(mesh(geo, mat(c, o))); return g; };
const TOPPERS = {
  duck: () => made([mergeGeometries([ball(.2, -.03, .15, 0, 1.25, .85, 1), ball(.13, .12, .37, 0), ball(.08, -.25, .22, 0, 1.2, .8, .9)]), '#ffd21f'], [ball(.06, .26, .35, 0, 1.3, .55, 1.1), '#ff7a1a'], [mergeGeometries([ball(.022, .2, .42, .08), ball(.022, .2, .42, -.08)]), '#15181e']),
  cone: () => made([box(.42, .04, .42, 0, .02), '#ff6a1a'], [cone(.17, .5, .28), '#ff6a1a'], [cyl(.082, .118, .11).translate(0, .28, 0), '#fff']),
  party: () => made([cone(.19, .48, .24), '#ff4f9a'], [mergeGeometries([new THREE.TorusGeometry(.13, .02, 6, 22).rotateX(Math.PI / 2).translate(0, .15, 0), new THREE.TorusGeometry(.075, .02, 6, 22).rotateX(Math.PI / 2).translate(0, .3, 0)]), '#ffd21f'], [ball(.07, 0, .5, 0), '#45b4ff']),
  donut: () => { const g = made([new THREE.TorusGeometry(.17, .09, 12, 26).rotateX(Math.PI / 2).translate(0, .09, 0), '#e0a460'], [new THREE.TorusGeometry(.17, .088, 12, 26).rotateX(Math.PI / 2).scale(1, .8, 1).translate(0, .125, 0), '#ff7fb6']); for (let i = 0; i < 9; i++) g.add(mesh(box(.05, .02, .018).rotateY(i * 2).translate(Math.cos(i * .7) * .17, .2, Math.sin(i * .7) * .17), mat(['#fff', '#ffd21f', '#45b4ff'][i % 3]))); return g; },
  surf: () => made([ball(.5, .05, .1, 0, 1.25, .07, .32), '#3fcf9b'], [ball(.5, .05, .108, 0, 1.2, .07, .07), '#fff'], [mergeGeometries([box(.05, .1, .3, -.12, .03), box(.05, .1, .3, .15, .03)]), '#20242c']),
  cactus: () => made([cyl(.12, .09, .15).translate(0, .075, 0), '#d8693a'], [mergeGeometries([new THREE.CapsuleGeometry(.075, .26, 6, 14).translate(0, .32, 0), new THREE.CapsuleGeometry(.04, .1, 5, 10).translate(0, .4, .15), new THREE.CapsuleGeometry(.04, .08, 5, 10).rotateX(Math.PI / 2).translate(0, .33, .1), new THREE.CapsuleGeometry(.04, .08, 5, 10).translate(0, .32, -.15), new THREE.CapsuleGeometry(.04, .08, 5, 10).rotateX(Math.PI / 2).translate(0, .26, -.1)]), '#39a657'], [ball(.05, 0, .55, 0), '#ff7fb6']),
  egg: () => made([mergeGeometries([ball(.22, 0, .03, 0, 1.1, .16, 1), ball(.14, .14, .025, .1, 1, .18, 1), ball(.13, -.14, .025, -.1, 1, .18, 1)]), '#fff'], [ball(.11, .01, .05, 0, 1, .7, 1), '#ffb81f']),
  prop: () => { const g = made([new THREE.SphereGeometry(.2, 20, 10, 0, 7, 0, 1.57), '#e23b2e'], [cyl(.02, .02, .16, 8).translate(0, .26, 0), '#20242c']), p = mesh(mergeGeometries([box(.56, .02, .08), box(.08, .02, .56)]), mat('#ffd21f')); p.position.y = .34; g.add(p); g.userData.prop = p; return g; },
  crown: () => { const g = [cyl(.19, .17, .14, 20).translate(0, .08, 0)], j = []; for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; g.push(new THREE.ConeGeometry(.06, .18, 8).translate(Math.cos(a) * .15, .22, Math.sin(a) * .15)); j.push(ball(.032, Math.cos(a) * .15, .32, Math.sin(a) * .15)); } return made([mergeGeometries(g), '#ffc62b', { emissive: '#4a3000' }], [mergeGeometries(j), '#e23b2e']); },
  rocket: () => made([new THREE.CapsuleGeometry(.1, .36, 6, 18).rotateZ(Math.PI / 2).translate(0, .16, 0), '#f7f7f4'], [mergeGeometries([new THREE.ConeGeometry(.1, .2, 18).rotateZ(-Math.PI / 2).translate(.32, .16, 0), box(.16, .02, .42, -.2, .16), box(.16, .2, .02, -.2, .26)]), '#e23b2e'], [new THREE.ConeGeometry(.07, .24, 12).rotateZ(Math.PI / 2).translate(-.38, .16, 0), '#ff9a1f', { emissive: '#aa4400' }]),
};
export function giftBox(chute) {
  const g = new THREE.Group(), lid = new THREE.Group(); g.add(mesh(box(.62, .46, .62, 0, .23), mat('#7c4bc0')), mesh(mergeGeometries([box(.14, .47, .64, 0, .235), box(.64, .47, .14, 0, .235)]), mat('#ffd21f')));
  lid.add(mesh(box(.7, .13, .7, 0, .065), mat('#9466d6')), mesh(mergeGeometries([box(.15, .14, .72, 0, .067), box(.72, .14, .15, 0, .067), new THREE.TorusGeometry(.11, .035, 8, 18).scale(1.2, 1, 1).translate(.13, .2, 0), new THREE.TorusGeometry(.11, .035, 8, 18).scale(1.2, 1, 1).translate(-.13, .2, 0)]), mat('#ffd21f'))); lid.position.y = .46; g.add(lid); g.userData.lid = lid;
  if (chute) { const c = new THREE.Group(), pts = []; for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; pts.push(new THREE.Vector3(0, .6, 0), new THREE.Vector3(Math.cos(a) * .8, 1.7, Math.sin(a) * .8)); } c.add(mesh(new THREE.SphereGeometry(.85, 24, 10, 0, 7, 0, 1.3).scale(1, .75, 1).translate(0, 1.5, 0), mat('#ff4f6b', { side: THREE.DoubleSide })), new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: '#fff' }))); g.add(c); g.userData.chute = c; }
  return g;
}
export function drop(o) { o.traverse(q => { q.geometry?.dispose(); if (q.material) { q.material.map?.dispose(); q.material.dispose(); } }); o.removeFromParent(); }

const MAKE = {
  book(o, T, i) { const c = mat(T.books[i % 3]), g = new THREE.Group(); g.add(mesh(box(o.w, .07, o.d, 0, .035), c), mesh(box(o.w, .07, o.d, 0, o.h - .035), c), mesh(box(o.w, o.h, .07, 0, o.h / 2, o.d / 2 - .035), c), mesh(box(o.w - .1, o.h - .14, o.d - .1, 0, o.h / 2, -.03), mat('#fffaf0')), mesh(box(Math.min(1.4, o.w * .4), .012, o.d * .3, 0, o.h + .004), mat('#fff', { transparent: true, opacity: .75 }), false)); return g; },
  rim(o) { return mesh(box(o.w, o.h, o.d, 0, o.h / 2), mat('#e8b36a')); },
  pencil(o) { const g = new THREE.Group(), L = o.w; g.add(mesh(cyl(.12, .12, L - .5, 6).rotateZ(Math.PI / 2).translate(-.05, .12, 0), mat('#ff9a1f')), mesh(new THREE.ConeGeometry(.12, .3, 6).rotateZ(-Math.PI / 2).translate(L / 2 - .15, .12, 0), mat('#f3d3a2')), mesh(cyl(.12, .12, .22, 12).rotateZ(Math.PI / 2).translate(-L / 2 + .1, .12, 0), mat('#ff7d95'))); return g; },
  eraser(o) { const g = new THREE.Group(); g.add(mesh(box(o.w * .62, o.h, o.d, -o.w * .19, o.h / 2), mat('#2f6df0')), mesh(box(o.w * .38, o.h * .94, o.d * .94, o.w * .31, o.h / 2), mat('#ff86a8'))); return g; },
  mug(o, T, i) { const c = mat(['#fff', '#ef4f6b', '#1fa39a'][i % 3]), g = new THREE.Group(); g.add(mesh(new THREE.LatheGeometry([[0, .02], [.5, .02], [.6, .12], [.62, 1.1], [.55, 1.1], [.53, .5]].map(p => new THREE.Vector2(...p)), 28), c), mesh(cyl(.54, .54, .02).translate(0, .92, 0), mat('#5b2f17'), false), mesh(new THREE.TorusGeometry(.27, .075, 8, 18).translate(.68, .58, 0), c)); c.side = THREE.DoubleSide; g.rotation.y = i * 1.7; return g; },
  can(o, T, i) { const g = new THREE.Group(); g.add(mesh(cyl(o.r, o.r, 1.2).translate(0, .6, 0), mat(['#e23b2e', '#2f6df0', '#1c8069'][i % 3])), mesh(cyl(o.r + .008, o.r + .008, .34).translate(0, .62, 0), mat('#fff'), false), mesh(cyl(o.r * .9, o.r, .08).translate(0, 1.24, 0), mat('#cfd6dd'))); return g; },
};
function wedge(r) { const s = new THREE.Shape(); s.moveTo(-r.l / 2, 0); s.lineTo(r.l / 2, 0); s.lineTo(r.l / 2, r.h); const g = new THREE.Group(); g.add(mesh(new THREE.ExtrudeGeometry(s, { depth: r.w, bevelEnabled: false }).translate(0, 0, -r.w / 2), mat('#d99a54')));
  const a = Math.atan2(r.h, r.l), t = pic(128, 128, (c) => { c.strokeStyle = '#fff'; c.lineWidth = 15; for (const x of [30, 70]) { c.beginPath(); c.moveTo(x, 28); c.lineTo(x + 30, 64); c.lineTo(x, 100); c.stroke(); } }); g.add(new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.3).rotateX(-Math.PI / 2).rotateZ(a).translate(-.01, r.h / 2 + .02, 0), new THREE.MeshBasicMaterial({ map: t, transparent: true }))); return g; }
function blob(p) { const n = 40, s = new THREE.Shape(); for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, k = 1 + .05 * Math.sin(a * 3 + p.x) + .04 * Math.sin(a * 5 + p.y); s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * p.rx * k, Math.sin(a) * p.ry * k); }
  const j = p.k === 'juice', g = new THREE.Group(); g.add(mesh(new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2), mat(j ? '#f0602a' : '#fff3a8', { transparent: true, opacity: j ? .92 : .95 }), false)); const h = new THREE.Mesh(new THREE.TorusGeometry(.7, .05, 6, 20, 1.6).rotateX(-Math.PI / 2).scale(p.rx * .9, 1, p.ry * .9), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: .7 })); h.scale.y = .1; h.position.y = .01; g.add(h); return g; }
export function mouseToy() { const g = new THREE.Group(), c = mat('#8f98a8'), p = mat('#ff9db5'); g.add(mesh(new THREE.SphereGeometry(.5, 20, 14).scale(1.15, .85, .9).translate(0, .36, 0), c), mesh(mergeGeometries([cyl(.19, .19, .06, 16).rotateZ(1.2).translate(.28, .78, .26), cyl(.19, .19, .06, 16).rotateZ(1.2).translate(.28, .78, -.26), new THREE.SphereGeometry(.08, 10, 8).translate(.6, .4, 0), new THREE.TorusGeometry(.36, .035, 6, 18, 2.6).rotateX(Math.PI / 2).translate(-.86, .16, 0)]), p), mesh(mergeGeometries([new THREE.SphereGeometry(.055, 8, 8).translate(.47, .55, .17), new THREE.SphereGeometry(.055, 8, 8).translate(.47, .55, -.17)]), mat('#15181e'))); return g; }

export function buildTable(L, T) {
  const g = new THREE.Group(), top = T.top(), tm = [mat('#fff', { map: top })], movers = [];
  const put = (o, x, y, a = 0, z = 0) => { o.position.set(x, z, -y); o.rotation.y = a; g.add(o); return o; };
  L.surf.forEach((s, i) => { const lift = i * -.003; const t = new THREE.Mesh(worldUV(box(s.w, .3, s.d, s.x, -.15 + lift, -s.y), 4), tm[0]); t.receiveShadow = true; g.add(t); g.add(mesh(box(s.w + .16, .3, s.d + .16, s.x, -.34 + lift, -s.y), mat(T.edge)));
    for (const a of [-1, 1]) for (const b of [-1, 1]) if (s.w > 3 && s.d > 3) g.add(mesh(box(.5, 7, .5, s.x + a * (s.w / 2 - .5), -4, -s.y + b * (s.d / 2 - .5)), mat(T.edge))); });
  const fl = T.floor(); fl.repeat.set(32, 32); const floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 200).rotateX(-Math.PI / 2).translate(0, -7.5, -24), mat('#fff', { map: fl })); floor.receiveShadow = true; g.add(floor);
  const ptx = pic(256, 256, (c) => { c.strokeStyle = T.line; c.fillStyle = T.line; c.lineWidth = 16; c.lineJoin = 'round'; c.setLineDash([44, 18]); c.strokeRect(16, 16, 224, 224); c.font = '700 150px "Lilita One",Arial,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('P', 128, 138); });
  const spot = put(new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.9).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: ptx, transparent: true })), L.spot.x, L.spot.y, 0, .012);
  const ring = put(new THREE.Mesh(new THREE.RingGeometry(1.02, 1.12, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: T.line, transparent: true })), L.spot.x, L.spot.y, 0, .014);
  L.patches.forEach(p => put(blob(p), p.x, p.y, p.a, .008)); L.ramps.forEach(r => put(wedge(r), r.x, r.y, r.a)); L.obs.forEach((o, i) => put(MAKE[o.k](o, T, i), o.x, o.y, o.a || 0));
  L.movers.forEach(m => { const o = mouseToy(); g.add(o); movers.push(o); });
  return { g, spot, ring, movers, dispose() { g.traverse(o => { o.geometry?.dispose(); if (o.material) { o.material.map?.dispose(); o.material.dispose(); } }); } };
}
