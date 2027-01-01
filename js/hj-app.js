/* HJ-CAD Mobile - 화면 · 조작 · 파일 · 패널 · 창 (iPhone · iPad · 마우스 · Apple Pencil)
   Ver 1.00 (2026-12-31 최초 작성) 작성자: Lee Ho Jeong
   Ver 2.00 (2026-12-31 10:55) 2차판
     · 두 손가락 톡 = 마우스 오른쪽 클릭 (명령 중 Enter, 명령이 없으면 메뉴: 반복 · 고른 것 편집 · 치수 Ø 붙이기/빼기 · 전체 보기 · 실행취소 · 옵션)
       iPad 마우스 · 트랙패드 오른쪽 단추도 같음 (끌면 화면 이동) · 창을 연 손가락의 뒤늦은 click 으로 창이 바로 닫히던 문제
     · 투상도 → 3D 자동 변환 (AUTO3D · A3D) · 기계요소 (HOLE · BOLT · MELEM · KEYWAY · BEARING · GEAR) ·
       파라메트릭 구속 (GC* · DC* · AUTOCONSTRAIN · PARAMETERS) · LISP (LISP 창 · APPLOAD · c: 명령) 연결 - 도구 막대 [기계] [구속] [LISP]
     · 명령 칸 추천 목록에 도구 막대 명령 · LISP 명령도
   Ver 2.01 (2026-12-31 11:02) 새 판으로 안 바뀌고 Ver 1.00 이 계속 보이던 문제 - 켤 때마다 새 판 확인 (updateViaCache none · update),
     새 판으로 바뀌면 화면을 한 번 자동으로 다시 읽음 (sw.js 2.01 과 함께)
   Ver 2.02 (2026-12-31 11:11) 메인 화면에 판 · 작성일 표시 - 그림 화면 오른쪽 아래와 시작 화면 제목 아래 'Ver 2.02 · 2026-12-31',
     메뉴(☰) 창 제목에도 판 번호 · 작성일
   Ver 2.03 (2026-12-31 11:22) 위쪽 막대에 새로 만들기 · 저장(DXF) · 종료(도면 닫기) 단추를 늘 보이게 (메뉴 옆),
     좁은 화면은 도면 탭을 둘째 줄로, 탭 줄의 + 단추는 새로 만들기 단추로 옮김, 막대 높이가 바뀌면 그림 화면 크기를 다시 맞춤
   Ver 2.04 (2026-12-31 12:42) 가로모드 - 가로 화면이면 도구 막대를 오른쪽 세로 열로, 휴대폰 가로는 위쪽 막대를 왼쪽 세로 단추 줄 ·
     명령 줄을 그림 화면 위로 (도면 높이 최대, iPhone 844×390 기준 그림 화면 높이 187 → 344), 키패드 · 패널은 오른쪽에서 나옴,
     도구 막대 접기 단추 (접으면 그림 화면 [도구] 단추로 폄), 설정에 '가로 화면 배치' · '도구 막대 접기',
     2.03 에서 실행취소 · 다시실행 · 패널 단추 그림이 빠지던 문제 고침
   Ver 3.00 (2026-12-31 15:25) 3차판 - 데스크톱판 명령 대부분 (그리기 · 수정 · 편집 · 치수 · 주석 · 편의 · 레이어 · 조회 · 보기 · 기계설계 일부, 약 120개),
     도구 막대를 데스크톱판과 같은 분류 · 순서 · 색 아이콘으로 (13 분류, 구분선), 단추를 길게 누르면 작성 방법 목록 (원 · 호 · 타원 …),
     명령 실행표 HJ.ACT, 손잡이 크기 설정, 이전 화면 기록
   Ver 3.01 (2026-12-31 17:45) 손가락 조작 다듬기
     끌어서 그리기: 선 · 사각형 · 원 · 치수 등은 누른 곳 = 첫 점, 끌고 손을 뗀 곳 = 다음 점 (누르고 잠깐 멈췄다 끌면 예전처럼 겨누기), 설정에서 끌 수 있음
     변 · 중간 그립: 선 가운데, 폴리선(사각형) 변 가운데, 정다각형 중심 손잡이 - 변을 끌면 직각으로 밀리고 이어진 선도 따라옴,
       끄는 동안 바뀌는 크기 표시 (예: 가로 60 → 80), 숫자를 넣으면 그 크기로
     치수 (자동): 변(선 · 사각형 변)을 누르거나 잡고 당기면 그 길이, 원 = 지름, 호 = 반지름, 끝점 근처를 누르면 그 점 (두 점 치수)
       치수선을 외형선 바로 위(가까이)에 놓으면 바깥쪽으로 기본 간격만큼 띄움, 고르자마자 미리보기, ✓ = 바깥 기본 자리
       치수 위치를 고를 때는 스냅하지 않음 (외형선에 붙지 않게), 빠른 치수도 외형선에 붙으면 띄움
     찍은 점에 번호 표시 · 고른 변만 굵게 · 손가락 스냅 범위 넓힘 (24 → 32점), 중간점 · 선 위를 누르면 그 변을 고름
   Ver 3.02 (2026-12-31 18:11) 자르기 · 연장 여러 개 한 번에 (데스크톱판 Ver 2.21 범위 자르기와 같게)
     자르기 중 빈 곳에서 끌면 상자에 걸친 부분 모두 자름 (끄는 동안 지워질 조각을 빨갛게, 개수 표시), [울타리] = 그은 선에 걸친 부분,
     빈 곳을 두 번 누르면 상자 두 구석, 자르기 전에 고른 객체가 있으면 그것만 경계,
     바로 끌면 범위 · 누르고 멈췄다 끌면 확대경 겨누기 (선 위에서 시작해도 범위)
     스플라인 · 타원 자르기 (한 번 누르기 · 범위 모두), 스플라인끼리 겹친 곳도 자름 - 교점을 두 곡선 위에서 다시 맞춤
   Ver 3.03 (2027-01-01 17:06) 숫자 칸 자판: 아이폰 · 아이패드 숫자 자판에 − 가 없어 공차 아래 허용차(편차 공차) 등에 음수를 못 넣던 문제
     숫자 칸(공차 · 속성 좌표 · 크기 · 설정값)을 누르면 앱 숫자 자판: − · + · 부호 바꾸기(+/−) · 다음 칸 · 가(기기 자판)
     첫 키는 원래 값을 바꿈(선택 상태), 자판이 창 · 칸을 가리지 않게 창을 비킴, 설정에서 끌 수 있음
   Ver 3.04 (2027-01-01 18:21) 아이폰 가로모드에서 숫자 자판의 누르는 자리가 어긋나 엉뚱한 글자가 들어가던 문제
     숫자 칸을 눌러도 칸에 포커스를 주지 않음 (아이폰이 입력 보조 막대를 띄우고 화면을 굴리던 것), 자판이 떠 있는 동안 화면이 굴러가면 원위치 */
