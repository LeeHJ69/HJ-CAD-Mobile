/* HJ-CAD Mobile - 오프라인 실행 (서비스 워커)
   Ver 1.00 (2026-12-31 최초 작성) 작성자: Lee Ho Jeong
   Ver 2.00 (2026-12-31 10:55) 새 파일 5개 (hj-auto3d · hj-mech-tables · hj-mech · hj-pcons · hj-lisp) 캐시
   새 판을 올리면 VERSION 을 바꿔 주세요 → 다음 실행 때 새 파일로 바뀜 */
const VERSION = 'hjcad-m-2.00';
const CORE = ['./', './index.html', './manifest.webmanifest', './js/hj-skel.js', './js/hj-core.js', './js/hj-dxf.js', './js/hj-render.js', './js/hj-dim.js', './js/hj-tools.js', './js/hj-pdfin.js', './js/hj-3d.js', './js/hj-auto3d.js', './js/hj-mech-tables.js', './js/hj-mech.js', './js/hj-pcons.js', './js/hj-lisp.js', './js/hj-app.js',
  './templates/A3L.dxf', './templates/A4L.dxf', './icons/icon-192.png', './icons/apple-touch-icon.png'];
const LAZY = ['./vendor/libredwg/dist/libredwg-web.js', './vendor/libredwg/wasm/libredwg-web.js', './vendor/libredwg/wasm/libredwg-web.wasm', './vendor/pdfjs/pdf.min.js', './vendor/pdfjs/pdf.worker.min.js'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE).then(() => c.addAll(LAZY).catch(() => {}))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(hit => hit || fetch(req).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
    return res;
  }).catch(() => caches.match('./index.html'))));
});
