// Everything you see: tables, clutter and the toy car, built from simple shapes.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const mat = (color, o) => new THREE.MeshLambertMaterial({ color, ...o });
const box = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z), cyl = (a, b, h, n = 28) => new THREE.CylinderGeometry(a, b, h, n);
const mesh = (g, m, cast = true) => { const o = new THREE.Mesh(g, m); o.castShadow = cast; o.receiveShadow = true; return o; };
function pic(w, h, f, rep) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }

export const THEMES = [
  { name: 'Breakfast table', bg: '#2a63b8', edge: '#d98f1f', car: '#e23b2e', books: ['#e23b2e', '#1fa39a', '#7c4bc0'], line: '#1c2340',
    top: () => pic(256, 256, (g) => { g.fillStyle = '#ffce45'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 60; i++) { g.save(); g.translate(Math.random() * 256, Math.random() * 256); g.rotate(Math.random() * 6); g.fillStyle = ['#ffdf85', '#f5b92e', '#fff0bd'][i % 3]; g.fillRect(-7, -1.5, 14, 3); g.restore(); } }, 1),
    floor: () => pic(256, 256, (g) => { g.fillStyle = '#2a63b8'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#3370c9'; g.fillRect(0, 0, 128, 128); g.fillRect(128, 128, 128, 128); }, 1) },
  { name: 'Craft desk', bg: '#5a2f63', edge: '#0f4a3d', car: '#ff8a1f', books: ['#ffcf3f', '#ef4f6b', '#4aa8ff'], line: '#fff',
    top: () => pic(256, 256, (g) => { g.fillStyle = '#1c8069'; g.fillRect(0, 0, 256, 256); g.strokeStyle = 'rgba(255,255,255,.2)'; g.lineWidth = 2; for (let i = 0; i <= 256; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.moveTo(0, i); g.lineTo(256, i); g.stroke(); } g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 3; g.strokeRect(0, 0, 256, 256); }, 1),
    floor: () => pic(256, 256, (g) => { g.fillStyle = '#5a2f63'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#66386f'; for (let i = 0; i < 4; i++) g.fillRect(0, i * 64, 256, 60); }, 1) },
  { name: 'Picnic', bg: '#4f9a3a', edge: '#b3261f', car: '#2f6df0', books: ['#2f6df0', '#ffcf3f', '#263238'], line: '#1d2a5c',
    top: () => pic(256, 256, (g) => { g.fillStyle = '#fff7f2'; g.fillRect(0, 0, 256, 256); g.fillStyle = 'rgba(224,58,48,.42)'; for (const i of [0, 128]) { g.fillRect(i, 0, 64, 256); g.fillRect(0, i, 256, 64); } }, 1),
    floor: () => pic(256, 256, (g) => { g.fillStyle = '#4f9a3a'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 260; i++) { g.fillStyle = i % 2 ? '#5aa844' : '#468c33'; g.fillRect(Math.random() * 256, Math.random() * 256, 3, 10); } }, 1) },
];
function worldUV(g, k) { const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv; for (let i = 0; i < p.count; i++) if (Math.abs(n.getY(i)) > .5) u.setXY(i, p.getX(i) / k, p.getZ(i) / k); else u.setXY(i, .02, .02); return g; }

export function toyCar(color) {
  const o = new THREE.Group(), body = new THREE.Group(), paint = mat(color), dark = mat('#20242c');
  const round = (w, h, d, r) => { const s = new THREE.Shape(); s.moveTo(-w / 2 + r, -d / 2); s.lineTo(w / 2 - r, -d / 2); s.quadraticCurveTo(w / 2, -d / 2, w / 2, -d / 2 + r); s.lineTo(w / 2, d / 2 - r); s.quadraticCurveTo(w / 2, d / 2, w / 2 - r, d / 2); s.lineTo(-w / 2 + r, d / 2); s.quadraticCurveTo(-w / 2, d / 2, -w / 2, d / 2 - r); s.lineTo(-w / 2, -d / 2 + r); s.quadraticCurveTo(-w / 2, -d / 2, -w / 2 + r, -d / 2); return new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelSize: .035, bevelThickness: .035, bevelSegments: 2, curveSegments: 5 }).rotateX(-Math.PI / 2); };
  // the nose points along +x
  body.add(mesh(round(1.12, .2, .6, .16).translate(0, .16, 0), paint), mesh(round(.58, .19, .5, .12).translate(-.08, .42, 0), mat('#d9f2ff')), mesh(round(.44, .03, .42, .1).translate(-.08, .64, 0), paint));
  body.add(mesh(mergeGeometries([box(1.13, .012, .09, 0, .4, .09), box(1.13, .012, .09, 0, .4, -.09)]), mat('#fff')), mesh(mergeGeometries([box(.05, .1, .14, .6, .27, .2), box(.05, .1, .14, .6, .27, -.2)]), mat('#fff6c8', { emissive: '#665c22' })), mesh(mergeGeometries([box(.05, .1, .14, -.6, .27, .2), box(.05, .1, .14, -.6, .27, -.2)]), mat('#c01818')));
  const wheels = []; for (const x of [-.34, .34]) for (const z of [-.33, .33]) { const w = new THREE.Group(); w.add(mesh(cyl(.17, .17, .14, 18).rotateX(Math.PI / 2), dark), mesh(cyl(.08, .08, .16, 6).rotateX(Math.PI / 2), mat('#f4f4f4'))); w.position.set(x, .17, z); wheels.push(w); o.add(w); }
  const key = new THREE.Group(), kg = mergeGeometries([cyl(.035, .035, .26, 8).rotateZ(Math.PI / 2).translate(-.1, 0, 0), new THREE.TorusGeometry(.1, .035, 8, 16).rotateY(Math.PI / 2).translate(-.25, .11, 0), new THREE.TorusGeometry(.1, .035, 8, 16).rotateY(Math.PI / 2).translate(-.25, -.11, 0)]);
  key.add(mesh(kg, mat('#ffd23f'))); key.position.set(-.6, .42, 0); body.add(key); o.add(body);
  o.userData = { body, wheels, key, paint }; return o;
}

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
  const fl = T.floor(); fl.repeat.set(26, 26); const floor = new THREE.Mesh(new THREE.PlaneGeometry(160, 160).rotateX(-Math.PI / 2).translate(0, -7.5, -8), mat('#fff', { map: fl })); floor.receiveShadow = true; g.add(floor);
  const ptx = pic(256, 256, (c) => { c.strokeStyle = T.line; c.fillStyle = T.line; c.lineWidth = 16; c.lineJoin = 'round'; c.setLineDash([44, 18]); c.strokeRect(16, 16, 224, 224); c.font = '700 150px "Lilita One",Arial,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('P', 128, 138); });
  const spot = put(new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.9).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: ptx, transparent: true })), L.spot.x, L.spot.y, 0, .012);
  const ring = put(new THREE.Mesh(new THREE.RingGeometry(1.02, 1.12, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: T.line, transparent: true })), L.spot.x, L.spot.y, 0, .014);
  L.patches.forEach(p => put(blob(p), p.x, p.y, p.a, .008)); L.ramps.forEach(r => put(wedge(r), r.x, r.y, r.a)); L.obs.forEach((o, i) => put(MAKE[o.k](o, T, i), o.x, o.y, o.a || 0));
  L.movers.forEach(m => { const o = mouseToy(); g.add(o); movers.push(o); });
  return { g, spot, ring, movers, dispose() { g.traverse(o => { o.geometry?.dispose(); if (o.material) { o.material.map?.dispose(); o.material.dispose(); } }); } };
}
