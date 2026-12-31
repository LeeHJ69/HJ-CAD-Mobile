/* HJ-CAD Mobile - 명령 도구 (그리기 · 수정 · 치수 · 조회)
   Ver 1.00 (2026-12-31 최초 작성) 작성자: Lee Ho Jeong
   Ver 3.01 (2026-12-31 17:45) 사각형 변 · 정다각형 중심 그립, 변 밀기(이어진 선 따라옴) · 끄는 동안 크기 표시 · 숫자 입력, Tool.fresh()
   명령 이름 · 별칭은 데스크톱판 hjcad_commands 와 같게 (L · PL · C · A · REC · M · CO · RO · MI · SC · O · TR · EX · F · CHA · E · X · D · DLI …) */
(function () {
'use strict';
const HJ = window.HJ; const { P, add, sub, mul, dot, cross, len, dist, unit, perp, lerp, ang, polar, normA, normD } = HJ.V;
const D2R = HJ.D2R, R2D = HJ.R2D, M = HJ.M, TAU = Math.PI * 2;
const NUM = s => { const v = parseFloat(String(s).replace(',', '.')); return isFinite(v) ? v : null; };
const ent = (t, o) => Object.assign({ t, color: 256, lt: 'BYLAYER', lw: -1, lts: 1 }, o);

class Tool {
  constructor(app) { this.app = app; this.pts = []; this.cur = null; }
  get doc() { return this.app.doc; }
  get base() { return this.pts.length ? this.pts[this.pts.length - 1] : null; }
  prompt() { return { t: '' }; }
  wants() { return 'point'; }      // 'point' | 'ent' | 'both' | 'sel'
  move(p) { this.cur = p; }
  point() { }
  pick() { }
  input() { return false; }
  option() { }
  preview() { return []; }
  end() { this.done(); }
  cancel() { this.done(); }
  done() { this.app.toolDone(this); }
  add(e, layer) { if (layer) e.layer = layer; else if (!e.layer) e.layer = this.doc.clayer; return this.doc.add(e); }
  tx(name, fn) { const d = this.doc; d.begin(name); try { fn(d); } finally { d.commit(); } this.app.redraw(true); }
}
HJ.Tool = Tool;

// ------------------------------------------------------------------ 선 (LINE)
class LineTool extends Tool {
  prompt() { return { t: this.pts.length ? '다음 점 (길이를 넣으면 그 방향으로)' : '첫 점', opts: this.pts.length >= 3 ? [['C', '닫기'], ['U', '한 칸 취소']] : this.pts.length ? [['U', '한 칸 취소']] : [], inp: 'pt' }; }
  point(p) {
    if (this.pts.length) { const a = this.base; if (dist(a, p) > 1e-9) this.tx('선', () => { this.last = this.add(ent('LINE', { a: P(a.x, a.y), b: P(p.x, p.y) })); }); }
    this.pts.push(P(p.x, p.y));
  }
  option(k) {
    if (k === 'C' && this.pts.length >= 3) { this.point(this.pts[0]); this.done(); }
    if (k === 'U' && this.pts.length) { if (this.last) { this.doc.undo(); this.last = null; } this.pts.pop(); this.app.redraw(true); }
  }
  preview() { return this.base && this.cur ? [ent('LINE', { a: this.base, b: this.cur })] : []; }
}
// ------------------------------------------------------------------ 폴리선 (PLINE) - 선 · 호 조각
class PlineTool extends Tool {
  constructor(app) { super(app); this.arc = false; }
  prompt() { return { t: this.pts.length ? (this.arc ? '호 끝점' : '다음 점') : '시작점', opts: this.pts.length ? [['A', this.arc ? '선으로' : '호로'], ['C', '닫기'], ['U', '한 칸 취소'], ['OK', '끝']] : [], inp: 'pt' }; }
  bulgeTo(p) {   // 호 모드: 앞 조각 방향에 접하는 호
    const n = this.pts.length; if (n < 1) return 0;
    const a = this.pts[n - 1]; let dir;
    if (n >= 2) { const pv = this.pts[n - 2]; dir = unit(sub(a, pv)); if (pv.b) { const A = HJ.bulgeArc(pv, a, pv.b); const r = unit(sub(a, A.c)); dir = A.ccw ? perp(r) : mul(perp(r), -1); } } else dir = P(1, 0);
    const ch = sub(p, a), th = 2 * Math.atan2(cross(dir, ch), dot(dir, ch));
    return Math.tan(th / 2);
  }
  point(p) {
    if (this.arc && this.pts.length) this.pts[this.pts.length - 1].b = this.bulgeTo(p);
    this.pts.push({ x: p.x, y: p.y, b: 0 });
  }
  option(k) {
    if (k === 'A') this.arc = !this.arc;
    if (k === 'U' && this.pts.length) { this.pts.pop(); if (this.pts.length) this.pts[this.pts.length - 1].b = 0; }
    if (k === 'C') { if (this.arc && this.pts.length > 1) this.pts[this.pts.length - 1].b = this.bulgeTo(this.pts[0]); this.finish(true); }
    if (k === 'OK') this.finish(false);
  }
  finish(closed) { if (this.pts.length >= 2) this.tx('폴리선', () => this.add(ent('LWPOLYLINE', { v: this.pts.map(q => ({ x: q.x, y: q.y, b: q.b || 0 })), closed }))); this.done(); }
  end() { this.finish(false); }
  preview() {
    if (!this.pts.length) return [];
    const v = this.pts.map(q => ({ x: q.x, y: q.y, b: q.b || 0 }));
    if (this.cur) { if (this.arc) v[v.length - 1].b = this.bulgeTo(this.cur); v.push({ x: this.cur.x, y: this.cur.y, b: 0 }); }
    return v.length >= 2 ? [ent('LWPOLYLINE', { v, closed: false })] : [];
  }
}
// ------------------------------------------------------------------ 사각형 (RECTANG)
class RectTool extends Tool {
  prompt() { return { t: this.pts.length ? '반대쪽 구석 (또는 가로,세로 크기 입력: 예 30,20)' : '첫 구석', inp: 'pt' }; }
  input(s) { if (!this.pts.length) return false; const m = /^\s*(-?[\d.]+)\s*[,x*]\s*(-?[\d.]+)\s*$/.exec(s); if (!m) return false; const b = this.base; this.point(P(b.x + +m[1], b.y + +m[2])); return true; }
  rect(a, b) { return ent('LWPOLYLINE', { v: [{ x: a.x, y: a.y, b: 0 }, { x: b.x, y: a.y, b: 0 }, { x: b.x, y: b.y, b: 0 }, { x: a.x, y: b.y, b: 0 }], closed: true }); }
  point(p) { if (!this.pts.length) { this.pts.push(p); return; } const a = this.base; this.tx('사각형', () => this.add(this.rect(a, p))); this.done(); }
  preview() { return this.base && this.cur ? [this.rect(this.base, this.cur)] : []; }
}
// ------------------------------------------------------------------ 원 (CIRCLE) - 중심·반지름 / 지름 / 2점 / 3점
class CircleTool extends Tool {
  constructor(app, mode) { super(app); this.mode = mode || 'cr'; }
  prompt() {
    const m = this.mode, n = this.pts.length;
    const t = m === '3p' ? ['첫 점', '두 번째 점', '세 번째 점'][n] : m === '2p' ? ['지름의 한 끝', '지름의 다른 끝'][n] : n ? (m === 'cd' ? '지름 (숫자 또는 점)' : '반지름 (숫자 또는 점)') : '중심점';
    return { t, opts: n ? [] : [['cr', '중심·반지름'], ['cd', '중심·지름'], ['2p', '2점'], ['3p', '3점']], inp: n && (m === 'cr' || m === 'cd') ? 'num' : 'pt', sel: m };
  }
  option(k) { this.mode = k; this.pts = []; }
  input(s) { if (this.pts.length !== 1 || (this.mode !== 'cr' && this.mode !== 'cd')) return false; const v = NUM(s); if (!v || v <= 0) return false; this.make(this.pts[0], this.mode === 'cd' ? v / 2 : v); return true; }
  make(c, r) { if (r > 1e-9) this.tx('원', () => this.add(ent('CIRCLE', { c: P(c.x, c.y), r }))); this.done(); }
  calc(p) {
    const m = this.mode, q = this.pts;
    if ((m === 'cr' || m === 'cd') && q.length === 1) return { c: q[0], r: dist(q[0], p) / (m === 'cd' ? 2 : 1) };
    if (m === '2p' && q.length === 1) return { c: lerp(q[0], p, 0.5), r: dist(q[0], p) / 2 };
    if (m === '3p' && q.length === 2) return circle3(q[0], q[1], p);
    return null;
  }
  point(p) {
    const c = this.calc(p);
    if (c) { if ((this.mode === 'cr' || this.mode === 'cd') && this.pts.length === 1 && this.mode === 'cd') c.r = dist(this.pts[0], p) / 2; this.make(c.c, c.r); return; }
    this.pts.push(p);
  }
  preview() { const c = this.cur && this.calc(this.cur); return c ? [ent('CIRCLE', { c: c.c, r: c.r })].concat(this.pts.length ? [ent('LINE', { a: this.pts[0], b: this.cur })] : []) : []; }
}
function circle3(a, b, c) {
  const d = 2 * (a.x * (b.y - c.y) + b.x * (c.y - a.y) + c.x * (a.y - b.y)); if (Math.abs(d) < 1e-12) return null;
  const ux = ((a.x ** 2 + a.y ** 2) * (b.y - c.y) + (b.x ** 2 + b.y ** 2) * (c.y - a.y) + (c.x ** 2 + c.y ** 2) * (a.y - b.y)) / d;
  const uy = ((a.x ** 2 + a.y ** 2) * (c.x - b.x) + (b.x ** 2 + b.y ** 2) * (a.x - c.x) + (c.x ** 2 + c.y ** 2) * (b.x - a.x)) / d;
  const o = P(ux, uy); return { c: o, r: dist(o, a) };
}
HJ.circle3 = circle3;
// ------------------------------------------------------------------ 호 (ARC) - 3점 / 중심·시작·끝
class ArcTool extends Tool {
  constructor(app) { super(app); this.mode = '3p'; }
  prompt() { const n = this.pts.length; return { t: this.mode === '3p' ? ['시작점', '두 번째 점 (호 위)', '끝점'][n] : ['중심점', '시작점', '끝점 (반시계 방향)'][n], opts: n ? [] : [['3p', '3점'], ['cse', '중심·시작·끝']], sel: this.mode, inp: 'pt' }; }
  option(k) { this.mode = k; this.pts = []; }
  calc(p) {
    const q = this.pts;
    if (this.mode === '3p' && q.length === 2) { const c = circle3(q[0], q[1], p); if (!c) return null; let a1 = ang(c.c, q[0]), a2 = ang(c.c, p); const am = ang(c.c, q[1]); if (!HJ.angIn(am, a1, a2)) { const t = a1; a1 = a2; a2 = t; } return { c: c.c, r: c.r, a1: normD(a1 * R2D), a2: normD(a2 * R2D) }; }
    if (this.mode === 'cse' && q.length === 2) { const r = dist(q[0], q[1]); return { c: q[0], r, a1: normD(ang(q[0], q[1]) * R2D), a2: normD(ang(q[0], p) * R2D) }; }
    return null;
  }
  point(p) { const a = this.calc(p); if (a) { this.tx('호', () => this.add(ent('ARC', a))); this.done(); return; } this.pts.push(p); }
  preview() { const a = this.cur && this.calc(this.cur); if (a) return [ent('ARC', a)]; return this.pts.length && this.cur ? [ent('LINE', { a: this.base, b: this.cur })] : []; }
}
// ------------------------------------------------------------------ 다각형 (POLYGON)
class PolygonTool extends Tool {
  constructor(app) { super(app); this.n = app.settings.polyN || 6; this.ins = true; }
  prompt() { return { t: this.pts.length ? (this.ins ? '꼭짓점 위치 (원에 내접)' : '변 가운데 위치 (원에 외접)') : `중심점 · 변 ${this.n}개`, opts: [['N', '변 개수'], ['I', '내접'], ['O', '외접']], sel: this.ins ? 'I' : 'O', inp: this.pts.length ? 'num' : 'pt' }; }
  option(k) { if (k === 'N') this.app.ask('변 개수', String(this.n), v => { const n = parseInt(v, 10); if (n >= 3 && n <= 256) { this.n = n; this.app.settings.polyN = n; this.app.refreshPrompt(); } }); if (k === 'I') this.ins = true; if (k === 'O') this.ins = false; }
  shape(c, p) { const r0 = dist(c, p), a0 = ang(c, p), n = this.n; const r = this.ins ? r0 : r0 / Math.cos(Math.PI / n), off = this.ins ? 0 : Math.PI / n; const v = []; for (let i = 0; i < n; i++) { const q = polar(c, r, a0 + off + i * TAU / n); v.push({ x: q.x, y: q.y, b: 0 }); } return ent('LWPOLYLINE', { v, closed: true }); }
  input(s) { if (!this.pts.length) return false; const r = NUM(s); if (!r) return false; this.point(add(this.base, P(r, 0))); return true; }
  point(p) { if (!this.pts.length) { this.pts.push(p); return; } this.tx('다각형', () => this.add(this.shape(this.base, p))); this.done(); }
  preview() { return this.base && this.cur && dist(this.base, this.cur) > 1e-9 ? [this.shape(this.base, this.cur)] : []; }
}
// ------------------------------------------------------------------ 타원 (ELLIPSE) - 중심 · 장축 끝 · 단축 거리
class EllipseTool extends Tool {
  prompt() { return { t: ['중심점', '한 축의 끝점', '다른 축 길이(반)'][this.pts.length], inp: this.pts.length === 2 ? 'num' : 'pt' }; }
  make(c, a, rb) { const mj = sub(a, c), ra = len(mj); let e; if (rb > ra) e = ent('ELLIPSE', { c, mj: mul(perp(unit(mj)), rb), ratio: ra / rb, t1: 0, t2: TAU }); else e = ent('ELLIPSE', { c, mj, ratio: Math.max(1e-6, rb / ra), t1: 0, t2: TAU }); return e; }
  input(s) { if (this.pts.length !== 2) return false; const v = NUM(s); if (!v) return false; this.tx('타원', () => this.add(this.make(this.pts[0], this.pts[1], v))); this.done(); return true; }
  rb(p) { const c = this.pts[0], u = unit(sub(this.pts[1], c)); return Math.abs(cross(u, sub(p, c))); }
  point(p) { if (this.pts.length < 2) { this.pts.push(p); return; } this.tx('타원', () => this.add(this.make(this.pts[0], this.pts[1], this.rb(p)))); this.done(); }
  preview() { if (this.pts.length === 2 && this.cur) return [this.make(this.pts[0], this.pts[1], Math.max(1e-6, this.rb(this.cur)))]; return this.base && this.cur ? [ent('LINE', { a: this.base, b: this.cur })] : []; }
}
// ------------------------------------------------------------------ 점 (POINT)
class PointTool extends Tool { prompt() { return { t: '점 위치 (계속 찍기)', inp: 'pt' }; } point(p) { this.tx('점', () => this.add(ent('POINT', { p }))); } }
// ------------------------------------------------------------------ 문자 (TEXT) · 여러 줄 문자 (MTEXT)
class TextTool extends Tool {
  constructor(app, multi) { super(app); this.multi = multi; }
  prompt() { return { t: this.multi ? '여러 줄 문자 - 왼쪽 위 위치' : '문자 위치 (왼쪽 아래)', opts: [['H', '높이 ' + HJ.fmt(this.app.settings.textH)], ['R', '각도 ' + HJ.fmt(this.app.settings.textRot || 0)]], inp: 'pt' }; }
  option(k) {
    if (k === 'H') this.app.ask('문자 높이', String(this.app.settings.textH), v => { const h = NUM(v); if (h > 0) { this.app.settings.textH = h; this.app.saveSettings(); this.app.refreshPrompt(); } });
    if (k === 'R') this.app.ask('문자 각도 (°)', String(this.app.settings.textRot || 0), v => { const a = NUM(v); if (a != null) { this.app.settings.textRot = a; this.app.refreshPrompt(); } });
  }
  point(p) {
    const h = this.app.settings.textH, rot = this.app.settings.textRot || 0, lay = this.app.autoLayer('text');
    this.app.askText(this.multi ? '여러 줄 문자' : '문자', '', this.multi, s => {
      if (!s) return;
      this.tx('문자', () => this.add(this.multi ? ent('MTEXT', { p, h, w: 0, attach: 1, rot, s: s.replace(/\r?\n/g, '\\P'), style: 'HJ_KOR' }) : ent('TEXT', { p, h, rot, s, style: 'HJ_KOR', wf: 1, ha: 0, va: 0 }), lay));
    });
  }
}
// ------------------------------------------------------------------ 지시선 (LEADER) + 문자
class LeaderTool extends Tool {
  prompt() { return { t: this.pts.length ? '다음 점 (끝나면 [끝])' : '화살표 끝 (가리킬 곳)', opts: this.pts.length >= 2 ? [['OK', '끝 · 문자 넣기']] : [], inp: 'pt' }; }
  point(p) { this.pts.push(P(p.x, p.y)); }
  option(k) { if (k === 'OK') this.end(); }
  end() {
    if (this.pts.length < 2) { this.done(); return; }
    const pts = this.pts.slice(), last = pts[pts.length - 1], prev = pts[pts.length - 2], right = last.x >= prev.x;
    const h = this.app.settings.textH, lay = this.app.autoLayer('leader');
    this.app.askText('지시선 문자', '', true, s => {
      this.tx('지시선', () => {
        const land = add(last, P((right ? 1 : -1) * h, 0)); pts.push(land);
        this.add(ent('LEADER', { pts, arrow: true }), lay);
        if (s) this.add(ent('MTEXT', { p: add(land, P(right ? h * 0.3 : -h * 0.3, 0)), h, w: 0, attach: right ? 4 : 6, rot: 0, s: s.replace(/\r?\n/g, '\\P'), style: 'HJ_KOR' }), lay);
      });
    });
    this.done();
  }
  preview() { const v = this.pts.slice(); if (this.cur && v.length) v.push(this.cur); return v.length >= 2 ? [ent('LEADER', { pts: v, arrow: true })] : []; }
}
// ------------------------------------------------------------------ 중심 표시 (CENTERMARK) - 원 · 호
class CenterMarkTool extends Tool {
  wants() { return 'ent'; }
  accepts(e) { return e.t === 'CIRCLE' || e.t === 'ARC'; }
  prompt() { return { t: '원 또는 호 고르기 (계속)' }; }
  pick(e) {
    if (!e || (e.t !== 'CIRCLE' && e.t !== 'ARC')) { this.app.toast('원이나 호를 골라 주세요'); return; }
    const c = e.c, L = e.r + Math.max(2, e.r * 0.15), lay = this.app.autoLayer('center');
    this.tx('중심 표시', () => { this.add(ent('LINE', { a: P(c.x - L, c.y), b: P(c.x + L, c.y) }), lay); this.add(ent('LINE', { a: P(c.x, c.y - L), b: P(c.x, c.y + L) }), lay); });
  }
}
// ------------------------------------------------------------------ 해치 (HATCH) - 닫힌 곳 안을 누름
class HatchTool extends Tool {
  constructor(app) { super(app); this.pat = app.settings.hatchPat || 'ANSI31'; this.sc = app.settings.hatchSc || 1; this.ang = 0; }
  prompt() { return { t: '칠할 영역 안을 누르기 (닫힌 윤곽)', opts: [['ANSI31', '빗금'], ['ANSI37', '격자'], ['SOLID', '칠'], ['S', '배율 ' + HJ.fmt(this.sc)], ['A', '각도 ' + HJ.fmt(this.ang)]], sel: this.pat, inp: 'pt' }; }
  option(k) {
    if (['ANSI31', 'ANSI37', 'SOLID'].includes(k)) { this.pat = k; this.app.settings.hatchPat = k; }
    if (k === 'S') this.app.ask('해치 배율', String(this.sc), v => { const s = NUM(v); if (s > 0) { this.sc = s; this.app.settings.hatchSc = s; this.app.refreshPrompt(); } });
    if (k === 'A') this.app.ask('해치 각도 (°)', String(this.ang), v => { const a = NUM(v); if (a != null) { this.ang = a; this.app.refreshPrompt(); } });
  }
  point(p) {
    const loops = HJ.findLoopsAround(this.app, p);
    if (!loops) { this.app.toast('누른 곳을 둘러싼 닫힌 윤곽을 찾지 못했습니다'); return; }
    this.tx('해치', () => this.add(ent('HATCH', { solid: this.pat === 'SOLID', pat: this.pat === 'SOLID' ? 'SOLID' : this.pat, ang: this.ang, sc: this.sc, loops, plines: this.pat === 'SOLID' ? [] : HJ.hatchPatternLines(this.pat, this.ang, this.sc), seeds: [p] }), this.app.autoLayer('hatch')));
  }
}
// 점을 둘러싼 가장 작은 닫힌 고리 (+ 그 안의 섬)
HJ.findLoopsAround = function (app, p) {
  const doc = app.doc, vb = app.ren.viewBox();
  const cand = doc.ents.filter(e => ['LINE', 'ARC', 'CIRCLE', 'LWPOLYLINE', 'ELLIPSE', 'SPLINE'].includes(e.t) && app.isVisible(e) && bbHit(HJ.entBBox(doc, e), vb)).slice(0, 2500);
  const tol = 1e-3 * Math.max(1, 1 / app.view.k);
  // 닫힌 고리 (닫힌 폴리선 · 원 · 타원 · 이어진 선) - 섬(구멍) 찾기용
  const loops = HJ.chainEntities(cand.filter(e => e.t !== 'LWPOLYLINE' || !e.closed), tol);
  for (const e of cand) if (e.t === 'LWPOLYLINE' && e.closed) loops.push({ closed: true, v: e.v.map(v => ({ x: v.x, y: v.y, b: v.b || 0 })) });
  for (const e of cand) if (e.t === 'ELLIPSE') { const pts = HJ.ellipsePts(e, 64); pts.pop(); loops.push({ closed: true, v: pts.map(q => ({ x: q.x, y: q.y, b: 0 })) }); }
  const closed = loops.filter(l => l.closed && l.v.length >= 2).map(l => ({ v: l.v, pts: HJ.loopPts(l.v) }));
  closed.forEach(l => { l.area = Math.abs(HJ.area({ t: 'LWPOLYLINE', v: l.v })); });
  // 바깥 경계: 교차점에서 나눈 선들로 면 찾기 (선이 서로 걸쳐 만든 영역도)
  let outer = null;
  const face = faceAt(splitAtIntersections(cand.filter(e => e.t !== 'ELLIPSE' && e.t !== 'SPLINE')), p, tol);
  if (face) { outer = { v: face, pts: HJ.loopPts(face) }; outer.area = Math.abs(HJ.area({ t: 'LWPOLYLINE', v: face })); }
  { const around = closed.filter(l => HJ.inPoly(p, l.pts)).sort((a, b) => a.area - b.area); if (around[0] && (!outer || around[0].area < outer.area * 0.999)) outer = around[0]; }
  if (!outer) return null;
  const islands = closed.filter(l => l.area < outer.area * 0.999 && HJ.inPoly(l.pts[0], outer.pts) && !HJ.inPoly(p, l.pts));
  // 섬 안의 섬은 빼고 (한 겹만)
  const top = islands.filter(a => !islands.some(b => b !== a && b.area > a.area && HJ.inPoly(a.pts[0], b.pts)));
  return [outer.v].concat(top.map(l => l.v));
};
// 평면 그래프에서 점을 둘러싼 면 (왼쪽으로 가장 꺾이는 길을 따라감)
function faceAt(segs, p, tol) {
  const key = q => Math.round(q.x / tol) + ',' + Math.round(q.y / tol);
  const V = new Map(), E = [];
  const vid = q => { const k = key(q); if (!V.has(k)) V.set(k, { p: P(q.x, q.y), out: [] }); return V.get(k); };
  for (const s of segs) {
    const pcs = HJ.pieces(s);
    for (const q of pcs) {
      let a, b, bulge = 0;
      if (q.k === 'L') { a = q.a; b = q.b; } else { const sw = HJ.arcSweep(q); a = HJ.pieceAt(q, 0); b = HJ.pieceAt(q, 1); bulge = Math.tan(sw / 4); }
      if (dist(a, b) < tol) continue;
      const va = vid(a), vb = vid(b); if (va === vb) continue;
      const e1 = { from: va, to: vb, b: bulge }, e2 = { from: vb, to: va, b: -bulge }; e1.tw = e2; e2.tw = e1;
      va.out.push(e1); vb.out.push(e2); E.push(e1, e2);
    }
  }
  // 끝이 막힌(가지) 선 지우기
  let changed = true;
  while (changed) { changed = false; for (const v of V.values()) { if (v.out.length === 1) { const e = v.out[0]; v.out = []; e.to.out = e.to.out.filter(x => x !== e.tw); e.dead = e.tw.dead = true; changed = true; } } }
  const tanStart = e => { if (!e.b) return unit(sub(e.to.p, e.from.p)); const A = HJ.bulgeArc(e.from.p, e.to.p, e.b); const r = unit(sub(e.from.p, A.c)); return A.ccw ? perp(r) : mul(perp(r), -1); };
  const tanEnd = e => { if (!e.b) return unit(sub(e.to.p, e.from.p)); const A = HJ.bulgeArc(e.from.p, e.to.p, e.b); const r = unit(sub(e.to.p, A.c)); return A.ccw ? perp(r) : mul(perp(r), -1); };
  // 점에서 오른쪽(+x)으로 쏜 선과 가장 가까이 만나는 변
  const ray = { k: 'L', a: p, b: P(p.x + 1e7, p.y) };
  let best = null;
  for (const e of E) {
    if (e.dead || e.used) continue;
    const q = e.b ? (() => { const A = HJ.bulgeArc(e.from.p, e.to.p, e.b); return { k: 'A', c: A.c, r: A.r, s: A.s, e: A.e }; })() : { k: 'L', a: e.from.p, b: e.to.p };
    for (const x of HJ.interPieces(ray, q, false, false)) { const d = x.x - p.x; if (d > 1e-12 && (!best || d < best.d - 1e-12)) best = { d, e, x }; }
  }
  if (!best) return null;
  let start = best.e;
  // 점이 왼쪽에 오게 방향 고르기: 만난 곳의 진행 방향이 위쪽(+y)
  const tAt = (e, x) => { if (!e.b) return unit(sub(e.to.p, e.from.p)); const A = HJ.bulgeArc(e.from.p, e.to.p, e.b); const r = unit(sub(x, A.c)); return A.ccw ? perp(r) : mul(perp(r), -1); };
  if (tAt(start, best.x).y < 0) start = start.tw;
  const loop = []; let e = start, guard = 0;
  do {
    loop.push({ x: e.from.p.x, y: e.from.p.y, b: e.b });
    const v = e.to, back = mul(tanEnd(e), -1), ab = Math.atan2(back.y, back.x);
    let nx = null, nd = Infinity;
    for (const o of v.out) { if (o.dead) continue; const t = tanStart(o); let d = HJ.V.normA(ab - Math.atan2(t.y, t.x)); if (o === e.tw) d = Math.PI * 2; if (d < 1e-9) d = Math.PI * 2 - 1e-9; if (d < nd) { nd = d; nx = o; } }
    if (!nx) return null; e = nx;
  } while (e !== start && ++guard < 20000);
  if (guard >= 20000 || loop.length < 2) return null;
  const pts = HJ.loopPts(loop);
  if (!HJ.inPoly(p, pts)) return null;
  return loop;
}
HJ.faceAt = faceAt;
function bbHit(b, vb) { return HJ.bboxValid(b) && !(b[2] < vb[0] || b[0] > vb[2] || b[3] < vb[1] || b[1] > vb[3]); }
function splitAtIntersections(ents) {   // 선 · 호를 서로의 교차점에서 나눔 (해치 · 3D 경계 찾기용)
  const out = [];
  const pcs = ents.map(e => HJ.pieces(e));
  ents.forEach((e, i) => {
    for (const q of pcs[i]) {
      const ts = [0, 1];
      pcs.forEach((o, j) => { for (const q2 of o) { if (q2 === q) continue; for (const x of HJ.interPieces(q, q2, false, false)) { const n = HJ.nearestOnPiece(q, x); if (n.t > 1e-7 && n.t < 1 - 1e-7) ts.push(n.t); } } void j; });
      ts.sort((a, b) => a - b);
      for (let k = 0; k + 1 < ts.length; k++) {
        if (ts[k + 1] - ts[k] < 1e-9) continue;
        if (q.k === 'L') out.push({ t: 'LINE', a: HJ.pieceAt(q, ts[k]), b: HJ.pieceAt(q, ts[k + 1]) });
        else { const sw = HJ.arcSweep(q); out.push({ t: 'ARC', c: q.c, r: q.r, a1: normD((q.s + sw * ts[k]) * R2D), a2: normD((q.s + sw * ts[k + 1]) * R2D) }); }
      }
    }
  });
  return out;
}
HJ.splitAtIntersections = splitAtIntersections;

// ================================================================== 수정 명령 (선택 → 기준점 → 다음 점)
HJ.Tool.prototype.fresh = function () { return !this.pts || this.pts.length === 0; };   // Ver 3.01: 처음 상태 (끌어서 그리기)
class SelTool extends Tool {   // 고른 객체가 필요한 명령의 바탕
  constructor(app) { super(app); this.sel = null; }
  wants() { return this.sel ? 'point' : 'sel'; }
  selected(ents) { this.sel = ents; }
  ids() { return this.sel.map(e => e.id); }
}
function xformSel(tool, name, m, copy) {
  tool.tx(name, d => {
    for (const e of tool.sel) {
      if (copy) { const c = HJ.clone(e); c.id = 0; delete c.h; if (c.t === 'DIMENSION') { c.blk = null; c.gen = true; } HJ.xformEnt(c, m, d); d.add(c); if (c.t === 'DIMENSION' && !c.blk) HJ.Dim.regen(d, c); }
      else { d.modify(e); HJ.xformEnt(e, m, d); }
    }
  });
}
class MoveTool extends SelTool {
  constructor(app, copy) { super(app); this.copy = copy; }
  prompt() { return { t: this.pts.length ? (this.copy ? '복사할 곳 (계속 찍으면 여러 개)' : '옮길 곳 (또는 거리 입력)') : '기준점', opts: this.copy && this.pts.length ? [['OK', '끝']] : [], inp: 'pt' }; }
  point(p) {
    if (!this.pts.length) { this.pts.push(p); return; }
    const b = this.pts[0], m = M.T(p.x - b.x, p.y - b.y);
    xformSel(this, this.copy ? '복사' : '이동', m, this.copy);
    if (!this.copy) this.done();
  }
  option(k) { if (k === 'OK') this.done(); }
  preview() { if (!this.pts.length || !this.cur) return []; const m = M.T(this.cur.x - this.pts[0].x, this.cur.y - this.pts[0].y); return this.sel.slice(0, 300).map(e => { const c = HJ.clone(e); if (c.t === 'DIMENSION') c.gen = false; HJ.xformEnt(c, m, null); return c; }).concat([ent('LINE', { a: this.pts[0], b: this.cur })]); }
}
class RotateTool extends SelTool {
  constructor(app) { super(app); this.copy = false; }
  prompt() { return { t: this.pts.length ? '회전 각도 (숫자 °, 또는 방향 점)' : '회전 중심', opts: [['CP', this.copy ? '복사 켜짐' : '복사']], sel: this.copy ? 'CP' : '', inp: this.pts.length ? 'num' : 'pt' }; }
  option(k) { if (k === 'CP') this.copy = !this.copy; }
  rot(a) { xformSel(this, '회전', M.R(a * D2R, this.pts[0]), this.copy); this.done(); }
  input(s) { if (!this.pts.length) return false; const a = NUM(s); if (a == null) return false; this.rot(a); return true; }
  point(p) { if (!this.pts.length) { this.pts.push(p); return; } this.rot(ang(this.pts[0], p) * R2D); }
  preview() { if (!this.pts.length || !this.cur) return []; const m = M.R(ang(this.pts[0], this.cur), this.pts[0]); return this.sel.slice(0, 300).map(e => { const c = HJ.clone(e); c.gen = false; HJ.xformEnt(c, m, null); return c; }).concat([ent('LINE', { a: this.pts[0], b: this.cur })]); }
}
class ScaleTool extends SelTool {
  constructor(app) { super(app); this.ref = null; this.copy = false; }
  prompt() {
    if (!this.pts.length) return { t: '기준점', inp: 'pt' };
    if (this.ref === 'pick1') return { t: '참조 길이의 첫 점', inp: 'pt' };
    if (this.ref === 'pick2') return { t: '참조 길이의 두 번째 점', inp: 'pt' };
    if (this.ref === 'new') return { t: `새 길이 (참조 ${HJ.fmt(this.refLen)})`, inp: 'num' };
    return { t: '배율 (숫자)', opts: [['R', '참조 (길이 맞추기)'], ['CP', this.copy ? '복사 켜짐' : '복사']], sel: this.copy ? 'CP' : '', inp: 'num' };
  }
  option(k) { if (k === 'R') this.ref = 'pick1'; if (k === 'CP') this.copy = !this.copy; }
  sc(f) { if (!(f > 0)) return; xformSel(this, '축척', M.S(f, f, this.pts[0]), this.copy); this.done(); }
  input(s) { const v = NUM(s); if (!(v > 0) || !this.pts.length) return false; if (this.ref === 'new') this.sc(v / this.refLen); else this.sc(v); return true; }
  point(p) {
    if (!this.pts.length) { this.pts.push(p); return; }
    if (this.ref === 'pick1') { this.r1 = p; this.ref = 'pick2'; return; }
    if (this.ref === 'pick2') { this.refLen = dist(this.r1, p); this.ref = this.refLen > 1e-12 ? 'new' : 'pick1'; return; }
    if (this.ref === 'new') { this.sc(dist(this.pts[0], p) / this.refLen); return; }
    this.sc(dist(this.pts[0], p) / (this.app.settings.scaleRef || 10));
  }
}
class MirrorTool extends SelTool {
  constructor(app) { super(app); this.keep = true; }
  prompt() { return { t: this.pts.length ? '대칭선의 두 번째 점' : '대칭선의 첫 점', opts: [['K', this.keep ? '원본 남김' : '원본 지움']], sel: '', inp: 'pt' }; }
  option(k) { if (k === 'K') this.keep = !this.keep; }
  point(p) { if (!this.pts.length) { this.pts.push(p); return; } if (dist(this.pts[0], p) < 1e-9) return; xformSel(this, '대칭', M.mirror(this.pts[0], p), this.keep); this.done(); }
  preview() { if (!this.pts.length || !this.cur || dist(this.pts[0], this.cur) < 1e-9) return []; const m = M.mirror(this.pts[0], this.cur); return this.sel.slice(0, 300).map(e => { const c = HJ.clone(e); c.gen = false; HJ.xformEnt(c, m, null); return c; }).concat([ent('LINE', { a: this.pts[0], b: this.cur })]); }
}
class EraseTool extends SelTool {
  selected(ents) { this.tx('지우기', d => { for (const e of ents) d.remove(e); }); this.app.clearSel(); this.done(); }
}
class ExplodeTool extends SelTool {
  selected(ents) {
    let n = 0;
    this.tx('분해', d => {
      for (const e of ents) {
        const parts = explode(d, e); if (!parts) continue;
        d.remove(e); for (const x of parts) { x.id = 0; delete x.h; d.add(x); } n++;
      }
    });
    this.app.toast(n ? `${n}개 분해` : '분해할 수 있는 객체(폴리선 · 블록 · 치수 · 해치 제외)가 없습니다'); this.app.clearSel(); this.done();
  }
}
function explode(doc, e) {
  if (e.t === 'LWPOLYLINE') return HJ.pieces(e).map(q => q.k === 'L' ? ent('LINE', { layer: e.layer, color: e.color, lt: e.lt, lw: e.lw, a: P(q.a.x, q.a.y), b: P(q.b.x, q.b.y) }) : ent('ARC', { layer: e.layer, color: e.color, lt: e.lt, lw: e.lw, c: q.c, r: q.r, a1: normD(q.s * R2D), a2: normD(q.e * R2D) }));
  if (e.t === 'INSERT' || e.t === 'DIMENSION') {
    return HJ.items(doc, e).map(it => { const x = HJ.clone(it.e); x.layer = it.layer; x.color = it.color === 0 ? 256 : it.color; x.lt = String(it.lt).toUpperCase() === 'BYBLOCK' ? 'BYLAYER' : it.lt; x.lw = it.lw === -2 ? -1 : it.lw; if (x.t === 'ATTRIB' || x.t === 'ATTDEF') { x.t = 'TEXT'; delete x.tag; } return x; });
  }
  return null;
}
HJ.explode = explode;
// ------------------------------------------------------------------ 간격띄우기 (OFFSET)
class OffsetTool extends Tool {
  constructor(app) { super(app); this.d = app.settings.offsetD || 5; this.target = null; }
  wants() { return this.target ? 'point' : 'ent'; }
  accepts(e) { return ['LINE', 'CIRCLE', 'ARC', 'LWPOLYLINE', 'ELLIPSE', 'SPLINE'].includes(e.t); }
  prompt() { return this.target ? { t: '띄울 쪽 누르기', inp: 'pt' } : { t: `간격띄울 객체 고르기 · 간격 ${HJ.fmt(this.d)}`, opts: [['D', '간격 바꾸기']], inp: 'num' }; }
  option(k) { if (k === 'D') this.app.ask('간격띄우기 거리', String(this.d), v => { const d = NUM(v); if (d > 0) { this.d = d; this.app.settings.offsetD = d; this.app.saveSettings(); this.app.refreshPrompt(); } }); }
  input(s) { const d = NUM(s); if (!(d > 0)) return false; this.d = d; this.app.settings.offsetD = d; return true; }
  pick(e) { if (!e || !['LINE', 'CIRCLE', 'ARC', 'LWPOLYLINE', 'ELLIPSE', 'SPLINE'].includes(e.t)) { this.app.toast('선 · 원 · 호 · 폴리선을 골라 주세요'); return; } this.target = e; }
  point(p) { const n = HJ.offsetEnt(this.target, this.d, p); if (n) this.tx('간격띄우기', () => this.add(n, this.target.layer)); else this.app.toast('그 거리로는 간격띄우기를 할 수 없습니다'); this.target = null; }
  preview() { if (!this.target || !this.cur) return []; const n = HJ.offsetEnt(this.target, this.d, this.cur); return n ? [n] : []; }
  highlight() { return this.target ? [this.target] : []; }
}
// ------------------------------------------------------------------ 자르기 · 연장 (TRIM · EXTEND) - 모든 객체를 경계로 (빠른 모드)
class TrimTool extends Tool {
  constructor(app, ext) { super(app); this.ext = ext; }
  wants() { return 'ent'; }
  accepts(e) { return ['LINE', 'ARC', 'CIRCLE', 'LWPOLYLINE'].includes(e.t); }
  prompt() { return { t: this.ext ? '늘일 객체의 끝 쪽을 누르기 (계속)' : '잘라 낼 부분을 누르기 (계속)', opts: [['SW', this.ext ? '자르기로' : '연장으로']] }; }
  option(k) { if (k === 'SW') this.ext = !this.ext; }
  pick(e, p) {
    if (!e) return;
    if (!['LINE', 'ARC', 'CIRCLE', 'LWPOLYLINE'].includes(e.t)) { this.app.toast('선 · 호 · 원 · 폴리선만 됩니다'); return; }
    const doc = this.doc, vb = this.app.ren.viewBox();
    const others = doc.ents.filter(o => o !== e && this.app.isVisible(o) && bbHit(HJ.entBBox(doc, o), vb) && o.t !== 'TEXT' && o.t !== 'MTEXT').map(o => HJ.entPieces(doc, o));
    if (this.ext) { const n = HJ.extendEnt(e, p, others); if (!n) { this.app.toast('늘일 경계가 없습니다'); return; } this.tx('연장', d => { d.modify(e); Object.assign(e, n, { id: e.id }); }); return; }
    const r = HJ.trimEnt(e, p, others);
    if (r.erase) { this.tx('자르기', d => d.remove(e)); return; }
    if (!r.res) return;
    this.tx('자르기', d => { d.remove(e); for (const x of r.res) { x.id = 0; delete x.h; d.add(x); } });
  }
}
// ------------------------------------------------------------------ 모깎기 · 모따기 (FILLET · CHAMFER) - 두 선
class FilletTool extends Tool {
  constructor(app, ch) { super(app); this.ch = ch; this.first = null; this.r = ch ? (app.settings.chamD || 1) : (app.settings.filletR || 1); }
  wants() { return 'ent'; }
  accepts(e) { return e.t === 'LINE'; }
  prompt() { return { t: (this.first ? '두 번째 선' : '첫 번째 선') + (this.ch ? ` · 거리 ${HJ.fmt(this.r)}` : ` · 반지름 ${HJ.fmt(this.r)}`), opts: [['R', this.ch ? '거리' : '반지름']], inp: 'num' }; }
  option(k) { if (k === 'R') this.app.ask(this.ch ? '모따기 거리' : '모깎기 반지름', String(this.r), v => this.input(v)); }
  input(s) { const r = NUM(s); if (r == null || r < 0) return false; this.r = r; if (this.ch) this.app.settings.chamD = r; else this.app.settings.filletR = r; this.app.saveSettings(); this.app.refreshPrompt(); return true; }
  pick(e, p) {
    if (!e || e.t !== 'LINE') { this.app.toast('선(LINE)을 골라 주세요'); return; }
    if (!this.first) { this.first = { e, p }; return; }
    if (e === this.first.e) return;
    const A = this.first, B = { e, p };
    const res = this.ch ? HJ.chamferLines(A.e, A.p, B.e, B.p, this.r, this.r) : HJ.filletLines(A.e, A.p, B.e, B.p, this.r);
    if (!res) { this.app.toast('평행한 선은 안 됩니다'); this.first = null; return; }
    this.tx(this.ch ? '모따기' : '모깎기', d => {
      d.modify(A.e); A.e.a = res.l1.a; A.e.b = res.l1.b; d.modify(B.e); B.e.a = res.l2.a; B.e.b = res.l2.b;
      if (res.arc) d.add(ent('ARC', Object.assign({ layer: A.e.layer }, res.arc)));
      if (res.seg) d.add(ent('LINE', { layer: A.e.layer, a: res.seg.a, b: res.seg.b }));
    });
    this.first = null;
  }
  highlight() { return this.first ? [this.first.e] : []; }
}
// ------------------------------------------------------------------ 배열 (ARRAY) - 직사각형 / 원형
class ArrayTool extends SelTool {
  constructor(app) { super(app); this.mode = 'R'; }
  prompt() { return this.mode === 'R' ? { t: '직사각형 배열 - 값을 넣어 주세요', opts: [['R', '직사각형'], ['P', '원형'], ['GO', '값 넣기']], sel: 'R' } : { t: this.pts.length ? '' : '원형 배열 - 중심점', opts: [['R', '직사각형'], ['P', '원형']], sel: 'P', inp: 'pt' }; }
  selected(ents) { super.selected(ents); if (this.mode === 'R') this.option('GO'); }
  option(k) {
    if (k === 'R' || k === 'P') { this.mode = k; this.app.refreshPrompt(); if (k === 'R' && this.sel) this.option('GO'); return; }
    if (k === 'GO' && this.sel) this.app.form('직사각형 배열', [['rows', '행 수', 2], ['cols', '열 수', 3], ['dy', '행 간격 (위 +)', 10], ['dx', '열 간격 (오른쪽 +)', 10]], v => {
      const R = Math.max(1, v.rows | 0), C = Math.max(1, v.cols | 0);
      this.tx('배열', d => { for (let i = 0; i < R; i++) for (let j = 0; j < C; j++) { if (!i && !j) continue; const m = M.T(j * v.dx, i * v.dy); for (const e of this.sel) { const c = HJ.clone(e); c.id = 0; delete c.h; if (c.t === 'DIMENSION') { c.blk = null; } HJ.xformEnt(c, m, null); d.add(c); if (c.t === 'DIMENSION') HJ.Dim.regen(d, c); } } });
      this.done();
    });
  }
  point(p) {
    if (this.mode !== 'P') return;
    this.app.form('원형 배열', [['n', '개수 (원본 포함)', 6], ['a', '채울 각도 (°)', 360]], v => {
      const n = Math.max(2, v.n | 0), A = v.a || 360, step = Math.abs(Math.abs(A) - 360) < 1e-9 ? A / n : A / (n - 1);
      this.tx('원형 배열', d => { for (let i = 1; i < n; i++) { const m = M.R(step * i * D2R, p); for (const e of this.sel) { const c = HJ.clone(e); c.id = 0; delete c.h; if (c.t === 'DIMENSION') c.blk = null; HJ.xformEnt(c, m, null); d.add(c); if (c.t === 'DIMENSION') HJ.Dim.regen(d, c); } } });
      this.done();
    });
  }
}
// ------------------------------------------------------------------ 신축 (STRETCH) - 걸침 창 안의 꼭짓점만 이동
class StretchTool extends Tool {
  constructor(app) { super(app); this.win = null; }
  wants() { return this.win ? 'point' : 'win'; }
  prompt() { return this.win ? { t: this.pts.length ? '옮길 곳' : '기준점', inp: 'pt' } : { t: '늘일 부분을 걸치게 창으로 감싸기 (두 구석 또는 끌기)' }; }
  window(a, b) { this.win = [Math.min(a.x, b.x), Math.min(a.y, b.y), Math.max(a.x, b.x), Math.max(a.y, b.y)]; }
  point(p) {
    if (!this.pts.length) { this.pts.push(p); return; }
    const w = this.win, v = sub(p, this.pts[0]), inW = q => q.x >= w[0] && q.x <= w[2] && q.y >= w[1] && q.y <= w[3];
    this.tx('신축', d => {
      for (const e of d.ents) {
        if (!this.app.isVisible(e) || this.app.isLocked(e)) continue;
        const bb = HJ.entBBox(d, e); if (!HJ.bboxValid(bb) || bb[2] < w[0] || bb[0] > w[2] || bb[3] < w[1] || bb[1] > w[3]) continue;
        const all = bb[0] >= w[0] && bb[2] <= w[2] && bb[1] >= w[1] && bb[3] <= w[3];
        if (all) { d.modify(e); HJ.xformEnt(e, M.T(v.x, v.y), d); continue; }
        if (e.t === 'LINE') { d.modify(e); if (inW(e.a)) e.a = add(e.a, v); if (inW(e.b)) e.b = add(e.b, v); }
        else if (e.t === 'LWPOLYLINE') { d.modify(e); e.v.forEach(q => { if (inW(q)) { q.x += v.x; q.y += v.y; } }); }
        else if (e.t === 'DIMENSION') { let ch = false; d.modify(e); for (const k of ['p10', 'p11', 'p13', 'p14', 'p15', 'p16']) if (e[k] && inW(e[k])) { e[k] = add(e[k], v); ch = true; } if (ch) HJ.Dim.regen(d, e); }
        else if (e.t === 'ARC') { const p1 = polar(e.c, e.r, e.a1 * D2R), p2 = polar(e.c, e.r, e.a2 * D2R); if (inW(p1) && inW(p2)) { d.modify(e); e.c = add(e.c, v); } }
      }
    });
    this.done();
  }
}
// ------------------------------------------------------------------ 특성 일치 (MATCHPROP)
class MatchPropTool extends Tool {
  wants() { return 'ent'; }
  prompt() { return { t: this.src ? '바꿀 객체 고르기 (계속)' : '원본 객체 고르기' }; }
  pick(e) {
    if (!e) return;
    if (!this.src) { this.src = e; return; }
    const s = this.src; this.tx('특성 일치', d => { d.modify(e); e.layer = s.layer; e.color = s.color; e.tc = s.tc; e.lt = s.lt; e.lw = s.lw; e.lts = s.lts; if ((e.t === 'TEXT' || e.t === 'MTEXT') && (s.t === 'TEXT' || s.t === 'MTEXT')) { e.h = s.h; e.style = s.style; } });
  }
  highlight() { return this.src ? [this.src] : []; }
}

// ================================================================== 치수
class DimLinearTool extends Tool {
  constructor(app, mode) { super(app); this.mode = mode || 'auto'; }
  wants() { return this.pts.length ? 'point' : 'both'; }
  prompt() {
    const n = this.pts.length;
    return { t: n === 0 ? '첫 번째 보조선 점 (또는 선을 누르면 그 길이)' : n === 1 ? '두 번째 보조선 점' : '치수선 위치', opts: [['auto', '자동'], ['h', '수평'], ['v', '수직'], ['aligned', '정렬']], sel: this.mode, inp: 'pt' };
  }
  option(k) { this.mode = k; }
  pick(e, p, snapped) {
    if (snapped) { this.point(p); return; }
    if (e && e.t === 'LINE') { this.pts = [P(e.a.x, e.a.y), P(e.b.x, e.b.y)]; return; }
    if (e && (e.t === 'CIRCLE' || e.t === 'ARC') && this.mode === 'auto') { this.app.setTool(new DimRadialTool(this.app, e.t === 'CIRCLE')); this.app.tool.pick(e, p); return; }
    if (e && e.t === 'LWPOLYLINE') { const pc = HJ.pieces(e); let best = null, bd = Infinity; for (const q of pc) { const n = HJ.nearestOnPiece(q, p), d = dist(n.p, p); if (d < bd) { bd = d; best = q; } } if (best && best.k === 'L') { this.pts = [P(best.a.x, best.a.y), P(best.b.x, best.b.y)]; return; } }
    this.point(p);
  }
  point(p) {
    if (this.pts.length < 2) { this.pts.push(P(p.x, p.y)); return; }
    this.tx('치수', d => d.add(HJ.Dim.linear(d, this.pts[0], this.pts[1], p, this.mode)));
    this.pts = [];
  }
  preview() {
    if (this.pts.length === 2 && this.cur) { const tmp = HJ.Dim.linear(this.doc, this.pts[0], this.pts[1], this.cur, this.mode); const out = HJ.items(this.doc, tmp).map(it => it.e); this.doc.blocks.delete(tmp.blk); return out; }
    return this.pts.length === 1 && this.cur ? [ent('LINE', { a: this.pts[0], b: this.cur })] : [];
  }
}
class DimRadialTool extends Tool {
  constructor(app, dia) { super(app); this.dia = dia; this.c = null; }
  wants() { return this.c ? 'point' : 'ent'; }
  accepts(e) { return e.t === 'CIRCLE' || e.t === 'ARC'; }
  prompt() { return { t: this.c ? '치수 문자 위치' : (this.dia ? '지름 치수 - 원 · 호 고르기' : '반지름 치수 - 원 · 호 고르기'), opts: [['R', '반지름'], ['D', '지름']], sel: this.dia ? 'D' : 'R', inp: 'pt' }; }
  option(k) { this.dia = k === 'D'; }
  pick(e, p) { if (!e || (e.t !== 'CIRCLE' && e.t !== 'ARC')) { this.app.toast('원이나 호를 골라 주세요'); return; } this.c = e; this.p = p; }
  point(p) { this.tx('치수', d => d.add(HJ.Dim.radial(d, this.c, this.p, p, this.dia))); this.c = null; }
  preview() { if (!this.c || !this.cur) return []; const tmp = HJ.Dim.radial(this.doc, this.c, this.p, this.cur, this.dia); const out = HJ.items(this.doc, tmp).map(it => it.e); this.doc.blocks.delete(tmp.blk); return out; }
  highlight() { return this.c ? [this.c] : []; }
}
class DimAngTool extends Tool {
  wants() { return this.l2 ? 'point' : 'ent'; }
  accepts(e) { return e.t === 'LINE'; }
  prompt() { return { t: !this.l1 ? '각도 치수 - 첫 번째 선' : !this.l2 ? '두 번째 선' : '치수 호 위치', inp: 'pt' }; }
  pick(e) { if (!e || e.t !== 'LINE') { this.app.toast('선(LINE)을 골라 주세요'); return; } if (!this.l1) this.l1 = e; else if (e !== this.l1) this.l2 = e; }
  point(p) { this.tx('각도 치수', d => d.add(HJ.Dim.angular(d, this.l1, this.l2, p))); this.l1 = this.l2 = null; }
  preview() { if (!this.l2 || !this.cur) return []; const tmp = HJ.Dim.angular(this.doc, this.l1, this.l2, this.cur); const out = HJ.items(this.doc, tmp).map(it => it.e); this.doc.blocks.delete(tmp.blk); return out; }
  highlight() { return [this.l1, this.l2].filter(Boolean); }
}
class DimEditTool extends Tool {   // 치수 고르기 → 편집 창
  wants() { return 'ent'; }
  accepts(e) { return e.t === 'DIMENSION'; }
  prompt() { return { t: '고칠 치수 고르기' }; }
  pick(e) { if (!e || e.t !== 'DIMENSION') { this.app.toast('치수를 골라 주세요'); return; } this.done(); this.app.editDim(e); }
}

// ================================================================== 조회
class DistTool extends Tool {
  prompt() { return { t: this.pts.length ? '두 번째 점' : '거리 - 첫 점', inp: 'pt' }; }
  point(p) {
    if (!this.pts.length) { this.pts.push(p); return; }
    const a = this.pts[0], d = dist(a, p), A = normD(ang(a, p) * R2D);
    this.app.info('거리', `거리 ${HJ.fmt(d, 4)}\nX 방향 ${HJ.fmt(p.x - a.x, 4)} · Y 방향 ${HJ.fmt(p.y - a.y, 4)}\n각도 ${HJ.fmt(A, 3)}°`);
    this.pts = [];
  }
  preview() { return this.base && this.cur ? [ent('LINE', { a: this.base, b: this.cur })] : []; }
}
class AreaTool extends Tool {
  wants() { return this.pts.length ? 'point' : 'both'; }
  prompt() { return { t: this.pts.length ? '다음 점 (끝나면 [계산])' : '면적 - 닫힌 객체를 누르거나 점을 차례로', opts: this.pts.length >= 3 ? [['OK', '계산']] : [], inp: 'pt' }; }
  pick(e, p, snapped) {
    if (!snapped && e && (e.t === 'CIRCLE' || e.t === 'ELLIPSE' || (e.t === 'LWPOLYLINE' && e.closed))) { this.app.info('면적', `면적 ${HJ.fmt(HJ.area(e), 4)}\n둘레 ${HJ.fmt(HJ.entLength(e), 4)}`); return; }
    this.point(p);
  }
  point(p) { this.pts.push(P(p.x, p.y)); }
  option(k) { if (k === 'OK') this.end(); }
  end() { if (this.pts.length >= 3) { const f = { t: 'LWPOLYLINE', v: this.pts.map(q => ({ x: q.x, y: q.y, b: 0 })), closed: true }; this.app.info('면적', `면적 ${HJ.fmt(HJ.area(f), 4)}\n둘레 ${HJ.fmt(HJ.entLength(f), 4)}`); } this.done(); }
  preview() { const v = this.pts.slice(); if (this.cur && v.length) v.push(this.cur); return v.length >= 2 ? [ent('LWPOLYLINE', { v: v.map(q => ({ x: q.x, y: q.y, b: 0 })), closed: v.length > 2 })] : []; }
}
class IdTool extends Tool { prompt() { return { t: '좌표를 볼 점', inp: 'pt' }; } point(p) { this.app.info('좌표', `X ${HJ.fmt(p.x, 4)}\nY ${HJ.fmt(p.y, 4)}`); } }

// ================================================================== 손잡이 편집 (그립)
class GripTool extends Tool {
  // Ver 3.01: 선 가운데 · 폴리선 변 가운데 = 변 밀기 (변과 직각으로, 붙은 선 · 폴리선 끝도 함께 늘어남 - 데스크톱판 EdgePush),
  //   정다각형 중심 = 옮기기, 정다각형 꼭짓점 = 크기 · 회전, 끄는 동안 크기 표시 (가로 50 → 62), 숫자 = 그 크기로
  constructor(app, g) { super(app); this.g = g; this.pts = [g.p]; this.prep(); }
  prep() {
    const e = this.doc.byId(this.g.id), g = this.g; this.push = null; this.att = [];
    if (!e) return;
    let a, b, idx = [];
    if (e.t === 'LINE' && g.k === 'm') { a = e.a; b = e.b; }
    if (e.t === 'LWPOLYLINE' && g.k === 's') { const n = e.v.length; a = e.v[g.i]; b = e.v[(g.i + 1) % n]; idx = [g.i, (g.i + 1) % n]; }
    if (!a) return;
    const u = unit(sub(b, a)); if (!len(u)) return;
    this.push = { n: perp(u), olds: [P(a.x, a.y), P(b.x, b.y)], idx };
    // 붙은 객체 (끝점이 옮길 꼭짓점과 같은 자리)
    if (this.app.settings.gripAttach !== false) {
      const tol = 1e-6 * Math.max(1, len(sub(b, a)));
      for (const o of this.doc.ents) {
        if (o === e || !this.app.isVisible(o) || this.app.isLocked(o)) continue;
        const hits = [];
        if (o.t === 'LINE') { this.push.olds.forEach((q, j) => { if (dist(o.a, q) < tol) hits.push(['a', j]); if (dist(o.b, q) < tol) hits.push(['b', j]); }); }
        else if (o.t === 'LWPOLYLINE') o.v.forEach((v, vi) => this.push.olds.forEach((q, j) => { if (dist(v, q) < tol) hits.push([vi, j]); }));
        if (hits.length) this.att.push({ id: o.id, hits });
      }
    }
  }
  prompt() { return { t: this.live(this.cur || this.g.p) || '손잡이를 옮길 곳 (끌어서 놓기 또는 누르기)', inp: 'pt' }; }
  rectInfo(e) {   // 닫힌 직사각형의 변 → [이름, 마주 보는 변까지 거리, 바깥 방향]
    if (e.t !== 'LWPOLYLINE' || !e.closed || e.v.length !== 4 || e.v.some(v => v.b) || this.g.k !== 's') return null;
    const i = this.g.i, a = e.v[i], b = e.v[(i + 1) % 4], c = e.v[(i + 2) % 4], d = e.v[(i + 3) % 4];
    const u = unit(sub(b, a)), w = unit(sub(c, d)); if (Math.abs(cross(u, w)) > 1e-6) return null;
    const n = perp(u), sd = dot(sub(lerp(a, b, 0.5), c), n), out = sd >= 0 ? n : mul(n, -1);
    const name = Math.abs(u.x) > Math.abs(u.y) ? '세로' : '가로';
    return [name, Math.abs(sd), out];
  }
  amount(p) { return this.push ? dot(sub(p, this.g.p), this.push.n) : 0; }
  live(p) {
    const e = this.doc.byId(this.g.id), g = this.g, f = v => HJ.fmt(v, 3); if (!e || !p) return '';
    if (this.push) { const ri = this.rectInfo(e), d = this.amount(p); if (ri) { const s = Math.sign(dot(ri[2], this.push.n)) || 1; return `변 밀기 · ${ri[0]} ${f(ri[1])} → ${f(ri[1] + s * d)}  (숫자 = 그 ${ri[0]}${this.att.length ? ` · 붙은 객체 ${this.att.length}개 함께` : ''})`; } return `변 밀기 ${f(d)}  (숫자 = 그 거리${this.att.length ? ` · 붙은 객체 ${this.att.length}개 함께` : ''})`; }
    if (e.t === 'LINE' && (g.k === 'a' || g.k === 'b')) { const o = g.k === 'a' ? e.b : e.a; return `선 길이 ${f(dist(e.a, e.b))} → ${f(dist(o, p))}  (숫자 = 그 길이)`; }
    if (e.t === 'CIRCLE' && g.k === 'q') return `반지름 ${f(e.r)} → ${f(dist(e.c, p))} · 지름 ${f(dist(e.c, p) * 2)}  (숫자 = 반지름)`;
    if (e.t === 'ARC' && g.k === 'm') return `반지름 ${f(e.r)} → ${f(dist(e.c, p))}  (숫자 = 반지름)`;
    if (e.t === 'LWPOLYLINE' && g.k === 'v' && regCenter(e)) { const c = regCenter(e); return `정다각형 크기 · 회전 - 외접원 반지름 ${f(dist(c, e.v[0]))} → ${f(dist(c, p))}`; }
    return '';
  }
  input(s) {   // 숫자: 그 크기로
    const v = HJ.UI && HJ.UI.num ? HJ.UI.num(s) : parseFloat(s); if (v == null || !isFinite(v)) return false;
    const e = this.doc.byId(this.g.id), g = this.g, cur = this.cur || this.g.p; if (!e) return false;
    let p = null;
    if (this.push) { const ri = this.rectInfo(e); if (ri) { const s2 = Math.sign(dot(ri[2], this.push.n)) || 1; p = add(this.g.p, mul(this.push.n, s2 * (v - ri[1]))); } else { const sg = Math.sign(this.amount(cur)) || 1; p = add(this.g.p, mul(this.push.n, sg * v)); } }
    else if (e.t === 'LINE' && (g.k === 'a' || g.k === 'b')) { const o = g.k === 'a' ? e.b : e.a, me = g.k === 'a' ? e.a : e.b; p = add(o, mul(unit(sub(me, o)), v)); }
    else if ((e.t === 'CIRCLE' && g.k === 'q') || (e.t === 'ARC' && g.k === 'm')) { if (!(v > 0)) return false; p = add(e.c, mul(unit(sub(this.g.p, e.c)), v)); }
    if (!p) return false; this.point(p); return true;
  }
  apply(e, p, doc) {
    const g = this.g, k = g.k;
    if (this.push && (k === 'm' || k === 's')) {   // 변 밀기
      const d = mul(this.push.n, this.amount(p));
      if (e.t === 'LINE') { e.a = add(e.a, d); e.b = add(e.b, d); }
      else for (const i of this.push.idx) { const v = e.v[i]; e.v[i] = Object.assign({}, v, { x: v.x + d.x, y: v.y + d.y }); }
      return d;
    }
    switch (e.t) {
      case 'LINE': if (k === 'a') e.a = p; else if (k === 'b') e.b = p; else { const v = sub(p, g.p); e.a = add(e.a, v); e.b = add(e.b, v); } break;
      case 'CIRCLE': if (k === 'c') e.c = p; else e.r = Math.max(1e-6, dist(e.c, p)); break;
      case 'ARC': if (k === 'c') e.c = p; else if (k === 'm') e.r = Math.max(1e-6, dist(e.c, p)); else if (k === 's') e.a1 = normD(ang(e.c, p) * R2D); else e.a2 = normD(ang(e.c, p) * R2D); break;
      case 'ELLIPSE': e.c = p; break;
      case 'LWPOLYLINE': {
        if (k === 'pc') { const v = sub(p, g.p); e.v = e.v.map(q => Object.assign({}, q, { x: q.x + v.x, y: q.y + v.y })); break; }
        const c = regCenter(e);
        if (c && k === 'v') { const r0 = dist(c, g.p), r1 = dist(c, p); if (r0 < 1e-12) break; const s = r1 / r0, rot = ang(c, p) - ang(c, g.p), cs = Math.cos(rot), sn = Math.sin(rot); e.v = e.v.map(q => { const dx = (q.x - c.x) * s, dy = (q.y - c.y) * s; return Object.assign({}, q, { x: c.x + dx * cs - dy * sn, y: c.y + dx * sn + dy * cs }); }); break; }
        const v = e.v[g.i]; if (v) e.v[g.i] = Object.assign({}, v, { x: p.x, y: p.y }); break;
      }
      case 'POINT': e.p = p; break;
      case 'TEXT': case 'MTEXT': case 'INSERT': { const v = sub(p, g.p); HJ.xformEnt(e, M.T(v.x, v.y), doc); break; }
      case 'DIMENSION': if (k === 'p11') { e.p11 = p; e.f70 = (e.f70 || 0) | 128; } else e[k] = p; HJ.Dim.regen(doc, e); break;
      case 'LEADER': e.pts[g.i] = p; break;
      default: { const v = sub(p, g.p); HJ.xformEnt(e, M.T(v.x, v.y), doc); }
    }
    return null;
  }
  moveAttached(o, d) {   // 붙은 객체의 끝을 같이 옮김
    const a = this.att.find(x => x.id === o.id); if (!a) return;
    for (const [w] of a.hits) { if (w === 'a') o.a = add(o.a, d); else if (w === 'b') o.b = add(o.b, d); else { const v = o.v[w]; o.v[w] = Object.assign({}, v, { x: v.x + d.x, y: v.y + d.y }); } }
  }
  point(p) {
    const e = this.doc.byId(this.g.id);
    if (e) this.tx('손잡이 편집', d => { d.modify(e); const dv = this.apply(e, P(p.x, p.y), d); if (dv && this.att.length) for (const a of this.att) { const o = d.byId(a.id); if (o) { d.modify(o); this.moveAttached(o, dv); } } });
    this.done();
  }
  preview() {
    const e = this.doc.byId(this.g.id); if (!e || !this.cur) return [];
    const c = HJ.clone(e);
    if (c.t === 'DIMENSION') { const tmp = this.doc; const keep = c.blk; c.blk = null; this.apply(c, this.cur, tmp); const out = HJ.items(tmp, c).map(it => it.e); tmp.blocks.delete(c.blk); c.blk = keep; return out; }
    const dv = this.apply(c, this.cur, null), out = [c];
    if (dv) for (const a of this.att.slice(0, 50)) { const o = this.doc.byId(a.id); if (!o) continue; const oc = HJ.clone(o); this.moveAttached(oc, dv); out.push(oc); }
    return out;
  }
}
// Ver 3.01: 폴리선 변 가운데 (호 변은 호의 가운데)
function segMid(a, b) { const m = lerp(a, b, 0.5), bu = a.b || 0; if (!bu) return P(m.x, m.y); const u = unit(sub(b, a)), c = dist(a, b); return add(m, mul(P(u.y, -u.x), bu * c / 2)); }
// 정다각형이면 중심
function regCenter(e) {
  if (!e.closed || e.v.length < 3 || e.v.some(v => v.b)) return null;
  const n = e.v.length, c = P(e.v.reduce((s, v) => s + v.x, 0) / n, e.v.reduce((s, v) => s + v.y, 0) / n), r0 = dist(c, e.v[0]), s0 = dist(e.v[0], e.v[1]);
  for (let i = 0; i < n; i++) { if (Math.abs(dist(c, e.v[i]) - r0) > 1e-6 * Math.max(1, r0) || Math.abs(dist(e.v[i], e.v[(i + 1) % n]) - s0) > 1e-6 * Math.max(1, s0)) return null; }
  return c;
}
HJ.segMid = segMid; HJ.regCenter = regCenter;
// 객체의 손잡이 목록
HJ.grips = function (e) {
  const g = (k, p, i) => ({ id: e.id, k, p, i });
  switch (e.t) {
    case 'LINE': return [g('a', e.a), g('b', e.b), g('m', lerp(e.a, e.b, 0.5))];
    case 'CIRCLE': return [g('c', e.c), g('q', P(e.c.x + e.r, e.c.y)), g('q', P(e.c.x, e.c.y + e.r)), g('q', P(e.c.x - e.r, e.c.y)), g('q', P(e.c.x, e.c.y - e.r))];
    case 'ARC': { const sw = normA((e.a2 - e.a1) * D2R) || TAU; return [g('c', e.c), g('s', polar(e.c, e.r, e.a1 * D2R)), g('e', polar(e.c, e.r, e.a2 * D2R)), g('m', polar(e.c, e.r, e.a1 * D2R + sw / 2))]; }
    case 'ELLIPSE': return [g('c', e.c)];
    case 'LWPOLYLINE': {   // Ver 3.01: 꼭짓점 + 변 가운데 (변 밀기) + 정다각형 중심 (데스크톱판과 같음)
      const n = e.v.length, out = e.v.map((v, i) => g('v', P(v.x, v.y), i));
      for (let i = 0; i < (e.closed ? n : n - 1); i++) out.push(g('s', segMid(e.v[i], e.v[(i + 1) % n]), i));
      const rc = regCenter(e); if (rc) out.push(g('pc', rc));
      return out;
    }
    case 'POINT': return [g('p', e.p)];
    case 'TEXT': return [g('p', (e.ha || e.va) && e.p2 ? e.p2 : e.p)];
    case 'MTEXT': case 'INSERT': return [g('p', e.p)];
    case 'LEADER': return e.pts.map((p, i) => g('v', p, i));
    case 'DIMENSION': return ['p13', 'p14', 'p10', 'p11', 'p15', 'p16'].filter(k => e[k] && !(k === 'p10' && (e.dt === 4 || e.dt === 3) && false)).map(k => g(k, e[k]));
    default: return [];
  }
};

// ================================================================== 명령 표 (메뉴 · 도구 막대 · 명령어)
HJ.COMMANDS = [
  // id, 묶음, 이름, 아이콘, 별칭, 만드는 함수
  ['LINE', 'draw', '선', 'line', ['L'], a => new LineTool(a)],
  ['PLINE', 'draw', '폴리선', 'pline', ['PL'], a => new PlineTool(a)],
  ['RECTANG', 'draw', '사각형', 'rect', ['REC'], a => new RectTool(a)],
  ['CIRCLE', 'draw', '원', 'circle', ['C'], a => new CircleTool(a)],
  ['ARC', 'draw', '호', 'arc', ['A'], a => new ArcTool(a)],
  ['POLYGON', 'draw', '다각형', 'polygon', ['POL'], a => new PolygonTool(a)],
  ['ELLIPSE', 'draw', '타원', 'ellipse', ['EL'], a => new EllipseTool(a)],
  ['POINT', 'draw', '점', 'point', ['PO'], a => new PointTool(a)],
  ['CENTERMARK', 'draw', '중심 표시', 'cmark', ['CM', 'DIMCENTER'], a => new CenterMarkTool(a)],
  ['HATCH', 'draw', '해치', 'hatch', ['H', 'BH'], a => new HatchTool(a)],
  ['MOVE', 'modify', '이동', 'move', ['M'], a => new MoveTool(a)],
  ['COPY', 'modify', '복사', 'copy', ['CO', 'CP'], a => new MoveTool(a, true)],
  ['ROTATE', 'modify', '회전', 'rotate', ['RO'], a => new RotateTool(a)],
  ['MIRROR', 'modify', '대칭', 'mirror', ['MI'], a => new MirrorTool(a)],
  ['SCALE', 'modify', '축척', 'scale', ['SC'], a => new ScaleTool(a)],
  ['OFFSET', 'modify', '간격띄우기', 'offset', ['O'], a => new OffsetTool(a)],
  ['TRIM', 'modify', '자르기', 'trim', ['TR'], a => new TrimTool(a, false)],
  ['EXTEND', 'modify', '연장', 'extend', ['EX'], a => new TrimTool(a, true)],
  ['FILLET', 'modify', '모깎기', 'fillet', ['F'], a => new FilletTool(a, false)],
  ['CHAMFER', 'modify', '모따기', 'chamfer', ['CHA'], a => new FilletTool(a, true)],
  ['ARRAY', 'modify', '배열', 'array', ['AR'], a => new ArrayTool(a)],
  ['STRETCH', 'modify', '신축', 'stretch', ['S'], a => new StretchTool(a)],
  ['EXPLODE', 'modify', '분해', 'explode', ['X'], a => new ExplodeTool(a)],
  ['MATCHPROP', 'modify', '특성 일치', 'match', ['MA'], a => new MatchPropTool(a)],
  ['ERASE', 'modify', '지우기', 'erase', ['E'], a => new EraseTool(a)],
  ['DIM', 'dim', '치수 (자동)', 'dim', ['D', 'DLI', 'DIMLINEAR'], a => new DimLinearTool(a, 'auto')],
  ['DIMALIGNED', 'dim', '정렬 치수', 'dimali', ['DAL'], a => new DimLinearTool(a, 'aligned')],
  ['DIMRADIUS', 'dim', '반지름', 'dimrad', ['DRA'], a => new DimRadialTool(a, false)],
  ['DIMDIAMETER', 'dim', '지름', 'dimdia', ['DDI'], a => new DimRadialTool(a, true)],
  ['DIMANGULAR', 'dim', '각도', 'dimang', ['DAN'], a => new DimAngTool(a)],
  ['DIMEDIT', 'dim', '치수 편집 · 공차', 'dimedit', ['DED', 'DIMTOL', 'DTOL', 'DIMGEOM'], a => new DimEditTool(a)],
  ['TEXT', 'annot', '문자', 'text', ['T', 'DT'], a => new TextTool(a, false)],
  ['MTEXT', 'annot', '여러 줄 문자', 'mtext', ['MT'], a => new TextTool(a, true)],
  ['LEADER', 'annot', '지시선', 'leader', ['LE', 'QLEADER'], a => new LeaderTool(a)],
  ['DIST', 'query', '거리', 'dist', ['DI'], a => new DistTool(a)],
  ['AREA', 'query', '면적', 'area', ['AA'], a => new AreaTool(a)],
  ['ID', 'query', '좌표', 'id', [], a => new IdTool(a)],
];
HJ.Tools = { LineTool, GripTool, TrimTool, OffsetTool, DimLinearTool, DimRadialTool, SelTool, MoveTool };
})();
