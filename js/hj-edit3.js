/* HJ-CAD Mobile - 3차판 수정 · 편집 명령 (데스크톱판 HJ-CAD 와 같은 명령)
   Ver 3.00 (2026-12-31 15:25 최초 작성) 작성자: Lee Ho Jeong
   수정: 끊기 · 결합 · 길이 조정 · 정렬 · 폴리선 편집 · 꼭짓점 편집 · 다중 간격띄우기 · 그리기 순서 · 중복 객체 정리 · 평행·대칭 정리
   편집: 잘라내기 · 복사 · 붙여넣기 · 기준점 복사 · 원래 자리 붙여넣기 · 되살리기(OOPS) · 선택 해제 · 빠른 선택 · 유사 객체 선택 · 찾기 및 바꾸기 · 문자 수정 */
(function () {
'use strict';
const HJ = window.HJ; const { P, add, sub, mul, dot, cross, len, dist, unit, perp, lerp, ang, polar, normA, normD } = HJ.V;
const D2R = HJ.D2R, R2D = HJ.R2D, TAU = Math.PI * 2, M = HJ.M;
const G = HJ.G3, ent = G.ent, NUM = HJ.UI.num, esc = HJ.esc;
const Tool = HJ.Tool, SelTool = HJ.Tools.SelTool;
const fresh = e => { const c = HJ.clone(e); c.id = 0; delete c.h; return c; };

// ================================================================== 끊기 (BREAK) - 두 점 사이 지우기 / 한 점에서 나누기
function breakEnt(e, p1, p2) {   // → 남는 객체 목록 (null = 못 함)
  const keep = [];
  if (e.t === 'LINE') {
    let t1 = HJ.paramOf(e, p1), t2 = HJ.paramOf(e, p2); t1 = Math.max(0, Math.min(1, t1)); t2 = Math.max(0, Math.min(1, t2)); if (t1 > t2) [t1, t2] = [t2, t1];
    if (t1 > 1e-9) keep.push(Object.assign(fresh(e), { b: lerp(e.a, e.b, t1) }));
    if (t2 < 1 - 1e-9) keep.push(Object.assign(fresh(e), { a: lerp(e.a, e.b, t2) }));
    return keep;
  }
  if (e.t === 'ARC') {
    const sw = normA((e.a2 - e.a1) * D2R) || TAU; let s1 = HJ.paramOf(e, p1), s2 = HJ.paramOf(e, p2);
    const cl = s => s > sw ? (s - sw < (TAU - s) ? sw : 0) : s; s1 = cl(s1); s2 = cl(s2); if (s1 > s2) [s1, s2] = [s2, s1];
    const a1 = e.a1 * D2R;
    if (s1 > 1e-9) keep.push(Object.assign(fresh(e), { a2: normD((a1 + s1) * R2D) }));
    if (s2 < sw - 1e-9) keep.push(Object.assign(fresh(e), { a1: normD((a1 + s2) * R2D) }));
    return keep;
  }
  if (e.t === 'CIRCLE') {   // 첫 점에서 반시계로 둘째 점까지 지움
    const a1 = ang(e.c, p1), a2 = ang(e.c, p2); if (Math.abs(normA(a2 - a1)) < 1e-9) return null;
    return [Object.assign(fresh(e), { t: 'ARC', a1: normD(a2 * R2D), a2: normD(a1 * R2D) })];
  }
  if (e.t === 'LWPOLYLINE') {
    const n = e.closed ? e.v.length : e.v.length - 1; let s1 = HJ.paramOf(e, p1), s2 = HJ.paramOf(e, p2);
    if (!e.closed) { if (s1 > s2) [s1, s2] = [s2, s1]; if (s1 > 1e-9) keep.push(HJ.polySub(e, 0, s1)); if (s2 < n - 1e-9) keep.push(HJ.polySub(e, s2, n)); return keep.map(x => Object.assign(x, { id: 0 })); }
    if (Math.abs(s2 - s1) < 1e-9) { const o = Object.assign(HJ.polySub(e, s1, s1 + n), { id: 0 }); return [o]; }
    return [Object.assign(HJ.polySub(e, s2, s2 < s1 ? s1 : s1 + n), { id: 0 })];
  }
  return null;
}
HJ.breakEnt = breakEnt;
class BreakTool extends Tool {
  constructor(app, atPoint) { super(app); this.target = null; this.p1 = null; this.atPoint = atPoint; this.first = false; }
  wants() { return this.target ? 'point' : 'ent'; }
  accepts(e) { return ['LINE', 'ARC', 'CIRCLE', 'LWPOLYLINE'].includes(e.t); }
  prompt() {
    if (!this.target) return { t: this.atPoint ? '나눌 객체 고르기' : '끊을 객체 고르기 (누른 곳이 첫 끊기 점)' };
    if (this.atPoint) return { t: '나눌 점', inp: 'pt' };
    return { t: this.p1 ? '두 번째 끊기 점 (같은 점 = 나누기만)' : '첫 끊기 점', opts: this.p1 ? [['@', '그 점에서 나누기']] : [], inp: 'pt' };
  }
  pick(e, p) { if (!e || !this.accepts(e)) { this.app.toast('선 · 호 · 원 · 폴리선을 골라 주세요'); return; } this.target = e; if (!this.atPoint) this.p1 = HJ.nearestOnEnt ? HJ.nearestOnEnt(e, p) : p; }
  option(k) { if (k === '@' && this.p1) this.point(this.p1); }
  point(p) {
    if (this.atPoint || !this.p1) { if (!this.atPoint) { this.p1 = p; return; } }
    const p1 = this.atPoint ? p : this.p1, e = this.target;
    if (e.t === 'CIRCLE' && dist(p1, p) < 1e-9) { this.app.toast('원은 한 점에서 나눌 수 없습니다 (두 점을 주세요)'); return; }
    const r = breakEnt(e, p1, p); if (!r) { this.app.toast('끊을 수 없습니다'); return; }
    this.tx(this.atPoint || dist(p1, p) < 1e-9 ? '나누기' : '끊기', d => { d.remove(e); for (const x of r) d.add(x); });
    this.done();
  }
  highlight() { return this.target ? [this.target] : []; }
}

// ================================================================== 결합 (JOIN) - 같은 직선 위의 선 / 같은 원의 호 / 끝이 이어진 선 · 호 · 폴리선
function joinEnts(doc, ents, tol) {
  tol = tol || 1e-6; const out = [], used = new Set();
  // 1) 같은 직선 위의 선 → 하나
  const lines = ents.filter(e => e.t === 'LINE');
  for (const a of lines) {
    if (used.has(a)) continue; const u = unit(sub(a.b, a.a)); if (!len(u)) continue;
    const grp = [a]; let grew = true;
    while (grew) { grew = false; for (const b of lines) { if (used.has(b) || grp.includes(b)) continue; const v = unit(sub(b.b, b.a)); if (Math.abs(cross(u, v)) > 1e-7 || Math.abs(cross(u, sub(b.a, a.a))) > tol) continue;
      const ts = grp.flatMap(g => [dot(sub(g.a, a.a), u), dot(sub(g.b, a.a), u)]), lo = Math.min(...ts), hi = Math.max(...ts), b0 = dot(sub(b.a, a.a), u), b1 = dot(sub(b.b, a.a), u);
      if (Math.max(b0, b1) >= lo - tol && Math.min(b0, b1) <= hi + tol) { grp.push(b); grew = true; } } }
    if (grp.length > 1) { const ts = grp.flatMap(g => [dot(sub(g.a, a.a), u), dot(sub(g.b, a.a), u)]); grp.forEach(g => used.add(g)); out.push({ from: grp, to: [Object.assign(fresh(a), { a: add(a.a, mul(u, Math.min(...ts))), b: add(a.a, mul(u, Math.max(...ts))) })] }); }
  }
  // 2) 같은 원 위의 호 → 하나 (빈틈이 없으면 원)
  const arcs = ents.filter(e => e.t === 'ARC' && !used.has(e));
  for (const a of arcs) {
    if (used.has(a)) continue; const grp = arcs.filter(b => !used.has(b) && dist(b.c, a.c) < tol && Math.abs(b.r - a.r) < tol); if (grp.length < 2) continue;
    // 반시계로 이어 붙임
    let s = a.a1, e2 = a.a2; const rest = grp.filter(g => g !== a); let grew = true;
    while (grew) { grew = false; for (const g of rest) { if (used.has(g) || g._j) continue; if (Math.abs(normD(g.a1 - e2)) < 1e-6 || Math.abs(normD(g.a1 - e2) - 360) < 1e-6) { e2 = g.a2; g._j = 1; grew = true; } else if (Math.abs(normD(s - g.a2)) < 1e-6 || Math.abs(normD(s - g.a2) - 360) < 1e-6) { s = g.a1; g._j = 1; grew = true; } } }
    const joined = [a].concat(rest.filter(g => g._j)); rest.forEach(g => delete g._j);
    if (joined.length < 2) continue; joined.forEach(g => used.add(g));
    const full = Math.abs(normD(e2 - s)) < 1e-6;
    out.push({ from: joined, to: [full ? Object.assign(fresh(a), { t: 'CIRCLE', a1: undefined, a2: undefined }) : Object.assign(fresh(a), { a1: s, a2: e2 })] });
  }
  // 3) 끝이 이어진 것 → 폴리선
  const rest = ents.filter(e => !used.has(e) && ['LINE', 'ARC', 'LWPOLYLINE'].includes(e.t));
  if (rest.length >= 2) {
    const loops = HJ.chainEntities(rest, Math.max(tol, 1e-4));
    const pl = loops.filter(l => l.v.length >= 3 || l.closed);
    if (pl.length && pl.length < rest.length) out.push({ from: rest, to: loops.map(l => Object.assign(ent('LWPOLYLINE', { v: l.v, closed: l.closed }), G.props(rest[0]))) });
  }
  return out;
}
class JoinTool extends SelTool {
  selected(ents) {
    const r = joinEnts(this.doc, ents, this.app.settings.joinTol || 1e-6);
    if (!r.length) { this.app.toast('결합할 수 있는 객체가 없습니다 (같은 직선 · 같은 원 · 끝이 맞닿은 객체)'); this.done(); return; }
    let n = 0; this.tx('결합', d => { for (const g of r) { for (const e of g.from) d.remove(e); for (const x of g.to) { d.add(x); } n += g.from.length; } });
    this.app.clearSel(); this.app.toast(`${n}개를 ${r.reduce((a, g) => a + g.to.length, 0)}개로 결합했습니다`); this.done();
  }
}

// ================================================================== 길이 조정 (LENGTHEN) - 증분 · 퍼센트 · 전체 · 끌기
function entLen(e) { if (e.t === 'ARC') return e.r * (normA((e.a2 - e.a1) * D2R) || TAU); return HJ.entLength(e); }
function setEndLen(e, nearB, L) {   // 누른 쪽 끝을 움직여 전체 길이 L
  if (!(L > 1e-9)) return null; const n = HJ.clone(e);
  if (e.t === 'LINE') { const u = unit(sub(e.b, e.a)); if (nearB) n.b = add(e.a, mul(u, L)); else n.a = sub(e.b, mul(u, L)); return n; }
  if (e.t === 'ARC') { const sw = L / e.r; if (sw >= TAU) return null; if (nearB) n.a2 = normD(e.a1 + sw * R2D); else n.a1 = normD(e.a2 - sw * R2D); return n; }
  if (e.t === 'LWPOLYLINE' && !e.closed) {   // 끝 조각을 늘이거나 줄임
    const L0 = HJ.entLength(e), dL = L - L0, v = n.v, last = nearB ? v.length - 1 : 0, prev = nearB ? v.length - 2 : 1;
    const a = v[prev], b = v[last], segL = dist(a, b);
    if ((nearB ? v[prev].b : v[0].b)) return null;
    if (segL + dL <= 1e-9) return null; const u = unit(sub(b, a)), q = add(a, mul(u, segL + dL)); v[last] = Object.assign({}, v[last], { x: q.x, y: q.y }); return n;
  }
  return null;
}
class LengthenTool extends Tool {
  constructor(app) { super(app); const s = app.settings; this.mode = s.lenMode || 'DE'; this.val = s.lenVal != null ? s.lenVal : 5; this.dyn = null; }
  wants() { return this.dyn ? 'point' : 'ent'; }
  accepts(e) { return ['LINE', 'ARC', 'LWPOLYLINE'].includes(e.t); }
  prompt() {
    if (this.dyn) return { t: '새 끝점 위치', inp: 'pt' };
    const lab = { DE: `증분 ${HJ.fmt(this.val)}`, P: `퍼센트 ${HJ.fmt(this.val)}%`, T: `전체 ${HJ.fmt(this.val)}`, DY: '끌기' }[this.mode];
    return { t: `늘일 · 줄일 끝 쪽을 누르기 (계속) · ${lab}`, opts: [['DE', '증분'], ['P', '퍼센트'], ['T', '전체'], ['DY', '끌기'], ['V', '값']], sel: this.mode, inp: 'num' };
  }
  option(k) {
    if (k === 'V') { this.app.ask(this.mode === 'P' ? '퍼센트 (%)' : this.mode === 'T' ? '전체 길이' : '늘일 길이 (음수 = 줄임)', String(this.val), v => this.input(v)); return; }
    this.mode = k; this.app.settings.lenMode = k; this.app.saveSettings();
    if (k !== 'DY') this.option('V');
  }
  input(s) { const v = NUM(s); if (v == null) return false; this.val = v; this.app.settings.lenVal = v; this.app.saveSettings(); this.app.refreshPrompt(); return true; }
  newLen(L0) { return this.mode === 'DE' ? L0 + this.val : this.mode === 'P' ? L0 * this.val / 100 : this.val; }
  pick(e, p) {
    if (!e || !this.accepts(e)) { this.app.toast('선 · 호 · 열린 폴리선을 골라 주세요'); return; }
    const ends = HJ.pieces(e), a = HJ.pieceAt(ends[0], 0), b = HJ.pieceAt(ends[ends.length - 1], 1), nearB = dist(p, b) < dist(p, a);
    if (this.mode === 'DY') { this.dyn = { e, nearB }; return; }
    const n = setEndLen(e, nearB, this.newLen(entLen(e))); if (!n) { this.app.toast('그 길이로는 바꿀 수 없습니다'); return; }
    this.tx('길이 조정', d => { d.modify(e); Object.assign(e, n, { id: e.id }); });
  }
  dynLen(p) { const { e, nearB } = this.dyn; if (e.t === 'LINE') { const o = nearB ? e.a : e.b, u = unit(sub(nearB ? e.b : e.a, o)); return dot(sub(p, o), u); } if (e.t === 'ARC') { return e.r * (nearB ? normA(ang(e.c, p) - e.a1 * D2R) : normA(e.a2 * D2R - ang(e.c, p))); } const L0 = HJ.entLength(e); return L0 + dot(sub(p, nearB ? HJ.pieceAt(HJ.pieces(e).slice(-1)[0], 1) : HJ.pieceAt(HJ.pieces(e)[0], 0)), unit(sub(nearB ? e.v[e.v.length - 1] : e.v[0], nearB ? e.v[e.v.length - 2] : e.v[1]))); }
  point(p) { const { e, nearB } = this.dyn; const n = setEndLen(e, nearB, this.dynLen(p)); if (n) this.tx('길이 조정', d => { d.modify(e); Object.assign(e, n, { id: e.id }); }); this.dyn = null; }
  preview() { if (!this.dyn || !this.cur) return []; const n = setEndLen(this.dyn.e, this.dyn.nearB, this.dynLen(this.cur)); return n ? [n] : []; }
  highlight() { return this.dyn ? [this.dyn.e] : []; }
}

// ================================================================== 정렬 (ALIGN) - 원본 점 2개 → 대상 점 2개 (옮기고 돌리고, 필요하면 축척)
class AlignTool extends SelTool {
  constructor(app) { super(app); this.scale = false; }
  prompt() { const n = this.pts.length; return { t: ['첫 원본 점', '첫 대상 점', '두 번째 원본 점 (Enter = 옮기기만)', '두 번째 대상 점'][n] || '', opts: [['S', this.scale ? '축척 맞춤 켜짐' : '축척 맞춤']], sel: this.scale ? 'S' : '', inp: 'pt' }; }
  option(k) { if (k === 'S') this.scale = !this.scale; }
  matrix(pts) {
    const [s1, d1, s2, d2] = pts; if (!s2) return M.T(d1.x - s1.x, d1.y - s1.y);
    const a = ang(d1, d2) - ang(s1, s2), k = this.scale && dist(s1, s2) > 1e-12 ? dist(d1, d2) / dist(s1, s2) : 1;
    return M.mul(M.T(d1.x, d1.y), M.mul(M.R(a), M.mul(M.S(k, k), M.T(-s1.x, -s1.y))));
  }
  apply(pts) { const m = this.matrix(pts); this.tx('정렬', d => { for (const e of this.sel) { d.modify(e); HJ.xformEnt(e, m, d); if (e.t === 'DIMENSION') HJ.Dim.regen(d, e); } }); this.done(); }
  point(p) { this.pts.push(P(p.x, p.y)); if (this.pts.length === 4) this.apply(this.pts); }
  end() { if (this.pts.length >= 2) this.apply(this.pts.slice(0, 2)); else this.done(); }
  get base() { return this.pts.length ? this.pts[this.pts.length - 1] : null; }
  preview() {
    if (!this.cur || this.pts.length < 1) return [];
    const pts = this.pts.concat([this.cur]); if (pts.length === 3) return [ent('LINE', { a: this.pts[0], b: this.pts[1] }), ent('LINE', { a: this.pts[2] || this.cur, b: this.cur })];
    if (pts.length !== 2 && pts.length !== 4) return [ent('LINE', { a: this.base, b: this.cur })];
    const m = this.matrix(pts); return this.sel.slice(0, 200).map(e => { const c = HJ.clone(e); c.gen = false; HJ.xformEnt(c, m, null); return c; });
  }
}

// ================================================================== 폴리선 편집 (PEDIT)
function toPline(e) {
  if (e.t === 'LINE') return Object.assign(ent('LWPOLYLINE', { v: [{ x: e.a.x, y: e.a.y, b: 0 }, { x: e.b.x, y: e.b.y, b: 0 }], closed: false }), G.props(e));
  if (e.t === 'ARC') { const s = e.a1 * D2R, sw = normA((e.a2 - e.a1) * D2R) || TAU, a = polar(e.c, e.r, s), b = polar(e.c, e.r, s + sw); return Object.assign(ent('LWPOLYLINE', { v: [{ x: a.x, y: a.y, b: Math.tan(sw / 4) }, { x: b.x, y: b.y, b: 0 }], closed: false }), G.props(e)); }
  return null;
}
HJ.toPline = toPline;
class PEditTool extends Tool {
  constructor(app) { super(app); this.pl = null; this.joining = false; }
  wants() { return this.joining ? 'sel' : this.pl ? 'none' : 'ent'; }
  accepts(e) { return ['LWPOLYLINE', 'LINE', 'ARC'].includes(e.t); }
  prompt() {
    if (!this.pl) return { t: '고칠 폴리선 (선 · 호를 고르면 폴리선으로 바꿈)' };
    const c = this.pl.closed;
    return { t: `폴리선 편집 - 꼭짓점 ${this.pl.v.length}개${c ? ' · 닫힘' : ''}`, opts: [[c ? 'O' : 'C', c ? '열기' : '닫기'], ['J', '결합'], ['W', '폭'], ['S', '스플라인으로'], ['D', '곡선 풀기'], ['R', '방향 뒤집기'], ['X', '끝']] };
  }
  pick(e) {
    if (!e || !this.accepts(e)) { this.app.toast('폴리선 · 선 · 호를 골라 주세요'); return; }
    if (e.t !== 'LWPOLYLINE') { const n = toPline(e); this.tx('폴리선으로 바꾸기', d => { d.remove(e); d.add(n); }); this.pl = n; } else this.pl = e;
  }
  edit(name, fn) { const e = this.pl; this.tx(name, d => { d.modify(e); fn(e); }); }
  option(k) {
    const e = this.pl; if (!e) return;
    if (k === 'C') this.edit('폴리선 닫기', x => { x.closed = true; });
    if (k === 'O') this.edit('폴리선 열기', x => { x.closed = false; });
    if (k === 'D') this.edit('곡선 풀기', x => { x.v = x.v.map(v => Object.assign({}, v, { b: 0 })); });
    if (k === 'R') this.edit('방향 뒤집기', x => { const v = x.v, n = v.length, out = []; for (let i = n - 1; i >= 0; i--) { const bPrev = x.closed ? v[(i - 1 + n) % n].b : (i > 0 ? v[i - 1].b : 0); out.push({ x: v[i].x, y: v[i].y, b: -(bPrev || 0) }); } x.v = out; });
    if (k === 'W') this.app.ask('폴리선 폭 (0 = 선)', String(e.cw || 0), s => { const w = NUM(s); if (w != null && w >= 0) this.edit('폴리선 폭', x => { if (w) x.cw = w; else delete x.cw; }); this.app.refreshPrompt(); });
    if (k === 'S') { const v = e.v.map(q => P(q.x, q.y)); if (e.closed) v.push(v[0]); const s = Object.assign(ent('SPLINE', { deg: Math.min(3, v.length - 1), cp: v, kn: HJ.spline3.clampedKnots(v.length, Math.min(3, v.length - 1)), closed: false }), G.props(e)); this.tx('스플라인으로', d => { d.remove(e); d.add(s); }); this.done(); }
    if (k === 'J') { this.joining = true; this.app.clearSel(); this.app.toast('이어 붙일 선 · 호 · 폴리선을 고르고 [완료]'); }
    if (k === 'X') this.done();
  }
  selected(ents) {
    this.joining = false; const e = this.pl, others = ents.filter(x => x !== e && ['LINE', 'ARC', 'LWPOLYLINE'].includes(x.t));
    const loops = HJ.chainEntities([e].concat(others), 1e-4);
    const mine = loops.find(l => l.v.length >= e.v.length);
    if (!mine || loops.length > 1 && mine.v.length === e.v.length) { this.app.toast('끝이 맞닿은 객체가 없습니다'); this.app.clearSel(); return; }
    const used = others; this.tx('폴리선 결합', d => { d.modify(e); e.v = mine.v; e.closed = mine.closed; for (const o of used) d.remove(o); });
    this.app.clearSel();
  }
  end() { this.done(); }
  highlight() { return this.pl ? [this.pl] : []; }
}

// ================================================================== 꼭짓점 편집 (PLVERTEX) - 추가 · 삭제 · 사이 지우기
class PLVertexTool extends Tool {
  constructor(app) { super(app); this.pl = null; this.mode = 'A'; this.mark = null; }
  wants() { return this.pl ? 'point' : 'ent'; }
  accepts(e) { return e.t === 'LWPOLYLINE'; }
  prompt() { return this.pl ? { t: { A: '꼭짓점을 넣을 곳 (가까운 변에 넣음)', D: '지울 꼭짓점 근처', B: this.mark == null ? '지울 구간의 첫 꼭짓점' : '지울 구간의 끝 꼭짓점' }[this.mode], opts: [['A', '추가'], ['D', '삭제'], ['B', '사이 지우기'], ['X', '끝']], sel: this.mode, inp: 'pt' } : { t: '편집할 폴리선 고르기' }; }
  pick(e) { if (!e || e.t !== 'LWPOLYLINE') { this.app.toast('폴리선을 골라 주세요'); return; } this.pl = e; }
  option(k) { if (k === 'X') { this.done(); return; } this.mode = k; this.mark = null; }
  nearestV(p) { let bi = 0, bd = Infinity; this.pl.v.forEach((v, i) => { const d = dist(v, p); if (d < bd) { bd = d; bi = i; } }); return bi; }
  point(p) {
    const e = this.pl;
    if (this.mode === 'A') {
      let best = null; HJ.pieces(e).forEach(q => { const n = HJ.nearestOnPiece(q, p), d = dist(n.p, p); if (!best || d < best.d) best = { d, seg: q.seg, t: n.t, q }; });
      if (!best) return;
      this.tx('꼭짓점 추가', d => { d.modify(e); const i = best.seg, v0 = e.v[i], b = v0.b || 0; const th = 4 * Math.atan(b), b1 = b ? Math.tan(th * best.t / 4) : 0, b2 = b ? Math.tan(th * (1 - best.t) / 4) : 0; const q = b ? HJ.pieceAt(best.q, best.q.rev ? 1 - best.t : best.t) : P(p.x, p.y);
        e.v.splice(i + 1, 0, { x: (b ? q : p).x, y: (b ? q : p).y, b: b2 }); e.v[i] = Object.assign({}, v0, { b: b1 }); });
      return;
    }
    if (this.mode === 'D') { if (e.v.length <= 2) { this.app.toast('꼭짓점이 2개면 지울 수 없습니다'); return; } const i = this.nearestV(p); this.tx('꼭짓점 삭제', d => { d.modify(e); e.v.splice(i, 1); }); return; }
    if (this.mode === 'B') {
      const i = this.nearestV(p); if (this.mark == null) { this.mark = i; return; }
      let a = Math.min(this.mark, i), b = Math.max(this.mark, i); this.mark = null; if (b - a < 2) { this.app.toast('사이에 꼭짓점이 없습니다'); return; }
      this.tx('꼭짓점 사이 지우기', d => { d.modify(e); e.v.splice(a + 1, b - a - 1); e.v[a] = Object.assign({}, e.v[a], { b: 0 }); });
    }
  }
  highlight() { return this.pl ? [this.pl] : []; }
}

// ================================================================== 다중 간격띄우기 (MOFFSET)
class MOffsetTool extends Tool {
  constructor(app) { super(app); const s = app.settings; this.d = s.offsetD || 5; this.n = s.moffN || 3; this.target = null; }
  wants() { return this.target ? 'point' : 'ent'; }
  accepts(e) { return ['LINE', 'CIRCLE', 'ARC', 'LWPOLYLINE', 'ELLIPSE', 'SPLINE'].includes(e.t); }
  prompt() { return this.target ? { t: '띄울 쪽 누르기', inp: 'pt' } : { t: `다중 간격띄우기 - 객체 고르기 · 간격 ${HJ.fmt(this.d)} × ${this.n}개`, opts: [['D', '간격 · 개수']] }; }
  option(k) { if (k === 'D') HJ.UI.form(this.app, '다중 간격띄우기', [['d', '간격', this.d], ['n', '개수', this.n]], v => { if (v.d > 0) this.d = v.d; if (v.n >= 1) this.n = v.n | 0; this.app.settings.offsetD = this.d; this.app.settings.moffN = this.n; this.app.saveSettings(); this.app.refreshPrompt(); }); }
  pick(e) { if (!e || !this.accepts(e)) { this.app.toast('선 · 원 · 호 · 폴리선을 골라 주세요'); return; } this.target = e; }
  make(p) { const out = []; for (let i = 1; i <= this.n; i++) { const x = HJ.offsetEnt(this.target, this.d * i, p); if (x) out.push(x); } return out; }
  point(p) { const out = this.make(p); if (!out.length) { this.app.toast('그 간격으로는 띄울 수 없습니다'); } else this.tx('다중 간격띄우기', () => { for (const x of out) this.add(x, this.target.layer); }); this.target = null; }
  preview() { return this.target && this.cur ? this.make(this.cur) : []; }
  highlight() { return this.target ? [this.target] : []; }
}

// ================================================================== 그리기 순서 (DRAWORDER)
class DrawOrderTool extends SelTool {
  selected(ents) {
    HJ.UI.choose(this.app, '그리기 순서', [['F', '맨 앞으로'], ['B', '맨 뒤로'], ['H', '해치를 맨 뒤로 (도면 전체)'], ['T', '문자 · 치수를 맨 앞으로 (도면 전체)']], k => {
      const doc = this.doc, set = new Set(ents.map(e => e.id));
      const pickF = k === 'F' ? e => set.has(e.id) : k === 'B' ? e => set.has(e.id) : k === 'H' ? e => e.t === 'HATCH' : e => ['TEXT', 'MTEXT', 'DIMENSION', 'LEADER'].includes(e.t);
      const front = k === 'F' || k === 'T';
      const before = doc.ents.slice();
      const mv = doc.ents.filter(pickF), keep = doc.ents.filter(e => !pickF(e));
      doc.ents.length = 0; doc.ents.push(...(front ? keep.concat(mv) : mv.concat(keep)));
      const after = doc.ents.slice();
      doc.begin('그리기 순서'); doc.tx.extra = { undo: d => { d.ents.length = 0; d.ents.push(...before); }, redo: d => { d.ents.length = 0; d.ents.push(...after); } }; doc.commit();
      this.app.redraw(true);
    });
    this.done();
  }
}

// ================================================================== 중복 객체 정리 (OVERKILL) - 똑같은 객체 · 겹친 선
function entKey(e) {
  const r = v => Math.round(v * 1e5) / 1e5, pt = q => r(q.x) + ',' + r(q.y), base = e.layer + '|' + e.color + '|' + e.lt + '|';
  switch (e.t) {
    case 'LINE': { const a = pt(e.a), b = pt(e.b); return base + 'L' + (a < b ? a + ';' + b : b + ';' + a); }
    case 'CIRCLE': return base + 'C' + pt(e.c) + ';' + r(e.r);
    case 'ARC': return base + 'A' + pt(e.c) + ';' + r(e.r) + ';' + r(e.a1) + ';' + r(e.a2);
    case 'POINT': return base + 'O' + pt(e.p);
    case 'LWPOLYLINE': return base + 'P' + e.closed + e.v.map(v => pt(v) + ':' + r(v.b || 0)).join(';');
    case 'TEXT': case 'MTEXT': return base + e.t + pt(e.p) + ';' + r(e.h) + ';' + e.s;
    case 'INSERT': return base + 'I' + e.name + pt(e.p) + ';' + r(e.rot || 0) + ';' + r(e.sx || 1);
    default: return null;
  }
}
class OverkillTool extends SelTool {
  wants() { return 'sel'; }
  prompt() { return { t: '정리할 객체 고르기 (Enter = 도면 전체)' }; }
  end() { this.selected(this.doc.ents.filter(e => this.app.isVisible(e))); }
  selected(ents) {
    const seen = new Map(), dup = [];
    for (const e of ents) { const k = entKey(e); if (!k) continue; if (seen.has(k)) dup.push(e); else seen.set(k, e); }
    // 같은 직선 위에서 겹치는 선 → 하나로
    const lines = ents.filter(e => e.t === 'LINE' && !dup.includes(e)), merged = [];
    const lj = joinEnts(this.doc, lines, 1e-6).filter(g => g.from.every(x => x.t === 'LINE') && g.from.length > 1);
    for (const g of lj) { // 겹치는 것만 (끝끼리 닿는 것은 그대로)
      const u = unit(sub(g.from[0].b, g.from[0].a)), iv = g.from.map(x => { const a = dot(x.a, u), b = dot(x.b, u); return [Math.min(a, b), Math.max(a, b)]; }).sort((a, b) => a[0] - b[0]);
      let overlap = false; for (let i = 1; i < iv.length; i++) if (iv[i][0] < iv[i - 1][1] - 1e-9) overlap = true;
      if (overlap) merged.push(g);
    }
    if (!dup.length && !merged.length) { this.app.toast('중복 · 겹친 객체가 없습니다'); this.done(); return; }
    this.tx('중복 객체 정리', d => { for (const e of dup) d.remove(e); for (const g of merged) { for (const e of g.from) d.remove(e); for (const x of g.to) d.add(x); } });
    this.app.clearSel(); this.app.toast(`똑같은 객체 ${dup.length}개 지움 · 겹친 선 ${merged.reduce((a, g) => a + g.from.length, 0)}개를 ${merged.length}개로`); this.done();
  }
}

// ================================================================== 평행·대칭 정리 (REGULARIZE) - 거의 수평·수직 → 정확히, 거의 평행 → 평행, 줄 맞춤, 같은 반지름, 중심선 대칭
class RegularizeTool extends SelTool {
  selected(ents) {
    const doc = this.doc, items = ents.filter(e => e.t === 'LINE' || e.t === 'CIRCLE' || e.t === 'ARC');
    if (!items.length) { this.app.toast('선 · 호 · 원을 골라 주세요'); this.done(); return; }
    let bb = null; for (const e of items) { const b = HJ.entBBox(doc, e); if (HJ.bboxValid(b)) bb = bb ? HJ.bboxUnion(bb, b) : b; }
    const tol = this.app.settings.regTol > 0 ? this.app.settings.regTol : Math.max(bb[2] - bb[0], bb[3] - bb[1]) * 0.006 || 0.1, at = 2 * D2R;
    const isC = e => /CENTER|중심/i.test(e.lt || '') || /CENTER|중심/i.test(e.layer || '') || /CENTER/i.test(doc.layer(e.layer).lt || '');
    const lines = items.filter(e => e.t === 'LINE'), circs = items.filter(e => e.t !== 'LINE');
    const work = new Map(items.map(e => [e.id, HJ.clone(e)]));
    // 1) 각도: 수평 · 수직 · 서로 평행
    const groups = [];
    for (const e of lines) {
      const w = work.get(e.id); let a = normA(ang(w.a, w.b)); if (a >= Math.PI) a -= Math.PI;
      let g = groups.find(g => Math.abs(g.a - a) < at || Math.abs(g.a - a) > Math.PI - at); if (!g) groups.push(g = { a, list: [] }); g.list.push(w);
    }
    for (const g of groups) {
      let A = g.list.reduce((s, w) => { let a = normA(ang(w.a, w.b)); if (a >= Math.PI) a -= Math.PI; if (Math.abs(a - g.a) > Math.PI / 2) a += a < g.a ? Math.PI : -Math.PI; return s + a; }, 0) / g.list.length;
      for (const t of [0, Math.PI / 2, Math.PI]) if (Math.abs(A - t) < at) A = t;
      const u = P(Math.cos(A), Math.sin(A));
      for (const w of g.list) { const m = lerp(w.a, w.b, 0.5), L = dist(w.a, w.b), s = dot(sub(w.b, w.a), u) >= 0 ? 1 : -1; w.a = sub(m, mul(u, s * L / 2)); w.b = add(m, mul(u, s * L / 2)); }
    }
    // 2) 줄 맞춤: 가까운 x · y 값을 하나로
    const snapAxis = key => {
      const vals = []; for (const w of work.values()) { if (w.t === 'LINE') { vals.push([w, 'a', w.a[key]], [w, 'b', w.b[key]]); } else vals.push([w, 'c', w.c[key]]); }
      vals.sort((p, q) => p[2] - q[2]);
      for (let i = 0; i < vals.length;) { let j = i; while (j + 1 < vals.length && vals[j + 1][2] - vals[i][2] < tol) j++; if (j > i) { const avg = vals.slice(i, j + 1).reduce((s, v) => s + v[2], 0) / (j - i + 1); for (let k = i; k <= j; k++) { const [w, f] = vals[k]; w[f] = Object.assign({}, w[f], { [key]: avg }); } } i = j + 1; }
    };
    snapAxis('x'); snapAxis('y');
    // 3) 같은 반지름
    const rs = [...work.values()].filter(w => w.t !== 'LINE').sort((a, b) => a.r - b.r);
    for (let i = 0; i < rs.length;) { let j = i; while (j + 1 < rs.length && rs[j + 1].r - rs[i].r < tol) j++; if (j > i) { const avg = rs.slice(i, j + 1).reduce((s, w) => s + w.r, 0) / (j - i + 1); for (let k = i; k <= j; k++) rs[k].r = avg; } i = j + 1; }
    // 4) 중심선 대칭: 중심선 하나를 기준으로 짝을 맞춤
    const cl = lines.find(isC);
    if (cl) {
      const w0 = work.get(cl.id), mm = M.mirror(w0.a, w0.b), rest = [...work.values()].filter(w => w !== w0), done = new Set();
      for (const w of rest) { if (done.has(w)) continue; const mir = HJ.clone(w); HJ.xformEnt(mir, mm, null);
        const mate = rest.find(o => o !== w && !done.has(o) && o.t === w.t && (o.t === 'LINE' ? Math.min(dist(o.a, mir.a) + dist(o.b, mir.b), dist(o.a, mir.b) + dist(o.b, mir.a)) < tol * 3 : dist(o.c, mir.c) < tol * 3));
        if (!mate) continue; done.add(w); done.add(mate);
        if (w.t === 'LINE') { const sw = dist(mate.a, mir.a) + dist(mate.b, mir.b) > dist(mate.a, mir.b) + dist(mate.b, mir.a); const ma = sw ? mir.b : mir.a, mb = sw ? mir.a : mir.b; mate.a = lerp(mate.a, ma, 0.5); mate.b = lerp(mate.b, mb, 0.5); const back = HJ.clone(mate); HJ.xformEnt(back, mm, null); w.a = sw ? back.b : back.a; w.b = sw ? back.a : back.b; }
        else { mate.c = lerp(mate.c, mir.c, 0.5); const bc = HJ.clone(mate); HJ.xformEnt(bc, mm, null); w.c = bc.c; mate.r = w.r = (mate.r + w.r) / 2; }
      }
    }
    let n = 0;
    this.tx('평행·대칭 정리', d => { for (const e of items) { const w = work.get(e.id), moved = e.t === 'LINE' ? dist(e.a, w.a) + dist(e.b, w.b) > 1e-12 : dist(e.c, w.c) + Math.abs(e.r - w.r) > 1e-12; if (!moved) continue; d.modify(e); Object.assign(e, w, { id: e.id }); n++; } });
    this.app.clearSel(); this.app.toast(`${n}개를 정리했습니다 (같은 위치로 본 거리 ${HJ.fmt(tol)})`); this.done();
  }
}

// ================================================================== 편집: 클립보드 · 되살리기 · 선택
const selEnts = app => [...app.sel].map(id => app.doc.byId(id)).filter(Boolean);
class ClipTool extends SelTool {   // 잘라내기 · 복사 (· 기준점 복사)
  constructor(app, mode) { super(app); this.mode = mode; }
  wants() { return this.sel ? (this.mode === 'base' ? 'point' : 'none') : 'sel'; }
  prompt() { return { t: this.mode === 'base' ? '기준점' : '', inp: 'pt' }; }
  selected(ents) { this.sel = ents; if (this.mode === 'base') return; this.store(null); }
  store(base) {
    HJ.Clip.set(this.doc, this.sel, base);
    if (this.mode === 'cut') { HJ._oops = this.sel.map(e => HJ.clone(e)); this.tx('잘라내기', d => { for (const e of this.sel) d.remove(e); }); }
    this.app.clearSel(); this.app.toast(`${this.sel.length}개를 ${this.mode === 'cut' ? '잘라' : '복사해'} 두었습니다 · [붙여넣기]`); this.done();
  }
  point(p) { this.store(p); }
}
class PasteTool extends Tool {
  constructor(app) { super(app); this.d = HJ.Clip.get(); }
  prompt() { return { t: this.d ? `붙여넣을 곳 (${this.d.ents.length}개, 기준점이 오는 곳)` : '클립보드가 비어 있습니다', inp: 'pt' }; }
  point(p) { if (!this.d) { this.done(); return; } this.tx('붙여넣기', d => { const out = HJ.Clip.paste(d, p, false); this.app.sel.clear(); out.forEach(e => this.app.sel.add(e.id)); }); this.app.afterSel(); this.done(); }
  preview() { if (!this.d || !this.cur) return []; const m = M.T(this.cur.x - this.d.base.x, this.cur.y - this.d.base.y); return this.d.ents.slice(0, 300).map(e => { const c = HJ.clone(e); c.gen = false; HJ.xformEnt(c, m, null); return c; }); }
}
// 지우기 · 되살리기 (지운 객체를 기억해 둠)
class EraseTool3 extends SelTool {
  selected(ents) { HJ._oops = ents.map(e => HJ.clone(e)); this.tx('지우기', d => { for (const e of ents) d.remove(e); }); this.app.clearSel(); this.done(); }
}
class SelectSimilarTool extends Tool {
  wants() { return 'ent'; }
  prompt() { return { t: '같은 종류를 고를 객체 (같은 종류 · 같은 레이어)', opts: [['L', this.app.settings.simLayer === false ? '레이어 무시' : '같은 레이어만']] }; }
  option(k) { if (k === 'L') { this.app.settings.simLayer = this.app.settings.simLayer === false; this.app.saveSettings(); } }
  pick(e) {
    if (!e) return; const sameL = this.app.settings.simLayer !== false;
    const like = x => x.t === e.t && (!sameL || x.layer === e.layer) && (e.t !== 'INSERT' || x.name === e.name) && ((e.t !== 'TEXT' && e.t !== 'MTEXT') || Math.abs((x.h || 0) - (e.h || 0)) < 1e-9);
    this.app.sel.clear(); for (const x of this.doc.ents) if (this.app.isVisible(x) && !this.app.isLocked(x) && like(x)) this.app.sel.add(x.id);
    this.app.afterSel(); this.app.toast(`${this.app.sel.size}개를 골랐습니다`); this.done();
  }
}
const TYPE_KO = { LINE: '선', LWPOLYLINE: '폴리선', CIRCLE: '원', ARC: '호', ELLIPSE: '타원', SPLINE: '스플라인', POINT: '점', TEXT: '문자', MTEXT: '여러 줄 문자', DIMENSION: '치수', LEADER: '지시선', HATCH: '해치', INSERT: '블록', SOLID: '솔리드', XLINE: '구성선', RAY: '광선', TOLERANCE: '기하 공차' };
HJ.TYPE_KO = TYPE_KO;
function qselect(app) {
  const doc = app.doc, types = [...new Set(doc.ents.map(e => e.t))], layers = [...doc.layers.values()].map(l => l.name);
  HJ.UI.form(app, '빠른 선택', [['t', '객체 종류', '*', 's', [['*', '모두']].concat(types.map(t => [t, (TYPE_KO[t] || t) + ' ' + t]))], ['l', '레이어', '*', 's', [['*', '모두']].concat(layers.map(n => [n, n]))],
    ['c', '색 번호 (비우면 모두, 256 = 도면층별)', '', 't'], ['txt', '문자 내용에 들어간 글자 (문자만)', '', 't'], ['add', '지금 고른 것에 더함', false, 'c']], v => {
    const col = String(v.c).trim() === '' ? null : parseInt(v.c, 10);
    if (!v.add) app.sel.clear();
    let n = 0;
    for (const e of doc.ents) {
      if (!app.isVisible(e)) continue;
      if (v.t !== '*' && e.t !== v.t) continue; if (v.l !== '*' && e.layer !== v.l) continue; if (col != null && e.color !== col) continue;
      if (v.txt && !(String(e.s || e.txt || '').includes(v.txt))) continue;
      app.sel.add(e.id); n++;
    }
    app.afterSel(); app.toast(`${n}개를 골랐습니다`);
  });
}
function findReplace(app) {
  const doc = app.doc;
  HJ.UI.form(app, '찾기 및 바꾸기', [['f', '찾을 글자', app.settings.findS || '', 't'], ['r', '바꿀 글자 (비우면 찾기만)', '', 't'], ['cs', '대소문자 구분', false, 'c'], ['dim', '치수 글자도', true, 'c'], ['att', '블록 속성도', true, 'c']], v => {
    const f = String(v.f || ''); if (!f) return; app.settings.findS = f; app.saveSettings();
    const re = new RegExp(f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), v.cs ? 'g' : 'gi');
    const hits = [];
    for (const e of doc.ents) {
      if (e.t === 'TEXT' || e.t === 'MTEXT') { if (re.test(e.s)) hits.push({ e, f: 's' }); re.lastIndex = 0; }
      else if (v.dim && e.t === 'DIMENSION' && e.txt) { if (re.test(e.txt)) hits.push({ e, f: 'txt' }); re.lastIndex = 0; }
      else if (v.att && e.t === 'INSERT' && e.att) for (const a of e.att) { if (re.test(a.s || '')) hits.push({ e, a }); re.lastIndex = 0; }
    }
    if (!hits.length) { app.toast(`'${f}' 를 찾지 못했습니다`); return; }
    if (String(v.r) !== '' && v.r != null) {
      doc.begin('찾기 및 바꾸기');
      for (const h of hits) { doc.modify(h.e); if (h.a) h.a.s = h.a.s.replace(re, v.r); else h.e[h.f] = h.e[h.f].replace(re, v.r); if (h.e.t === 'DIMENSION') { if (h.e.info) h.e.info.base = HJ.Dim.readInfo(h.e).base; HJ.Dim.regen(doc, h.e); } HJ.touch(h.e); }
      doc.commit(); app.toast(`${hits.length}곳을 바꿨습니다`);
    } else app.toast(`${hits.length}곳을 찾아 골랐습니다`);
    app.sel.clear(); for (const h of hits) app.sel.add(h.e.id); app.afterSel();
    if (app.zoomToSel) app.zoomToSel();
  });
}
class TextEditTool extends Tool {
  wants() { return 'ent'; }
  accepts(e) { return ['TEXT', 'MTEXT', 'DIMENSION', 'INSERT', 'ATTRIB'].includes(e.t); }
  prompt() { return { t: '고칠 문자 · 치수 · 속성 고르기 (계속)' }; }
  pick(e) { if (!e) return; if (e.t === 'TEXT' || e.t === 'MTEXT') this.app.editText(e); else if (e.t === 'DIMENSION') this.app.editDim(e); else if (e.t === 'INSERT' && e.att && e.att.length) this.app.editAttribs(e); else this.app.toast('문자를 골라 주세요'); }
}

// ================================================================== 등록
const C = HJ.cmd, A = HJ.act;
C('BREAK', 'modify', '끊기', 'break', ['BR'], a => new BreakTool(a, false));
C('BREAKATPOINT', 'modify', '한 점에서 나누기', 'break', ['BRP'], a => new BreakTool(a, true));
C('JOIN', 'modify', '결합', 'join', ['J'], a => new JoinTool(a));
C('LENGTHEN', 'modify', '길이 조정', 'lengthen', ['LEN'], a => new LengthenTool(a));
C('ALIGN', 'modify', '정렬', 'align', ['AL'], a => new AlignTool(a));
C('PEDIT', 'modify', '폴리선 편집', 'pedit', ['PE'], a => new PEditTool(a));
C('PLVERTEX', 'modify', '꼭짓점 편집', 'plvertex', ['PLV'], a => new PLVertexTool(a));
C('MOFFSET', 'modify', '다중 간격띄우기', 'moffset', ['MO'], a => new MOffsetTool(a));
C('DRAWORDER', 'modify', '그리기 순서', 'draworder', ['DR'], a => new DrawOrderTool(a));
C('OVERKILL', 'modify', '중복 객체 정리', 'overkill', ['OV'], a => new OverkillTool(a));
C('REGULARIZE', 'modify', '평행·대칭 정리', 'regularize', ['REGU'], a => new RegularizeTool(a));
C('ERASE', 'modify', '지우기', 'erase', ['E'], a => new EraseTool3(a));
C('CUTCLIP', 'file', '잘라내기', 'cut', ['CUT'], a => new ClipTool(a, 'cut'));
C('COPYCLIP', 'file', '복사 (클립보드)', 'copyclip', ['CCOPY'], a => new ClipTool(a, 'copy'));
C('COPYBASE', 'file', '기준점 복사', 'copybase', ['CB'], a => new ClipTool(a, 'base'));
C('PASTECLIP', 'file', '붙여넣기', 'paste', ['PASTE'], a => new PasteTool(a));
C('SELECTSIMILAR', 'file', '유사 객체 선택', 'selsimilar', ['SS'], a => new SelectSimilarTool(a));
C('TEXTEDIT', 'annot', '문자 수정', 'textedit', ['ED', 'DDEDIT'], a => new TextEditTool(a));
A('PASTEORIG', 'file', '원래 자리 붙여넣기', 'pasteorig', ['PO2'], app => { const d = HJ.Clip.get(); if (!d) { app.toast('클립보드가 비어 있습니다'); return; } app.doc.begin('원래 자리 붙여넣기'); const out = HJ.Clip.paste(app.doc, null, true); app.doc.commit(); app.sel.clear(); out.forEach(e => app.sel.add(e.id)); app.afterSel(); });
A('OOPS', 'file', '지운 객체 되살리기', 'oops', [], app => { const l = HJ._oops; if (!l || !l.length) { app.toast('되살릴 객체가 없습니다'); return; } app.doc.begin('되살리기'); for (const e of l) { const c = HJ.clone(e); c.id = 0; app.doc.add(c); if (c.t === 'DIMENSION') HJ.Dim.regen(app.doc, c); } app.doc.commit(); HJ._oops = null; app.toast(`${l.length}개를 되살렸습니다`); });
A('DESELECT', 'file', '선택 해제', 'deselect', [], app => { app.sel.clear(); app.afterSel(); }, { keep: true });
A('QSELECT', 'file', '빠른 선택', 'qselect', ['QS'], qselect);
A('FIND', 'annot', '찾기 및 바꾸기', 'find', ['FR'], findReplace);
HJ.Edit3 = { breakEnt, joinEnts, toPline, entKey, selEnts };
})();
