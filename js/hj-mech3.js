/* HJ-CAD Mobile - 3차판 기계설계 (데스크톱판 HJ-CAD 와 같은 명령)
   Ver 3.00 (2026-12-31 15:25 최초 작성) 작성자: Lee Ho Jeong
   접시머리 · 둥근머리 볼트 · 십자 · 일자 둥근머리 나사 (볼트 창의 머리 모양) · 구멍 작도 · 구멍 정리(있는 원에 구멍 지시) ·
   나사 표시 (끝 모양 원 → 3/4 가는 원, 옆 모양 두 선 → 골지름 가는 선 + 완전 나사부 끝) · 파단선 · 단면 표시 (A-A) · 상세도 · 부품표 */
(function () {
'use strict';
const HJ = window.HJ; const { P, add, sub, mul, dot, cross, len, dist, unit, perp, lerp, ang, polar, normA, normD } = HJ.V;
const D2R = HJ.D2R, R2D = HJ.R2D, TAU = Math.PI * 2, M = HJ.M;
const G = HJ.G3, ent = G.ent, NUM = HJ.UI.num, esc = HJ.esc, form = HJ.UI.form;
const Tool = HJ.Tool, SelTool = HJ.Tools.SelTool;
const C = HJ.cmd, A = HJ.act;
const dimH = doc => HJ.Anno3.dimH(doc);
const THIN = 13;   // 가는 선 0.13

// ================================================================== 볼트 머리 · 구멍 (있는 기계요소 창을 머리 · 방식을 정해 엶)
A('CSKBOLT', 'mech', '접시머리 볼트', 'cskbolt', [], app => HJ.Mech.bolt(app, 'csk'));
A('BUTTONBOLT', 'mech', '둥근머리 볼트', 'buttonbolt', [], app => HJ.Mech.bolt(app, 'button'));
A('CROSSSCREW', 'mech', '십자 둥근머리 나사', 'panxscrew', [], app => HJ.Mech.bolt(app, 'pan_x'));
A('SLOTSCREW', 'mech', '일자 둥근머리 나사', 'panscrew', [], app => HJ.Mech.bolt(app, 'pan_s'));
A('SOCKETBOLT', 'mech', '소켓헤드 볼트', 'socketbolt', [], app => HJ.Mech.bolt(app, 'socket'));
A('HOLEDRAW', 'mech', '구멍 작도', 'holedraw', [], app => { const s = app.settings; s.hole = Object.assign({}, s.hole || {}, { view: (s.hole && s.hole.view && s.hole.view !== 'plan') ? s.hole.view : 'cut' }); HJ.Mech.hole(app); });
// 구멍 정리: 이미 그린 원을 골라 구멍 지시 (드릴 · 탭 · 카운터보어 · 카운터싱크)
class HoleMarkTool extends SelTool {
  selected(ents) {
    const cs = ents.filter(e => e.t === 'CIRCLE'); if (!cs.length) { this.app.toast('구멍(원)을 골라 주세요'); this.done(); return; }
    const d = cs[0].r * 2, T = HJ.MECH_T, sizes = Object.keys(T.METRIC);
    const guess = sizes.find(k => Math.abs(T.METRIC[k][2] - d) < 0.05) || sizes.find(k => Math.abs(T.CLEARANCE[k][1] - d) < 0.05) || 'M6';
    const kind0 = sizes.some(k => Math.abs(T.METRIC[k][2] - d) < 0.05) ? 0 : sizes.some(k => Math.abs(T.CLEARANCE[k][1] - d) < 0.05) ? 1 : 4;
    const same = cs.filter(c => Math.abs(c.r - cs[0].r) < 1e-6);
    form(this.app, `구멍 정리 - 원 ${same.length}개 (Ø${HJ.fmt(d)})`, [['kind', '구멍 종류', kind0, 's', [[0, '탭 (암나사)'], [1, '볼트 관통 구멍'], [2, '카운터보어'], [3, '카운터싱크'], [4, '드릴']]], ['size', '호칭', guess, 's', sizes.map(k => [k, k])], ['tapDepth', '나사 깊이 (0 = 관통)', 0], ['drillDepth', '드릴 깊이 (0 = 관통)', 0], ['dia', '드릴 지름', d]], v => {
      const sp = HJ.Mech.holeSpec({ kind: +v.kind, size: v.size, grade: 1, tapDepth: v.tapDepth || 0, drillDepth: v.drillDepth || 0, dia: v.dia || d, csAng: 90 });
      const txt = HJ.Mech.holeNote ? HJ.Mech.holeNote(sp, same.length) : `${same.length > 1 ? same.length + '-' : ''}Ø${HJ.fmt(sp.hole)}`;
      this.app.setToolObj(Object.assign(new NoteTool(this.app, same[0], txt), { _cmd: 'HOLEMARK', _name: '구멍 정리' }));
    });
    this.app.clearSel(); this.done();
  }
}
class NoteTool extends Tool {   // 원 가장자리에서 지시선 + 글자
  constructor(app, c, txt) { super(app); this.c = c; this.txt = txt; }
  prompt() { return { t: '지시 글자 위치', inp: 'pt' }; }
  point(p) {
    const c = this.c, u = unit(sub(p, c.c)), a = add(c.c, mul(u, c.r)), h = dimH(this.doc), right = p.x >= a.x, land = add(p, P(right ? h * 1.5 : -h * 1.5, 0)), lay = this.app.autoLayer('leader');
    this.tx('구멍 지시', () => { this.add(ent('LEADER', { pts: [a, P(p.x, p.y), land], arrow: true }), lay); this.add(ent('MTEXT', { p: add(land, P(right ? h * 0.3 : -h * 0.3, 0)), h, w: 0, attach: right ? 4 : 6, rot: 0, s: this.txt.replace(/\n/g, '\\P'), style: 'HJ_KOR' }), lay); });
    this.done();
  }
  preview() { if (!this.cur) return []; const u = unit(sub(this.cur, this.c.c)); return [ent('LEADER', { pts: [add(this.c.c, mul(u, this.c.r)), this.cur], arrow: true })]; }
}
C('HOLEMARK', 'mech', '구멍 정리', 'holemark', [], a => new HoleMarkTool(a));

// ================================================================== 나사 표시 (THREADMARK) - KS B 0001 약도
class ThreadMarkTool extends Tool {
  constructor(app) { super(app); this.l1 = null; }
  wants() { return this.l1 ? 'ent' : 'ent'; }
  accepts(e) { return e.t === 'CIRCLE' || e.t === 'LINE'; }
  prompt() { return { t: this.l1 ? '나사의 반대쪽 선 (두 선 사이가 바깥지름)' : '나사 - 끝 모양 원, 또는 옆 모양의 한쪽 선', opts: [['I', this.app.settings.threadIn ? '암나사' : '수나사']], sel: '' }; }
  option(k) { if (k === 'I') { this.app.settings.threadIn = !this.app.settings.threadIn; this.app.saveSettings(); } }
  minor(d, inner) { const T = HJ.MECH_T.METRIC, k = Object.keys(T).find(s => Math.abs(T[s][0] - d) < 0.05); const p = k ? T[k][1] : d * 0.15; return inner ? d : d - 1.0825 * p * 1.2; }
  pick(e, p) {
    if (!e) return; const inner = !!this.app.settings.threadIn, lay = e.layer;
    if (e.t === 'CIRCLE') {   // 끝 모양: 수나사 = 골지름 3/4 가는 원, 암나사 = 바깥지름 3/4 가는 원 (안의 원은 골지름 = 드릴)
      const d = e.r * 2, T = HJ.MECH_T.METRIC, k = Object.keys(T).find(s => Math.abs(T[s][0] - d) < 0.05 || Math.abs(T[s][2] - d) < 0.05);
      const pitch = k ? T[k][1] : d * 0.15, D = k ? T[k][0] : d;
      const r = inner ? D / 2 : (D - 1.0825 * pitch * 1.2) / 2;
      this.tx('나사 표시', () => this.add(ent('ARC', { c: e.c, r, a1: 0, a2: 270, lw: THIN }), lay));
      this.app.toast(k ? `${k} (피치 ${pitch})` : '나사 표시'); return;
    }
    if (!this.l1) { this.l1 = e; return; }
    const a1 = this.l1.a, b1 = this.l1.b, u = unit(sub(b1, a1)), n = perp(u), off = dot(sub(e.a, a1), n), d = Math.abs(off);
    if (Math.abs(cross(u, unit(sub(e.b, e.a)))) > 1e-3 || d < 1e-6) { this.app.toast('나란한 두 선을 골라 주세요'); this.l1 = null; return; }
    const dm = inner ? d : this.minor(d, false), inset = (d - dm) / 2 * Math.sign(off);
    // 나사 길이 = 두 선이 겹치는 구간
    const t0 = Math.max(0, Math.min(dot(sub(e.a, a1), u), dot(sub(e.b, a1), u))), t1 = Math.min(dist(a1, b1), Math.max(dot(sub(e.a, a1), u), dot(sub(e.b, a1), u)));
    const L1a = add(add(a1, mul(u, t0)), mul(n, inset)), L1b = add(add(a1, mul(u, t1)), mul(n, inset)), L2a = add(L1a, mul(n, Math.sign(off) * dm)), L2b = add(L1b, mul(n, Math.sign(off) * dm));
    this.tx('나사 표시', () => { this.add(ent('LINE', { a: L1a, b: L1b, lw: THIN }), lay); this.add(ent('LINE', { a: L2a, b: L2b, lw: THIN }), lay); });
    this.app.toast(inner ? '암나사: 골지름 가는 선 (바깥지름 선이 가는 선이 되게 선 굵기도 바꿔 주세요)' : '수나사: 골지름 가는 선을 넣었습니다'); this.l1 = null;
  }
  highlight() { return this.l1 ? [this.l1] : []; }
}
C('THREADMARK', 'mech', '나사 표시', 'threadmark', ['TMK'], a => new ThreadMarkTool(a));

// ================================================================== 파단선 (BREAKLINE) - 지그재그 / 물결
class BreakLineTool extends Tool {
  get style() { return this.app.settings.breakStyle || 'Z'; }
  prompt() { return { t: this.pts.length ? '파단선 끝점' : '파단선 첫 점', opts: [['Z', '지그재그'], ['S', '물결']], sel: this.style, inp: 'pt' }; }
  option(k) { this.app.settings.breakStyle = k; this.app.saveSettings(); }
  make(a, b) {
    const L = dist(a, b); if (L < 1e-9) return null; const u = unit(sub(b, a)), n = perp(u), Q = (t, s) => add(add(a, mul(u, t)), mul(n, s));
    if (this.style === 'Z') { const sz = Math.min(Math.max(L * 0.06, 1), 2.5 * dimH(this.doc)), m = L / 2; return ent('LWPOLYLINE', { v: [Q(0, 0), Q(m - sz, 0), Q(m - sz / 2, sz), Q(m + sz / 2, -sz), Q(m + sz, 0), Q(L, 0)].map(q => ({ x: q.x, y: q.y, b: 0 })), closed: false, lw: THIN }); }
    const w = L * 0.07, fp = [Q(0, 0), Q(L * 0.25, w), Q(L * 0.5, 0), Q(L * 0.75, -w), Q(L, 0)], s = HJ.spline3.interpSpline(fp, 3);
    return ent('SPLINE', { deg: s.deg, cp: s.cp, kn: s.kn, fp, closed: false, lw: THIN });
  }
  point(p) { if (!this.pts.length) { this.pts.push(P(p.x, p.y)); return; } const e = this.make(this.pts[0], p); if (e) this.tx('파단선', () => this.add(e)); this.done(); }
  preview() { const e = this.pts.length && this.cur && this.make(this.pts[0], this.cur); return e ? [e] : []; }
}
C('BREAKLINE', 'mech', '파단선', 'breakline', ['BKL'], a => new BreakLineTool(a));

// ================================================================== 단면 표시 (SECTIONMARK) - 절단선 (굵은 끝 · 가는 1점 쇄선) + 화살표 + 문자
class SectionMarkTool extends Tool {
  get letter() { return this.app.settings.secL || 'A'; }
  prompt() { return { t: !this.dirMode ? (this.pts.length ? '절단선 다음 점 (꺾을 수 있음, 끝나면 Enter)' : `절단선 시작점 · 문자 ${this.letter}`) : '바라보는 쪽 (화살표 방향)', opts: this.dirMode ? [] : this.pts.length >= 2 ? [['OK', '절단선 끝']] : [['T', '문자 바꾸기']], inp: 'pt' }; }
  option(k) {
    if (k === 'T') this.app.ask('단면 문자', this.letter, v => { if (v.trim()) { this.app.settings.secL = v.trim().toUpperCase(); this.app.saveSettings(); this.app.refreshPrompt(); } });
    if (k === 'OK') this.end();
  }
  point(p) { if (this.dirMode) { this.finish(p); return; } this.pts.push(P(p.x, p.y)); }
  end() { if (this.pts.length >= 2 && !this.dirMode) { this.dirMode = true; this.app.refreshPrompt(); } else this.done(); }
  finish(side) {
    const pts = this.pts, h = dimH(this.doc) * 1.4, L = this.letter, lay = this.app.autoLayer('leader');
    const a0 = pts[0], a1 = pts[1], b1 = pts[pts.length - 2], b0 = pts[pts.length - 1];
    const u0 = unit(sub(a1, a0)), n0 = perp(u0), sg = Math.sign(dot(sub(side, a0), n0)) || 1, dir = mul(n0, sg), u1 = unit(sub(b0, b1));
    const seg = h * 1.2;
    this.tx('단면 표시', () => {
      this.add(ent('LWPOLYLINE', { v: pts.map(q => ({ x: q.x, y: q.y, b: 0 })), closed: false, lt: 'CENTER', lw: THIN }), lay);
      for (const [p, u] of [[a0, u0], [b0, mul(u1, -1)]]) {   // 끝의 굵은 짧은 선 + 화살표 + 문자
        this.add(ent('LINE', { a: p, b: add(p, mul(u, seg)), lw: 50 }), lay);
        const tip = add(p, mul(dir, h * 1.6)); this.add(ent('LINE', { a: p, b: tip, lw: THIN }), lay);
        const ah = sub(tip, mul(dir, h * 0.5)), w = h * 0.18; this.add(ent('SOLID', { q: [tip, add(ah, mul(perp(dir), w)), sub(ah, mul(perp(dir), w)), sub(ah, mul(perp(dir), w))] }), lay);
        const tp = add(add(tip, mul(dir, h * 0.2)), mul(u, -h * 0.9)); this.add(ent('TEXT', { p: tp, p2: tp, h, rot: 0, s: L, style: 'HJ_KOR', wf: 1, ha: 1, va: 2 }), lay);
      }
    });
    this.app.toast(`단면 ${L}-${L} 표시 · 단면도 아래에 '${L}-${L}' 글자를 넣어 주세요`);
    if (L.length === 1 && L >= 'A' && L < 'Z') { this.app.settings.secL = String.fromCharCode(L.charCodeAt(0) + 1); this.app.saveSettings(); }
    this.done();
  }
  preview() { if (!this.cur || !this.pts.length) return []; if (this.dirMode) { const n = perp(unit(sub(this.pts[1], this.pts[0]))), sg = Math.sign(dot(sub(this.cur, this.pts[0]), n)) || 1; return [ent('LWPOLYLINE', { v: this.pts.map(q => ({ x: q.x, y: q.y, b: 0 })), closed: false, lt: 'CENTER' }), ent('LEADER', { pts: [this.pts[0], add(this.pts[0], mul(n, sg * dimH(this.doc) * 2.2))], arrow: true })]; } return [ent('LWPOLYLINE', { v: this.pts.concat([this.cur]).map(q => ({ x: q.x, y: q.y, b: 0 })), closed: false, lt: 'CENTER' })]; }
}
C('SECTIONMARK', 'mech', '단면 표시 (A-A)', 'sectionmark', ['SM'], a => new SectionMarkTool(a));

// ================================================================== 상세도 (DETAIL) - 원으로 둘러싼 부분을 배율로 키워 다른 곳에
class DetailTool extends Tool {
  constructor(app) { super(app); this.c = null; this.r = 0; this.sc = app.settings.detSc || 2; }
  get letter() { return this.app.settings.detL || 'A'; }
  prompt() { return { t: !this.c ? `상세도 원의 중심 · 문자 ${this.letter}` : !this.r ? '원의 크기 (반지름 점)' : `상세도 놓을 곳 (배율 ${HJ.fmt(this.sc)} : 1)`, opts: [['S', '배율'], ['T', '문자']], inp: this.c && !this.r ? 'num' : 'pt' }; }
  option(k) {
    if (k === 'S') this.app.ask('상세도 배율 (2 = 2 : 1)', String(this.sc), v => { const s = NUM(v); if (s > 0) { this.sc = s; this.app.settings.detSc = s; this.app.saveSettings(); this.app.refreshPrompt(); } });
    if (k === 'T') this.app.ask('상세도 문자', this.letter, v => { if (v.trim()) { this.app.settings.detL = v.trim().toUpperCase(); this.app.saveSettings(); this.app.refreshPrompt(); } });
  }
  input(s) { if (!this.c || this.r) return false; const r = NUM(s); if (!(r > 0)) return false; this.r = r; return true; }
  clipEnts(at) {   // 원 안의 조각들을 배율로 (원 밖은 잘라 냄)
    const doc = this.doc, out = [], c = this.c, R = this.r, m = M.mul(M.T(at.x, at.y), M.mul(M.S(this.sc, this.sc), M.T(-c.x, -c.y)));
    const circ = { k: 'A', c, r: R, s: 0, e: TAU, full: true };
    for (const e of doc.ents) {
      if (!this.app.isVisible(e) || e.t === 'TEXT' || e.t === 'MTEXT' || e.t === 'DIMENSION' || e.t === 'HATCH') continue;
      const bb = HJ.entBBox(doc, e); if (!HJ.bboxValid(bb) || bb[2] < c.x - R || bb[0] > c.x + R || bb[3] < c.y - R || bb[1] > c.y + R) continue;
      const lay = e.layer;
      for (const q of HJ.entPieces(doc, e)) {
        const L = HJ.pieceLen(q); if (L < 1e-12) continue;
        const ts = [0, 1];
        for (const x of HJ.interPieces(q, circ, false, false)) { const n = HJ.nearestOnPiece(q, x); ts.push(n.t); }
        ts.sort((a, b) => a - b);
        for (let i = 0; i < ts.length - 1; i++) {
          const t0 = ts[i], t1 = ts[i + 1]; if (t1 - t0 < 1e-9) continue; const mid = HJ.pieceAt(q, (t0 + t1) / 2); if (dist(mid, c) > R + 1e-9) continue;
          let x;
          if (q.k === 'L') x = ent('LINE', { a: lerp(q.a, q.b, t0), b: lerp(q.a, q.b, t1) });
          else { const sw = HJ.arcSweep(q), a0 = q.s + sw * t0, a1 = q.s + sw * t1; x = q.full && t0 === 0 && t1 === 1 ? ent('CIRCLE', { c: q.c, r: q.r }) : ent('ARC', { c: q.c, r: q.r, a1: normD((q.rev ? a1 : a0) * R2D), a2: normD((q.rev ? a0 : a1) * R2D) }); if (q.rev) { x.a1 = normD(a0 * R2D); x.a2 = normD(a1 * R2D); } }
          Object.assign(x, { layer: lay, color: e.color, lt: e.lt, lw: e.lw }); HJ.xformEnt(x, m, null); out.push(x);
        }
      }
    }
    return out;
  }
  point(p) {
    if (!this.c) { this.c = P(p.x, p.y); return; }
    if (!this.r) { this.r = dist(this.c, p); return; }
    const parts = this.clipEnts(p), h = dimH(this.doc) * 1.4, L = this.letter, lay = this.app.autoLayer('leader'), R2 = this.r * this.sc;
    this.tx('상세도', () => {
      this.add(ent('CIRCLE', { c: this.c, r: this.r, lw: THIN }), lay);
      const tp = add(this.c, polar(P(0, 0), this.r + h, Math.PI / 4)); this.add(ent('TEXT', { p: tp, p2: tp, h, rot: 0, s: L, style: 'HJ_KOR', wf: 1, ha: 1, va: 2 }), lay);
      for (const x of parts) this.add(x, x.layer);
      this.add(ent('CIRCLE', { c: P(p.x, p.y), r: R2, lw: THIN, lt: 'PHANTOM' }), lay);
      const lp = P(p.x, p.y - R2 - h * 1.4); this.add(ent('TEXT', { p: lp, p2: lp, h, rot: 0, s: `상세 ${L} (${HJ.fmt(this.sc)} : 1)`, style: 'HJ_KOR', wf: 1, ha: 1, va: 2 }), lay);
    });
    if (L.length === 1 && L >= 'A' && L < 'Z') { this.app.settings.detL = String.fromCharCode(L.charCodeAt(0) + 1); this.app.saveSettings(); }
    this.done();
  }
  get base() { return this.c; }
  preview() {
    if (!this.cur || !this.c) return [];
    if (!this.r) return [ent('CIRCLE', { c: this.c, r: Math.max(1e-6, dist(this.c, this.cur)) })];
    return [ent('CIRCLE', { c: this.c, r: this.r }), ent('CIRCLE', { c: this.cur, r: this.r * this.sc })].concat(this.clipEnts(this.cur).slice(0, 400));
  }
}
C('DETAIL', 'mech', '상세도', 'detail', ['DV'], a => new DetailTool(a));

// ================================================================== 부품표 (BOM) - 품번 · 품명 · 재질 · 수량 · 비고 (위로 쌓는 표, 표제란 위에)
class BomTool extends Tool {
  constructor(app) { super(app); this.rows = null; }
  start() {
    const prev = this.app.settings.bomText || '1, 본체, SM45C, 1, \n2, 덮개, AL6061, 1, \n3, 육각 볼트 M6×20, SCM435, 4, KS B 1002';
    form(this.app, '부품표', [['data', '한 줄에 한 부품: 품번, 품명, 재질, 수량, 비고 (쉼표 또는 Tab - 엑셀에서 복사해 붙여도 됨)', prev, 'ta'], ['h', '문자 높이', 3.5], ['up', '아래에서 위로 쌓기 (머리 줄이 맨 아래)', true, 'c']], v => {
      this.app.settings.bomText = v.data; this.app.saveSettings();
      this.rows = String(v.data || '').split(/\r?\n/).map(l => l.trim()).filter(Boolean).map(l => l.split(l.includes('\t') ? '\t' : ',').map(x => x.trim()));
      this.h = v.h > 0 ? v.h : 3.5; this.up = v.up; this.app.refreshPrompt();
    });
    return this;
  }
  prompt() { return { t: this.rows ? '부품표의 오른쪽 아래 구석 (표제란 바로 위)' : '창에서 부품을 넣어 주세요', opts: this.rows ? [] : [['F', '창 다시 열기']], inp: 'pt' }; }
  option(k) { if (k === 'F') this.start(); }
  build(o) {
    const h = this.h, W = [h * 4, h * 16, h * 8, h * 4, h * 10], tot = W.reduce((a, b) => a + b), rh = h * 2.2, head = ['품번', '품 명', '재 질', '수량', '비 고'];
    const rows = this.up ? [head].concat(this.rows) : [head].concat(this.rows), n = rows.length, out = [], x0 = o.x - tot;
    const yOf = i => this.up ? o.y + i * rh : o.y + (n - 1 - i) * rh;
    for (let i = 0; i <= n; i++) { const y = o.y + i * rh; out.push(ent('LINE', { a: P(x0, y), b: P(o.x, y), lw: i === 0 || i === n || (this.up ? i === 1 : i === n - 1) ? 35 : THIN })); }
    let x = x0; for (let j = 0; j <= W.length; j++) { out.push(ent('LINE', { a: P(x, o.y), b: P(x, o.y + n * rh), lw: j === 0 || j === W.length ? 35 : THIN })); if (j < W.length) x += W[j]; }
    rows.forEach((r, i) => { let xx = x0; W.forEach((w, j) => { const s = String(r[j] || '').trim(); if (s) { const q = P(xx + w / 2, yOf(i) + rh / 2); out.push(ent('TEXT', { p: q, p2: q, h: i === 0 ? h : h * 0.9, rot: 0, s, style: 'HJ_KOR', wf: 1, ha: 1, va: 2 })); } xx += w; }); });
    return out;
  }
  point(p) { if (!this.rows) return; const out = this.build(p), lay = this.app.autoLayer('text'); this.tx('부품표', () => { for (const e of out) this.add(e, lay); }); this.done(); }
  preview() { return this.rows && this.cur ? this.build(this.cur) : []; }
}
C('BOM', 'mech', '부품표', 'bom', [], a => new BomTool(a).start());
HJ.Mech3 = { ThreadMarkTool, BreakLineTool, SectionMarkTool, DetailTool, BomTool };
})();
