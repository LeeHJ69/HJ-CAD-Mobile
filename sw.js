/* HJ-CAD Mobile - 오프라인 실행 (서비스 워커)
   Ver 1.00 (2026-12-31 최초 작성) 작성자: Lee Ho Jeong
   Ver 2.00 (2026-12-31 10:55) 새 파일 5개 (hj-auto3d · hj-mech-tables · hj-mech · hj-pcons · hj-lisp) 캐시
   Ver 2.01 (2026-12-31 11:02) 새 판을 받을 때 브라우저의 HTTP 캐시를 거치지 않고 서버에서 직접 받음 (cache: 'reload')
     - 2.00 에서는 GitHub Pages 가 10분 동안 캐시를 허락해, 새 판 캐시에 예전(1.00) 파일이 담겨 Ver 1.00 이 계속 보이던 문제
     · index.html · sw.js 는 서버에 먼저 물어봄 (인터넷이 없을 때만 저장본) → 다음 판부터는 껐다 켜기 한 번이면 바뀜
   Ver 2.02 (2026-12-31 11:11) 메인 화면 판 표시 (index.html · hj-app.js)
   Ver 2.03 (2026-12-31 11:22) 위쪽 막대 새로 만들기 · 저장 · 종료 단추 (index.html · hj-app.js)
   Ver 2.04 (2026-12-31 12:42) 가로모드 · 도구 막대 접기 (index.html · hj-app.js)
   Ver 3.00 (2026-12-31 15:25) 3차판 새 파일 7개 (hj-icons · hj-ui3 · hj-draw3 · hj-edit3 · hj-anno3 · hj-misc3 · hj-mech3) 캐시
   Ver 3.01 (2026-12-31 17:45) 손가락 조작 다듬기 (hj-app · hj-tools · hj-anno3) - 새 파일 없음
   Ver 3.02 (2026-12-31 18:11) 자르기 · 연장 범위(상자 · 울타리)로 여러 개, 스플라인 · 타원 자르기 (hj-app · hj-tools · hj-core) - 새 파일 없음
   Ver 3.03 (2027-01-01 17:06) 숫자 칸 앱 자판 (− + 부호 바꾸기 · 다음 칸) - 공차 아래 허용차 음수 입력 (hj-app · index.html) - 새 파일 없음
   Ver 3.04 (2027-01-01 18:21) 아이폰 가로모드 숫자 자판 누르는 자리 어긋남 고침 - 칸에 포커스 안 줌 (hj-app) - 새 파일 없음
   새 판을 올리면 VERSION 을 바꿔 주세요 → 다음 실행 때 새 파일로 바뀜 */
const VERSION = 'hjcad-m-3.04';
const CORE = ['./', './index.html', './manifest.webmanifest', './js/hj-skel.js', './js/hj-core.js', './js/hj-dxf.js', './js/hj-render.js', './js/hj-dim.js', './js/hj-tools.js', './js/hj-pdfin.js', './js/hj-3d.js', './js/hj-auto3d.js', './js/hj-mech-tables.js', './js/hj-mech.js', './js/hj-pcons.js', './js/hj-lisp.js', './js/hj-icons.js', './js/hj-ui3.js', './js/hj-draw3.js', './js/hj-edit3.js', './js/hj-anno3.js', './js/hj-misc3.js', './js/hj-mech3.js', './js/hj-app.js',
  './templates/A3L.dxf', './templates/A4L.dxf', './icons/icon-192.png', './icons/apple-touch-icon.png'];
const LAZY = ['./vendor/libredwg/dist/libredwg-web.js', './vendor/libredwg/wasm/libredwg-web.js', './vendor/libredwg/wasm/libredwg-web.wasm', './vendor/pdfjs/pdf.min.js', './vendor/pdfjs/pdf.worker.min.js'];
// 서버에서 직접 (HTTP 캐시를 거치지 않음)
const fresh = u => fetch(new Request(u, { cache: 'reload' })).then(r => { if (!r.ok) throw new Error(u + ' ' + r.status); return r; });
const fill = (c, list) => Promise.all(list.map(u => fresh(u).then(r => c.put(u, r))));
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => fill(c, CORE).then(() => fill(c, LAZY).catch(() => {}))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url); if (url.origin !== location.origin) return;
  // 첫 화면 (index.html) 은 서버에 먼저 → 실패하면 저장본
  if (req.mode === 'navigate' || /\/(index\.html)?$/.test(url.pathname)) {
    e.respondWith(fetch(new Request(req.url, { cache: 'no-cache' })).then(res => { if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put('./index.html', copy)); } return res; }).catch(() => caches.match('./index.html')));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(hit => hit || fetch(req).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
    return res;
  }).catch(() => caches.match('./index.html'))));
});
