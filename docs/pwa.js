// Only in the home screen build: offline support, and how to install on an iPhone.
if ('serviceWorker' in navigator) {
  const had = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('./sw.js').then(r => document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => { }); })).catch(console.warn);
  // show a new version straight away, but never in the middle of a table
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && window.__pb?.mode === 'home') location.reload(); });
}
navigator.storage?.persist?.().catch(() => { });
const installed = navigator.standalone || matchMedia('(display-mode: standalone)').matches, ios = /iPhone|iPad/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
if (ios && !installed) {
  const p = document.createElement('p'); p.id = 'install'; p.textContent = 'Tap Share, then Add to Home Screen, before you start your streak.';
  document.getElementById('frontfoot').append(p);
}
