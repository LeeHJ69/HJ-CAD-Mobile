# HJ-CAD Mobile Ver 1.00 — iPhone · iPad 판

- 작성자: Lee Ho Jeong
- 작성일: 2026-12-31 (Ver 1.00 최초 작성) · 데스크톱판 HJ-CAD Ver 3.03 기준

DWG · DXF 도면을 열어 보고, 그리고, 치수(공차 포함)를 넣어 DXF 로 저장하는 웹앱(PWA)입니다.
Safari 에서 한 번 열고 **홈 화면에 추가**하면 앱처럼 전체 화면으로 실행되고, 인터넷이 없어도 동작합니다.

---

## 1. 아이폰 · 아이패드에 설치 (GitHub Pages)

1. GitHub 에 로그인 → 오른쪽 위 **+** → **New repository** → 이름 `HJ-CAD-Mobile` → **Public** → **Create repository**
2. 새 저장소 화면의 **uploading an existing file** 을 누르고, 이 폴더(`HJ-CAD-Mobile`) **안의 파일과 폴더를 모두** 끌어다 놓기
   (index.html 이 저장소 맨 위에 있어야 합니다) → 아래 **Commit changes**
3. 저장소 **Settings → Pages** → Branch 를 **main** / **/(root)** 로 고르고 **Save**
4. 1~2분 뒤 위쪽에 나오는 주소 (`https://LeeHJ69.github.io/HJ-CAD-Mobile/`) 를 아이폰 · 아이패드 **Safari** 로 열기
5. 공유 단추(□↑) → **홈 화면에 추가** → 추가

새 판으로 바꿀 때: 저장소에 바뀐 파일을 다시 올리고, `sw.js` 맨 위 `VERSION` 값을 바꿉니다 (예 `hjcad-m-1.01`).
앱을 두 번 껐다 켜면 새 판으로 바뀝니다.

## 2. 파일 구성

| 파일 | 내용 |
|---|---|
| `index.html` | 화면 틀 (도구 막대 · 탭 · 패널 · 키패드 · 창) |
| `js/hj-core.js` | 수학 · 도면 모델 · 실행취소 · 형상 계산 (교차 · 스냅 · 변환 · 간격띄우기 · 자르기 · 연장 · 모깎기) |
| `js/hj-dxf.js` | DXF 읽기 · 쓰기 (R2018), DWG → DXF (LibreDWG) |
| `js/hj-skel.js` | DXF 저장 골격 (데스크톱판과 같은 레이어 · 문자 스타일 HJ_KOR · 치수 스타일 HJCAD) · 색표 |
| `js/hj-render.js` | 화면 그리기 (블록 · 치수 · 문자 · 공차 쌓기 · 선종류 · 해치 · 기하공차) |
| `js/hj-dim.js` | 치수 만들기 · 공차 12가지 · ISO 286 맞춤 · 치수 값으로 형상 고치기 |
| `js/hj-tools.js` | 그리기 · 수정 · 치수 · 조회 명령 (명령어 · 별칭은 데스크톱판과 같음) |
| `js/hj-pdfin.js` | PDF 도면화 (선 · 원 · 호 · 글자 → 레이어별, 점선 조각 잇기, 축척 자동) |
| `js/hj-3d.js` | 회전체 · 돌출 3D 미리보기, STL · STEP 저장 |
| `js/hj-app.js` | 터치 · 펜슬 · 마우스 조작, 확대경, 패널, 창, 파일, 자동 저장, 인쇄 |
| `templates/` | 표준 양식 A3 · A4 가로 (데스크톱판 templates 와 같은 파일) |
| `vendor/` | LibreDWG(DWG 읽기) · pdf.js(PDF 읽기) |
| `manifest.webmanifest` · `sw.js` · `icons/` | 홈 화면 앱 · 오프라인 실행 |

## 3. 조작

- 한 손가락: 누르고 끌면 확대경으로 점을 맞추고, 떼면 찍힘 · 명령이 없을 때 끌면 창 선택
- 두 손가락: 화면 이동 · 확대 · 축소
- 두 번 누르기: 치수 → 치수 편집(공차 · 값 · 형상), 문자 → 고치기, 표제란 → 칸 고치기
- 길게 누르기: 속성 · 손잡이(파란 네모) 끌기: 끝점 · 꼭짓점 · 치수 위치 바로 옮기기
- 입력 칸: `x,y` · `@dx,dy` · `@길이<각도` · 숫자만 = 커서 방향 길이
- iPad 키보드: 명령어(L, C, TR, D …) + Enter, Esc, ⌘Z, ⌘S

## 4. 데스크톱판과 다른 점 (1차판)

- 저장은 DXF (R2018). DWG 원본도 DXF 로 저장 → PC 의 CAD 에서 열어 DWG 로 저장
- 치수 공차 설정은 데스크톱판과 같은 XDATA (HJCAD · HJDIM) → PC 판에서 그대로 이어짐
- 아직 없는 기능: 손 스케치 해석, 3면도 자동 복원, 기계요소(기어 · 스프링 · 베어링 …), LISP, 파라메트릭 구속, 밑그림 따라 그리기
- 영역 · 3D 솔리드 · WIPEOUT · MLINE · 배치(종이) 공간 객체는 표시하지 않고 저장할 때도 빠짐
  (다중 지시선은 지시선 + 문자로, 호 길이 치수 · 표는 선 · 글자로 바꿔 저장)
- STEP 은 평면 조각으로 이루어진 솔리드(FACETED_BREP)

## 5. 소프트웨어 점검(라이선스)

- 업무용으로 직접 개발한 프로그램이며 상용(유료) 소프트웨어를 포함하지 않습니다. 메뉴 · 설명에 다른 회사 제품 이름을 쓰지 않습니다.
- 구성 요소 · 라이선스: `THIRD_PARTY_NOTICES.txt`
