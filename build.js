// node build.js: makes docs/, the offline home screen version that GitHub Pages serves.
import fs from 'fs'; import crypto from 'crypto';
fs.rmSync('docs', { recursive: true, force: true }); fs.mkdirSync('docs/lib', { recursive: true }); fs.mkdirSync('docs/fonts');
for (const f of fs.readdirSync('site')) fs.copyFileSync('site/' + f, 'docs/' + f);
fs.copyFileSync('pwa.js', 'docs/pwa.js');
const contact = fs.readFileSync('site/config.js', 'utf8').match(/CONTACT = '([^']*)'/)[1];
for (const f of ['privacy.html', 'terms.html']) contact ? fs.writeFileSync('docs/' + f, fs.readFileSync('site/' + f, 'utf8').replaceAll('{{CONTACT}}', contact)) : fs.rmSync('docs/' + f);
const t = 'node_modules/three/'; fs.copyFileSync(t + 'build/three.module.js', 'docs/lib/three.module.js'); fs.copyFileSync(t + 'build/three.core.js', 'docs/lib/three.core.js'); fs.copyFileSync(t + 'examples/jsm/utils/BufferGeometryUtils.js', 'docs/lib/BufferGeometryUtils.js'); fs.copyFileSync(t + 'LICENSE', 'docs/lib/three-LICENSE.txt');
const fonts = [['Lilita One', 400, 'lilita-one'], ['Nunito', 700, 'nunito'], ['Nunito', 800, 'nunito']]; let css = '';
for (const [n, w, d] of fonts) { const f = `${d}-latin-${w}-normal.woff2`; fs.copyFileSync(`node_modules/@fontsource/${d}/files/${f}`, 'docs/fonts/' + f); fs.copyFileSync(`node_modules/@fontsource/${d}/LICENSE`, `docs/fonts/${d}-LICENSE.txt`); css += `@font-face{font-family:"${n}";font-weight:${w};font-display:swap;src:url(fonts/${f}) format("woff2")}\n`; }
let h = fs.readFileSync('site/index.html', 'utf8'); const rep = (a, b) => { const n = h.replace(a, b); if (n === h) throw Error('not found: ' + a); h = n; };
rep(/<link rel="stylesheet"[^>]*>\n<style>/, `<meta name="theme-color" content="#173a8c">
<meta name="description" content="Pull back the toy car, let go, park it. Nine new tables every day.">
<meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="par.car"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<link rel="manifest" href="manifest.webmanifest"><link rel="apple-touch-icon" href="icon-180.png"><link rel="icon" type="image/png" href="icon-192.png">
<style>
${css}#install{margin:12px auto 0;max-width:34ch;font-size:14px;color:var(--soft)}`);
rep(/<meta name="claude:search"[^>]*>\n/, ''); rep('initial-scale=1', 'initial-scale=1,viewport-fit=cover');
rep(/<script type="importmap">.*<\/script>/, '<script type="importmap">{"imports":{"three":"./lib/three.module.js","three/addons/utils/":"./lib/"}}</script>');
rep('<script type="module" src="./main.js"></script>', '<script type="module" src="./main.js"></script>\n<script type="module" src="./pwa.js"></script>');
fs.writeFileSync('docs/index.html', h); fs.writeFileSync('docs/.nojekyll', '');
fs.writeFileSync('docs/manifest.webmanifest', JSON.stringify({ name: 'par.car', short_name: 'par.car', id: './', start_url: './', scope: './', display: 'standalone', orientation: 'portrait', background_color: '#173a8c', theme_color: '#173a8c', icons: [192, 512].map(s => ({ src: `icon-${s}.png`, sizes: `${s}x${s}`, type: 'image/png', purpose: 'any' })) }, null, 1));
for (const s of [180, 192, 512]) fs.copyFileSync(`icons/icon-${s}.png`, `docs/icon-${s}.png`);
const list = fs.readdirSync('docs', { recursive: true }).filter(f => fs.statSync('docs/' + f).isFile() && !/LICENSE|nojekyll|sw\.js/.test(f)).sort(), sum = crypto.createHash('sha1'); for (const f of list) sum.update(fs.readFileSync('docs/' + f));
fs.writeFileSync('docs/sw.js', `// Keeps the whole game on the device. A new build gets a new name and takes over on the next open.
const NAME = 'pullback-${sum.digest('hex').slice(0, 10)}', FILES = ${JSON.stringify(['./', ...list])};
addEventListener('install', e => e.waitUntil(caches.open(NAME).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => skipWaiting())));
addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('pullback-') && n !== NAME).map(n => caches.delete(n)))).then(() => clients.claim())));
addEventListener('fetch', e => { if (e.request.method === 'GET' && new URL(e.request.url).origin === location.origin) e.respondWith(caches.open(NAME).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request))); });
`);
console.log('docs/', list.length, 'files');