(function () {
'use strict';
const HJ = window.HJ; const { P, add, sub, mul, dot, cross, len, dist, unit, perp, lerp, ang, polar, normA, normD } = HJ.V;
const D2R = HJ.D2R, R2D = HJ.R2D, M = HJ.M, TAU = Math.PI * 2;
const $ = id => document.getElementById(id);
const esc = HJ.esc;
HJ.VERSION = '3.04'; HJ.UPDATED = '2027-01-01';
Object.defineProperty(HJ, 'isArtifact', { get: () => !!(window.claude && window.claude.use) });   // claude.ai 미리보기 화면 안인가

// ================================================================== 아이콘 (직접 그림, 24 × 24)
const IC = {
  menu: 'M4 7h16M4 12h16M4 17h16', chev: 'M6 9l6 6 6-6', undo: 'M9 7L4 12l5 5M4 12h10a6 6 0 0 1 0 12', redo: 'M15 7l5 5-5 5M20 12H10a6 6 0 0 0 0 12', panel: 'M4 5h16v14H4zM14 5v14',
  ok: 'M5 12l5 5 9-10', esc: 'M6 6l12 12M18 6L6 18', close: 'M6 6l12 12M18 6L6 18',
  line: 'M5 19L19 5M5 19h.01M19 5h.01', pline: 'M3 18l6-10 6 6 6-9', rect: 'M4 6h16v12H4z', circle: 'M12 4a8 8 0 1 0 0 16a8 8 0 1 0 0-16M12 12h.01',
  arc: 'M4 18a9 9 0 0 1 16 0M4 18h.01M20 18h.01', polygon: 'M12 3l8 5v8l-8 5-8-5V8z', ellipse: 'M3 12a9 5 0 1 0 18 0a9 5 0 1 0-18 0', point: 'M12 8v8M8 12h8',
  cmark: 'M12 6a6 6 0 1 0 0 12a6 6 0 1 0 0-12M12 2v20M2 12h20', hatch: 'M4 4h16v16H4zM4 12l8-8M4 20L20 4M12 20l8-8',
  move: 'M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3', copy: 'M8 8h11v11H8zM5 16V5h11',
  rotate: 'M20 12a8 8 0 1 1-3-6.2M20 4v4h-4', mirror: 'M12 3v18M9 7L4 17h5zM15 7l5 10h-5z', scale: 'M4 14h6v6H4zM4 4h16v16M14 10l6-6M15 4h5v5',
  offset: 'M4 18C8 6 16 6 20 18M4 12C8 2 16 2 20 12', trim: 'M4 12h16M14 5v14M4 12h6', extend: 'M4 12h11M15 12l-3-3M15 12l-3 3M19 4v16',
  fillet: 'M5 20V12a7 7 0 0 1 7-7h8', chamfer: 'M5 20v-9l6-6h9', array: 'M4 4h4v4H4zM10 4h4v4h-4zM16 4h4v4h-4zM4 10h4v4H4zM10 10h4v4h-4zM16 10h4v4h-4z',
  stretch: 'M4 6h9v12H4zM13 12h8M21 12l-3-3M21 12l-3 3', explode: 'M4 4l6 2-2 4zM20 4l-2 6-4-2zM4 20l2-6 4 2zM20 20l-6-2 2-4z', match: 'M4 20l7-7M10 6l8 8M13 3l8 8-3 3-8-8z', erase: 'M4 18l10-12 6 5-9 11H6zM9 22h11',
  dim: 'M4 6v12M20 6v12M4 12h16M4 12l3-2M4 12l3 2M20 12l-3-2M20 12l-3 2', dimali: 'M4 16L16 4M8 20L20 8M6 18l12-12', dimrad: 'M12 4a8 8 0 1 0 0 16a8 8 0 1 0 0-16M12 12l6-6M18 6l-3 0M18 6l0 3',
  dimdia: 'M12 4a8 8 0 1 0 0 16a8 8 0 1 0 0-16M6 18L18 6', dimang: 'M4 20h16M4 20L16 6M14 20a10 10 0 0 0-3-7', dimedit: 'M4 8v8M16 8v4M4 12h8M14 20l6-6-2-2-6 6v2z',
  text: 'M5 6h14M12 6v13', mtext: 'M4 6h16M4 10h16M4 14h10M4 18h13', leader: 'M4 20l8-8h8M4 20l1-4M4 20l4-1M14 8h6', dist: 'M3 17l14-14 4 4L7 21zM7 13l2 2M10 10l2 2M13 7l2 2',
  area: 'M4 18l3-12 10 2 3 10z', id: 'M12 3v4M12 17v4M3 12h4M17 12h4M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6', revolve: 'M12 3v18M7 6c-3 2-3 10 0 12M17 6c3 2 3 10 0 12M5 18l2 0 0-2',
  extrude: 'M4 9l8-5 8 5v8l-8 5-8-5zM4 9l8 5 8-5M12 14v8',
  gch: 'M3 12h18M6 9v6M18 9v6', gcv: 'M12 3v18M9 6h6M9 18h6', gcpar: 'M5 18L14 5M10 19L19 6', gcperp: 'M5 19h14M12 19V5', gccoin: 'M4 20l8-8M12 12l8-8M12 9.5a2.5 2.5 0 1 0 0 5a2.5 2.5 0 1 0 0-5', gcconc: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8',
  gceq: 'M5 9h14M5 15h14', gcfix: 'M8 11V8a4 4 0 0 1 8 0v3M6 11h12v9H6z', gctan: 'M3 18h18M12 18a6 6 0 1 0 0-12a6 6 0 1 0 0 12', gccol: 'M3 17L9 11M13 9l8-6', gcsym: 'M12 3v18M4 8l4 4-4 4M20 8l-4 4 4 4',
  dclin: 'M4 7v10M20 7v10M4 12h16M7 9l-3 3 3 3M17 9l3 3-3 3', dcali: 'M5 15L15 5M8 18L18 8M6.5 16.5L16.5 6.5', dcrad: 'M12 4a8 8 0 1 0 0 16a8 8 0 1 0 0-16M12 12l6-6', dcdia: 'M12 4a8 8 0 1 0 0 16a8 8 0 1 0 0-16M6 18L18 6', dcang: 'M4 20h16M4 20L16 6M13 20a9 9 0 0 0-2.5-6',
  gcauto: 'M4 18l6-12 4 8 2-4 4 8M17 4l1 2 2 1-2 1-1 2-1-2-2-1 2-1z', params: 'M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0M14 4v4M8 10v4M16 16v4', gcdel: 'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13M10 11v6M14 11v6', gcbar: 'M3 12s3.5-6 9-6 9 6 9 6-3.5 6-9 6-9-6-9-6M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6',
  lisp: 'M8 4C5 4 5 8 5 12s0 8 3 8M16 4c3 0 3 4 3 8s0 8-3 8M10 9l4 6M14 9l-4 6', appload: 'M6 3h8l4 4v14H6zM14 3v4h4M12 10v7M9 14l3 3 3-3',
  hole: 'M12 5a7 7 0 1 0 0 14a7 7 0 1 0 0-14M12 8.5a3.5 3.5 0 1 0 0 7a3.5 3.5 0 1 0 0-7M3 12h3M18 12h3M12 3v2M12 19v2', bolt: 'M3 8h5v8H3zM8 10h13v4H8zM11 10v4M14 10v4M17 10v4', melem: 'M12 4a8 8 0 1 0 6 2.7M12 8a4 4 0 1 0 3 1.4M17 4l2 2', keyway: 'M8.5 5.4A8 8 0 1 0 15.5 5.4M8.5 5.4V9h7V5.4',
  bearing: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8M12 4.5a1.7 1.7 0 1 0 0 .01M19.5 12a1.7 1.7 0 1 0 0 .01M12 19.5a1.7 1.7 0 1 0 0 .01M4.5 12a1.7 1.7 0 1 0 0 .01', gear: 'M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8M11 2h2l.5 3 2 .8 2.4-1.8 1.4 1.4-1.8 2.4.8 2 3 .5v2l-3 .5-.8 2 1.8 2.4-1.4 1.4-2.4-1.8-2 .8-.5 3h-2l-.5-3-2-.8-2.4 1.8-1.4-1.4 1.8-2.4-.8-2-3-.5v-2l3-.5.8-2-1.8-2.4 1.4-1.4 2.4 1.8 2-.8z', auto3d: 'M3 4h7v5H3zM3 12h7v8H3zM13 9l4-3 4 3v8l-4 3-4-3zM13 9l4 3 4-3M17 12v8', zoomext: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5', zin: 'M10 4a6 6 0 1 0 0 12a6 6 0 1 0 0-12M20 20l-5.5-5.5M7 10h6M10 7v6',
  zout: 'M10 4a6 6 0 1 0 0 12a6 6 0 1 0 0-12M20 20l-5.5-5.5M7 10h6', bg: 'M12 4a8 8 0 1 0 0 16zM12 4a8 8 0 0 1 0 16', lw: 'M4 6h16M4 12h16M4 18h16', grid: 'M4 4h.01M12 4h.01M20 4h.01M4 12h.01M12 12h.01M20 12h.01M4 20h.01M12 20h.01M20 20h.01',
  file: 'M6 3h8l4 4v14H6zM14 3v4h4', open: 'M3 7h7l2 2h9v10H3z', save: 'M5 3h12l3 3v15H5zM8 3v6h8V3M8 21v-7h8v7', sheet: 'M3 5h18v14H3zM13 13h8M13 16h8M13 13v6',
  print: 'M6 9V3h12v6M6 17H4v-8h16v8h-2M7 14h10v7H7z', pdf: 'M6 3h8l4 4v14H6zM9 13h2a1.5 1.5 0 0 0 0-3H9v6M14 10v6', img: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4', gear: 'M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2',
  info: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M12 11v6M12 7h.01', layers: 'M12 4l9 5-9 5-9-5zM3 14l9 5 9-5', keypad: 'M5 5h3v3H5zM10.5 5h3v3h-3zM16 5h3v3h-3zM5 10.5h3v3H5zM10.5 10.5h3v3h-3zM16 10.5h3v3h-3zM5 16h14v3H5z',
  eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6', eyeoff: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM4 4l16 16', lock: 'M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3', unlock: 'M6 11h12v9H6zM8 11V8a4 4 0 0 1 7.5-2',
  plus: 'M12 5v14M5 12h14', newdoc: 'M6 3h8l4 4v14H6zM14 3v4h4M12 10.5v7M8.5 14h7', exitdoc: 'M13 4H5v16h8M16 8l4 4-4 4M20 12H10', trash: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13', recent: 'M12 4a8 8 0 1 0 8 8M12 8v4l3 2M20 4v4h-4', share: 'M12 3v12M8 7l4-4 4 4M5 13v7h14v-7',
};
const icon = (n, cls) => `<svg class="i ${cls || ''}" viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[n] || IC.point}"/></svg>`;
HJ.icon = icon;
// Ver 3.00: 데스크톱판과 같은 색 아이콘 (hj-icons.js)
const dicon = n => HJ.DICON && HJ.DICON[n] ? `<svg class="di" viewBox="0 0 24 24" aria-hidden="true" font-family="Arial,Helvetica,sans-serif" stroke-linecap="round" stroke-linejoin="round">${HJ.DICON[n]}</svg>` : '';
HJ.dicon = dicon;
// 앱 안의 기본 명령 (command() 의 map) - 도구 막대에 보일 수 있는 것
// Ver 3.01: 끌어서 그리기 (누른 곳 = 첫 점, 뗀 곳 = 다음 점)
const DRAG_CMDS = new Set(['LINE', 'PLINE', 'RECTANG', 'CIRCLE', 'CIRCLED', 'CIRCLE2P', 'ELLIPSE', 'ELLIPSEC', 'XLINE', 'RAY', 'POLYGON', 'DIM', 'DIMALIGNED', 'DIMRADIUS', 'DIMDIAMETER', 'DIMARC', 'DIMORDINATE', 'LEADER', 'MLEADER', 'BALLOON', 'BREAKLINE', 'REVCLOUD', 'ZOOM', 'DIST', 'DISTOBJ', 'MOVE', 'COPY', 'MIRROR', 'ROTATE', 'SCALE', 'STRETCH', 'ALIGN', 'CENTERLINE', 'TANLINE', 'COORDLABEL', 'DATUM', 'DIMCONTINUE', 'DIMBASELINE', 'TOLERANCE', 'SECTIONMARK', 'DETAIL', 'CIRCLETTR', 'CIRCLETTT', 'WBLOCK', 'COPYBASE', 'PASTECLIP']);
const MAP_CMDS = ['NEW', 'OPEN', 'SAVE', 'SAVEAS', 'PLOT', 'UNDO', 'REDO', 'SHEET', 'ATTEDIT', 'PDFIN', 'SELECTALL', 'ZOOMEXT', 'ZOOMIN', 'ZOOMOUT', 'BG', 'LWT', 'GRID', 'LAYER', 'LAYSTD', 'HOLE', 'BOLT', 'MELEM', 'KEYWAY', 'BEARING', 'GEAR', 'AUTO3D', 'REVOLVE', 'EXTRUDE', 'LISP', 'APPLOAD', 'SOCKETBOLT', 'HEXBOLT'];

const shortName = n => String(n).replace(/\.\.\.$/, '').replace(/\s*\(.*\)$/, '');
const CATS = HJ.TB ? HJ.TB.map(r => [r[0], r[1]]) : [['draw', '그리기'], ['modify', '수정'], ['dim', '치수'], ['annot', '주석'], ['mech', '기계'], ['param', '구속'], ['3d', '3D'], ['query', '조회'], ['lisp', 'LISP'], ['view', '보기']];   // Ver 3.00: 데스크톱판 도구 막대 순서
const EXTRA = [   // 명령 표에 없는 도구 막대 단추
  ['SHEET', 'annot', '표준 양식', 'sheet'], ['ATTEDIT', 'annot', '표제란 고치기', 'sheet'],
  ['AUTO3D', '3d', '투상도→3D', 'auto3d'], ['REVOLVE', '3d', '회전체', 'revolve'], ['EXTRUDE', '3d', '돌출', 'extrude'],
  ['ZOOMEXT', 'view', '전체 보기', 'zoomext'], ['ZOOMIN', 'view', '확대', 'zin'], ['ZOOMOUT', 'view', '축소', 'zout'], ['BG', 'view', '배경', 'bg'], ['LWT', 'view', '선 굵기', 'lw'], ['GRID', 'view', '그리드', 'grid'], ['LAYER', 'view', '레이어', 'layers'],
  ['PDFIN', 'annot', 'PDF 도면화', 'pdf'],
  ['GCHORIZONTAL', 'param', '수평', 'gch'], ['GCVERTICAL', 'param', '수직', 'gcv'], ['GCPARALLEL', 'param', '평행', 'gcpar'], ['GCPERPENDICULAR', 'param', '직교', 'gcperp'], ['GCCOINCIDENT', 'param', '일치', 'gccoin'], ['GCCONCENTRIC', 'param', '동심', 'gcconc'],
  ['GCEQUAL', 'param', '같음', 'gceq'], ['GCFIX', 'param', '고정', 'gcfix'], ['GCTANGENT', 'param', '접선', 'gctan'], ['GCCOLLINEAR', 'param', '동일선상', 'gccol'], ['GCSYMMETRIC', 'param', '대칭', 'gcsym'],
  ['DCLINEAR', 'param', '선형 치수 구속', 'dclin'], ['DCALIGNED', 'param', '정렬 치수 구속', 'dcali'], ['DCRADIUS', 'param', '반지름 구속', 'dcrad'], ['DCDIAMETER', 'param', '지름 구속', 'dcdia'], ['DCANGULAR', 'param', '각도 구속', 'dcang'],
  ['AUTOCONSTRAIN', 'param', '자동 구속', 'gcauto'], ['PARAMETERS', 'param', '매개변수', 'params'], ['DELCONSTRAINT', 'param', '구속 지우기', 'gcdel'], ['CONSTRAINTBAR', 'param', '구속 표시', 'gcbar'],
  ['LISP', 'lisp', 'LISP 창', 'lisp'], ['APPLOAD', 'lisp', 'LISP 불러오기', 'appload'],
  ['HOLE', 'mech', '구멍', 'hole'], ['BOLT', 'mech', '볼트·너트', 'bolt'], ['MELEM', 'mech', '멈춤링·키·핀', 'melem'], ['KEYWAY', 'mech', '키홈', 'keyway'], ['BEARING', 'mech', '베어링', 'bearing'], ['GEAR', 'mech', '평기어', 'gear'],
];
const SNAPS = [['END', '끝점'], ['MID', '중간점'], ['CEN', '중심'], ['QUA', '사분점'], ['INT', '교차점'], ['INS', '삽입점'], ['NOD', '점'], ['PER', '수직'], ['NEA', '근처점']];
const SNAPNAME = Object.fromEntries(SNAPS);

// ================================================================== 설정
const DEF_SET = { dark: true, lw: false, snap: true, ortho: false, polar: false, grid: false, gridStep: 10, snaps: ['END', 'MID', 'CEN', 'QUA', 'INT', 'INS', 'NOD'], textH: 2.5, loupe: true, autoLayer: true, author: '', cat: 'draw', polyN: 6, offsetD: 5, filletR: 1, chamD: 1, sysKb: false, fold: false, land: true };
function loadSet() { try { return Object.assign({}, DEF_SET, JSON.parse(localStorage.getItem('hjcad.set') || '{}')); } catch (e) { return Object.assign({}, DEF_SET); } }

// ================================================================== 저장소 (IndexedDB - 자동 저장)
const DB = {
  db: null,
  open() { if (this.db) return Promise.resolve(this.db); return new Promise((res, rej) => { try { const r = indexedDB.open('hjcad-mobile', 1); r.onupgradeneeded = () => { r.result.createObjectStore('docs', { keyPath: 'uid' }); r.result.createObjectStore('meta'); }; r.onsuccess = () => { this.db = r.result; res(this.db); }; r.onerror = () => rej(r.error); } catch (e) { rej(e); } }); },
  async put(store, val, key) { const d = await this.open(); return new Promise((res, rej) => { const t = d.transaction(store, 'readwrite'); key === undefined ? t.objectStore(store).put(val) : t.objectStore(store).put(val, key); t.oncomplete = () => res(); t.onerror = () => rej(t.error); }); },
  async get(store, key) { const d = await this.open(); return new Promise((res, rej) => { const r = d.transaction(store).objectStore(store).get(key); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); },
  async all(store) { const d = await this.open(); return new Promise((res, rej) => { const r = d.transaction(store).objectStore(store).getAll(); r.onsuccess = () => res(r.result || []); r.onerror = () => rej(r.error); }); },
  async del(store, key) { const d = await this.open(); return new Promise((res, rej) => { const t = d.transaction(store, 'readwrite'); t.objectStore(store).delete(key); t.oncomplete = () => res(); t.onerror = () => rej(t.error); }); },
};
function serialize(doc) {
  const strip = (k, v) => (k === '_c' || k === '_lay' || k === '_v' || k === '_noGen') ? undefined : v;
  return JSON.parse(JSON.stringify({
    uid: doc.uid, name: doc.name, fileName: doc.fileName, ents: doc.ents, blocks: [...doc.blocks.values()], layers: [...doc.layers.values()], ltypes: [...doc.ltypes.values()],
    styles: [...doc.styles.values()], dimstyles: [...doc.dimstyles.values()], header: doc.header, clayer: doc.clayer, seq: doc.seq, blkSeq: doc.blkSeq, view: doc.view, saved: Date.now(), dirty: doc.dirty, pcons: doc.pcons || null,
  }, strip));
}
function deserialize(o) {
  const d = new HJ.Doc(o.name); d.uid = o.uid; d.fileName = o.fileName || ''; d.ents = o.ents || []; d.blocks = new Map((o.blocks || []).map(b => [b.name, b]));
  d.layers = new Map((o.layers || []).map(l => [l.name.toUpperCase(), l])); if (!d.layers.has('0')) d.addLayer('0');
  d.ltypes = new Map((o.ltypes || []).map(l => [l.name.toUpperCase(), l])); d.styles = new Map((o.styles || []).map(s => [s.name.toUpperCase(), s])); d.dimstyles = new Map((o.dimstyles || []).map(s => [s.name.toUpperCase(), s]));
  d.header = Object.assign(d.header, o.header || {}); d.clayer = o.clayer || '0'; d.seq = o.seq || (Math.max(0, ...d.ents.map(e => e.id || 0)) + 1); d.blkSeq = o.blkSeq || 1; d.view = o.view || null; d.dirty = !!o.dirty; if (o.pcons) d.pcons = o.pcons;
  return d;
}

// ================================================================== 앱
class App {
  constructor() {
    this.settings = loadSet();
    this.docs = []; this.doc = null; this.tool = null; this.lastCmd = null;
    this.sel = new Set(); this.pointers = new Map(); this.aim = null; this.gesture = null; this.snap = null; this.cursor = null; this.hover = null;
    this.cv = $('cv'); this.ov = $('ov'); this.octx = this.ov.getContext('2d');
    this.ren = new HJ.Renderer(this.cv); this.oren = new HJ.Renderer(this.ov);
    this.ren.dark = this.oren.dark = this.settings.dark; this.ren.lwDisplay = this.settings.lw;
    this.needBase = true; this.needOver = true;
    this.lastTap = null; this.saveTimer = null;
    this.buildUI(); this.bindEvents(); this.resize(); this.updateLayerChip();
    $('ver').textContent = `Ver ${HJ.VERSION} · ${HJ.UPDATED}`;   // Ver 2.02: 메인 화면 판 · 작성일 표시
    { const h1 = $('hint').querySelector('h1'); if (h1) h1.innerHTML = `HJ-CAD Mobile<small>Ver ${HJ.VERSION} · ${HJ.UPDATED}</small>`; }
    if (HJ.isArtifact) { const h = $('hint'); h.querySelector('p').textContent = '왼쪽 위 메뉴에서 DXF · PDF 를 열거나 새 도면을 만드세요. (DWG 열기 · 표준 양식 · 인쇄는 홈 화면 앱에서)'; }
    HJ._app = this;
    requestAnimationFrame(() => this.frame());
    this.restore();
  }
  get view() { return this.doc ? this.doc.view : { cx: 0, cy: 0, k: 1 }; }

  // ---------------------------------------------------------------- 화면 틀
  buildUI() {
    $('menuBtn').innerHTML = icon('menu'); $('newBtn').innerHTML = icon('newdoc'); $('saveBtn').innerHTML = icon('save'); $('closeBtn').innerHTML = icon('exitdoc'); $('undoBtn').innerHTML = icon('undo'); $('redoBtn').innerHTML = icon('redo'); $('panelBtn').innerHTML = icon('panel');
    $('saveBtn').disabled = $('closeBtn').disabled = true;   // 도면을 열면 renderTabs 에서 켬
    $('foldBtn').innerHTML = icon('chev'); $('unfoldBtn').innerHTML = icon('chev') + '<span>도구</span>';
    $('pOk').innerHTML = icon('ok'); $('pEsc').innerHTML = icon('esc'); $('shClose').innerHTML = icon('close');
    $('cats').innerHTML = CATS.map(([k, n]) => `<button data-c="${k}">${n}</button>`).join('');
    // 키패드
    this.renderKeypad('cmd');
    this.renderChips(); this.renderCats(); this.applyLayout();
  }
  // Ver 2.04: 도구 막대 접기 · 가로 화면 배치 (CSS 가 화면 방향에 맞춰 배치, 그림 화면 크기는 ResizeObserver 가 다시 맞춤)
  applyLayout() {
    const s = this.settings;
    $('app').classList.toggle('fold', !!s.fold);
    document.documentElement.classList.toggle('noland', s.land === false);
    $('foldBtn').setAttribute('aria-expanded', String(!s.fold));
  }
  setFold(on) { this.settings.fold = !!on; this.saveSettings(); this.applyLayout(); this.toast(on ? '도구 막대를 접었습니다 · 그림 화면의 [도구] 단추로 다시 폄' : '도구 막대를 폈습니다'); }
  renderChips() {
    const s = this.settings;
    $('chips').innerHTML = [['snap', '스냅', s.snap], ['ortho', '직교', s.ortho], ['polar', '극좌표', s.polar], ['kp', icon('keypad'), false]].map(([k, n, on]) => `<button class="chip ${on ? 'on' : ''}" data-chip="${k}" aria-pressed="${on}">${n}</button>`).join('');
  }
  renderCats() {
    const c = this.settings.cat || 'draw';
    for (const b of $('cats').children) b.classList.toggle('on', b.dataset.c === c);
    let html = '';
    const row = HJ.TB && HJ.TB.find(r => r[0] === c);
    if (row) {   // Ver 3.00: 데스크톱판과 같은 순서 · 구분선 · 색 아이콘
      let sep = false;
      for (const id of row[2]) {
        if (id === '|') { sep = true; continue; }
        const ci = this.cmdInfo(id); if (!ci) continue;
        if (sep && html) html += '<i class="tbsep"></i>'; sep = false;
        html += `<button class="tb${HJ.GROUP_HEAD && HJ.GROUP_HEAD[id] ? ' grp' : ''}" data-cmd="${id}" title="${esc(ci.n)}">${ci.svg}<small>${esc(ci.n)}</small></button>`;
      }
    } else {
      const list = HJ.COMMANDS.filter(x => x[1] === c).map(x => [x[0], x[2], x[3]]).concat(EXTRA.filter(x => x[1] === c).map(x => [x[0], x[2], x[3]]));
      html = list.map(([id, n, ic]) => `<button class="tb" data-cmd="${id}" title="${esc(n)}">${icon(ic)}<small>${esc(n)}</small></button>`).join('');
    }
    $('tbtns').innerHTML = html;
    this.markTool();
  }
  // Ver 3.00: 명령 이름 · 아이콘 (없는 명령이면 null)
  cmdInfo(id) {
    const c = HJ.COMMANDS.find(x => x[0] === id), x = EXTRA.find(y => y[0] === id), a = HJ.ACT && HJ.ACT[id];
    if (!c && !x && !a && !MAP_CMDS.includes(id)) return null;
    const n = c ? c[2] : x ? x[2] : a ? a.n : ((HJ.DESK_T && HJ.DESK_T[id]) || id);
    const dn = HJ.CMD_ICON && HJ.CMD_ICON[id];
    const svg = (dn && dicon(dn)) || (a && a.ic && dicon(a.ic)) || icon(c ? c[3] : x ? x[3] : a ? a.ic : 'point');
    return { n: shortName(n), full: n, svg };
  }
  groupSheet(id) {   // Ver 3.00: 작성 방법 목록 (데스크톱판 도구 막대의 ▾)
    const g = HJ.GROUPS && HJ.GROUPS[HJ.GROUP_HEAD[id]]; if (!g) return false;
    const items = g[1].filter(([cid]) => this.cmdInfo(cid));
    this.sheet(g[0] + ' - 작성 방법', `<div class="mlist">${items.map(([cid, sub]) => `<button class="mi grpi" data-g="${cid}">${this.cmdInfo(cid).svg}<span>${esc(sub)}</span><small>${cid}</small></button>`).join('')}</div>`, [['닫기', '']]);
    $('shBody').onclick = e => { const b = e.target.closest('button[data-g]'); if (!b) return; this.closeSheet(); this.command(b.dataset.g); };
    return true;
  }
  markTool() { const id = this.tool && this.tool._cmd; for (const b of $('tbtns').children) b.classList.toggle('on', b.dataset.cmd === id); }

  // ---------------------------------------------------------------- 이벤트
  bindEvents() {
    addEventListener('resize', () => this.resize());
    if (window.visualViewport) visualViewport.addEventListener('resize', () => this.resize());
    $('menuBtn').onclick = () => this.fileMenu();
    $('newBtn').onclick = () => this.newMenu(); $('saveBtn').onclick = () => { if (this.doc) this.saveDxf(); }; $('closeBtn').onclick = () => { if (this.doc) this.closeDoc(this.doc); };   // Ver 2.03
    if (window.ResizeObserver) new ResizeObserver(() => this.resize()).observe($('stage'));   // 위쪽 막대가 두 줄이 되면 그림 화면 크기 다시 맞춤
    $('undoBtn').onclick = () => this.undo(); $('redoBtn').onclick = () => this.redo();
    $('layerChip').onclick = () => this.openSide('layer'); $('panelBtn').onclick = () => { if ($('side').classList.contains('open')) this.closeSide(); else this.openSide(this.sel.size ? 'prop' : 'layer'); };
    $('sideClose').onclick = () => this.closeSide();
    $('sideTabs').onclick = e => { const b = e.target.closest('button[data-p]'); if (b) this.openSide(b.dataset.p); };
    $('cats').onclick = e => { const b = e.target.closest('button'); if (!b) return; this.settings.cat = b.dataset.c; this.saveSettings(); this.renderCats(); };
    $('foldBtn').onclick = () => this.setFold(true); $('unfoldBtn').onclick = () => this.setFold(false);
    $('tbtns').onclick = e => { const b = e.target.closest('button[data-cmd]'); if (!b) return; if (this._lpDone) { this._lpDone = false; return; } this.command(b.dataset.cmd); };
    // Ver 3.00: 단추를 길게 누르면 작성 방법 목록 (원 · 호 · 타원 …)
    $('tbtns').addEventListener('pointerdown', e => { const b = e.target.closest('button.grp'); clearTimeout(this._lpT); this._lpDone = false; if (!b) return; const x0 = e.clientX, y0 = e.clientY; this._lpXY = [x0, y0]; this._lpT = setTimeout(() => { this._lpDone = true; this.groupSheet(b.dataset.cmd); }, 480); });
    $('tbtns').addEventListener('pointermove', e => { if (this._lpXY && Math.hypot(e.clientX - this._lpXY[0], e.clientY - this._lpXY[1]) > 10) clearTimeout(this._lpT); });
    for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) $('tbtns').addEventListener(ev, () => clearTimeout(this._lpT));
    $('tbtns').addEventListener('contextmenu', e => { const b = e.target.closest('button.grp'); if (b) { e.preventDefault(); clearTimeout(this._lpT); this._lpDone = false; this.groupSheet(b.dataset.cmd); } });
    $('chips').onclick = e => { const b = e.target.closest('button'); if (!b) return; const k = b.dataset.chip; if (k === 'kp') { this.showKeypad(); return; } this.settings[k] = !this.settings[k]; this.saveSettings(); this.renderChips(); this.needOver = true; };
    $('chips').addEventListener('contextmenu', e => { e.preventDefault(); this.snapSettings(); });
    let chipTimer = null; $('chips').addEventListener('pointerdown', e => { const b = e.target.closest('[data-chip="snap"]'); if (b) chipTimer = setTimeout(() => { chipTimer = 'done'; this.snapSettings(); }, 550); });
    $('chips').addEventListener('pointerup', e => { if (chipTimer === 'done') { e.preventDefault(); e.stopPropagation(); } clearTimeout(chipTimer); chipTimer = null; }, true);
    $('pOk').onclick = () => this.submit(); $('pEsc').onclick = () => this.escape();
    const pi = $('pInput');
    pi.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); this.submit(); } else if (e.key === 'Escape') { e.preventDefault(); this.escape(); } });
    pi.addEventListener('input', () => this.suggest());
    pi.addEventListener('focus', () => { if (!this.settings.sysKb && matchMedia('(pointer:coarse)').matches) { pi.blur(); this.showKeypad(); } });
    $('pOpts').onclick = e => { const b = e.target.closest('button'); if (b && this.tool) { this.tool.option(b.dataset.o); this.refreshPrompt(); this.needOver = true; } };
    $('cmdSug').onclick = e => { const b = e.target.closest('button'); if (b) { $('pInput').value = ''; this.suggest(); this.command(b.dataset.cmd); } };
    $('keypad').onclick = e => { const b = e.target.closest('button[data-k]'); if (b) this.keypadKey(b.dataset.k); };
    // Ver 3.03: 숫자 칸(공차 · 좌표 · 크기)은 기기 숫자 자판에 − 가 없어서 앱 자판을 띄움 (− + 부호 바꾸기 · 다음 칸)
    const coarse = () => matchMedia('(pointer:coarse)').matches && this.settings.numPad !== false;
    document.addEventListener('pointerdown', e => { const t = e.target; if (coarse() && this.isNumField(t) && t.dataset.sys !== '1') { t.dataset.im = t.dataset.im || t.getAttribute('inputmode'); t.setAttribute('inputmode', 'none'); } }, true);
    // Ver 3.04: 칸에 포커스를 주지 않음 - 아이폰은 포커스만 가도 입력 보조 막대를 띄우고 화면을 굴려서 (가로모드) 자판의 누르는 자리가 어긋남
    let tS = null;
    document.addEventListener('touchstart', e => { const t = e.target; tS = coarse() && e.touches.length === 1 && this.isNumField(t) && t.dataset.sys !== '1' ? { t, x: e.touches[0].clientX, y: e.touches[0].clientY } : null; }, { passive: true, capture: true });
    document.addEventListener('touchend', e => {
      const s0 = tS; tS = null; if (!s0 || e.target !== s0.t) return;
      const c = e.changedTouches[0]; if (Math.hypot(c.clientX - s0.x, c.clientY - s0.y) > 10) return;   // 끌어서 굴린 것
      e.preventDefault();   // 포커스 · click 막기
      const ae = document.activeElement; if (ae && ae !== s0.t && ae !== document.body && ae.blur) ae.blur();
      this.showFieldKeypad(s0.t);
    }, { passive: false, capture: true });
    document.addEventListener('focusin', e => { const t = e.target; if (coarse() && this.isNumField(t) && t.dataset.sys !== '1') { t.dataset.im = t.dataset.im || t.getAttribute('inputmode'); t.setAttribute('inputmode', 'none'); t.blur(); this.showFieldKeypad(t); } });   // 그래도 포커스가 가면 바로 풀기
    addEventListener('scroll', () => { if (this.kpTarget && (scrollX || scrollY)) scrollTo(0, 0); });   // 자판이 떠 있는 동안 화면이 굴러가면 원위치
    document.addEventListener('pointerdown', e => { if (!this.kpTarget) return; const t = e.target; if (t === this.kpTarget || t.closest('#keypad')) return; if (this.isNumField(t)) return;
      const k0 = this.kpTarget; k0.dispatchEvent(new Event('change', { bubbles: true })); setTimeout(() => { if (this.kpTarget === k0) this.hideKeypad(); }, 380); }, false);   // 누른 단추의 click 이 끝난 뒤 닫음 (창이 움직여 단추가 빠지지 않게)
    $('mask').onclick = () => { if (Date.now() - (this._sheetT || 0) < 450) return; if (this._sheetCancel !== false) this.closeSheet(); };   // Ver 2.00: 창을 연 손가락의 뒤늦은 click 으로 바로 닫히지 않게
    $('shClose').onclick = () => this.closeSheet();
    $('fileIn').onchange = e => { const f = [...e.target.files]; e.target.value = ''; if (this._fileCb) { const cb = this._fileCb; this._fileCb = null; cb(f); } else this.openFiles(f); };
    // 도면 화면 포인터
    const st = $('stage');
    st.addEventListener('pointerdown', e => this.pDown(e));
    st.addEventListener('pointermove', e => this.pMove(e));
    st.addEventListener('pointerup', e => this.pUp(e));
    st.addEventListener('pointercancel', e => this.pUp(e, true));
    st.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && !this.aim) { this.cursor = null; this.snap = null; this.needOver = true; } });
    st.addEventListener('wheel', e => { e.preventDefault(); if (!this.doc) return; const r = st.getBoundingClientRect(); const f = Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0022)); this.zoomAt(e.clientX - r.left, e.clientY - r.top, f); }, { passive: false });
    st.addEventListener('contextmenu', e => e.preventDefault());
    st.addEventListener('gesturestart', e => e.preventDefault());
    // 끌어다 놓기 (iPad 다른 앱 · 컴퓨터)
    st.addEventListener('dragover', e => e.preventDefault());
    st.addEventListener('drop', e => { e.preventDefault(); if (e.dataTransfer && e.dataTransfer.files.length) this.openFiles([...e.dataTransfer.files]); });
    addEventListener('keydown', e => this.keyDown(e));
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.autosaveNow(); });
    addEventListener('pagehide', () => this.autosaveNow());
  }
  resize() {
    const r = $('stage').getBoundingClientRect(), dpr = Math.min(3, window.devicePixelRatio || 1);
    this.W = Math.max(50, r.width); this.H = Math.max(50, r.height); this.dpr = dpr;
    for (const c of [this.cv, this.ov]) { c.width = Math.round(this.W * dpr); c.height = Math.round(this.H * dpr); }
    this.needBase = this.needOver = true;
  }

  // ---------------------------------------------------------------- 그리기 순환
  frame() {
    try {
      if (this.needBase) { this.needBase = false; this.drawBase(); }
      if (this.needOver) { this.needOver = false; this.drawOver(); }
    } catch (err) { console.error(err); }
    requestAnimationFrame(() => this.frame());
  }
  redraw(base) { if (base) this.needBase = true; this.needOver = true; if (base) { this.updateTitle(); this.scheduleSave(); } }
  drawBase() {
    const ren = this.ren; ren.dark = this.settings.dark; ren.lwDisplay = this.settings.lw;
    this.cv.style.transform = '';
    $('stage').style.background = this.settings.dark ? '#000' : '#fff';
    if (!this.doc) { const c = ren.ctx; c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = this.settings.dark ? '#000' : '#fff'; c.fillRect(0, 0, this.cv.width, this.cv.height); $('hint').style.display = ''; return; }
    $('hint').style.display = 'none';
    ren.setView(this.view, this.W, this.H, this.dpr);
    ren.draw(this.doc, { grid: this.settings.grid ? this.settings.gridStep : 0 });
    this.baseView = Object.assign({}, this.view);
  }
  drawOver() {
    const r = this.oren, ctx = this.octx, dpr = this.dpr;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, this.ov.width, this.ov.height);
    if (!this.doc) return;
    r.dark = this.settings.dark; r.setView(this.view, this.W, this.H, dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const doc = this.doc, acc2 = '#f5a623', acc = '#4fb3ff';
    // 선택 강조
    if (this.sel.size) { const ents = [...this.sel].map(id => doc.byId(id)).filter(Boolean).slice(0, 2500); r.drawOver(doc, ents, { color: acc2, w: 2, dash: [5, 3] }); }
    if (this.tool && this.tool.highlight) r.drawOver(doc, this.tool.highlight().filter(Boolean), { color: acc2, w: 3.5 });
    // Ver 3.01: 지금 명령에서 찍은 점 (번호 붙은 점) - 손가락으로 찍어도 무엇을 골랐는지 보이게
    if (this.tool && this.tool._cmd !== 'GRIP') {
      const mk = this.tool.marks ? this.tool.marks() : (Array.isArray(this.tool.pts) ? this.tool.pts : []);
      ctx.save(); ctx.font = 'bold 12px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      mk.slice(-12).forEach((q, i) => { if (!q) return; const x = r.sx(q.x), y = r.sy(q.y); ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI * 2); ctx.fillStyle = '#f5a623'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = this.settings.dark ? '#000' : '#fff'; ctx.stroke(); ctx.fillStyle = '#000'; ctx.fillText(String(i + 1), x, y + 0.5); });
      ctx.restore();
    }
    if (this.hover && (!this.sel.has(this.hover.id))) r.drawOver(doc, [this.hover], { color: acc, w: 2.5 });
    if (HJ.PCons) { try { HJ.PCons.drawOverlay(this, ctx, r); } catch (e) { console.warn(e); } }   // Ver 2.00: 구속 표시
    // 손잡이
    if (!this.tool && this.sel.size && this.sel.size <= 60) {
      ctx.fillStyle = '#2f7cf6'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 1;
      for (const id of this.sel) { const e = doc.byId(id); if (!e) continue; for (const g of HJ.grips(e)) { const x = r.sx(g.p.x), y = r.sy(g.p.y); const gs = (this.settings.gripPx || 10) / 2; ctx.fillRect(x - gs, y - gs, gs * 2, gs * 2); ctx.strokeRect(x - gs, y - gs, gs * 2, gs * 2); } }
    }
    // 미리보기
    if (this.tool && (this.cursor || this.tool.idlePreview)) {   // Ver 3.01: 고른 직후(손을 뗀 뒤)에도 미리보기
      let pv = []; try { pv = this.tool.preview() || []; } catch (e) { console.warn(e); }
      for (const e of pv) r.drawItem({ e, layer: e.layer || doc.clayer, color: 256 }, doc, { color: acc, w: 1.3, dash: e.t === 'MTEXT' || e.t === 'TEXT' || e.t === 'SOLID' ? null : [6, 4] });
    }
    // 창 선택
    if (this.aim && this.aim.mode === 'win') {
      const a = this.aim, x0 = Math.min(a.x0, a.x), y0 = Math.min(a.y0, a.y), w = Math.abs(a.x - a.x0), h = Math.abs(a.y - a.y0), cross_ = a.x < a.x0;
      ctx.fillStyle = cross_ ? '#3ccf8e22' : '#2f7cf622'; ctx.strokeStyle = cross_ ? '#3ccf8e' : '#4fb3ff'; ctx.setLineDash(cross_ ? [6, 4] : []); ctx.lineWidth = 1.2;
      ctx.fillRect(x0, y0, w, h); ctx.strokeRect(x0, y0, w, h); ctx.setLineDash([]);
    }
    if (this.aim && this.aim.mode === 'box') {   // Ver 3.02: 자르기 범위
      const a = this.aim;
      if (this._boxPv && this._boxPv.length) r.drawOver(doc, this._boxPv, { color: this.tool && this.tool.ext ? '#3ccf8e' : '#ff4d4d', w: 4 });
      ctx.strokeStyle = '#ff6b6b'; ctx.lineWidth = 1.6; ctx.setLineDash([6, 4]);
      if (this.tool && this.tool.fence) { ctx.beginPath(); a.path.forEach((q, i) => i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)); ctx.lineTo(a.x, a.y); ctx.stroke(); }
      else { const x0 = Math.min(a.x0, a.x), y0 = Math.min(a.y0, a.y); ctx.fillStyle = '#ff4d4d18'; ctx.fillRect(x0, y0, Math.abs(a.x - a.x0), Math.abs(a.y - a.y0)); ctx.strokeRect(x0, y0, Math.abs(a.x - a.x0), Math.abs(a.y - a.y0)); }
      ctx.setLineDash([]);
      const n = this._boxPv ? this._boxPv.length : 0, lab = n ? (this.tool && this.tool.ext ? `늘일 객체 ${n}개` : `지울 조각 ${n}개`) : '걸친 조각 없음';
      ctx.font = '13px ' + HJ.FONT; const tw = ctx.measureText(lab).width, lx = Math.min(this.W - tw - 14, a.x + 18), ly = Math.max(20, a.y - 26);
      ctx.fillStyle = '#000000b0'; ctx.fillRect(lx - 6, ly - 15, tw + 12, 21); ctx.fillStyle = '#fff'; ctx.fillText(lab, lx, ly);
    }
    if (this.winStart && this.cursor) { const a = this.winStart, b = this.cursor.s; ctx.strokeStyle = '#3ccf8e'; ctx.setLineDash([6, 4]); ctx.strokeRect(Math.min(a.x, b.x), Math.min(a.y, b.y), Math.abs(b.x - a.x), Math.abs(b.y - a.y)); ctx.setLineDash([]); }
    // 커서 · 스냅
    if (this.cursor) {
      const c = this.cursor, p = c.p, x = r.sx(p.x), y = r.sy(p.y);
      const big = c.type === 'mouse' || c.type === 'pen';
      ctx.strokeStyle = this.settings.dark ? '#ffffffcc' : '#000000cc'; ctx.lineWidth = 1;
      const L = big ? 26 : 34; ctx.beginPath(); ctx.moveTo(x - L, y); ctx.lineTo(x + L, y); ctx.moveTo(x, y - L); ctx.lineTo(x, y + L); ctx.stroke();
      if (this.snap) this.drawSnapMark(ctx, r.sx(this.snap.p.x), r.sy(this.snap.p.y), this.snap.k);
      const b = this.tool && this.tool.base;
      let lv = null; if (this.tool && this.tool.live) { try { lv = this.tool.live(p); } catch (e) { lv = null; } }   // Ver 3.01: 그립 끌기 = 바뀌는 크기
      if (lv || (b && this.tool.wants() === 'point')) {
        const lab = lv ? String(lv).replace(/\s*\(.*\)\s*$/, '') : `${HJ.fmt(dist(b, p), 3)}  ∠${HJ.fmt(normD(ang(b, p) * R2D), 1)}°`;
        ctx.font = '13px ' + HJ.FONT; const tw = ctx.measureText(lab).width;
        const lx = Math.min(this.W - tw - 14, x + 18), ly = Math.max(20, y - 26);
        ctx.fillStyle = '#000000b0'; ctx.fillRect(lx - 6, ly - 15, tw + 12, 21); ctx.fillStyle = '#fff'; ctx.fillText(lab, lx, ly);
      }
      $('coord').textContent = `X ${HJ.fmt(p.x, 3)}   Y ${HJ.fmt(p.y, 3)}`;
    }
    this.drawLoupe();
  }
  drawSnapMark(ctx, x, y, k) {
    ctx.strokeStyle = '#f5a623'; ctx.lineWidth = 2; ctx.beginPath(); const s = 7;
    switch (k) {
      case 'END': ctx.rect(x - s, y - s, 2 * s, 2 * s); break;
      case 'MID': ctx.moveTo(x, y - s); ctx.lineTo(x + s, y + s); ctx.lineTo(x - s, y + s); ctx.closePath(); break;
      case 'CEN': ctx.arc(x, y, s, 0, TAU); break;
      case 'QUA': ctx.moveTo(x, y - s); ctx.lineTo(x + s, y); ctx.lineTo(x, y + s); ctx.lineTo(x - s, y); ctx.closePath(); break;
      case 'INT': ctx.moveTo(x - s, y - s); ctx.lineTo(x + s, y + s); ctx.moveTo(x + s, y - s); ctx.lineTo(x - s, y + s); break;
      case 'PER': ctx.moveTo(x - s, y + s); ctx.lineTo(x + s, y + s); ctx.moveTo(x - s, y + s); ctx.lineTo(x - s, y - s); ctx.moveTo(x - s, y); ctx.lineTo(x, y); ctx.lineTo(x, y + s); break;
      case 'NEA': ctx.moveTo(x - s, y - s); ctx.lineTo(x + s, y - s); ctx.lineTo(x - s, y + s); ctx.lineTo(x + s, y + s); ctx.closePath(); break;
      case 'GRID': ctx.moveTo(x - s, y); ctx.lineTo(x + s, y); ctx.moveTo(x, y - s); ctx.lineTo(x, y + s); break;
      default: ctx.rect(x - s + 2, y - s + 2, 2 * s - 4, 2 * s - 4);
    }
    ctx.stroke();
    if (SNAPNAME[k]) { ctx.font = '12px ' + HJ.FONT; ctx.fillStyle = '#f5a623'; ctx.fillText(SNAPNAME[k], x + 10, y + 20); }
  }
  drawLoupe() {
    const lp = $('loupe'), a = this.aim;
    if (!a || a.type !== 'touch' || a.mode !== 'aim' || !this.settings.loupe || !this.cursor) { lp.style.display = 'none'; return; }
    const c = lp.firstElementChild, g = c.getContext('2d'), dpr = this.dpr, Z = 2.2, S = 264;
    const sx = this.ren.sx(this.cursor.p.x), sy = this.ren.sy(this.cursor.p.y);
    const src = S / Z / 2 * dpr * (132 / S) * 2;
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = this.settings.dark ? '#000' : '#fff'; g.fillRect(0, 0, S, S);
    g.drawImage(this.cv, sx * dpr - src / 2, sy * dpr - src / 2, src, src, 0, 0, S, S);
    g.drawImage(this.ov, sx * dpr - src / 2, sy * dpr - src / 2, src, src, 0, 0, S, S);
    g.strokeStyle = '#f5a623'; g.lineWidth = 2; g.beginPath(); g.moveTo(S / 2 - 14, S / 2); g.lineTo(S / 2 + 14, S / 2); g.moveTo(S / 2, S / 2 - 14); g.lineTo(S / 2, S / 2 + 14); g.stroke();
    let lx = a.x - 66, ly = a.y - 170; if (ly < 4) { ly = a.y + 60; } lx = Math.max(4, Math.min(this.W - 136, lx));
    lp.style.left = lx + 'px'; lp.style.top = ly + 'px'; lp.style.display = 'block';
  }

  // ---------------------------------------------------------------- 화면 이동 · 확대
  toModel(x, y) { const v = this.view; return P((x - this.W / 2) / v.k + v.cx, (this.H / 2 - y) / v.k + v.cy); }
  zoomAt(x, y, f) {
    const v = this.view, m = this.toModel(x, y);
    v.k = Math.max(1e-7, Math.min(1e7, v.k * f)); v.cx = m.x - (x - this.W / 2) / v.k; v.cy = m.y - (this.H / 2 - y) / v.k;
    this.cssTransform(); this.needOver = true; clearTimeout(this._zt); this._zt = setTimeout(() => { this.needBase = true; }, 120);
  }
  cssTransform() {   // 손가락으로 움직이는 동안: 그려 둔 그림을 늘이고 옮기기만 함 (빠름)
    const b = this.baseView, v = this.view; if (!b) return;
    const a = v.k / b.k, bx = this.W / 2 * (1 - a) + (b.cx - v.cx) * v.k, by = this.H / 2 * (1 - a) - (b.cy - v.cy) * v.k;
    this.cv.style.transform = `matrix(${a},0,0,${a},${bx},${by})`;
  }
  fit(doc, pad) {
    doc = doc || this.doc; if (!doc) return;
    if (HJ.vhPush && doc === this.doc) HJ.vhPush(this);   // Ver 3.00: 이전 화면 (ZOOMPREV)
    const bbs = [];
    for (const e of doc.ents) { if (e.t === 'XLINE' || e.t === 'RAY') continue; const b = HJ.entBBox(doc, e); if (HJ.bboxValid(b)) bbs.push(b); }
    let bb = [Infinity, Infinity, -Infinity, -Infinity];
    if (bbs.length >= 20) {   // 멀리 떨어진 몇 개(전체의 2 % 이하)는 빼고 맞춤
      const q = (arr, f) => { const s = arr.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.max(0, Math.floor(s.length * f)))]; };
      const cx = bbs.map(b => (b[0] + b[2]) / 2), cy = bbs.map(b => (b[1] + b[3]) / 2);
      const x0 = q(cx, 0.02), x1 = q(cx, 0.98), y0 = q(cy, 0.02), y1 = q(cy, 0.98), w = Math.max(x1 - x0, y1 - y0, 1e-6) * 3;
      for (const b of bbs) { const mx = (b[0] + b[2]) / 2, my = (b[1] + b[3]) / 2; if (mx < x0 - w || mx > x1 + w || my < y0 - w || my > y1 + w) continue; bb = HJ.bboxUnion(bb, b); }
    } else for (const b of bbs) bb = HJ.bboxUnion(bb, b);
    if (!HJ.bboxValid(bb)) bb = [0, 0, 420, 297];
    const side = $('side').classList.contains('open') && this.W >= 900 ? 320 : 0;   // 오른쪽 패널에 가리지 않게
    const w = Math.max(bb[2] - bb[0], 1e-6), h = Math.max(bb[3] - bb[1], 1e-6), k0 = Math.min((this.W - side) / w, this.H / h) * (pad || 0.9), k = isFinite(k0) && k0 > 0 ? k0 : 1;
    doc.view = { cx: (bb[0] + bb[2]) / 2 + side / 2 / k, cy: (bb[1] + bb[3]) / 2, k };
    this.needBase = this.needOver = true;
  }

  // ---------------------------------------------------------------- 포인터
  pos(e) { const r = $('stage').getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  pDown(e) {
    if (!this.doc) return;
    if (e.target.closest('#chips,#side,#unfoldBtn')) return;
    $('stage').setPointerCapture && $('stage').setPointerCapture(e.pointerId);
    const s = this.pos(e); this.pointers.set(e.pointerId, Object.assign({ type: e.pointerType }, s));
    if (e.pointerType === 'touch' && this.pointers.size >= 2) { this.startGesture(); return; }
    if (this.gesture) return;
    if (e.pointerType === 'mouse' && (e.button === 1 || e.button === 2)) { this.aim = { id: e.pointerId, type: 'mouse', mode: 'pan', btn: e.button, x0: s.x, y0: s.y, x: s.x, y: s.y, v0: Object.assign({}, this.view) }; return; }
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const a = { id: e.pointerId, type: e.pointerType, x0: s.x, y0: s.y, x: s.x, y: s.y, t0: Date.now(), moved: false, mode: 'aim' };
    // 손잡이 누름
    if (!this.tool && this.sel.size && this.sel.size <= 60) { const g = this.gripAt(s); if (g) { a.mode = 'grip'; a.grip = g; } }
    this.aim = a;
    this.updateCursor(s, e.pointerType);
    // Ver 3.01: 끌어서 그리기 - 누른 곳 = 첫 점, 손을 뗀 곳 = 다음 점 (누르고 잠깐 멈췄다가 끌면 예전처럼 겨누기)
    if (this.tool && a.mode === 'aim' && DRAG_CMDS.has(this.tool._cmd) && this.settings.dragDraw !== false && (!this.tool.fresh || this.tool.fresh())) {
      const w0 = this.tool.wants(); if (w0 === 'point' || w0 === 'both' || w0 === 'ent') a.dd = { s: { x: s.x, y: s.y }, cursor: this.cursor, snap: this.snap, hover: this.hover };
    }
    // Ver 3.02: 자르기 · 연장 - 빈 곳에서 누르면 범위(상자 · 울타리) 후보
    if (this.tool && this.tool.boxPick && a.mode === 'aim' && !this.hitTest(s, e.pointerType)) a.boxCand = true;
    if (!this.tool && a.mode === 'aim') { clearTimeout(this._lp); this._lp = setTimeout(() => this.longPress(a), 560); }
  }
  pMove(e) {
    const s = this.pos(e);
    if (this.pointers.has(e.pointerId)) this.pointers.get(e.pointerId).x = s.x, this.pointers.get(e.pointerId).y = s.y;
    if (this.gesture) { this.moveGesture(); return; }
    const a = this.aim;
    if (!a) { if (e.pointerType === 'mouse' || e.pointerType === 'pen') { this.updateCursor(s, e.pointerType); } return; }
    if (a.id !== e.pointerId) return;
    a.x = s.x; a.y = s.y;
    if (!a.moved && Math.hypot(s.x - a.x0, s.y - a.y0) > (a.type === 'touch' ? 9 : 5)) {
      a.moved = true; clearTimeout(this._lp);
      if (!a.boxCand && Date.now() - a.t0 >= 420) a.boxNo = true;   // Ver 3.02: 멈췄다 끌면 범위 아님
      if (a.dd && Date.now() - a.t0 < 420) this.dragFeed(a);   // Ver 3.01: 바로 끌면 = 그리기
      else a.dd = null;
      if (a.mode === 'grip' && !a.gt) { const t = new HJ.Tools.GripTool(this, a.grip); t._cmd = 'GRIP'; a.gt = t; this.tool = t; this.refreshPrompt(); }   // Ver 3.01: 끄는 동안 미리보기 · 크기 표시
    }
    if (a.mode === 'pan') { const v = this.view; v.cx = a.v0.cx - (s.x - a.x0) / v.k; v.cy = a.v0.cy + (s.y - a.y0) / v.k; this.cssTransform(); this.needOver = true; return; }
    // Ver 3.02: 빈 곳에서 끌기 · 바로 끌기 = 범위, 누르고 멈췄다 끌기 = 겨누기
    if (a.moved && a.mode === 'aim' && !a.boxNo && this.tool && this.tool.boxPick && (a.boxCand || Date.now() - a.t0 < 420)) { a.mode = 'box'; a.path = [{ x: a.x0, y: a.y0 }]; this.cursor = null; this.snap = null; this.hover = null; if (this.tool.c1) this.tool.c1 = null; }
    if (a.mode === 'box') {   // Ver 3.02: 끄는 동안 지워질 조각을 빨갛게
      const L = a.path[a.path.length - 1]; if (Math.hypot(s.x - L.x, s.y - L.y) > 5) a.path.push({ x: s.x, y: s.y });
      const now = Date.now(); if (!this._bxT || now - this._bxT > 70) { this._bxT = now; try { this._boxPv = this.tool.regionPreview(this.boxRegion(a)); } catch (er) { this._boxPv = null; } }
      this.needOver = true; return;
    }
    const w = this.tool ? this.tool.wants() : 'sel';
    if (a.moved && a.mode === 'aim' && (w === 'sel' || w === 'win' || (w === 'ent' && a.type !== 'touch'))) { a.mode = 'win'; this.cursor = null; this.snap = null; }
    if (a.mode === 'win') { this.needOver = true; return; }
    this.updateCursor(s, a.type);
  }
  pUp(e, cancel) {
    this.pointers.delete(e.pointerId);
    if (this.gesture) { if (this.pointers.size < 2) this.endGesture(); return; }
    const a = this.aim; if (!a || a.id !== e.pointerId) return;
    clearTimeout(this._lp); this.aim = null;
    if (cancel || a.done) { this.needOver = true; return; }
    if (a.mode === 'pan') { if (a.btn === 2 && !a.moved) { Object.assign(this.view, a.v0); this.cssTransform(); this.rightClick({ x: a.x, y: a.y }, 'mouse'); } this.needBase = true; return; }   // 오른쪽 단추: 끌면 화면 이동, 그냥 누르면 오른쪽 클릭 (Ver 2.00)
    if (a.mode === 'win') { this.windowSelect(P(a.x0, a.y0), P(a.x, a.y)); this.needOver = true; return; }
    if (a.mode === 'box') { this._boxPv = null; const t = this.tool; if (t && t.region) { a.path.push({ x: a.x, y: a.y }); try { t.region(this.boxRegion(a)); } catch (er) { console.error(er); this.toast('오류: ' + er.message); } if (this.tool === t) this.refreshPrompt(); } this.needOver = true; return; }
    if (a.mode === 'grip') {
      if (a.moved) { this.updateCursor({ x: a.x, y: a.y }, a.type); const t = a.gt || new HJ.Tools.GripTool(this, a.grip); t._cmd = 'GRIP'; this.tool = t; t.point(this.pick()); if (a.type === 'touch') { this.cursor = null; this.snap = null; } this.needOver = true; }
      else {
        const now = Date.now(), lt = this.lastTap, e = this.doc.byId(a.grip.id);
        if (lt && now - lt.t < 380 && Math.hypot(a.x - lt.x, a.y - lt.y) < 24 && e) { this.lastTap = null; this.doubleTap(e); return; }   // 손잡이 위 두 번 누르기 = 고치기
        this.lastTap = { t: now, x: a.x, y: a.y };
        const t = new HJ.Tools.GripTool(this, a.grip); t._cmd = 'GRIP'; t._t0 = now; t._s0 = { x: a.x, y: a.y }; this.setToolObj(t);
      }
      return;
    }
    this.tap({ x: a.x, y: a.y }, a.type);
    if (a.type === 'touch') { this.cursor = null; this.snap = null; }
    this.needOver = true;
  }
  boxRegion(a) {   // Ver 3.02: 화면 범위 → 도면 좌표 (상자 = 걸침 · 울타리 = 그은 선)
    if (this.tool && this.tool.fence) { const pts = a.path.concat([{ x: a.x, y: a.y }]).map(q => this.toModel(q.x, q.y)); return { path: pts.length > 1 ? pts : [pts[0], pts[0]] }; }
    const p0 = this.toModel(a.x0, a.y0), p1 = this.toModel(a.x, a.y);
    return { box: [Math.min(p0.x, p1.x), Math.min(p0.y, p1.y), Math.max(p0.x, p1.x), Math.max(p0.y, p1.y)] };
  }
  dragFeed(a) {   // Ver 3.01: 끌어서 그리기 - 누른 순간의 커서 · 스냅으로 첫 입력, 이어서 끄는 곳이 다음 점
    const d = a.dd; a.dd = null; if (!d || !this.tool) return;
    const keep = { cursor: this.cursor, snap: this.snap, hover: this.hover };
    this.cursor = d.cursor; this.snap = d.snap; this.hover = d.hover;
    this.tap(d.s, a.type);
    a.drag = true; this.cursor = keep.cursor; this.snap = keep.snap; this.hover = keep.hover;
    this.updateCursor({ x: a.x, y: a.y }, a.type);
  }
  longPress(a) {
    if (!this.aim || this.aim !== a || a.moved || this.tool) return;
    const e = this.hitTest(P(a.x, a.y), a.type); a.done = true; this.aim = null;
    if (e) { this.sel.add(e.id); this.openSide('prop'); this.needOver = true; try { navigator.vibrate && navigator.vibrate(10); } catch (er) { /* 없음 */ } }
  }
  startGesture() {
    clearTimeout(this._lp); this.aim = null; this.cursor = null; this.snap = null;
    const [p1, p2] = [...this.pointers.values()];
    this.gesture = { v0: Object.assign({}, this.view), m0: P((p1.x + p2.x) / 2, (p1.y + p2.y) / 2), d0: Math.max(10, Math.hypot(p1.x - p2.x, p1.y - p2.y)), t0: Date.now(), s0: [...this.pointers.entries()].map(([id, q]) => [id, q.x, q.y]), moved: false, n: this.pointers.size };
    this.needOver = true;
  }
  moveGesture() {
    const pts = [...this.pointers.values()]; if (pts.length < 2) return;
    const [p1, p2] = pts, g = this.gesture, m = P((p1.x + p2.x) / 2, (p1.y + p2.y) / 2), d = Math.max(10, Math.hypot(p1.x - p2.x, p1.y - p2.y));
    if (!g.moved) for (const [id, x0, y0] of g.s0) { const q = this.pointers.get(id); if (q && Math.hypot(q.x - x0, q.y - y0) > 12) g.moved = true; }   // 두 손가락 톡 판단 (Ver 2.00)
    const v = this.view, k = Math.max(1e-7, Math.min(1e7, g.v0.k * d / g.d0));
    const mm = P((g.m0.x - this.W / 2) / g.v0.k + g.v0.cx, (this.H / 2 - g.m0.y) / g.v0.k + g.v0.cy);
    v.k = k; v.cx = mm.x - (m.x - this.W / 2) / k; v.cy = mm.y - (this.H / 2 - m.y) / k;
    this.cssTransform(); this.needOver = true;
  }
  endGesture() {
    const g = this.gesture; this.gesture = null; this.needBase = this.needOver = true;
    if (g && g.moved && g.v0 && HJ.vhPush) HJ.vhPush(this, g.v0);   // Ver 3.00: 이전 화면
    if (this.pointers.size === 1) { const id = [...this.pointers.keys()][0]; this.pointers.delete(id); }   // 남은 손가락은 무시
    // Ver 2.00: 두 손가락으로 톡 (짧게 · 거의 안 움직임) = 마우스 오른쪽 클릭
    if (g && !g.moved && g.n === 2 && Date.now() - g.t0 < 450) {
      Object.assign(this.view, g.v0); this.cssTransform();
      this.rightClick(g.m0, 'touch');
    }
  }
  // ---------------------------------------------------------------- 오른쪽 클릭 (두 손가락 톡 · 마우스 오른쪽 단추) - 데스크톱판과 같게
  //   명령 중 = Enter, 명령이 없으면 메뉴: 반복 · 고른 것 편집 · 전체 보기 · 실행취소 · 다시실행 · 옵션
  rightClick(s, type) {
    try { navigator.vibrate && navigator.vibrate(8); } catch (e) { /* 없음 */ }
    if (this.tool) { this.flashRC(s, 'Enter'); this.submit(); return; }
    if (!this.doc) { this.fileMenu(); return; }
    let picked = null;
    if (!this.sel.size) { const e = this.hitTest(P(s.x, s.y), type); if (e) { this.sel.add(e.id); picked = e; this.afterSel && this.afterSel(); this.needOver = true; } }
    this.contextMenu(s, picked);
  }
  flashRC(s, text) {   // 누른 자리에 잠깐 표시
    const d = document.createElement('div'); d.className = 'rcflash'; d.textContent = text;
    const r = $('stage').getBoundingClientRect(); d.style.left = (r.left + s.x) + 'px'; d.style.top = (r.top + s.y) + 'px';
    document.body.appendChild(d); setTimeout(() => d.remove(), 650);
  }
  contextMenu(s, picked) {
    this.closeContext();
    const items = [], name = id => { const c = HJ.COMMANDS.find(x => x[0] === id); if (c) return [c[2], c[3]]; const x = EXTRA.find(y => y[0] === id); return x ? [x[2], x[3]] : [id, 'info']; };
    if (this.lastCmd) { const [n, ic] = name(this.lastCmd); items.push(['rep', ic, '반복: ' + n, () => this.command(this.lastCmd)]); }
    if (this.sel.size) {
      items.push(['-']);
      for (const id of ['ERASE', 'MOVE', 'COPY', 'ROTATE', 'MIRROR', 'SCALE', 'EXPLODE', 'OFFSET', 'ARRAY']) { const [n, ic] = name(id); items.push([id, ic, n, () => this.command(id), 'grid']); }
      items.push(['prop', 'panel', '속성', () => this.openSide('prop')]);
      const ents = [...this.sel].map(id => this.doc.byId(id)).filter(Boolean);
      if (ents.some(e => e.t === 'DIMENSION')) { items.push(['dimed', 'dimedit', '치수 편집 · 공차', () => { const d = ents.find(e => e.t === 'DIMENSION'); if (d) this.editDim(d); }]); items.push(['dia', 'dimdia', '치수에 Ø 붙이기', () => this.dimDia(ents, true)]); items.push(['diaoff', 'dimdia', '치수에서 Ø 빼기', () => this.dimDia(ents, false)]); }
      items.push(['REVOLVE', 'revolve', '회전체 (3D)', () => this.command('REVOLVE')], ['EXTRUDE', 'extrude', '돌출 (3D)', () => this.command('EXTRUDE')]);
      if (HJ.Auto3D) items.push(['A3D', 'auto3d', '투상도 → 3D 자동 변환', () => this.command('AUTO3D')]);
      items.push(['desel', 'esc', `선택 해제 (${this.sel.size}개)`, () => { this.sel.clear(); this.afterSel && this.afterSel(); this.needOver = true; }]);
    } else if (HJ.Auto3D) { items.push(['-'], ['A3D', 'auto3d', '투상도 → 3D 자동 변환', () => this.command('AUTO3D')]); }
    items.push(['-'], ['ZOOMEXT', 'zoomext', '전체 보기', () => this.fit()], ['undo', 'undo', '실행취소', () => this.undo()], ['redo', 'redo', '다시 실행', () => this.redo()]);
    items.push(['-'], ['opt', 'gear', '옵션...', () => this.settingsSheet()]);
    const m = document.createElement('div'); m.id = 'ctx'; m.setAttribute('role', 'menu');
    const TNm = { LINE: '선', LWPOLYLINE: '폴리선', CIRCLE: '원', ARC: '호', ELLIPSE: '타원', SPLINE: '스플라인', TEXT: '문자', MTEXT: '여러 줄 문자', INSERT: '블록', DIMENSION: '치수', HATCH: '해치', POINT: '점', SOLID: '채운 면', LEADER: '지시선', TOLERANCE: '기하 공차' };
    m.innerHTML = (picked ? `<div class="ctxh">${esc(TNm[picked.t] || picked.t)} 하나를 골랐습니다</div>` : this.sel.size ? `<div class="ctxh">고른 객체 ${this.sel.size}개</div>` : '') +
      (() => { let h = '', grid = ''; const flush = () => { if (grid) { h += `<div class="ctxg">${grid}</div>`; grid = ''; } };
        items.forEach((it, i) => { if (it[4] === 'grid') { grid += `<button class="ctxb" role="menuitem" data-i="${i}">${icon(it[1])}<span>${esc(it[2])}</span></button>`; return; } flush(); h += it[0] === '-' ? '<hr>' : `<button class="mi" role="menuitem" data-i="${i}">${icon(it[1])}<span class="grow">${esc(it[2])}</span></button>`; });
        flush(); return h; })();
    const cover = document.createElement('div'); cover.id = 'ctxCover';
    document.body.appendChild(cover); document.body.appendChild(m);
    const r = $('stage').getBoundingClientRect(), W = innerWidth, H = innerHeight, mw = m.offsetWidth, mh = m.offsetHeight;
    let x = r.left + s.x + 6, y = r.top + s.y + 6; if (x + mw > W - 6) x = Math.max(6, r.left + s.x - mw - 6); if (y + mh > H - 6) y = Math.max(6, H - mh - 6);
    m.style.left = x + 'px'; m.style.top = y + 'px';
    cover.onpointerdown = e => { e.preventDefault(); this.closeContext(); };
    cover.oncontextmenu = e => e.preventDefault();
    m.onclick = e => { const b = e.target.closest('[data-i]'); if (!b) return; const it = items[+b.dataset.i]; this.closeContext(); it[3](); };
    this._ctx = m;
  }
  closeContext() { for (const id of ['ctx', 'ctxCover']) { const el = document.getElementById(id); if (el) el.remove(); } this._ctx = null; }
  dimDia(ents, on) {   // 데스크톱판 DIMDIA · DIMDIAOFF: 치수 글자 앞 Ø 붙이기 · 빼기 (4-<> → 4-Ø<>, 공차 · 맞춤은 그대로)
    const dims = ents.filter(e => e.t === 'DIMENSION'); if (!dims.length) return;
    const doc = this.doc; doc.begin(on ? '치수 Ø 붙이기' : '치수 Ø 빼기'); let n = 0;
    for (const d of dims) {
      const info = HJ.Dim.readInfo(d); let t = info.base == null || info.base === '' ? '<>' : String(info.base);
      const has = /^(\d+-)?\s*[Ø⌀]/.test(t);
      if (on && !has) t = t.replace(/^(\d+-)?/, m => m + 'Ø'); else if (!on && has) t = t.replace(/^(\d+-)?\s*[Ø⌀]\s*/, '$1'); else continue;
      doc.modify(d); d.info = Object.assign({}, info, { base: t }); HJ.Dim.regen(doc, d); n++;
    }
    doc.commit(); this.redraw(true); this.renderProps && this.renderProps();
    this.toast(n ? `치수 ${n}개 ${on ? 'Ø 붙임' : 'Ø 뺌'}` : (on ? '이미 Ø 가 붙어 있습니다' : 'Ø 가 붙은 치수가 없습니다'));
  }
  updateCursor(s, type) {
    const p = this.toModel(s.x, s.y);
    const w = this.tool ? this.tool.wants() : 'sel';
    this.snap = null; this.hover = null;
    if ((w === 'point' || w === 'both') && !(this.tool && this.tool.noSnap)) this.snap = this.findSnap(s, p, type);   // Ver 3.01: 치수 위치 고를 때는 스냅 없이
    if (w === 'ent' || w === 'both' || (w === 'sel' && type === 'mouse')) { const h = this.hitTest(s, type); if (!(w === 'both' && this.snap)) this.hover = h; }
    let q = this.snap ? this.snap.p : p;
    if (!this.snap || this.snap.k === 'GRID') q = this.constrain(q);
    this.cursor = { s, p: q, raw: p, type };
    if (this.tool) { try { this.tool.move(q); } catch (e) { console.warn(e); } }
    if (this.tool && this.tool.live) { try { const t = this.tool.live(q); if (t) $('pText').textContent = t; } catch (e) { /* 무시 */ } }   // Ver 3.01: 끄는 동안 크기
    this.needOver = true;
  }
  pick() { return this.cursor ? P(this.cursor.p.x, this.cursor.p.y) : null; }
  constrain(q) {
    const b = this.tool && this.tool.base && this.tool.wants() === 'point' ? this.tool.base : null;
    if (b && this.settings.ortho) { const d = sub(q, b); return Math.abs(d.x) >= Math.abs(d.y) ? P(q.x, b.y) : P(b.x, q.y); }
    if (b && this.settings.polar) { const d = sub(q, b), A = Math.atan2(d.y, d.x) * R2D, st = 15, n = Math.round(A / st) * st; if (Math.abs(A - n) < 4) { const L = len(d) * Math.cos((A - n) * D2R); return polar(b, L, n * D2R); } }
    return q;
  }
  tap(s, type) {
    this._tapS = s; this._tapType = type;   // Ver 3.01: 도구가 누른 곳의 객체를 다시 찾을 때
    const tool = this.tool, w = tool ? tool.wants() : 'sel', p = this.pick() || this.toModel(s.x, s.y);
    if (!tool) {
      if (HJ.PCons && HJ.PCons.tapLabel(this, s)) { this.lastTap = null; return; }   // Ver 2.00: 구속 표시를 누름 → 값 고치기 · 지우기
      const now = Date.now(), lt = this.lastTap;
      const e = this.hitTest(s, type);
      if (lt && now - lt.t < 380 && Math.hypot(s.x - lt.x, s.y - lt.y) < 24 && e) { this.lastTap = null; this.doubleTap(e); return; }
      this.lastTap = { t: now, x: s.x, y: s.y };
      if (e) { if (this.sel.has(e.id)) this.sel.delete(e.id); else this.sel.add(e.id); } else this.sel.clear();
      this.afterSel(); return;
    }
    if (tool._cmd === 'GRIP' && tool._t0 && Date.now() - tool._t0 < 400 && Math.hypot(s.x - tool._s0.x, s.y - tool._s0.y) < 24) {   // 손잡이를 두 번 누름 → 고치기 창
      const e = this.doc.byId(tool.g.id); this.tool = null; this.markTool(); this.lastTap = null; if (e) this.doubleTap(e); return;
    }
    try {
      if (w === 'sel') { const e = this.hitTest(s, type); if (e) { if (this.sel.has(e.id)) this.sel.delete(e.id); else this.sel.add(e.id); } this.afterSel(); this.refreshPrompt(); return; }
      if (w === 'win') { if (!this.winStart) { this.winStart = s; this.toast('반대쪽 구석을 누르세요'); } else { const a = this.winStart; this.winStart = null; this.windowSelect(P(a.x, a.y), P(s.x, s.y)); } return; }
      if (w === 'ent') { tool.pick(this.hitTest(s, type), this.toModel(s.x, s.y)); }
      else if (w === 'both') { const sn = this.snap && this.snap.k !== 'GRID'; tool.pick(sn ? null : this.hitTest(s, type), sn ? p : this.toModel(s.x, s.y), sn); }
      else tool.point(p);
    } catch (err) { console.error(err); this.toast('오류: ' + err.message); }
    if (this.tool === tool) this.refreshPrompt();
    this.needOver = true;
  }
  doubleTap(e) {
    this.sel.clear(); this.sel.add(e.id); this.needOver = true;
    if (e.t === 'DIMENSION') this.editDim(e);
    else if (e.t === 'TEXT' || e.t === 'MTEXT') this.editText(e);
    else if (e.t === 'INSERT' && e.att && e.att.length) this.editAttribs(e);
    else this.openSide('prop');
  }
  windowSelect(a, b) {
    const pa = this.toModel(a.x, a.y), pb = this.toModel(b.x, b.y), crossing = b.x < a.x;
    const w = [Math.min(pa.x, pb.x), Math.min(pa.y, pb.y), Math.max(pa.x, pb.x), Math.max(pa.y, pb.y)];
    if (this.tool && this.tool.wants() === 'win') { this.tool.window(P(w[0], w[1]), P(w[2], w[3])); this.refreshPrompt(); return; }
    const doc = this.doc;
    for (const e of doc.ents) {
      if (!this.isVisible(e) || this.isLocked(e)) continue;
      const bb = HJ.entBBox(doc, e); if (!HJ.bboxValid(bb)) continue;
      const inside = bb[0] >= w[0] && bb[2] <= w[2] && bb[1] >= w[1] && bb[3] <= w[3];
      let hit = inside;
      if (!hit && crossing && !(bb[2] < w[0] || bb[0] > w[2] || bb[3] < w[1] || bb[1] > w[3])) {
        const rect = [{ k: 'L', a: P(w[0], w[1]), b: P(w[2], w[1]) }, { k: 'L', a: P(w[2], w[1]), b: P(w[2], w[3]) }, { k: 'L', a: P(w[2], w[3]), b: P(w[0], w[3]) }, { k: 'L', a: P(w[0], w[3]), b: P(w[0], w[1]) }];
        const pcs = HJ.entPieces(doc, e);
        hit = pcs.some(q => { const p0 = q.k === 'L' ? q.a : HJ.pieceAt(q, 0); if (p0.x >= w[0] && p0.x <= w[2] && p0.y >= w[1] && p0.y <= w[3]) return true; return rect.some(r => HJ.interPieces(q, r, false, false).length); });
      }
      if (hit) this.sel.add(e.id);
    }
    this.afterSel(); if (this.tool) this.refreshPrompt();
  }
  afterSel() { this.needOver = true; if ($('side').classList.contains('open') && $('propPane').classList.contains('on')) this.renderProps(); this.refreshPrompt(); }
  clearSel() { this.sel.clear(); this.afterSel(); }
  isVisible(e) { const L = this.doc.layer(e.layer); return L.on && !L.frozen; }
  isLocked(e) { return this.doc.layer(e.layer).locked; }
  tolPx(type) { return type === 'touch' ? 18 : type === 'pen' ? 9 : 7; }
  hitTest(s, type, filter) {
    const doc = this.doc; if (!doc) return null;
    if (filter === undefined && this.tool && this.tool.accepts) filter = e => this.tool.accepts(e);   // 명령이 받는 객체를 먼저
    if (filter) { const f = this.hitTest(s, type, null); if (f && filter(f)) return f; const keep = this._hf; this._hf = filter; const r = this.hitTest(s, type, false); this._hf = keep; return r || f; }
    const p = this.toModel(s.x, s.y), tol = this.tolPx(type) / this.view.k;
    let best = null, bd = Infinity, hatch = null;
    for (let i = doc.ents.length - 1; i >= 0; i--) {
      const e = doc.ents[i]; if (!this.isVisible(e) || this.isLocked(e)) continue;
      if (this._hf && filter === false && !this._hf(e)) continue;
      const bb = HJ.entBBox(doc, e); if (!HJ.bboxValid(bb) && e.t !== 'XLINE' && e.t !== 'RAY') continue;
      if (e.t !== 'XLINE' && e.t !== 'RAY' && (p.x < bb[0] - tol || p.x > bb[2] + tol || p.y < bb[1] - tol || p.y > bb[3] + tol)) continue;
      if (e.t === 'TEXT' || e.t === 'MTEXT') { if (HJ.inPoly(p, HJ.textBox(e))) { if (bd > tol * 0.3) { best = e; bd = tol * 0.3; } continue; } }
      if (e.t === 'HATCH') { if (e.loops.some(lp => HJ.inPoly(p, HJ.loopPts(lp)))) hatch = hatch || e; continue; }
      for (const it of HJ.items(doc, e)) {
        if (it.e.t === 'TEXT' || it.e.t === 'MTEXT' || it.e.t === 'ATTRIB') { if (HJ.inPoly(p, HJ.textBox(it.e))) { if (bd > tol * 0.5) { best = e; bd = tol * 0.5; } } continue; }
        for (const q of HJ.pieces(it.e)) { const d = dist(HJ.nearestOnPiece(q, p).p, p); if (d < bd && d <= tol) { bd = d; best = e; } }
        if (it.e.t === 'SOLID' && HJ.inPoly(p, [it.e.q[0], it.e.q[1], it.e.q[3], it.e.q[2]]) && bd > tol * 0.5) { best = e; bd = tol * 0.5; }
      }
    }
    return best || hatch;
  }
  gripAt(s) {
    const tol = (s.type === 'touch' ? 20 : 12) + Math.max(0, ((this.settings.gripPx || 10) - 10) / 2);
    for (const id of this.sel) { const e = this.doc.byId(id); if (!e) continue; for (const g of HJ.grips(e)) { if (Math.hypot(this.ren.sx(g.p.x) - s.x, this.ren.sy(g.p.y) - s.y) <= tol) return g; } }
    return null;
  }
  findSnap(s, p, type) {
    const doc = this.doc, st = this.settings;
    const tol = (type === 'touch' ? 32 : type === 'pen' ? 13 : 11) / this.view.k;   // Ver 3.01: 손가락은 32점 (점 주변을 누르면 잡힘)
    let best = null, curE = null;   // Ver 3.01: 스냅에 그 점의 객체도 기억 (중간점을 누르면 그 변을 고르기)
    const consider = (q, k, pen) => { const d = dist(q, p) + (pen || 0); if (d <= tol + (pen || 0) && (!best || d < best.d)) best = { p: P(q.x, q.y), k, d, e: curE }; };
    if (st.snap) {
      const modes = new Set(st.snaps), near = [];
      for (const e of doc.ents) {
        if (!this.isVisible(e)) continue; const bb = HJ.entBBox(doc, e); if (!HJ.bboxValid(bb)) continue;
        if (p.x < bb[0] - tol || p.x > bb[2] + tol || p.y < bb[1] - tol || p.y > bb[3] + tol) continue;
        near.push(e); if (near.length > 400) break;
      }
      const pcsAll = [], pcsE = [];
      for (const e of near) {
        curE = e;
        if (modes.has('INS') && (e.t === 'TEXT' || e.t === 'MTEXT' || e.t === 'INSERT')) consider(e.t === 'TEXT' && (e.ha || e.va) && e.p2 ? e.p2 : e.p, 'INS');
        if (modes.has('NOD') && e.t === 'POINT') consider(e.p, 'NOD');
        if (e.t === 'TEXT' || e.t === 'MTEXT' || e.t === 'HATCH') continue;
        const pcs = e.t === 'DIMENSION' ? [] : HJ.entPieces(doc, e);
        for (const q of pcs) {
          pcsAll.push(q); pcsE.push(e);
          if (q.k === 'L') { if (modes.has('END')) { consider(q.a, 'END'); consider(q.b, 'END'); } if (modes.has('MID')) consider(lerp(q.a, q.b, 0.5), 'MID'); }
          else {
            if (modes.has('CEN')) consider(q.c, 'CEN');
            if (!q.full && modes.has('END')) { consider(HJ.pieceAt(q, 0), 'END'); consider(HJ.pieceAt(q, 1), 'END'); }
            if (!q.full && modes.has('MID')) consider(HJ.pieceAt(q, 0.5), 'MID');
            if (modes.has('QUA')) for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; if (q.full || HJ.angIn(a, q.s, q.e)) consider(polar(q.c, q.r, a), 'QUA'); }
          }
        }
      }
      curE = null;
      if (modes.has('INT') && pcsAll.length < 400) {
        const loc = pcsAll.filter(q => dist(HJ.nearestOnPiece(q, p).p, p) <= tol);
        for (let i = 0; i < loc.length; i++) for (let j = i + 1; j < loc.length; j++) for (const x of HJ.interPieces(loc[i], loc[j], false, false)) consider(x, 'INT');
      }
      const b = this.tool && this.tool.base;
      if (modes.has('PER') && b) for (const q of pcsAll) { if (q.k === 'L') { const d = sub(q.b, q.a), t = dot(sub(b, q.a), d) / (dot(d, d) || 1); if (t >= 0 && t <= 1) consider(add(q.a, mul(d, t)), 'PER'); } else { const u = unit(sub(b, q.c)); consider(add(q.c, mul(u, q.r)), 'PER'); } }
      if (modes.has('NEA') && !best) pcsAll.forEach((q, i) => { curE = pcsE[i]; consider(HJ.nearestOnPiece(q, p).p, 'NEA', tol * 0.3); });
    }
    if (!best && st.grid && this.settings.gridSnap) { const g = st.gridStep; return { p: P(Math.round(p.x / g) * g, Math.round(p.y / g) * g), k: 'GRID' }; }
    return best;
  }

  // ---------------------------------------------------------------- 명령 · 도구
  command(id) {
    id = String(id || '').trim(); if (!id) return;
    const up = id.toUpperCase();
    const c = HJ.COMMANDS.find(x => x[0] === up || x[4].includes(up) || x[2] === id);
    if (c) {
      if (!this.doc) { this.toast('먼저 도면을 열거나 새 도면을 만드세요'); return; }
      this.escape(true);
      const t = c[5](this); t._cmd = c[0]; t._name = c[2]; this.lastCmd = c[0];
      this.setToolObj(t); return true;
    }
    const map = {
      ZOOMEXT: () => this.fit(), ZE: () => this.fit(), Z: () => this.fit(), ZOOMIN: () => this.zoomAt(this.W / 2, this.H / 2, 1.6), ZOOMOUT: () => this.zoomAt(this.W / 2, this.H / 2, 1 / 1.6),
      BG: () => { this.settings.dark = !this.settings.dark; this.saveSettings(); this.redraw(true); }, LWT: () => { this.settings.lw = !this.settings.lw; this.saveSettings(); this.redraw(true); this.toast('선 굵기 표시 ' + (this.settings.lw ? '켬' : '끔')); },
      GRID: () => { this.settings.grid = !this.settings.grid; this.saveSettings(); this.redraw(true); }, LAYER: () => this.openSide('layer'), LA: () => this.openSide('layer'), PR: () => this.openSide('prop'), PROPERTIES: () => this.openSide('prop'),
      U: () => this.undo(), UNDO: () => this.undo(), REDO: () => this.redo(), NEW: () => this.newDoc(), OPEN: () => this.pickFiles(), SAVE: () => this.saveDxf(), QSAVE: () => this.saveDxf(), SAVEAS: () => this.saveDxf(true),
      SHEET: () => this.sheetMenu(), SH: () => this.sheetMenu(), ATTEDIT: () => this.attEditTool(), ATE: () => this.attEditTool(), TB: () => this.attEditTool(),
      PLOT: () => this.print(), PRINT: () => this.print(), PDFIN: () => this.pickFiles(f => HJ.PdfIn.start(this, f[0]), '.pdf,application/pdf'),
      HOLE: () => HJ.Mech.hole(this),
      LISP: () => HJ.Lisp.console(this), VLIDE: () => HJ.Lisp.console(this), APPLOAD: () => HJ.Lisp.load(this), AP: () => HJ.Lisp.load(this),
      ...Object.fromEntries(['GCHORIZONTAL', 'GCVERTICAL', 'GCPARALLEL', 'GCPERPENDICULAR', 'GCCOINCIDENT', 'GCCONCENTRIC', 'GCEQUAL', 'GCFIX', 'GCTANGENT', 'GCCOLLINEAR', 'GCSYMMETRIC', 'DCLINEAR', 'DCALIGNED', 'DCHORIZONTAL', 'DCVERTICAL', 'DCRADIUS', 'DCDIAMETER', 'DCANGULAR', 'AUTOCONSTRAIN', 'DELCONSTRAINT', 'PARAMETERS', 'CONSTRAINTBAR'].map(k => [k, () => HJ.PCons.start(this, k)])),
      PARAM: () => HJ.PCons.start(this, 'PARAMETERS'), AUTOC: () => HJ.PCons.start(this, 'AUTOCONSTRAIN'), DELCON: () => HJ.PCons.start(this, 'DELCONSTRAINT'), HOLEWIZ: () => HJ.Mech.hole(this), BOLT: () => HJ.Mech.bolt(this), HEXBOLT: () => HJ.Mech.bolt(this, 'hex'), SOCKETBOLT: () => HJ.Mech.bolt(this, 'socket'), NUT: () => HJ.Mech.bolt(this),
      MELEM: () => HJ.Mech.melem(this), SNAPRING: () => HJ.Mech.melem(this, 'c_shaft'), CIRCLIP: () => HJ.Mech.melem(this, 'c_shaft'), BORERING: () => HJ.Mech.melem(this, 'c_bore'), ERING: () => HJ.Mech.melem(this, 'e_ring'), PKEY: () => HJ.Mech.melem(this, 'key'), PIN: () => HJ.Mech.melem(this, 'ppin'), PWASHER: () => HJ.Mech.melem(this, 'pwasher'), SWASHER: () => HJ.Mech.melem(this, 'swasher'),
      KEYWAY: () => HJ.Mech.keyway(this), BEARING: () => HJ.Mech.bearing(this), GEAR: () => HJ.Mech.gear(this), SPUR: () => HJ.Mech.gear(this),
      AUTO3D: () => HJ.Auto3D.start(this), A3D: () => HJ.Auto3D.start(this), MODEL3D: () => HJ.Auto3D.start(this),
      REVOLVE: () => HJ.Solid.start(this, 'rev'), REV: () => HJ.Solid.start(this, 'rev'), EXTRUDE: () => HJ.Solid.start(this, 'ext'), EXT: () => HJ.Solid.start(this, 'ext'),
      SELECTALL: () => { if (!this.doc) return; for (const e of this.doc.ents) if (this.isVisible(e) && !this.isLocked(e)) this.sel.add(e.id); this.afterSel(); }, ALL: () => map.SELECTALL(),
      SETTINGS: () => this.settingsSheet(), HELP: () => this.about(), LAYSTD: () => { if (this.doc) { this.doc.addStdLayers(); this.renderLayers(); this.toast('기본 레이어 13개를 넣었습니다'); } },
    };
    if (map[up]) { if (!this.doc && !['NEW', 'OPEN', 'SHEET', 'SH', 'PDFIN', 'SETTINGS', 'HELP', 'BG'].includes(up)) { this.toast('먼저 도면을 열거나 새 도면을 만드세요'); return; } if (this.tool && !['ZOOMEXT', 'ZE', 'Z', 'ZOOMIN', 'ZOOMOUT', 'BG', 'LWT', 'GRID', 'LAYER', 'LA', 'PR'].includes(up)) this.escape(true); map[up](); return true; }
    const act = HJ.findAct && HJ.findAct(up);   // Ver 3.00: 바로 실행하는 명령
    if (act) {
      if (!this.doc && !act.noDoc) { this.toast('먼저 도면을 열거나 새 도면을 만드세요'); return; }
      if (!act.keep) this.escape(true);
      this.lastCmd = act.id;
      try { act.run(this); } catch (err) { console.error(err); this.toast('오류: ' + err.message); }
      this.redraw(true); this.refreshPrompt(); return true;
    }
    if (HJ.Lisp && this.doc && HJ.Lisp.has(this, up.replace(/^C:/, ''))) { this.escape(true); HJ.Lisp.run(this, up.replace(/^C:/, '')); return true; }   // Ver 2.00: 불러온 LISP 의 c: 명령
    this.toast(`'${id}' 명령을 찾지 못했습니다`); return false;
  }
  setToolObj(t) {
    this.tool = t; this.winStart = null;
    if (t.wants() === 'sel' && this.sel.size) { const ents = [...this.sel].map(id => this.doc.byId(id)).filter(Boolean); try { t.selected(ents); } catch (e) { console.error(e); } }
    this.markTool(); this.refreshPrompt(); this.needOver = true;
  }
  toolDone(t) { if (this.tool === t) { this.tool = null; this.winStart = null; } this.markTool(); this.refreshPrompt(); this.needOver = true; this.hover = null; }
  escape(silent) {
    if (this.tool) { const t = this.tool; this.tool = null; try { if (t.cancel !== HJ.Tool.prototype.cancel) t.cancel(); } catch (e) { /* 무시 */ } this.winStart = null; }
    else if (!silent) this.sel.clear();
    $('pInput').value = ''; this.suggest(); this.hideKeypad();
    this.markTool(); this.refreshPrompt(); this.needOver = true;
  }
  submit() {
    const pi = $('pInput'), s = pi.value.trim(); pi.value = ''; this.suggest(); this.hideKeypad();
    const t = this.tool;
    if (!s) { if (t) { if (t.wants() === 'sel') { const ents = [...this.sel].map(id => this.doc.byId(id)).filter(Boolean); if (ents.length) t.selected(ents); else this.toast('먼저 객체를 고르세요'); } else t.end(); } else if (this.lastCmd) this.command(this.lastCmd); this.refreshPrompt(); this.needOver = true; return; }
    if (t) {
      try {
        if (t.input(s)) { this.refreshPrompt(); this.needOver = true; return; }
        const w = t.wants();
        if (w === 'point' || w === 'both') { const p = this.parsePoint(s); if (p) { if (w === 'both') t.pick(null, p, true); else t.point(p); this.refreshPrompt(); this.needOver = true; return; } }
        const pr = t.prompt(); const o = (pr.opts || []).find(([k, n]) => k.toUpperCase() === s.toUpperCase() || n === s);
        if (o) { t.option(o[0]); this.refreshPrompt(); return; }
      } catch (e) { this.toast('오류: ' + e.message); return; }
    }
    this.command(s);
  }
  parsePoint(s) {
    s = s.replace(/\s+/g, '');
    const b = this.tool && this.tool.base, num = v => parseFloat(v);
    let m;
    if ((m = /^@(-?[\d.]+)<(-?[\d.]+)$/.exec(s))) { if (!b) return null; return polar(b, num(m[1]), num(m[2]) * D2R); }
    if ((m = /^@(-?[\d.]+)[,;](-?[\d.]+)$/.exec(s))) { if (!b) return null; return P(b.x + num(m[1]), b.y + num(m[2])); }
    if ((m = /^(-?[\d.]+)<(-?[\d.]+)$/.exec(s))) return polar(P(0, 0), num(m[1]), num(m[2]) * D2R);
    if ((m = /^(-?[\d.]+)[,;](-?[\d.]+)$/.exec(s))) return P(num(m[1]), num(m[2]));
    if ((m = /^(-?[\d.]+)$/.exec(s)) && b) {   // 직접 거리 입력: 커서 방향으로
      const L = num(m[1]); let dir = this.cursor ? sub(this.cursor.p, b) : P(1, 0); if (len(dir) < 1e-12) dir = P(1, 0);
      return add(b, mul(unit(dir), L));
    }
    return null;
  }
  refreshPrompt() {
    const t = this.tool;
    const pt = $('pText'), po = $('pOpts');
    if (!t) {
      pt.innerHTML = this.doc ? (this.sel.size ? `<b>${this.sel.size}개 선택</b> 명령을 고르거나, 두 번 눌러 고치기` : '명령을 고르거나 객체를 누르세요 (끌면 창 선택)') : '';
      po.innerHTML = this.sel.size ? [['ERASE', '지우기'], ['MOVE', '이동'], ['COPY', '복사'], ['PROP', '속성']].map(([k, n]) => `<button data-q="${k}">${n}</button>`).join('') : '';
      po.onclick = e => { const b = e.target.closest('button[data-q]'); if (!b) return; if (b.dataset.q === 'PROP') this.openSide('prop'); else this.command(b.dataset.q); };
      $('pInput').placeholder = '명령';
      return;
    }
    po.onclick = null;
    po.onclick = e => { const b = e.target.closest('button'); if (b && this.tool) { if (b.dataset.o === '__DONE') { this.submit(); return; } this.tool.option(b.dataset.o); this.refreshPrompt(); this.needOver = true; } };
    let pr = {}; try { pr = t.prompt() || {}; } catch (e) { pr = { t: '' }; }
    const w = t.wants();
    let txt = pr.t || '', opts = pr.opts || [];
    if (w === 'sel') { txt = `객체 고르기 (${this.sel.size}개) → [완료]`; opts = [['__DONE', '완료']]; }
    pt.innerHTML = `<b>${esc(t._name || '')}</b>${esc(txt)}`;
    po.innerHTML = opts.map(([k, n]) => `<button data-o="${esc(k)}" class="${pr.sel === k ? 'on' : ''}">${esc(n)}</button>`).join('');
    $('pInput').placeholder = pr.inp === 'num' ? '숫자' : pr.inp === 'pt' ? '좌표 · 길이' : '값';
  }
  suggest() {
    const s = $('pInput').value.trim(), box = $('cmdSug');
    if (!s || (this.tool && /^[@\d.\-<,]/.test(s)) || /^[@\d.\-<,]/.test(s)) { box.style.display = 'none'; return; }
    const up = s.toUpperCase();
    const ext = EXTRA.map(x => [x[0], x[1], x[2], x[3], []]).concat(Object.values(HJ.ACT || {}).map(a => [a.id, a.cat, a.n, a.ic, a.al])).concat(HJ.Lisp && this.doc ? HJ.Lisp.commands(this).map(n => [n, 'lisp', 'LISP ' + n, 'lisp', []]) : []);
    const list = HJ.COMMANDS.concat(ext).filter(c => c[0].startsWith(up) || c[4].some(a => a.startsWith(up)) || c[2].includes(s)).slice(0, 8);
    if (!list.length) { box.style.display = 'none'; return; }
    box.innerHTML = list.map(c => `<button data-cmd="${c[0]}">${(HJ.CMD_ICON && HJ.CMD_ICON[c[0]] && dicon(HJ.CMD_ICON[c[0]])) || icon(c[3])}<span>${esc(c[2])}</span><small>${esc([c[0]].concat(c[4]).join(' · '))}</small></button>`).join('');
    box.style.display = 'block';
  }
  keyDown(e) {
    if (this._ctx && e.key === 'Escape') { this.closeContext(); e.preventDefault(); return; }
    const tag = (e.target && e.target.tagName) || '';
    if ($('sheet').classList.contains('on')) { if (e.key === 'Escape') this.closeSheet(); return; }
    if ((tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') && e.target.id !== 'pInput') return;
    const mod = e.metaKey || e.ctrlKey;
    if (mod && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? this.redo() : this.undo(); return; }
    if (mod && e.key.toLowerCase() === 'y') { e.preventDefault(); this.redo(); return; }
    if (mod && e.key.toLowerCase() === 's') { e.preventDefault(); this.saveDxf(); return; }
    if (mod && e.key.toLowerCase() === 'o') { e.preventDefault(); this.pickFiles(); return; }
    if (mod && e.key.toLowerCase() === 'a') { e.preventDefault(); this.command('SELECTALL'); return; }
    if (e.target.id === 'pInput') return;
    if (e.key === 'Escape') { this.escape(); return; }
    if (e.key === 'Enter' || (e.key === ' ' && !$('pInput').value)) { e.preventDefault(); this.submit(); return; }
    if ((e.key === 'Delete' || e.key === 'Backspace') && !this.tool && this.sel.size) { e.preventDefault(); this.command('ERASE'); return; }
    if (e.key === 'F8') { e.preventDefault(); this.settings.ortho = !this.settings.ortho; this.renderChips(); return; }
    if (e.key === 'F3') { e.preventDefault(); this.settings.snap = !this.settings.snap; this.renderChips(); return; }
    if (e.key.length === 1 && !mod) { const pi = $('pInput'); pi.focus(); }
  }
  // 숫자 키패드
  // Ver 3.03: 자판 두 가지 - 명령줄(좌표 @ , <) · 숫자 칸(− + 부호 바꾸기 · 다음 칸)
  renderKeypad(mode) {
    if (this._kpMode === mode) return; this._kpMode = mode;
    const keys = mode === 'fld'
      ? [['7'], ['8'], ['9'], ['-', 'k2 sg', '−'], ['⌫', 'k2'], ['4'], ['5'], ['6'], ['+', 'k2 sg'], ['±', 'k2', '+/−'], ['1'], ['2'], ['3'], ['.'], ['가', 'k2'], ['0'], ['다음', 'k2'], ['C', 'k2'], ['닫기', 'k2'], ['확인', 'ent']]
      : [['7'], ['8'], ['9'], ['@', 'k2'], ['⌫', 'k2'], ['4'], ['5'], ['6'], [',', 'k2'], ['<', 'k2'], ['1'], ['2'], ['3'], ['-', 'k2'], ['가', 'k2'], ['0'], ['.'], ['C', 'k2'], ['닫기', 'k2'], ['확인', 'ent']];
    const kp = $('keypad'); kp.querySelectorAll('button').forEach(b => b.remove());
    kp.insertAdjacentHTML('beforeend', keys.map(([k, c, t]) => `<button class="${c || ''}" data-k="${k}">${t || k}</button>`).join(''));
  }
  isNumField(t) { return t instanceof HTMLInputElement && t.id !== 'pInput' && !t.readOnly && !t.disabled && (t.type === 'text' || t.type === '' || t.type === 'number') && (t.dataset.im === 'decimal' || t.dataset.im === 'numeric' || ['decimal', 'numeric'].includes(t.getAttribute('inputmode'))); }
  fieldLabel(t) {
    let l = t.id ? document.querySelector(`label[for="${t.id}"]`) : null;
    if (!l) { let x = t.previousElementSibling; while (x && x.tagName !== 'LABEL') x = x.previousElementSibling; l = x; }
    return l ? l.textContent.trim() : '값';
  }
  showFieldKeypad(t) {
    if (this.kpTarget && this.kpTarget !== t) this.kpTarget.classList.remove('kpOn');
    this.kpTarget = t; this.kpFresh = true; t.classList.add('kpOn');
    if (scrollX || scrollY) scrollTo(0, 0); const se = document.scrollingElement; if (se && se.scrollTop) se.scrollTop = 0;
    this.renderKeypad('fld');
    $('kpLabel').textContent = this.fieldLabel(t); this.kpShowVal();
    const kp = $('keypad'); kp.classList.add('on', 'fld');
    requestAnimationFrame(() => this.kpAvoid(t));
  }
  kpShowVal() { const t = this.kpTarget; if (!t) return; const v = $('kpVal'); v.textContent = t.value; v.classList.toggle('sel', !!this.kpFresh && t.value !== ''); }
  // 자판이 입력 칸 · 창을 가리지 않게: 창은 옆(가로) · 위(세로)로 비키고, 패널은 칸이 보이게 굴림
  kpAvoid(t) {
    const kp = $('keypad'), sh = $('sheet'), W = innerWidth, H = innerHeight; kp.classList.remove('left');
    let kr = kp.getBoundingClientRect(); const side = kr.left > W * 0.3 && kr.height > H * 0.6;
    if (sh.classList.contains('on') && sh.contains(t)) {
      if (side) { const room = kr.left - 12; sh.style.left = (room / 2 + 6) + 'px'; sh.style.width = Math.min(560, room - 8) + 'px'; sh.style.maxWidth = 'none'; }
      else { sh.style.top = 'auto'; sh.style.bottom = (H - kr.top + 6) + 'px'; sh.style.transform = W > 600 ? 'translateX(-50%)' : 'none'; sh.style.maxHeight = Math.max(160, kr.top - 14) + 'px'; }
    } else if (side && t.getBoundingClientRect().right > kr.left - 4) kp.classList.add('left');   // 오른쪽 패널의 칸: 자판을 왼쪽에
    kr = kp.getBoundingClientRect(); const r = t.getBoundingClientRect();
    if (!side && r.bottom > kr.top - 8) {   // 아래 자판에 가린 칸: 굴려서 보이게
      let sc = t.parentElement; while (sc && sc !== document.body) { const o = getComputedStyle(sc).overflowY; if (o === 'auto' || o === 'scroll') break; sc = sc.parentElement; }
      if (sc && sc !== document.body) { sc.style.paddingBottom = (kr.height + 20) + 'px'; this._kpPad = sc; sc.scrollTop += r.bottom - (kr.top - 16); }
    }
    { const sc = t.closest('#shBody'); if (sc) { const a = sc.getBoundingClientRect(), b = t.getBoundingClientRect(); if (b.bottom > a.bottom - 6) sc.scrollTop += b.bottom - a.bottom + 14; else if (b.top < a.top + 6) sc.scrollTop -= a.top - b.top + 14; } }   // 창 안에서도 칸이 다 보이게
  }
  kpRestore() { $('keypad').classList.remove('left'); const sh = $('sheet'); ['left', 'width', 'maxWidth', 'top', 'bottom', 'transform', 'maxHeight'].forEach(k => { sh.style[k] = ''; }); if (this._kpPad) { this._kpPad.style.paddingBottom = ''; this._kpPad = null; } }
  fieldKey(k) {
    const t = this.kpTarget; if (!t || !t.isConnected) { this.hideKeypad(); return; }
    const fire = ty => t.dispatchEvent(new Event(ty, { bubbles: true }));
    if (k === '확인' || k === '닫기') { fire('change'); this.hideKeypad(); return; }
    if (k === '다음') {   // 같은 창 · 패널의 다음 숫자 칸
      fire('change'); const box = t.closest('#shBody, #side, .sheet, form') || document.body;
      const all = [...box.querySelectorAll('input')].filter(x => this.isNumField(x) && x.offsetParent !== null), i = all.indexOf(t);
      if (i >= 0 && i < all.length - 1) { const n = all[i + 1]; n.dataset.im = n.dataset.im || n.getAttribute('inputmode'); n.setAttribute('inputmode', 'none'); this.showFieldKeypad(n); } else this.hideKeypad();
      return;
    }
    if (k === '가') { const im = t.dataset.im || 'decimal'; this.hideKeypad(); t.dataset.sys = '1'; t.setAttribute('inputmode', 'text'); t.blur(); setTimeout(() => t.focus(), 40); t.addEventListener('blur', () => { delete t.dataset.sys; t.setAttribute('inputmode', im); }, { once: true }); return; }
    let v = t.value;
    if (k === '⌫') { v = this.kpFresh ? '' : v.slice(0, -1); }
    else if (k === 'C') v = '';
    else if (k === '±') { v = v.startsWith('-') ? v.slice(1) : v.startsWith('+') ? '-' + v.slice(1) : '-' + v; }   // 부호 바꾸기
    else if ((k === '-' || k === '+') && !this.kpFresh && v !== '' && !/[eE]$/.test(v)) { v = k + v.replace(/^[+-]/, ''); }   // 값 뒤에 눌러도 맨 앞 부호로
    else v = this.kpFresh ? k : v + k;
    this.kpFresh = false; t.value = v; fire('input'); this.kpShowVal();
  }
  showKeypad() { this.renderKeypad('cmd'); if (this.kpTarget) { this.kpTarget.classList.remove('kpOn'); this.kpTarget = null; } $('keypad').classList.remove('fld'); this.kpRestore(); const pr = this.tool ? (this.tool.prompt() || {}) : {}; $('kpLabel').textContent = pr.inp === 'num' ? '숫자' : pr.inp === 'pt' ? '좌표 (x,y · @dx,dy · @길이<각도) 또는 길이' : '값'; $('kpVal').textContent = $('pInput').value; $('keypad').classList.add('on'); }
  hideKeypad() { $('keypad').classList.remove('on', 'fld'); if (this.kpTarget) { this.kpTarget.classList.remove('kpOn'); const t = this.kpTarget; this.kpTarget = null; if (document.activeElement === t) t.blur(); } this.kpRestore(); }
  keypadKey(k) {
    if (this.kpTarget) { this.fieldKey(k); return; }
    const pi = $('pInput');
    if (k === '확인') { this.submit(); return; }
    if (k === '닫기') { this.hideKeypad(); return; }
    if (k === '⌫') pi.value = pi.value.slice(0, -1);
    else if (k === 'C') pi.value = '';
    else if (k === '가') { this.hideKeypad(); pi.setAttribute('inputmode', 'text'); this.settings.sysKb = true; pi.focus(); setTimeout(() => { this.settings.sysKb = false; pi.setAttribute('inputmode', 'none'); }, 30000); return; }
    else pi.value += k;
    $('kpVal').textContent = pi.value; this.suggest();
  }

  // ---------------------------------------------------------------- 실행취소
  undo() { if (!this.doc) return; if (this.tool) this.escape(true); const n = this.doc.undo(); this.toast(n != null ? `실행취소: ${n || '작업'}` : '되돌릴 작업이 없습니다'); this.sel.clear(); this.redraw(true); this.renderLayers(); }
  redo() { if (!this.doc) return; const n = this.doc.redo(); this.toast(n != null ? `다시실행: ${n || '작업'}` : '다시 할 작업이 없습니다'); this.redraw(true); }
  autoLayer(kind) { if (!this.settings.autoLayer) return this.doc.clayer; const n = HJ.AUTO_LAYER[kind]; if (!n) return this.doc.clayer; this.doc.ensureLayer(n); return n; }

  // ---------------------------------------------------------------- 문서 · 탭
  addDoc(doc, noFit) {
    doc.autoLayer = k => this.autoLayer(k);
    this.docs.push(doc); this.switchDoc(doc);
    if (!doc.view || noFit !== true) { this.resize(); this.fit(doc); }
    this.renderTabs(); this.scheduleSave();
  }
  switchDoc(doc) { if (this.tool) this.escape(true); this.doc = doc; HJ._doc = doc; this.sel.clear(); if (!doc.view) this.fit(doc); this.renderTabs(); this.renderLayers(); this.renderProps(); this.refreshPrompt(); this.updateTitle(); this.needBase = this.needOver = true; this.saveOpenList(); }
  renderTabs() {
    $('tabs').innerHTML = this.docs.map((d, i) => `<div class="tab ${d === this.doc ? 'cur' : ''} ${d.dirty ? 'dirty' : ''}" data-i="${i}"><span>${esc(d.name)}</span><b data-x="${i}" aria-label="닫기">×</b></div>`).join('');
    $('saveBtn').disabled = $('closeBtn').disabled = !this.doc;   // Ver 2.03
    $('tabs').onclick = e => {
      const x = e.target.closest('[data-x]'); if (x) { this.closeDoc(this.docs[+x.dataset.x]); return; }
      const t = e.target.closest('.tab'); if (t) { this.switchDoc(this.docs[+t.dataset.i]); return; }
      if (e.target.closest('#newTab')) this.newMenu();
    };
    this.updateLayerChip();
  }
  updateTitle() { if (!this.doc) return; const t = $('tabs').querySelector('.tab.cur'); if (t) t.classList.toggle('dirty', !!this.doc.dirty); this.updateLayerChip(); document.title = (this.doc.dirty ? '• ' : '') + this.doc.name + ' - HJ-CAD'; }
  updateLayerChip() { const ch = $('layerChip'); if (!this.doc) { ch.style.visibility = 'hidden'; return; } ch.style.visibility = ''; const L = this.doc.layer(this.doc.clayer); ch.querySelector('i').style.background = this.layerColor(L); ch.querySelector('span').textContent = L.name; }
  layerColor(L) { return L.tc != null ? HJ.rgbHex(L.tc) : (L.color === 7 ? (this.settings.dark ? '#fff' : '#000') : HJ.ACI[L.color] || '#fff'); }
  closeDoc(doc) {
    const go = () => { const i = this.docs.indexOf(doc); if (i < 0) return; this.docs.splice(i, 1); DB.put('docs', serialize(doc)).catch(() => {}); if (this.doc === doc) { this.doc = null; if (this.docs.length) this.switchDoc(this.docs[Math.max(0, i - 1)]); else { this.renderTabs(); this.refreshPrompt(); this.needBase = this.needOver = true; } } else this.renderTabs(); this.saveOpenList(); };
    if (doc.dirty) this.confirm('도면 닫기', `'${esc(doc.name)}' 의 바뀐 내용은 이 기기에 자동 저장되어 [최근 도면]에서 다시 열 수 있습니다. DXF 로 저장하지 않고 닫을까요?`, '닫기', go);
    else go();
  }
  newDoc(name) {
    const d = new HJ.Doc(name || this.nextName()); d.addStdLayers(); d.clayer = '외형선'; d.dirty = false;
    d.view = null; this.addDoc(d); d.view = { cx: 210, cy: 148.5, k: Math.min(this.W / 470, this.H / 340) }; this.needBase = true; return d;
  }
  nextName() { let n = 1; while (this.docs.some(d => d.name === '도면' + n)) n++; return '도면' + n; }
  async newFromTemplate(kind) {
    if (HJ.isArtifact) { this.toast('표준 양식은 홈 화면 앱(PWA)에서 쓸 수 있습니다 - 이 미리보기에는 양식 파일이 없습니다', 4000); return; }
    this.busy(true, '표준 양식 불러오는 중…');
    try {
      const r = await fetch('templates/' + (kind === 'A4' ? 'A4L' : 'A3L') + '.dxf'); const buf = await r.arrayBuffer();
      const d = HJ.DXF.parse(buf, this.nextName() + ' (' + kind + ')'); d.addStdLayers(); d.clayer = '외형선'; d.fileName = '';
      const ins = d.ents.find(e => e.t === 'INSERT' && e.att && e.att.length);
      if (ins) { const today = new Date(), ds = `${today.getFullYear()}.${String(today.getMonth() + 1).padStart(2, '0')}.${String(today.getDate()).padStart(2, '0')}`; for (const a of ins.att) { if (a.tag === 'DWN_DATE' && !a.s) a.s = ds; if (a.tag === 'DWN' && !a.s && this.settings.author) a.s = this.settings.author; } }
      d.dirty = false; d.undoStack = []; this.addDoc(d);
    } catch (e) { this.toast('양식을 불러오지 못했습니다: ' + e.message); }
    this.busy(false);
  }
  pickFiles(cb, accept) { const fi = $('fileIn'); fi.accept = accept || ''; this._fileCb = cb || null; fi.click(); }
  async openFiles(files) {
    for (const f of files) {
      const ext = (f.name.split('.').pop() || '').toLowerCase();
      if (ext === 'pdf') { HJ.PdfIn.start(this, f); continue; }
      if (ext !== 'dxf' && ext !== 'dwg') { this.toast(`${f.name}: DWG · DXF · PDF 만 열 수 있습니다`); continue; }
      this.busy(true, `${f.name} 여는 중…`);
      try {
        const buf = new Uint8Array(await f.arrayBuffer());
        let data = buf;
        if (ext === 'dwg') data = await HJ.dwgToDxf(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), m => this.busy(true, m));
        this.busy(true, '도면 해석 중…');
        await new Promise(r => setTimeout(r, 20));
        const d = HJ.DXF.parse(data, f.name.replace(/\.(dwg|dxf)$/i, ''));
        d.fileName = f.name; d.srcExt = ext;
        this.addDoc(d);
        const sk = Object.entries(d.skipped).filter(([k]) => k !== '배치(종이) 공간' && !k.startsWith('다중 지시선'));
        const nsk = sk.reduce((t, [, v]) => t + v, 0);
        this.toast(`${f.name} 열림 · 객체 ${d.ents.length}개` + (nsk ? ` · 표시 못 한 객체 ${nsk}개 (${sk.slice(0, 3).map(([k]) => k).join(', ')}${sk.length > 3 ? ' …' : ''})` : ''), 3800);
      } catch (e) { console.error(e); this.toast(`${f.name} 을(를) 열지 못했습니다: ${e.message}`, 5000); }
      this.busy(false);
    }
  }
  // 파일 내보내기 (공유 · 내려받기 · 이 화면의 저장 기능)
  async saveFile(name, data, mime) {
    const blob = data instanceof Blob ? data : new Blob([data], { type: mime || 'application/octet-stream' });
    if (HJ.isArtifact) {
      try { const dl = await window.claude.use('downloads'); if (dl) { await dl.save({ filename: name, data: blob }); this.toast(name + ' 저장'); return true; } } catch (e) { this.toast('저장이 취소되었거나 막혔습니다'); return false; }
      this.toast('이 화면에서는 파일 저장을 쓸 수 없습니다 - 홈 화면 앱으로 실행해 주세요'); return false;
    }
    const file = new File([blob], name, { type: mime || 'application/octet-stream' });
    const isIOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (isIOS && navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: name }); return true; } catch (e) { if (e.name === 'AbortError') return false; }
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000); return true;
  }
  saveDxf(as) {
    const d = this.doc; if (!d) return;
    const go = name => {
      this.busy(true, 'DXF 만드는 중…');
      setTimeout(async () => {
        try { const txt = HJ.DXF.write(d); this.busy(false); const ok = await this.saveFile(name, txt, 'application/dxf'); if (ok) { d.dirty = false; d.name = name.replace(/\.dxf$/i, ''); d.fileName = name; this.renderTabs(); this.updateTitle(); this.scheduleSave(); } }
        catch (e) { console.error(e); this.busy(false); this.toast('저장 실패: ' + e.message); }
      }, 30);
    };
    const def = (d.name || '도면').replace(/[\\/:*?"<>|&#'()]/g, '_') + '.dxf';
    if (as || !d.fileName || d.srcExt === 'dwg') this.ask('DXF 로 저장 (DWG 원본도 DXF 로 저장됩니다)', def, v => { v = (v || def).trim(); if (!/\.dxf$/i.test(v)) v += '.dxf'; go(v); });
    else go(d.fileName.replace(/\.dwg$/i, '.dxf'));
  }

  // ---------------------------------------------------------------- 자동 저장 · 되살리기
  scheduleSave() { clearTimeout(this.saveTimer); this.saveTimer = setTimeout(() => this.autosaveNow(), 1500); }
  autosaveNow() { clearTimeout(this.saveTimer); for (const d of this.docs) { if (d._savedRev === d.rev) continue; d._savedRev = d.rev; DB.put('docs', serialize(d)).catch(() => {}); } this.saveOpenList(); }
  saveOpenList() { DB.put('meta', { open: this.docs.map(d => d.uid), cur: this.doc ? this.doc.uid : null }, 'tabs').catch(() => {}); }
  async restore() {
    try {
      const meta = await DB.get('meta', 'tabs'); if (!meta || !meta.open || !meta.open.length) { this.refreshPrompt(); return; }
      for (const uid of meta.open) { const o = await DB.get('docs', uid); if (o) { const d = deserialize(o); d._savedRev = d.rev; d.autoLayer = k => this.autoLayer(k); this.docs.push(d); } }
      const cur = this.docs.find(d => d.uid === meta.cur) || this.docs[0];
      if (cur) { this.switchDoc(cur); this.resize(); if (!cur.view) this.fit(cur); }
      this.renderTabs();
    } catch (e) { console.warn('restore', e); }
    this.refreshPrompt();
  }
  async recentMenu() {
    let list = []; try { list = await DB.all('docs'); } catch (e) { /* 없음 */ }
    list.sort((a, b) => (b.saved || 0) - (a.saved || 0));
    const rows = list.map(o => `<div class="mi"><button class="grow" style="text-align:left" data-open="${esc(o.uid)}">${esc(o.name)}<small>${new Date(o.saved || 0).toLocaleString('ko-KR')} · 객체 ${(o.ents || []).length}개${this.docs.some(d => d.uid === o.uid) ? ' · 열려 있음' : ''}</small></button><button class="ib" data-del="${esc(o.uid)}" aria-label="지우기">${icon('trash')}</button></div>`).join('') || '<p class="note">이 기기에 저장된 도면이 없습니다. 그린 도면은 자동으로 여기에 저장됩니다.</p>';
    this.sheet('최근 도면 (이 기기에 자동 저장)', rows);
    $('shBody').onclick = async e => {
      const o = e.target.closest('[data-open]'), dl = e.target.closest('[data-del]');
      if (o) { const uid = o.dataset.open; const ex = this.docs.find(d => d.uid === uid); this.closeSheet(); if (ex) { this.switchDoc(ex); return; } const ob = await DB.get('docs', uid); if (ob) { const d = deserialize(ob); this.addDoc(d, true); if (!d.view) this.fit(d); } }
      if (dl) { const uid = dl.dataset.del; if (this.docs.some(d => d.uid === uid)) { this.toast('열려 있는 도면은 먼저 닫아 주세요'); return; } await DB.del('docs', uid); this.recentMenu(); }
    };
  }

  // ---------------------------------------------------------------- 창 (시트)
  sheet(title, body, foot, opt) {
    $('shTitle').textContent = title; $('shBody').innerHTML = body; $('shBody').onclick = null; $('shFoot').innerHTML = '';
    this._sheetCancel = opt && opt.modal ? false : true;
    for (const [label, cls, fn] of (foot || [])) { const b = document.createElement('button'); b.className = 'btn ' + (cls || ''); b.textContent = label; b.onclick = () => { const r = fn && fn(); if (r !== false) this.closeSheet(); }; $('shFoot').appendChild(b); }
    $('sheet').classList.add('on'); $('mask').classList.add('on'); this.hideKeypad(); this._sheetT = Date.now();
  }
  closeSheet() { if (this.kpTarget && $('sheet').contains(this.kpTarget)) this.hideKeypad(); $('sheet').classList.remove('on'); $('mask').classList.remove('on'); $('shBody').innerHTML = ''; if (this._onClose) { const f = this._onClose; this._onClose = null; f(); } }
  ask(title, val, cb) {
    this.sheet(title, `<div class="fld"><input id="askIn" value="${esc(val)}" autocomplete="off"></div>`, [['취소', ''], ['확인', 'pri', () => cb($('askIn').value)]]);
    const i = $('askIn'); setTimeout(() => { i.focus(); i.select(); }, 60); i.onkeydown = e => { if (e.key === 'Enter') { const v = i.value; this.closeSheet(); cb(v); } };
  }
  askText(title, val, multi, cb) {
    this.sheet(title, `<div class="fld">${multi ? `<textarea id="askIn" rows="5">${esc(val)}</textarea>` : `<input id="askIn" value="${esc(val)}">`}</div><div class="btnrow">${['Ø', '°', '±', '×', '√', '⌀'].map(c => `<button class="btn" data-ins="${c}">${c}</button>`).join('')}</div><p class="note">%%c = Ø, %%d = °, %%p = ± 로도 쓸 수 있습니다.</p>`, [['취소', ''], ['확인', 'pri', () => cb($('askIn').value)]]);
    const i = $('askIn'); setTimeout(() => i.focus(), 60);
    $('shBody').onclick = e => { const b = e.target.closest('[data-ins]'); if (!b) return; const s = i.selectionStart ?? i.value.length; i.value = i.value.slice(0, s) + b.dataset.ins + i.value.slice(i.selectionEnd ?? s); i.focus(); };
    if (!multi) i.onkeydown = e => { if (e.key === 'Enter') { const v = i.value; this.closeSheet(); cb(v); } };
  }
  form(title, fields, cb) {
    this.sheet(title, fields.map(([k, l, v]) => `<div class="fld"><label for="f_${k}">${esc(l)}</label><input id="f_${k}" inputmode="decimal" value="${esc(v)}"></div>`).join(''), [['취소', ''], ['확인', 'pri', () => { const o = {}; for (const [k] of fields) o[k] = parseFloat($('f_' + k).value); cb(o); }]]);
  }
  info(title, text) { this.sheet(title, `<pre style="font:16px ui-monospace,Menlo,monospace;white-space:pre-wrap;margin:0">${esc(text)}</pre>`, [['복사', '', () => { try { navigator.clipboard.writeText(text); this.toast('복사했습니다'); } catch (e) { /* 무시 */ } return false; }], ['닫기', 'pri']]); }
  confirm(title, html, okLabel, fn) { this.sheet(title, `<p>${html}</p>`, [['취소', ''], [okLabel || '확인', 'pri warn', fn]]); }
  toast(msg, ms) { const t = $('toast'); t.textContent = msg; t.style.display = 'block'; clearTimeout(this._tt); this._tt = setTimeout(() => { t.style.display = 'none'; }, ms || 2200); }
  busy(on, msg) { $('busy').classList.toggle('on', !!on); if (msg) $('busyMsg').textContent = msg; }

  // ---------------------------------------------------------------- 메뉴
  fileMenu() {
    const items = [
      ['new', 'file', '새 도면', '기본 레이어 13개가 들어간 빈 도면'], ['A3', 'sheet', '표준 양식 A3 가로', '도곽 · 표제란 · 개정란'], ['A4', 'sheet', '표준 양식 A4 가로', '도곽 · 표제란 · 개정란'],
      ['open', 'open', '열기 (DWG · DXF)', 'R12 ~ 최신 형식 · 여러 개 한 번에'], ['pdf', 'pdf', 'PDF 도면화', 'CAD 에서 만든 PDF 의 선 · 글자를 레이어별 도면으로'], ['recent', 'recent', '최근 도면', '이 기기에 자동 저장된 도면'],
      ['save', 'save', 'DXF 로 저장', 'R2018 형식 · CAD 프로그램에서 바로 열림'], ['saveas', 'save', '다른 이름으로 저장', ''], ['print', 'print', '인쇄 · PDF', '도면 양식 크기 그대로 (1:1)'], ['png', 'img', '그림(PNG)으로 저장', '지금 화면'],
      ['close', 'close', '도면 닫기', ''], ['set', 'gear', '설정', '배경 · 스냅 · 문자 높이 · 치수 축척'], ['about', 'info', '도움말 · 프로그램 정보', '조작 방법 · 명령어 · 라이선스'],
    ];
    this.sheet(`HJ-CAD Mobile  Ver ${HJ.VERSION} (${HJ.UPDATED})`, `<div class="mgrid">${items.map(([k, ic, n, s]) => `<button class="mi" data-m="${k}" ${(!this.doc && ['save', 'saveas', 'print', 'png', 'close'].includes(k)) ? 'disabled style="opacity:.4"' : ''}>${icon(ic)}<span class="grow">${n}<small>${s}</small></span></button>`).join('')}</div>`);
    $('shBody').onclick = e => {
      const b = e.target.closest('[data-m]'); if (!b || b.disabled) return; const k = b.dataset.m; this.closeSheet();
      ({ new: () => this.newDoc(), A3: () => this.newFromTemplate('A3'), A4: () => this.newFromTemplate('A4'), open: () => this.pickFiles(null, '.dwg,.dxf,.pdf'), pdf: () => this.pickFiles(f => f[0] && HJ.PdfIn.start(this, f[0]), '.pdf,application/pdf'), recent: () => this.recentMenu(), save: () => this.saveDxf(), saveas: () => this.saveDxf(true), print: () => this.print(), png: () => this.savePng(), close: () => this.closeDoc(this.doc), set: () => this.settingsSheet(), about: () => this.about() })[k]();
    };
  }
  newMenu() { this.sheet('새 도면', `<button class="mi" data-n="new">${icon('file')}<span class="grow">빈 도면<small>기본 레이어 13개</small></span></button><button class="mi" data-n="A3">${icon('sheet')}<span class="grow">표준 양식 A3 가로</span></button><button class="mi" data-n="A4">${icon('sheet')}<span class="grow">표준 양식 A4 가로</span></button><button class="mi" data-n="open">${icon('open')}<span class="grow">파일 열기</span></button>`); $('shBody').onclick = e => { const b = e.target.closest('[data-n]'); if (!b) return; this.closeSheet(); const k = b.dataset.n; if (k === 'new') this.newDoc(); else if (k === 'open') this.pickFiles(null, '.dwg,.dxf,.pdf'); else this.newFromTemplate(k); }; }
  sheetMenu() {
    if (!this.doc) { this.newMenu(); return; }
    this.sheet('표준 도면 양식', `<button class="mi" data-n="A3">${icon('sheet')}<span class="grow">A3 가로 - 새 도면</span></button><button class="mi" data-n="A4">${icon('sheet')}<span class="grow">A4 가로 - 새 도면</span></button><button class="mi" data-n="ins3">${icon('sheet')}<span class="grow">지금 도면에 A3 양식 넣기<small>도면 크기에 맞춰 배율을 정함</small></span></button><button class="mi" data-n="ins4">${icon('sheet')}<span class="grow">지금 도면에 A4 양식 넣기</span></button>`);
    $('shBody').onclick = async e => {
      const b = e.target.closest('[data-n]'); if (!b) return; this.closeSheet(); const k = b.dataset.n;
      if (k === 'A3' || k === 'A4') { this.newFromTemplate(k); return; }
      const kind = k === 'ins3' ? 'A3' : 'A4';
      try {
        const buf = await (await fetch('templates/' + (kind === 'A4' ? 'A4L' : 'A3L') + '.dxf')).arrayBuffer(); const t = HJ.DXF.parse(buf, 't');
        const doc = this.doc; const ins = t.ents.find(x => x.t === 'INSERT'); if (!ins) return;
        for (const [n, b2] of t.blocks) if (!doc.blocks.has(n)) doc.blocks.set(n, b2);
        for (const L of t.layers.values()) if (!doc.layers.has(L.name.toUpperCase())) doc.layers.set(L.name.toUpperCase(), L);
        let bb = [Infinity, Infinity, -Infinity, -Infinity]; for (const x of doc.ents) { const b3 = HJ.entBBox(doc, x); if (HJ.bboxValid(b3)) bb = HJ.bboxUnion(bb, b3); }
        const W = kind === 'A4' ? 297 : 420, H = kind === 'A4' ? 210 : 297;
        let s = 1; if (HJ.bboxValid(bb)) { const need = Math.max((bb[2] - bb[0]) / (W * 0.62), (bb[3] - bb[1]) / (H * 0.7)); const nice = [0.1, 0.2, 0.25, 0.5, 1, 2, 2.5, 4, 5, 10, 20, 25, 50, 100]; s = nice.find(v => v >= need) || need; }
        const c = HJ.bboxValid(bb) ? P((bb[0] + bb[2]) / 2 - W * s * 0.12, (bb[1] + bb[3]) / 2 + H * s * 0.08) : P(W / 2, H / 2);
        const e2 = HJ.clone(ins); e2.id = 0; e2.sx = e2.sy = s; e2.p = P(c.x - W * s / 2, c.y - H * s / 2); e2.att.forEach(a => HJ.xformEnt(a, M.mul(M.T(e2.p.x, e2.p.y), M.S(s, s)), null));
        const sc = e2.att.find(a => a.tag === 'SCALE'); if (sc) sc.s = s >= 1 ? `1:${HJ.fmt(s)}` : `${HJ.fmt(1 / s)}:1`;
        doc.begin('양식 넣기'); doc.add(e2); doc.commit(); this.fit(); this.redraw(true); this.toast(`${kind} 양식을 배율 ${HJ.fmt(s)} 로 넣었습니다`);
      } catch (er) { this.toast('양식 넣기 실패: ' + er.message); }
    };
  }
  attEditTool() {
    const ins = this.doc && (this.doc.ents.find(e => this.sel.has(e.id) && e.t === 'INSERT' && e.att && e.att.length) || this.doc.ents.find(e => e.t === 'INSERT' && e.att && e.att.length));
    if (!ins) { this.toast('표제란(속성이 있는 블록)이 없습니다'); return; }
    this.editAttribs(ins);
  }
  snapSettings() {
    const s = this.settings;
    this.sheet('객체 스냅', `<div class="mgrid">${SNAPS.map(([k, n]) => `<label class="mi"><input type="checkbox" data-s="${k}" ${s.snaps.includes(k) ? 'checked' : ''}> ${n}</label>`).join('')}</div><div class="fld"><label><input type="checkbox" id="gsnap" ${s.gridSnap ? 'checked' : ''}> 그리드 점에 맞춤 (그리드가 켜져 있을 때)</label></div><div class="fld"><label for="gstep">그리드 간격</label><input id="gstep" inputmode="decimal" value="${s.gridStep}"></div>`, [['확인', 'pri', () => { s.snaps = [...$('shBody').querySelectorAll('[data-s]')].filter(x => x.checked).map(x => x.dataset.s); s.gridSnap = $('gsnap').checked; s.gridStep = parseFloat($('gstep').value) || 10; this.saveSettings(); this.redraw(true); }]]);
  }
  settingsSheet() {
    const s = this.settings, d = this.doc;
    this.sheet('설정', `
      <div class="sec">화면</div>
      <label class="mi"><input type="checkbox" id="s_dark" ${s.dark ? 'checked' : ''}> 검은 배경 (끄면 흰 배경)</label>
      <label class="mi"><input type="checkbox" id="s_lw" ${s.lw ? 'checked' : ''}> 선 굵기 표시</label>
      <label class="mi"><input type="checkbox" id="s_loupe" ${s.loupe ? 'checked' : ''}> 손가락으로 찍을 때 확대경 보이기</label>
      <label class="mi"><input type="checkbox" id="s_land" ${s.land !== false ? 'checked' : ''}> 가로 화면 배치 (도구를 옆으로 모아 도면을 넓게 · 끄면 예전처럼 아래쪽)</label>
      <label class="mi"><input type="checkbox" id="s_fold" ${s.fold ? 'checked' : ''}> 도구 막대 접기 (그림 화면의 [도구] 단추로 폄)</label>
      <label class="mi"><input type="checkbox" id="s_numpad" ${s.numPad !== false ? 'checked' : ''}> 숫자 칸에 앱 숫자 자판 (− + 부호 바꾸기 · 다음 칸, 끄면 기기 자판)</label>
      <label class="mi"><input type="checkbox" id="s_drag" ${s.dragDraw !== false ? 'checked' : ''}> 끌어서 그리기 (누른 곳 = 첫 점, 손을 뗀 곳 = 다음 점 · 끄면 점마다 누름)</label>
      <label class="mi"><input type="checkbox" id="s_gatt" ${s.gripAttach !== false ? 'checked' : ''}> 변 그립을 끌면 이어진 선도 함께 (사각형 변 밀기)</label>
      <div class="sec">그리기</div>
      <label class="mi"><input type="checkbox" id="s_auto" ${s.autoLayer ? 'checked' : ''}> 객체별 자동 레이어 (치수 → 치수, 문자 → 문자, 해치 → 해칭, 중심 표시 → 중심선)</label>
      <div class="row2"><div class="fld"><label for="s_th">문자 높이</label><input id="s_th" inputmode="decimal" value="${s.textH}"></div><div class="fld"><label for="s_au">표제란 작성자 (새 양식에 넣음)</label><input id="s_au" value="${esc(s.author)}"></div></div>
      ${d ? `<div class="sec">지금 도면 (${esc(d.name)})</div><div class="row2"><div class="fld"><label for="s_ds">치수 전체 축척 (DIMSCALE)</label><input id="s_ds" inputmode="decimal" value="${d.header.dimscale || 1}"></div><div class="fld"><label for="s_lt">선종류 축척 (LTSCALE)</label><input id="s_lt" inputmode="decimal" value="${d.header.ltscale || 1}"></div></div>` : ''}
      <button class="btn" id="s_snap">${icon('grid')} 객체 스냅 종류…</button>`, [['닫기', ''], ['저장', 'pri', () => {
      s.dark = $('s_dark').checked; s.lw = $('s_lw').checked; s.loupe = $('s_loupe').checked; s.land = $('s_land').checked; s.fold = $('s_fold').checked; s.dragDraw = $('s_drag').checked; s.numPad = $('s_numpad').checked; s.gripAttach = $('s_gatt').checked; this.applyLayout(); s.autoLayer = $('s_auto').checked; s.textH = parseFloat($('s_th').value) || 2.5; s.author = $('s_au').value.trim();
      if (d) { const ds = parseFloat($('s_ds').value), lt = parseFloat($('s_lt').value); if (ds > 0 && ds !== d.header.dimscale) { d.header.dimscale = ds; d.begin('치수 축척'); for (const e of d.ents) if (e.t === 'DIMENSION' && e.gen) { d.modify(e); HJ.Dim.regen(d, e); } d.commit(); } if (lt > 0) d.header.ltscale = lt; d.changed(); }
      this.saveSettings(); this.redraw(true);
    }]]);
    $('s_snap').onclick = () => { this.closeSheet(); this.snapSettings(); };
  }
  saveSettings() { try { localStorage.setItem('hjcad.set', JSON.stringify(this.settings)); } catch (e) { /* 저장 못 함 */ } }
  about() {
    const cmds = HJ.COMMANDS.map(c => [c[2], [c[0]].concat(c[4])]).concat(Object.values(HJ.ACT || {}).map(a => [a.n, [a.id].concat(a.al)])).sort((a, b) => a[1][0] < b[1][0] ? -1 : 1).map(([n, ids]) => `<tr><td>${esc(n)}</td><td>${esc(ids.join(', '))}</td></tr>`).join('');
    this.sheet('도움말 · 프로그램 정보', `
      <p><b>HJ-CAD Mobile Ver ${HJ.VERSION}</b> (${HJ.UPDATED}) · 작성자 Lee Ho Jeong<br><span class="note">데스크톱판 HJ-CAD Ver 3.03 기준 iPhone · iPad 판. 업무용으로 직접 개발한 프로그램이며 상용(유료) 소프트웨어를 포함하지 않습니다.</span></p>
      <div class="sec">조작</div>
      <p class="note">· 자르기 · 연장 (Ver 3.02): 바로 끌면 상자 안에 걸친 부분을 모두 자릅니다 (끄는 동안 빨갛게 표시). [울타리]를 고르면 그은 선에 걸친 부분. 빈 곳을 두 번 눌러도 상자. 스플라인 · 타원도 잘립니다.</p>
      <p class="note">· 끌어서 그리기 (Ver 3.01): 선 · 사각형 · 원 · 치수는 누른 곳이 첫 점, 끌고 손을 뗀 곳이 다음 점입니다. 누르고 잠깐 멈췄다 끌면 확대경으로 겨누기. 치수 (자동)은 변을 누르거나 잡고 당기면 그 길이이고, 치수선은 외형선에서 띄워 놓입니다.</p>
      <p class="note">· 한 손가락: 누르고 끌면 확대경으로 정확한 점을 맞추고, 떼면 찍힙니다. 아무 명령도 없을 때 끌면 창 선택 (왼쪽→오른쪽 = 완전히 들어간 것, 오른쪽→왼쪽 = 걸친 것)<br>· 두 손가락: 화면 이동 · 확대 · 축소<br>· <b>두 손가락으로 톡</b> = 마우스 오른쪽 클릭: 명령 중이면 Enter(완료), 명령이 없으면 메뉴 (반복 · 고른 것 편집 · 치수 Ø 붙이기 · 전체 보기 · 실행취소 · 옵션). 아무것도 안 골랐으면 손가락 사이의 객체를 골라 메뉴를 엽니다 (iPad 마우스 · 트랙패드의 오른쪽 클릭도 같음)<br>· 두 번 누르기: 치수 → 치수 편집(공차 · 값 · 형상), 문자 → 고치기, 표제란 → 칸 고치기<br>· 도구 막대의 ▾ 표시 단추를 길게 누르기: 작성 방법 목록 (원 6가지 · 호 11가지 · 타원 · 스플라인 · 점 · 문자 · 해치 · 사각형 · 반지름 · 연속 치수)<br>· 길게 누르기: 그 객체의 속성<br>· 선택한 객체의 파란 손잡이를 끌면 끝점 · 꼭짓점 · 치수 위치를 바로 옮김<br>· 길이 · 좌표: 명령 줄 입력 칸 (x,y · @dx,dy · @길이&lt;각도 · 그냥 숫자 = 커서 방향 길이)<br>· 가로 화면: 도구 막대가 오른쪽 세로 열로 (휴대폰은 위쪽 단추가 왼쪽 세로 줄, 명령 줄은 그림 화면 위). 도구 막대의 접기 단추(⌄ · ›)로 접으면 그림 화면이 더 넓어지고, 그림 화면의 [도구] 단추로 다시 폄. 설정에서 '가로 화면 배치'를 끄면 예전 배치<br>· 스냅 단추를 길게 누르면 스냅 종류를 고릅니다<br>· iPad 키보드: 명령어를 바로 치고 Enter (L, C, TR …), Esc 취소, ⌘Z 실행취소, ⌘S 저장</p>
      <div class="sec">2차판 (Ver 2.00) 새 기능</div>
      <p class="note">· <b>[3D] 투상도 → 3D</b> (A3D): 도면 전체 또는 고른 범위의 투상도를 읽어 회전체 · 3면도 복원(제3각법 · 제1각법) · 돌출을 스스로 골라 3D 로 → STEP · STL 저장. 숨은선으로 구멍 깊이(관통 · 막힘 · 카운터보어)를 읽음<br>· <b>[기계]</b> 구멍 마법사(탭 · 관통 · 카운터보어 · 접시 · 드릴, 지시선) · 볼트 · 너트 · 와셔(육각 · 소켓 · 접시 · 둥근머리 · 작은 나사, 체결 길이 추천) · 멈춤링(C형 축용 · 구멍용 · E형) · 평행키 · 평행 핀 · 와셔 · 키홈 · 깊은 홈 볼 베어링 · 평기어(인벌류트) - 데스크톱판과 같은 규격 표<br>· <b>[구속]</b> 수평 · 수직 · 평행 · 직교 · 일치 · 동심 · 같음 · 고정 · 접선 · 동일선상 · 대칭, 치수 구속(이름 · 식 d2 = d1*2), 자동 구속, 매개변수 관리자 - 보라색 표시를 누르면 값 고치기 · 지우기. DXF 에 데스크톱판과 같은 형식으로 저장<br>· <b>[LISP]</b> LISP 창 · 파일 불러오기(.lsp) - (defun c:이름 ...) 은 명령으로 쓰고 이 기기에 저장됨. getpoint · ssget · entget · entmod · command(LINE · PLINE · CIRCLE · ARC · TEXT · MOVE · COPY …) 등</p>
      <div class="sec">명령어</div>
      <div class="scroll"><table style="width:100%;font-size:13px;border-collapse:collapse"><tbody>${cmds}</tbody></table></div>
      <div class="sec">저장 형식 · 한계</div>
      <p class="note">· 저장은 DXF (R2018) 입니다. DWG 원본도 DXF 로 저장되며, CAD 프로그램에서 열어 DWG 로 다시 저장할 수 있습니다.<br>· 치수 공차 설정은 데스크톱판과 같은 형식(HJCAD · HJDIM)으로 저장되어 PC 판에서 그대로 이어집니다.<br>· 다중 지시선 · 영역 · 3D 솔리드 · 지우개(WIPEOUT) · 여러 줄(MLINE) · 배치(종이) 공간 객체는 표시하지 않고, 저장할 때도 빠집니다.</p>
      <div class="sec">구성 요소 · 라이선스</div>
      <p class="note">· LibreDWG 0.13 기반 libredwg-web 0.9.17 (GPL-3.0-or-later) - DWG 읽기<br>· pdf.js 3.11.174 (Apache-2.0) - PDF 읽기<br>· 다른 회사 CAD 의 글꼴(.shx) · 플롯 스타일 · 해치/선종류 파일 · 라이브러리를 넣지 않습니다. 메뉴 · 설명에는 다른 회사 제품 이름을 쓰지 않습니다.</p>`);
  }

  // ---------------------------------------------------------------- 패널: 레이어 · 속성
  openSide(p) {
    if (!this.doc) { this.toast('먼저 도면을 열거나 새 도면을 만드세요'); return; }
    $('side').classList.add('open');
    for (const b of $('sideTabs').querySelectorAll('[data-p]')) b.classList.toggle('on', b.dataset.p === p);
    $('layerPane').classList.toggle('on', p === 'layer'); $('propPane').classList.toggle('on', p === 'prop');
    if (p === 'layer') this.renderLayers(); else this.renderProps();
  }
  closeSide() { $('side').classList.remove('open'); }
  renderLayers() {
    const doc = this.doc; if (!doc) return; this.updateLayerChip();
    const pane = $('layerPane'); if (!$('side').classList.contains('open') || !pane.classList.contains('on')) return;
    const used = new Map(); for (const e of doc.ents) used.set(e.layer.toUpperCase(), (used.get(e.layer.toUpperCase()) || 0) + 1);
    const Ls = [...doc.layers.values()];
    pane.innerHTML = Ls.map(L => {
      const cur = L.name.toUpperCase() === doc.clayer.toUpperCase();
      return `<div class="lrow ${cur ? 'cur' : ''}" data-l="${esc(L.name)}"><button class="rad" data-a="cur" aria-label="현재 레이어로"></button><button class="sw" data-a="color" style="background:${this.layerColor(L)}" aria-label="색"></button><button class="nm ${L.on ? '' : 'off'}" data-a="cur"><span>${esc(L.name)}</span><small data-a="lt">${esc(String(L.lt).toUpperCase() === 'CONTINUOUS' ? '실선' : L.lt)} · ${L.lw >= 0 ? (L.lw / 100).toFixed(2) + ' mm' : '기본 굵기'} · 객체 ${used.get(L.name.toUpperCase()) || 0}</small></button><button class="ib" data-a="on" aria-label="켜기/끄기">${icon(L.on ? 'eye' : 'eyeoff')}</button><button class="ib" data-a="lock" aria-label="잠금">${icon(L.locked ? 'lock' : 'unlock')}</button></div>`;
    }).join('') + `<div class="btnrow"><button class="btn" id="lyNew">${icon('plus')} 새 레이어</button><button class="btn" id="lyStd">기본 레이어 넣기</button><button class="btn" id="lySel" ${this.sel.size ? '' : 'disabled'}>고른 객체 → 현재 레이어</button></div><p class="note">레이어 이름을 누르면 현재 레이어가 됩니다. 길게 누르면 이름 · 선종류 · 굵기를 고칩니다.</p>`;
    pane.onclick = e => {
      const b = e.target.closest('[data-a]'); const row = e.target.closest('[data-l]');
      if (b && row) {
        const L = doc.layer(row.dataset.l), a = b.dataset.a;
        if (a === 'cur') { if (!L.on) L.on = true; doc.clayer = L.name; }
        if (a === 'on') { if (L.name.toUpperCase() === doc.clayer.toUpperCase() && L.on) { this.toast('현재 레이어는 끌 수 없습니다'); return; } L.on = !L.on; }
        if (a === 'lock') L.locked = !L.locked;
        if (a === 'color') { this.pickColor(L.color, c => { L.color = c; L.tc = null; doc.changed(); this.redraw(true); this.renderLayers(); }); return; }
        if (a === 'lt') { this.editLayer(L); return; }
        doc.changed(); this.redraw(true); this.renderLayers(); return;
      }
      if (e.target.closest('#lyNew')) this.ask('새 레이어 이름', '', v => { v = (v || '').trim(); if (!v) return; doc.ensureLayer(v); doc.clayer = v; doc.changed(); this.renderLayers(); });
      if (e.target.closest('#lyStd')) { doc.addStdLayers(); doc.changed(); this.renderLayers(); }
      if (e.target.closest('#lySel')) { doc.begin('레이어 바꾸기'); for (const id of this.sel) { const x = doc.byId(id); if (x) { doc.modify(x); x.layer = doc.clayer; } } doc.commit(); this.redraw(true); this.renderLayers(); }
    };
    let lpT = null; pane.onpointerdown = e => { const row = e.target.closest('[data-l]'); if (!row) return; lpT = setTimeout(() => { lpT = 'x'; this.editLayer(doc.layer(row.dataset.l)); }, 600); };
    pane.onpointerup = pane.onpointercancel = () => { if (lpT !== 'x') clearTimeout(lpT); lpT = null; };
  }
  editLayer(L) {
    const doc = this.doc, lts = ['Continuous'].concat([...new Set([...doc.ltypes.values()].map(t => t.name).concat(Object.values(HJ.STD_LTYPES).map(t => t.name)))].filter(n => n !== 'Continuous'));
    const lws = [-3, 0, 5, 9, 13, 15, 18, 20, 25, 30, 35, 40, 50, 53, 60, 70, 80, 90, 100, 106, 120, 140, 158, 200, 211];
    this.sheet('레이어: ' + L.name, `<div class="fld"><label>이름</label><input id="le_n" value="${esc(L.name)}" ${['0', 'DEFPOINTS'].includes(L.name.toUpperCase()) ? 'disabled' : ''}></div><div class="row2"><div class="fld"><label>선종류</label><select id="le_lt">${lts.map(n => `<option ${n.toUpperCase() === String(L.lt).toUpperCase() ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></div><div class="fld"><label>선 굵기 (mm)</label><select id="le_lw">${lws.map(v => `<option value="${v}" ${v === L.lw ? 'selected' : ''}>${v < 0 ? '기본' : (v / 100).toFixed(2)}</option>`).join('')}</select></div></div><label class="mi"><input type="checkbox" id="le_pl" ${L.plot ? 'checked' : ''}> 인쇄함</label><p class="note">${esc(L.desc || '')}</p>`, [['취소', ''], ['확인', 'pri', () => {
      const nn = $('le_n').value.trim(); if (nn && nn !== L.name && !doc.layers.has(nn.toUpperCase())) { doc.begin('레이어 이름'); for (const e of doc.ents) if (e.layer.toUpperCase() === L.name.toUpperCase()) { doc.modify(e); e.layer = nn; } doc.commit(); doc.layers.delete(L.name.toUpperCase()); if (doc.clayer.toUpperCase() === L.name.toUpperCase()) doc.clayer = nn; L.name = nn; doc.layers.set(nn.toUpperCase(), L); }
      L.lt = $('le_lt').value; L.lw = parseInt($('le_lw').value, 10); L.plot = $('le_pl').checked; if (!doc.ltypes.has(L.lt.toUpperCase()) && HJ.STD_LTYPES[L.lt.toUpperCase()]) { const t = HJ.STD_LTYPES[L.lt.toUpperCase()]; doc.ltypes.set(L.lt.toUpperCase(), { name: t.name, desc: t.desc, pat: t.pat.slice() }); }
      doc.changed(); this.redraw(true); this.renderLayers();
    }]]);
  }
  pickColor(cur, cb, allowBy) {
    const std = [1, 2, 3, 4, 5, 6, 7, 8, 9];
    let html = allowBy ? `<div class="btnrow"><button class="btn" data-c="256">레이어 색 (ByLayer)</button><button class="btn" data-c="0">블록 색 (ByBlock)</button></div>` : '';
    html += `<div class="aci" style="grid-template-columns:repeat(9,minmax(0,1fr));margin-bottom:12px">${std.map(c => `<button data-c="${c}" style="background:${c === 7 ? '#fff' : HJ.ACI[c]}${c === cur ? ';outline:3px solid #f5a623' : ''}" aria-label="색 ${c}"></button>`).join('')}</div>`;
    html += `<div class="aci">${Array.from({ length: 240 }, (_, i) => i + 10).map(c => `<button data-c="${c}" style="background:${HJ.ACI[c]}${c === cur ? ';outline:3px solid #f5a623' : ''}" aria-label="색 ${c}"></button>`).join('')}${[250, 251, 252, 253, 254, 255].map(c => `<button data-c="${c}" style="background:${HJ.ACI[c]}"></button>`).join('')}</div><p class="note" id="pcN">지금: ${cur === 256 ? 'ByLayer' : cur === 0 ? 'ByBlock' : '색 ' + cur}</p>`;
    this.sheet('색 고르기 (도면 색 번호)', html);
    $('shBody').onclick = e => { const b = e.target.closest('[data-c]'); if (b) { this.closeSheet(); cb(parseInt(b.dataset.c, 10)); } };
  }
  renderProps() {
    const pane = $('propPane'), doc = this.doc; if (!doc || !$('side').classList.contains('open') || !pane.classList.contains('on')) return;
    const ents = [...this.sel].map(id => doc.byId(id)).filter(Boolean);
    const layerOpts = cur => [...doc.layers.values()].map(L => `<option ${L.name === cur ? 'selected' : ''}>${esc(L.name)}</option>`).join('');
    if (!ents.length) {
      pane.innerHTML = `<div class="sec">도면</div><div class="prop"><label>이름</label><input id="pp_name" value="${esc(doc.name)}"><label>현재 레이어</label><select id="pp_cl">${layerOpts(doc.clayer)}</select><label>객체 수</label><span>${doc.ents.length}</span><label>치수 축척</label><input id="pp_ds" inputmode="decimal" value="${doc.header.dimscale || 1}"><label>선종류 축척</label><input id="pp_lt" inputmode="decimal" value="${doc.header.ltscale || 1}"><label>문자 높이</label><input id="pp_th" inputmode="decimal" value="${this.settings.textH}"></div><p class="note">객체를 고르면 그 객체의 속성이 나옵니다.</p>`;
      pane.onchange = e => {
        const id = e.target.id;
        if (id === 'pp_name') { doc.name = e.target.value.trim() || doc.name; this.renderTabs(); }
        if (id === 'pp_cl') { doc.clayer = e.target.value; this.updateLayerChip(); }
        if (id === 'pp_ds') { const v = parseFloat(e.target.value); if (v > 0) { doc.header.dimscale = v; doc.begin('치수 축척'); for (const x of doc.ents) if (x.t === 'DIMENSION' && x.gen) { doc.modify(x); HJ.Dim.regen(doc, x); } doc.commit(); } }
        if (id === 'pp_lt') { const v = parseFloat(e.target.value); if (v > 0) doc.header.ltscale = v; }
        if (id === 'pp_th') { const v = parseFloat(e.target.value); if (v > 0) { this.settings.textH = v; this.saveSettings(); } }
        doc.changed(); this.redraw(true);
      };
      return;
    }
    const e0 = ents[0], one = ents.length === 1, same = k => ents.every(x => x[k] === e0[k]);
    const kinds = {}; ents.forEach(x => kinds[x.t] = (kinds[x.t] || 0) + 1);
    const TN = { LINE: '선', LWPOLYLINE: '폴리선', CIRCLE: '원', ARC: '호', ELLIPSE: '타원', SPLINE: '스플라인', TEXT: '문자', MTEXT: '여러 줄 문자', INSERT: '블록', DIMENSION: '치수', HATCH: '해치', POINT: '점', SOLID: '채운 면', LEADER: '지시선', XLINE: '구성선', RAY: '광선', '3DFACE': '3D 면' };
    const lts = ['BYLAYER', 'BYBLOCK', 'Continuous'].concat([...doc.ltypes.values()].map(t => t.name));
    const lws = [-1, -2, -3, 0, 13, 18, 25, 35, 50, 70, 100];
    const colorLabel = c => c === 256 ? 'ByLayer' : c === 0 ? 'ByBlock' : '색 ' + c;
    let h = `<div class="sec">${Object.entries(kinds).map(([k, n]) => (TN[k] || k) + ' ' + n).join(' · ')}</div><div class="prop">
      <label>레이어</label><select id="pp_layer">${same('layer') ? '' : '<option selected>(여러 개)</option>'}${layerOpts(same('layer') ? e0.layer : '')}</select>
      <label>색</label><button class="btn" id="pp_color"><i style="width:14px;height:14px;border-radius:3px;background:${e0.color === 256 ? this.layerColor(doc.layer(e0.layer)) : e0.color === 0 ? '#888' : HJ.ACI[e0.color]}"></i>${same('color') ? colorLabel(e0.color) : '(여러 개)'}</button>
      <label>선종류</label><select id="pp_lt">${same('lt') ? '' : '<option selected>(여러 개)</option>'}${lts.map(n => `<option ${same('lt') && String(e0.lt).toUpperCase() === n.toUpperCase() ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>
      <label>선 굵기</label><select id="pp_lw">${lws.map(v => `<option value="${v}" ${same('lw') && e0.lw === v ? 'selected' : ''}>${v === -1 ? 'ByLayer' : v === -2 ? 'ByBlock' : v === -3 ? '기본' : (v / 100).toFixed(2) + ' mm'}</option>`).join('')}</select>
      <label>선종류 축척</label><input id="pp_lts" inputmode="decimal" value="${same('lts') ? (e0.lts || 1) : ''}">
    </div>`;
    if (one) {
      const e = e0, f = (k, l, v, ro) => `<label>${l}</label><input data-k="${k}" inputmode="decimal" value="${esc(v)}" ${ro ? 'readonly' : ''}>`;
      h += '<div class="prop">';
      if (e.t === 'LINE') h += f('ax', '시작 X', HJ.fmt(e.a.x, 4)) + f('ay', '시작 Y', HJ.fmt(e.a.y, 4)) + f('bx', '끝 X', HJ.fmt(e.b.x, 4)) + f('by', '끝 Y', HJ.fmt(e.b.y, 4)) + f('len', '길이', HJ.fmt(dist(e.a, e.b), 4)) + f('ang', '각도 °', HJ.fmt(normD(ang(e.a, e.b) * R2D), 4), true);
      if (e.t === 'CIRCLE') h += f('cx', '중심 X', HJ.fmt(e.c.x, 4)) + f('cy', '중심 Y', HJ.fmt(e.c.y, 4)) + f('r', '반지름', HJ.fmt(e.r, 4)) + f('d', '지름', HJ.fmt(e.r * 2, 4)) + f('area', '면적', HJ.fmt(HJ.area(e), 4), true);
      if (e.t === 'ARC') h += f('cx', '중심 X', HJ.fmt(e.c.x, 4)) + f('cy', '중심 Y', HJ.fmt(e.c.y, 4)) + f('r', '반지름', HJ.fmt(e.r, 4)) + f('a1', '시작 각 °', HJ.fmt(e.a1, 4)) + f('a2', '끝 각 °', HJ.fmt(e.a2, 4)) + f('alen', '호 길이', HJ.fmt(HJ.entLength(e), 4), true);
      if (e.t === 'LWPOLYLINE') h += f('n', '꼭짓점', e.v.length, true) + `<label>닫힘</label><select data-k="closed"><option value="1" ${e.closed ? 'selected' : ''}>예</option><option value="0" ${e.closed ? '' : 'selected'}>아니오</option></select>` + f('plen', '길이', HJ.fmt(HJ.entLength(e), 4), true) + (e.closed ? f('parea', '면적', HJ.fmt(HJ.area(e), 4), true) : '');
      if (e.t === 'TEXT' || e.t === 'MTEXT') h += `<label>내용</label><button class="btn" id="pp_txt">고치기…</button>` + f('h', '높이', HJ.fmt(e.h, 4)) + f('rot', '각도 °', HJ.fmt(e.rot || 0, 4));
      if (e.t === 'INSERT') h += `<label>블록</label><span>${esc(e.name)}</span>` + f('sx', 'X 배율', HJ.fmt(e.sx, 4)) + f('sy', 'Y 배율', HJ.fmt(e.sy, 4)) + f('rot', '회전 °', HJ.fmt(e.rot || 0, 4)) + (e.att && e.att.length ? `<label>속성</label><button class="btn" id="pp_att">표제란 · 속성 고치기…</button>` : '');
      if (e.t === 'DIMENSION') { const C = HJ.Dim.compose(doc, e); h += `<label>측정값</label><span>${HJ.fmt(HJ.Dim.nominal(doc, e), 4)}</span><label>표시</label><span>${esc(HJ.specialCodes(C.mtext.replace(/\{\\H[\d.]+x;|\}|\\S|;/g, ' ').replace(/\^/g, '/')))}</span><label></label><button class="btn pri" id="pp_dim">치수 편집 · 공차…</button>`; }
      if (e.t === 'HATCH') h += `<label>무늬</label><span>${esc(e.solid ? '칠' : e.pat)}</span>` + (e.solid ? '' : f('hsc', '배율', HJ.fmt(e.sc || 1, 4)) + f('hang', '각도 °', HJ.fmt(e.ang || 0, 4)));
      h += '</div>';
    }
    h += `<div class="btnrow"><button class="btn warn" id="pp_del">${icon('trash')} 지우기</button><button class="btn" id="pp_none">선택 해제</button></div>`;
    pane.innerHTML = h;
    const apply = (name, fn) => { doc.begin(name); for (const x of ents) { doc.modify(x); fn(x); } doc.commit(); this.redraw(true); this.renderProps(); };
    pane.onchange = ev => {
      const t = ev.target, v = t.value, n = parseFloat(v);
      if (t.id === 'pp_layer' && v !== '(여러 개)') { doc.ensureLayer(v); apply('레이어', x => x.layer = v); return; }
      if (t.id === 'pp_lt' && v !== '(여러 개)') { apply('선종류', x => x.lt = v); return; }
      if (t.id === 'pp_lw') { apply('선 굵기', x => x.lw = parseInt(v, 10)); return; }
      if (t.id === 'pp_lts' && n > 0) { apply('선종류 축척', x => x.lts = n); return; }
      const k = t.dataset.k; if (!k || !one) return; const e = e0;
      if (k === 'closed') { apply('닫힘', x => x.closed = v === '1'); return; }
      if (!isFinite(n)) return;
      apply('속성', x => {
        switch (k) {
          case 'ax': x.a.x = n; break; case 'ay': x.a.y = n; break; case 'bx': x.b.x = n; break; case 'by': x.b.y = n; break;
          case 'len': { const u = unit(sub(x.b, x.a)); x.b = add(x.a, mul(u, n)); break; }
          case 'cx': x.c.x = n; break; case 'cy': x.c.y = n; break; case 'r': if (n > 0) x.r = n; break; case 'd': if (n > 0) x.r = n / 2; break;
          case 'a1': x.a1 = normD(n); break; case 'a2': x.a2 = normD(n); break; case 'h': if (n > 0) x.h = n; break; case 'rot': x.rot = n; break;
          case 'sx': if (n) x.sx = n; break; case 'sy': if (n) x.sy = n; break; case 'hsc': if (n > 0) { x.sc = n; x.plines = HJ.hatchPatternLines(x.pat, x.ang || 0, n); } break; case 'hang': x.ang = n; x.plines = HJ.hatchPatternLines(x.pat, n, x.sc || 1); break;
        }
      });
      void e;
    };
    pane.onclick = ev => {
      if (ev.target.closest('#pp_color')) this.pickColor(e0.color, c => apply('색', x => { x.color = c; x.tc = null; }), true);
      if (ev.target.closest('#pp_del')) { this.command('ERASE'); }
      if (ev.target.closest('#pp_none')) this.clearSel();
      if (ev.target.closest('#pp_txt')) this.editText(e0);
      if (ev.target.closest('#pp_att')) this.editAttribs(e0);
      if (ev.target.closest('#pp_dim')) this.editDim(e0);
    };
  }
  editText(e) {
    const multi = e.t === 'MTEXT';
    this.askText(multi ? '여러 줄 문자 고치기' : '문자 고치기', multi ? e.s.replace(/\\P/g, '\n') : e.s, multi, v => { const d = this.doc; d.begin('문자 고치기'); d.modify(e); e.s = multi ? v.replace(/\r?\n/g, '\\P') : v; d.commit(); this.redraw(true); this.renderProps(); });
  }
  editAttribs(ins) {
    const labels = { PART_NAME: '품명', CODE: '도면번호 · 코드', MATERIAL: '재질', SPEC1: '사양 1', SPEC2: '사양 2', DWN: '작성', DWN_DATE: '작성일', CHK1: '검토 1', CHK1_DATE: '검토 1 날짜', CHK2: '검토 2', CHK2_DATE: '검토 2 날짜', APVD: '승인', APVD_DATE: '승인일', UNIT: '단위', SCALE: '축척', SHEET: '매수', REV: '개정' };
    const rows = ins.att.map((a, i) => `<div class="fld"><label for="at_${i}">${esc(labels[a.tag] || a.tag)} <span class="note">${esc(a.tag)}</span></label><input id="at_${i}" value="${esc(a.s)}"></div>`).join('');
    this.sheet('표제란 · 속성 고치기', rows, [['취소', ''], ['확인', 'pri', () => { const d = this.doc; d.begin('표제란 고치기'); d.modify(ins); ins.att.forEach((a, i) => { a.s = $('at_' + i).value; }); HJ.touch(ins); d.commit(); this.redraw(true); }]]);
  }

  // ---------------------------------------------------------------- 치수 편집 창 (공차 12가지 · 맞춤 · 정밀도 · 값으로 형상 고치기)
  editDim(e) {
    const doc = this.doc, D = HJ.Dim, info = D.readInfo(e), nom = D.nominal(doc, e), ang_ = D.isAng(e);
    const geoOk = [0, 1, 3, 4].includes(e.dt);
    const dec0 = info.dec != null ? info.dec : (ang_ ? 1 : 3);
    const opts = (list, cur) => list.map(([k, n]) => `<option value="${esc(k)}" ${k === cur ? 'selected' : ''}>${esc(n)}</option>`).join('');
    const fitOpts = (list, cur) => list.map(k => `<option ${k === cur ? 'selected' : ''}>${k}</option>`).join('');
    this.sheet('치수 편집', `
      <div class="prev" id="dPrev"></div>
      <p class="note">측정값 ${HJ.fmt(nom, 6)}${info.ovr != null ? ` · 지금 표시 값 ${HJ.fmt(info.ovr, 6)} (덮어씀)` : ''}</p>
      <div class="sec">값 · 형상 수정</div>
      <div class="row2"><div class="fld"><label for="dVal">새 치수 값</label><input id="dVal" inputmode="decimal" value="${HJ.fmt(info.ovr != null ? info.ovr : nom, 6)}"></div>
      <div class="fld"><label for="dMode">값을 바꾸면</label><select id="dMode">${geoOk ? '<option value="geo" selected>형상도 바꾸기 (선 · 원이 실제로 바뀜)</option>' : ''}<option value="txt" ${geoOk ? '' : 'selected'}>글자만 바꾸기 (형상 그대로)</option><option value="meas">측정값으로 되돌리기</option></select></div></div>
      <p class="note">${geoOk ? '선형 · 정렬 치수: 수평은 오른쪽, 수직은 위쪽 끝의 변이 움직이고 붙은 선은 늘어납니다. 지름 · 반지름: 원 · 호 크기가 바뀝니다.' : '각도 치수는 글자만 바꿀 수 있습니다.'}</p>
      <div class="sec">공차</div>
      <div class="fld"><label for="dMeth">방법</label><select id="dMeth">${opts(D.METHODS, info.method)}</select></div>
      <div class="row2" id="dTolRow"><div class="fld"><label for="dUp">위 치수 허용차 (+)</label><input id="dUp" inputmode="decimal" value="${HJ.fmt(info.up, 6)}" placeholder="0.02"></div><div class="fld"><label for="dLo">아래 치수 허용차 (− 부호까지 · 자판 −, +/−)</label><input id="dLo" inputmode="decimal" value="${HJ.fmt(info.lo, 6)}" placeholder="-0.05"></div></div>
      <div class="row2" id="dFitRow"><div class="fld"><label for="dFk">맞춤 종류</label><select id="dFk">${opts([['hole', '구멍'], ['shaft', '샤프트'], ['both', '구멍/샤프트 (기호만)']], info.fit_kind)}</select></div><div class="fld"><label for="dHole">구멍 · 샤프트 등급</label><div class="row2"><select id="dHole">${fitOpts(D.HOLE_FITS, info.hole)}</select><select id="dShaft">${fitOpts(D.SHAFT_FITS, info.shaft)}</select></div></div></div>
      <p class="note" id="dFitVal"></p>
      <div class="sec">정밀도 · 글자</div>
      <div class="row2"><div class="fld"><label for="dDec">치수 소수 자리</label><select id="dDec">${[0, 1, 2, 3, 4, 5, 6].map(v => `<option ${v === dec0 ? 'selected' : ''}>${v}</option>`).join('')}</select></div><div class="fld"><label for="dTdec">공차 소수 자리</label><select id="dTdec">${[0, 1, 2, 3, 4, 5, 6].map(v => `<option ${v === (info.tdec != null ? info.tdec : 3) ? 'selected' : ''}>${v}</option>`).join('')}</select></div></div>
      <div class="fld"><label for="dBase">치수 문자 (&lt;&gt; = 값 자리)</label><input id="dBase" value="${esc(info.base == null ? '<>' : info.base)}"></div>
      <div class="btnrow">${['Ø', 'R', '°', '±', '×', '(', ')', '2-', '4-', 'M'].map(c => `<button class="btn" data-ins="${c}">${c}</button>`).join('')}<label class="mi" style="width:auto"><input type="checkbox" id="dHide" ${info.hide ? 'checked' : ''}> 값 숨기기</label></div>`,
    [['취소', ''], ['적용', 'pri', () => this.applyDim(e)]]);
    const upd = () => this.dimPreview(e);
    $('shBody').oninput = upd; $('shBody').onchange = upd;
    $('shBody').onclick = ev => { const b = ev.target.closest('[data-ins]'); if (!b) return; const i = $('dBase'); let v = i.value; const c = b.dataset.ins; if (c === ')') v = v + ')'; else if (c === '(') v = '(' + v; else v = c + v; i.value = v; upd(); };
    upd();
  }
  dimForm(e) {
    const info = Object.assign({}, HJ.Dim.readInfo(e));
    info.method = $('dMeth').value; info.up = parseFloat($('dUp').value) || 0; info.lo = parseFloat($('dLo').value) || 0;
    info.fit_kind = $('dFk').value; info.hole = $('dHole').value; info.shaft = $('dShaft').value;
    info.dec = parseInt($('dDec').value, 10); info.tdec = parseInt($('dTdec').value, 10); info.base = $('dBase').value; info.hide = $('dHide').checked;
    return info;
  }
  dimPreview(e) {
    const doc = this.doc, info = this.dimForm(e), m = info.method;
    $('dTolRow').style.display = ['sym', 'dev', 'lim_stack', 'lim_lin'].includes(m) ? '' : 'none';
    $('dFitRow').style.display = m.startsWith('fit') ? '' : 'none';
    $('dLo').parentElement.style.display = m === 'sym' ? 'none' : '';
    const mode = $('dMode').value, v = parseFloat($('dVal').value);
    const tmp = Object.assign(HJ.clone(e), { info: Object.assign({}, info) });
    if (mode === 'txt' && isFinite(v)) tmp.info.ovr = v; else if (mode === 'meas') tmp.info.ovr = null; else if (isFinite(v)) tmp.info.ovr = v;
    const fv = m.startsWith('fit') ? HJ.Dim.fitValues(info, tmp.info.ovr != null ? tmp.info.ovr : HJ.Dim.nominal(doc, e)) : null;
    $('dFitVal').textContent = fv ? `${fv[2]}: 위 ${fv[0] >= 0 ? '+' : ''}${HJ.fmt(fv[0], 4)} / 아래 ${fv[1] >= 0 ? '+' : ''}${HJ.fmt(fv[1], 4)} (ISO 286)` : (m.startsWith('fit') && info.fit_kind !== 'both' ? '이 크기 · 등급은 표에 없습니다 (0 초과 500 이하)' : '');
    const C = HJ.Dim.compose(doc, tmp);
    $('dPrev').innerHTML = mtextHtml(C.mtext) + (C.basic ? ' <span class="note">(네모 틀)</span>' : '');
  }
  applyDim(e) {
    const doc = this.doc, info = this.dimForm(e), mode = $('dMode').value, v = parseFloat($('dVal').value);
    const nom = HJ.Dim.nominal(doc, e);
    doc.begin('치수 편집'); doc.modify(e);
    e.info = Object.assign({}, HJ.Dim.readInfo(e), info);
    let msg = '';
    if (mode === 'meas') e.info.ovr = null;
    else if (isFinite(v) && Math.abs(v - (info.ovr != null ? info.ovr : nom)) > 1e-12) {
      if (mode === 'geo') { e.info.ovr = null; const r = HJ.Dim.setValue(doc, e, v); msg = r === 'ok' ? `형상을 ${HJ.fmt(v, 4)} 로 바꿨습니다` : r === 'nogeom' ? '움직일 형상을 찾지 못해 치수만 바꿨습니다' : ''; if (r !== 'ok' && r !== 'same') e.info.ovr = v; }
      else e.info.ovr = v;
    } else if (isFinite(v) && mode === 'txt' && Math.abs(v - nom) > 1e-12) e.info.ovr = v;
    HJ.Dim.regen(doc, e);
    doc.commit(); this.redraw(true); this.renderProps();
    if (msg) this.toast(msg);
  }

  // ---------------------------------------------------------------- 인쇄 · 그림
  print() {
    const doc = this.doc; if (!doc) return;
    if (HJ.isArtifact) { this.toast('이 화면에서는 인쇄가 막혀 있습니다 - 홈 화면 앱(PWA)으로 열면 인쇄 · PDF 저장이 됩니다', 4500); return; }
    // 도면 양식 찾기 → 용지 크기 · 범위
    const sheet = doc.ents.find(e => e.t === 'INSERT' && /^HJ_SHEET_(A[234])/i.test(e.name));
    let bb, W, H;
    if (sheet) { const k = /A4/i.test(sheet.name) ? 'A4' : /A2/i.test(sheet.name) ? 'A2' : 'A3'; [W, H] = { A4: [297, 210], A3: [420, 297], A2: [594, 420] }[k]; const s = Math.abs(sheet.sx || 1); bb = [sheet.p.x, sheet.p.y, sheet.p.x + W * s, sheet.p.y + H * s]; }
    else { bb = [Infinity, Infinity, -Infinity, -Infinity]; for (const e of doc.ents) { const b = HJ.entBBox(doc, e); if (HJ.bboxValid(b)) bb = HJ.bboxUnion(bb, b); } if (!HJ.bboxValid(bb)) return; const w = bb[2] - bb[0], h = bb[3] - bb[1]; [W, H] = w >= h ? [420, 297] : [297, 420]; const pad = Math.max(w, h) * 0.04; bb = [bb[0] - pad, bb[1] - pad, bb[2] + pad, bb[3] + pad]; }
    const svg = HJ.toSVG(doc, bb, { mono: true, W, H });
    $('printArea').innerHTML = `<style>@page{size:${W}mm ${H}mm;margin:0}</style>` + svg;
    setTimeout(() => { try { window.print(); } catch (e) { this.toast('인쇄할 수 없습니다'); } }, 80);
  }
  savePng() {
    const doc = this.doc; if (!doc) return;
    const c = document.createElement('canvas'), s = 2; c.width = this.W * s; c.height = this.H * s;
    const r = new HJ.Renderer(c); r.dark = this.settings.dark; r.lwDisplay = this.settings.lw; r.setView(this.view, this.W, this.H, s); r.draw(doc, {});
    c.toBlob(b => this.saveFile((doc.name || '도면') + '.png', b, 'image/png'), 'image/png');
  }
}

// 치수 문자 미리보기 (MTEXT → HTML)
function mtextHtml(s) {
  const lines = HJ.parseMText(s, 1);
  return lines.map(l => l.map(r => r.stack ? `<span class="stk"><span>${esc(r.top)}</span><span>${esc(r.bot)}</span></span>` : `<span style="font-size:${Math.max(0.55, Math.min(1, r.h))}em">${esc(r.s)}</span>`).join('')).join('<br>');
}

// ================================================================== SVG 내보내기 (인쇄용, mm 단위 1:1)
HJ.toSVG = function (doc, bb, o) {
  const W = o.W, H = o.H, sx = W / (bb[2] - bb[0]), sy = H / (bb[3] - bb[1]), k = Math.min(sx, sy);
  const X = x => ((x - bb[0]) * k).toFixed(3), Y = y => (H - (y - bb[1]) * k).toFixed(3);
  const out = []; let clipN = 0;
  const lwOf = it => { let lw = it.lw; if (lw == null || lw === -1) lw = doc.layer(it.layer).lw; if (lw == null || lw < 0) lw = 25; return Math.max(0.09, lw / 100); };
  const colOf = it => { if (o.mono) return '#000'; let c = it.color; if (c === 256) c = doc.layer(it.layer).color; return c === 7 ? '#000' : HJ.ACI[c] || '#000'; };
  const dashOf = it => { let lt = it.lt; if (!lt || lt.toUpperCase() === 'BYLAYER') lt = doc.layer(it.layer).lt; const d = lt && (doc.ltypes.get(lt.toUpperCase()) || HJ.STD_LTYPES[lt.toUpperCase()]); if (!d || !d.pat || !d.pat.length) return ''; const s = (doc.header.ltscale || 1) * (it.lts || 1) * k; return ` stroke-dasharray="${d.pat.map(v => Math.max(0.15, Math.abs(v) * s).toFixed(2)).join(' ')}"`; };
  const pathOf = e => {
    switch (e.t) {
      case 'LINE': return `M${X(e.a.x)} ${Y(e.a.y)}L${X(e.b.x)} ${Y(e.b.y)}`;
      case 'CIRCLE': return `M${X(e.c.x + e.r)} ${Y(e.c.y)}A${(e.r * k).toFixed(3)} ${(e.r * k).toFixed(3)} 0 1 0 ${X(e.c.x - e.r)} ${Y(e.c.y)}A${(e.r * k).toFixed(3)} ${(e.r * k).toFixed(3)} 0 1 0 ${X(e.c.x + e.r)} ${Y(e.c.y)}`;
      case 'ARC': { const a1 = e.a1 * D2R, a2 = e.a2 * D2R, sw = normA(a2 - a1) || TAU, p1 = polar(e.c, e.r, a1), p2 = polar(e.c, e.r, a2), R = (e.r * k).toFixed(3); return `M${X(p1.x)} ${Y(p1.y)}A${R} ${R} 0 ${sw > Math.PI ? 1 : 0} 0 ${X(p2.x)} ${Y(p2.y)}`; }
      case 'LWPOLYLINE': { let d = `M${X(e.v[0].x)} ${Y(e.v[0].y)}`; const n = e.closed ? e.v.length : e.v.length - 1; for (let i = 0; i < n; i++) { const a = e.v[i], b = e.v[(i + 1) % e.v.length]; if (a.b) { const A = HJ.bulgeArc(a, b, a.b); const sw = Math.abs(4 * Math.atan(a.b)); const R = (A.r * k).toFixed(3); d += `A${R} ${R} 0 ${sw > Math.PI ? 1 : 0} ${a.b > 0 ? 0 : 1} ${X(b.x)} ${Y(b.y)}`; } else d += `L${X(b.x)} ${Y(b.y)}`; } return d + (e.closed ? 'Z' : ''); }
      case 'ELLIPSE': case 'SPLINE': case 'LEADER': { const pts = e.t === 'ELLIPSE' ? HJ.ellipsePts(e) : e.t === 'SPLINE' ? HJ.splinePts(e) : e.pts; return 'M' + pts.map(p => X(p.x) + ' ' + Y(p.y)).join('L'); }
      default: return '';
    }
  };
  for (const e of doc.ents) {
    const L = doc.layer(e.layer); if (!L.on || L.frozen || !L.plot) continue;
    for (const it of HJ.items(doc, e)) {
      const x = it.e, LL = doc.layer(it.layer); if (!LL.on || LL.frozen || !LL.plot) continue;
      const col = colOf(it);
      if (x.t === 'TEXT' || x.t === 'ATTRIB' || x.t === 'MTEXT') {
        if (x.t === 'MTEXT') { const Lm = HJ.layoutMText(x), og = HJ.mtextOrigin(x, Lm); let yy = Lm.h0; for (const ln of Lm.lines) { const s = ln.runs.map(r => r.stack ? ` ${r.top}/${r.bot}` : r.s).join(''); out.push(`<text x="${X(og.x)}" y="${Y(og.y)}" font-size="${(Lm.h0 / 0.72 * k).toFixed(3)}" fill="${col}" transform="rotate(${-(x.rot || 0)} ${X(og.x)} ${Y(og.y)}) translate(0 ${(yy * k).toFixed(3)})">${esc(s)}</text>`); yy += Lm.lh; } continue; }
        const t = HJ.textPlace(x); if (!t.s) continue;
        out.push(`<text x="${X(t.o.x)}" y="${Y(t.o.y)}" font-size="${(t.h / 0.72 * k).toFixed(3)}" fill="${col}" transform="rotate(${-(t.rot * R2D)} ${X(t.o.x)} ${Y(t.o.y)}) translate(${(t.dx * k).toFixed(3)} ${(-t.dy * k).toFixed(3)}) scale(${t.wf} 1)">${esc(t.s)}</text>`);
        continue;
      }
      if (x.t === 'SOLID') { const q = x.q; out.push(`<path d="M${X(q[0].x)} ${Y(q[0].y)}L${X(q[1].x)} ${Y(q[1].y)}L${X(q[3].x)} ${Y(q[3].y)}L${X(q[2].x)} ${Y(q[2].y)}Z" fill="${col}"/>`); continue; }
      if (x.t === 'HATCH') {
        const d = x.loops.map(lp => pathOf({ t: 'LWPOLYLINE', v: lp, closed: true })).join('');
        if (x.solid) { out.push(`<path d="${d}" fill="${col}" fill-rule="evenodd"/>`); continue; }
        // 무늬 해치: 경계로 자른 평행선
        const cid = 'hc' + (++clipN); out.push(`<clipPath id="${cid}"><path d="${d}" clip-rule="evenodd"/></clipPath>`);
        let hb = [Infinity, Infinity, -Infinity, -Infinity]; for (const lp of x.loops) hb = HJ.bboxPts(lp, hb);
        const pls = (x.plines && x.plines.length) ? x.plines : HJ.hatchPatternLines(x.pat, x.ang || 0, x.sc || 1); let hd = '';
        for (const pl of pls) {
          const A = pl.ang * D2R, u = P(Math.cos(A), Math.sin(A)), n = perp(u), sp = dot(P(pl.dx, pl.dy), n); if (Math.abs(sp) < 1e-9) continue;
          const o = P(pl.x, pl.y), cs = [P(hb[0], hb[1]), P(hb[2], hb[1]), P(hb[2], hb[3]), P(hb[0], hb[3])];
          const ds = cs.map(c => dot(sub(c, o), n) / sp), ts = cs.map(c => dot(sub(c, o), u)), t0 = Math.min(...ts) - 1, t1 = Math.max(...ts) + 1;
          const shift = dot(P(pl.dx, pl.dy), u);
          for (let i = Math.floor(Math.min(...ds)) - 1, c = 0; i <= Math.ceil(Math.max(...ds)) + 1 && c < 4000; i++, c++) { const base = add(o, add(mul(n, sp * i), mul(u, shift * i))), tb = dot(sub(base, o), u), p1 = add(base, mul(u, t0 - tb)), p2 = add(base, mul(u, t1 - tb)); hd += `M${X(p1.x)} ${Y(p1.y)}L${X(p2.x)} ${Y(p2.y)}`; }
        }
        out.push(`<path d="${hd}" stroke="${col}" stroke-width="0.13" clip-path="url(#${cid})"/>`);
        continue;
      }
      const d = pathOf(x); if (!d) continue;
      out.push(`<path d="${d}" stroke="${col}" stroke-width="${lwOf(it).toFixed(2)}"${dashOf(it)}/>`);
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}mm" height="${H}mm" viewBox="0 0 ${W} ${H}" fill="none" stroke-linecap="round" stroke-linejoin="round" font-family="Apple SD Gothic Neo, Malgun Gothic, sans-serif">${out.join('')}</svg>`;
};

// ================================================================== 시작
function boot() {
  const app = new App(); window.hjApp = app;
  if (HJ.Lisp) setTimeout(() => { try { HJ.Lisp.autoload(app); } catch (e) { /* 저장된 LISP 없음 */ } }, 400);   // Ver 2.00: 저장해 둔 LISP 의 c: 명령 되살리기
  if ('serviceWorker' in navigator && !HJ.isArtifact && location.protocol === 'https:') {
    // Ver 2.01: 켤 때마다 새 판이 있는지 서버에 물어보고 (sw.js 는 HTTP 캐시 안 씀), 새 판으로 바뀌면 한 번 다시 읽음
    const had = !!navigator.serviceWorker.controller; let reloaded = false;
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(reg => { reg.update().catch(() => {}); }).catch(() => {});
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !reloaded) { reloaded = true; location.reload(); } });
  }
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
