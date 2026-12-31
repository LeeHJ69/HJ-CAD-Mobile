# HJ-CAD Mobile Ver 2.00 — iPhone · iPad 판

- 작성자: Lee Ho Jeong
- 작성일: 2026-12-31 (Ver 1.00 최초 작성) · 2026-12-31 10:55 (Ver 2.00 2차판) · 데스크톱판 HJ-CAD Ver 3.03 기준

DWG · DXF 도면을 열어 보고, 그리고, 치수(공차 포함)를 넣어 DXF 로 저장하는 웹앱(PWA)입니다.
Safari 에서 한 번 열고 **홈 화면에 추가**하면 앱처럼 전체 화면으로 실행되고, 인터넷이 없어도 동작합니다.

---

## 0. Ver 2.00 (2차판) 바뀐 점

| 기능 | 내용 |
|---|---|
| 두 손가락 톡 = 오른쪽 클릭 | 명령 중이면 Enter(완료), 명령이 없으면 메뉴 (반복 · 고른 것 편집 · 치수 Ø 붙이기/빼기 · 전체 보기 · 실행취소 · 옵션). 아무것도 안 골랐으면 손가락 사이의 객체를 골라 메뉴. iPad 마우스 · 트랙패드 오른쪽 클릭도 같음 |
| 투상도 → 3D 자동 변환 | [3D] → [투상도→3D] (A3D). 회전체(중심선 기준 대칭 · 반쪽 · 해칭 단면 · 숨은선 구멍) / 3면도 복원(제3각법 · 제1각법, 한 뷰만 모양이면 정확한 돌출 + 구멍 깊이, 그 밖은 세 뷰 외곽 교차) / 돌출. STEP · STL 저장 |
| 기계요소 | [기계] 구멍 마법사 · 볼트 · 너트 · 와셔 · 멈춤링 · 평행키 · 핀 · 키홈 · 베어링 · 평기어 (데스크톱판과 같은 규격 표 · 그리는 법, 블록으로 묶음) |
| 파라메트릭 구속 | [구속] 기하 구속 11가지 · 치수 구속(이름 · 식) · 자동 구속 · 매개변수 관리자. 손잡이 · 이동으로 고치면 구속을 다시 맞춤. DXF 에 데스크톱판과 같은 형식(HJCAD_PARAM)으로 저장 → PC 판에서 그대로 이어짐 |
| LISP | [LISP] LISP 창 · 파일 불러오기(.lsp). c: 명령은 명령 칸에 이름을 치거나 창에서 눌러 실행, 이 기기에 저장되어 다음에도 씀 |

새 파일: `js/hj-auto3d.js` · `js/hj-mech-tables.js` · `js/hj-mech.js` · `js/hj-pcons.js` · `js/hj-lisp.js`
바뀐 파일: `index.html` · `sw.js` · `js/hj-app.js` · `js/hj-core.js` · `js/hj-dxf.js` · `js/hj-3d.js` · `README.md`

## 1. 아이폰 · 아이패드에 설치 (GitHub Pages)

1. GitHub 에 로그인 → 오른쪽 위 **+** → **New repository** → 이름 `HJ-CAD-Mobile` → **Public** → **Create repository**
2. 새 저장소 화면의 **uploading an existing file** 을 누르고, 이 폴더(`HJ-CAD-Mobile`) **안의 파일과 폴더를 모두** 끌어다 놓기
   (index.html 이 저장소 맨 위에 있어야 합니다) → 아래 **Commit changes**
3. 저장소 **Settings → Pages** → Branch 를 **main** / **/(root)** 로 고르고 **Save**
4. 1~2분 뒤 위쪽에 나오는 주소 (`https://LeeHJ69.github.io/HJ-CAD-Mobile/`) 를 아이폰 · 아이패드 **Safari** 로 열기
5. 공유 단추(□↑) → **홈 화면에 추가** → 추가

**새 판으로 바꿀 때 (1차판 → 2차판)**: 저장소 첫 화면 **Add file → Upload files** 에 이 폴더 안의 파일과 폴더를 모두 다시 끌어다 놓고 **Commit changes** (같은 이름은 새 파일로 바뀜).
`sw.js` 의 `VERSION` 은 이미 `hjcad-m-2.00` 으로 바뀌어 있습니다. 1~2분 뒤 홈 화면 앱을 **두 번 껐다 켜면** 새 판이 됩니다 (도움말 화면 맨 위가 Ver 2.00).

## 2. 파일 구성

| 파일 | 내용 |
|---|---|
| `index.html` | 화면 틀 (도구 막대 · 탭 · 패널 · 키패드 · 창 · 오른쪽 클릭 메뉴) |
| `js/hj-core.js` | 수학 · 도면 모델 · 실행취소 · 형상 계산 (교차 · 스냅 · 변환 · 간격띄우기 · 자르기 · 연장 · 모깎기) |
| `js/hj-dxf.js` | DXF 읽기 · 쓰기 (R2018), DWG → DXF (LibreDWG), 구속 저장 |
| `js/hj-skel.js` | DXF 저장 골격 (데스크톱판과 같은 레이어 · 문자 스타일 HJ_KOR · 치수 스타일 HJCAD) · 색표 |
| `js/hj-render.js` | 화면 그리기 (블록 · 치수 · 문자 · 공차 쌓기 · 선종류 · 해치 · 기하공차) |
| `js/hj-dim.js` | 치수 만들기 · 공차 12가지 · ISO 286 맞춤 · 치수 값으로 형상 고치기 |
| `js/hj-tools.js` | 그리기 · 수정 · 치수 · 조회 명령 (명령어 · 별칭은 데스크톱판과 같음) |
| `js/hj-pdfin.js` | PDF 도면화 (선 · 원 · 호 · 글자 → 레이어별, 점선 조각 잇기, 축척 자동) |
| `js/hj-3d.js` | 회전체 · 돌출 3D 미리보기, STL · STEP 저장 |
| `js/hj-auto3d.js` | 투상도 → 3D 자동 변환 (뷰 찾기 · 회전체 · 3면도 · 돌출 · 구멍 깊이) |
| `js/hj-mech-tables.js` · `js/hj-mech.js` | 기계요소 규격 표 · 그리기 (구멍 · 볼트 · 멈춤링 · 키 · 핀 · 와셔 · 키홈 · 베어링 · 평기어) |
| `js/hj-pcons.js` | 파라메트릭 구속 (기하 · 치수 구속, 식, 풀이, 표시) |
| `js/hj-lisp.js` | LISP 실행기 (읽기 · 실행 · CAD 함수 · command) |
| `js/hj-app.js` | 터치 · 펜슬 · 마우스 조작, 확대경, 오른쪽 클릭, 패널, 창, 파일, 자동 저장, 인쇄 |
| `templates/` | 표준 양식 A3 · A4 가로 (데스크톱판 templates 와 같은 파일) |
| `vendor/` | LibreDWG(DWG 읽기) · pdf.js(PDF 읽기) |
| `manifest.webmanifest` · `sw.js` · `icons/` | 홈 화면 앱 · 오프라인 실행 |

## 3. 조작

- 한 손가락: 누르고 끌면 확대경으로 점을 맞추고, 떼면 찍힘 · 명령이 없을 때 끌면 창 선택
- 두 손가락: 화면 이동 · 확대 · 축소 · **두 손가락으로 톡 = 오른쪽 클릭**
- 두 번 누르기: 치수 → 치수 편집(공차 · 값 · 형상), 문자 → 고치기, 표제란 → 칸 고치기
- 길게 누르기: 속성 · 손잡이(파란 네모) 끌기: 끝점 · 꼭짓점 · 치수 위치 바로 옮기기
- 보라색 구속 표시 누르기: 치수 구속 → 값 · 식 고치기, 기하 구속 → 지우기
- 입력 칸: `x,y` · `@dx,dy` · `@길이<각도` · 숫자만 = 커서 방향 길이
- iPad 키보드: 명령어(L, C, TR, D, A3D, HOLE, BOLT, GCHORIZONTAL, LISP …) + Enter, Esc, ⌘Z, ⌘S

## 4. 데스크톱판과 다른 점

- 저장은 DXF (R2018). DWG 원본도 DXF 로 저장 → PC 의 CAD 에서 열어 DWG 로 저장
- 치수 공차(HJCAD · HJDIM XDATA) · 파라메트릭 구속(HJCAD_PARAM) 은 데스크톱판과 같은 형식 → PC 판에서 그대로 이어짐
- 투상도 → 3D: 3면도 교차 방식은 곡면을 계단 모양으로 근사 (회전체 · 한 뷰 돌출은 정확). STEP 은 평면 조각 솔리드(FACETED_BREP)
- 기계요소: 데스크톱판의 O-링 홈 · 분할 핀 · 이붙이 와셔 · 반달키 · 경사키 · 헬리컬 · 베벨 · 웜 기어 · 랙 · 테이퍼 · 롤러 베어링 · 요목표는 아직 없음
- LISP: 파일 쓰기 · 대화 상자(DCL) · vla 객체 함수는 없음. command 는 LINE · PLINE · CIRCLE · ARC · RECTANG · POINT · TEXT · ERASE · MOVE · COPY · ROTATE · SCALE · MIRROR · CHPROP · LAYER · ZOOM · DIMLINEAR · DIMALIGNED · UNDO
- 손 스케치 해석 · 밑그림 따라 그리기는 넣지 않음
- 영역 · 3D 솔리드 · WIPEOUT · MLINE · 배치(종이) 공간 객체는 표시하지 않고 저장할 때도 빠짐
  (다중 지시선은 지시선 + 문자로, 호 길이 치수 · 표는 선 · 글자로 바꿔 저장)

## 5. 소프트웨어 점검(라이선스)

- 업무용으로 직접 개발한 프로그램이며 상용(유료) 소프트웨어를 포함하지 않습니다. 메뉴 · 설명에 다른 회사 제품 이름을 쓰지 않습니다.
- 구성 요소 · 라이선스: `THIRD_PARTY_NOTICES.txt`
