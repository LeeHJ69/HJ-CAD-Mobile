/* HJ-CAD Mobile - 3차판 치수 · 주석 · 편의 기능 (데스크톱판 HJ-CAD 와 같은 명령)
   Ver 3.00 (2026-12-31 15:25 최초 작성) 작성자: Lee Ho Jeong
   Ver 3.01 (2026-12-31 17:45) 치수 (자동) 새로: 변 누르기 · 잡고 당기기 = 그 길이, 원 Ø · 호 R, 치수선을 외형선에서 바깥으로 띄움, 빠른 치수도 띄움
   치수: 연속 · 기준선 · 빠른 치수 · 호 길이 · 세로좌표 · 기하 공차 · 데이텀 · 표면 거칠기 · 다듬질 기호 · Ø 붙이기/빼기 · 검사 치수 · 꺾인 치수선 ·
         꺾인 반지름 · 치수 끊기 · 치수 간격 · 도면 축척 · 측정 배율 · 전체 축척 · 치수 스타일 · 치수 업데이트 · 치수 문자 맞춤
   주석: 다중 지시선 · 표 · 문자 축척 · 문자 자리맞추기 · 문자 스타일 · 부품번호 풍선
   편의: 길이 합계 · 면적 합계 · 숫자 합계 · 연속 번호 · 문자 복사 · 일괄 고치기 · 줄 맞추기 · 둘레 · 여러 줄로 · 좌표 기입 · 좌표 목록 · 블록 개수 ·
         교차점에서 모두 끊기 · 블록 분해(속성 유지) · 레이어 합치기 */
(function () {
'use strict';
const HJ = window.HJ; const { P, add, sub, mul, dot, cross, len, dist, unit, perp, lerp, ang, polar, normA, normD } = HJ.V;
const D2R = HJ.D2R, R2D = HJ.R2D, TAU = Math.PI * 2, M = HJ.M;
const G = HJ.G3, ent = G.ent, NUM = HJ.UI.num, esc = HJ.esc, form = HJ.UI.form;
const Tool = HJ.Tool, SelTool = HJ.Tools.SelTool;
const C = HJ.cmd, A = HJ.act;

// ------------------------------------------------------------------ 공통
const dimSt = doc => HJ.Dim.style(doc, { ds: 'HJCAD' });
const dimH = doc => { const s = dimSt(doc); return (s.dimtxt || 2.5) * (s.dimscale || 1); };
const dimA = doc => { const s = dimSt(doc); return (s.dimasz || 2.5) * (s.dimscale || 1); };
const tw = (s, h) => [...String(s)].reduce((w, ch) => w + h * (ch.charCodeAt(0) > 0x2E80 ? 1.0 : 0.72), 0);
HJ.textW = tw;
const B0 = o => Object.assign({ layer: '0', color: 0, lt: 'BYBLOCK', lw: -2, lts: 1 }, o);   // 블록 안 객체 (넣은 객체의 색 · 선을 따름)
const bl = (t, o) => B0(Object.assign({ t }, o));
const txt = (s, p, h, o) => bl('TEXT', Object.assign({ p, p2: p, h, rot: 0, s, style: 'HJ_KOR', wf: 1, ha: 1, va: 2 }, o));
function anonBlock(doc, ents) { const name = doc.uniqueBlockName('*U'); doc.saveBlock(name); doc.blocks.set(name, { name, base: P(0, 0), flags: 1, ents }); return name; }
HJ.anonBlock = anonBlock;
const dims = (ents, kinds) => ents.filter(e => e.t === 'DIMENSION' && (!kinds || kinds.includes(e.dt)));
const regenAll = (doc, list) => { for (const e of list) { doc.modify(e); HJ.Dim.regen(doc, e); } };
const preview = (doc, tmp) => { const out = HJ.items(doc, tmp).map(it => it.e); doc.blocks.delete(tmp.blk); return out; };

// ================================================================== 연속 치수 (DIMCONTINUE) · 기준선 치수 (DIMBASELINE)
function lastLinDim(doc) { for (let i = doc.ents.length - 1; i >= 0; i--) { const e = doc.ents[i]; if (e.t === 'DIMENSION' && (e.dt === 0 || e.dt === 1)) return e; } return null; }
class DimContTool extends Tool {
  constructor(app, baseline) { super(app); this.baseline = baseline; this.n = 0; const b = lastLinDim(this.doc); if (b) this.setBase(b); }
  setBase(b) { this.basedim = b; this.prev = b; this.n = 0; }
  wants() { return this.basedim ? 'point' : 'ent'; }
  accepts(e) { return e.t === 'DIMENSION' && (e.dt === 0 || e.dt === 1); }
  prompt() { return this.basedim ? { t: `${this.baseline ? '기준선' : '연속'} 치수 - 다음 보조선 점 (계속, 끝나면 Enter)`, opts: [['S', '기준 치수 고르기']], inp: 'pt' } : { t: '기준이 될 선형 · 정렬 치수 고르기' }; }
  option(k) { if (k === 'S') this.basedim = null; }
  pick(e) { if (!e || !this.accepts(e)) { this.app.toast('선형 · 정렬 치수를 골라 주세요'); return; } this.setBase(e); }
  make(p) {
    const b = this.basedim, pv = this.prev, u = b.dt === 0 ? P(Math.cos((b.ang || 0) * D2R), Math.sin((b.ang || 0) * D2R)) : unit(sub(b.p14, b.p13)), n = perp(u);
    const from = this.baseline ? b.p13 : pv.p14;
    let off = dot(sub(b.p10, b.p13), n), loc;
    if (this.baseline) { const dli = (dimSt(this.doc).dimdli || 3.75) * (dimSt(this.doc).dimscale || 1) * 2; const sg = Math.sign(off) || 1; loc = add(b.p13, mul(n, off + sg * dli * (this.n + 1))); }
    else loc = add(pv.p13, mul(n, dot(sub(pv.p10, pv.p13), n)));
    const e = HJ.Dim.newDim(this.doc, { dt: b.dt, ang: b.ang, p13: P(from.x, from.y), p14: P(p.x, p.y), p10: loc, ds: b.ds, layer: b.layer });
    if (b.dt === 1) { e.dt = 0; e.ang = Math.atan2(u.y, u.x) * R2D; }
    HJ.Dim.regen(this.doc, e, true); return e;
  }
  point(p) { const e = this.make(p); this.tx(this.baseline ? '기준선 치수' : '연속 치수', d => d.add(e)); this.prev = e; this.n++; }
  preview() { if (!this.basedim || !this.cur) return []; const e = this.make(this.cur); return preview(this.doc, e); }
  highlight() { return this.basedim ? [this.basedim] : []; }
}

// ================================================================== 빠른 치수 (QDIM) - 고른 객체의 끝점 · 중심을 한 번에 (연속 / 기준선 / 세로좌표)
class QDimTool extends SelTool {
  constructor(app) { super(app); this.mode = app.settings.qdimMode || 'C'; }
  prompt() { return { t: '치수선 위치 (위 · 아래 = 가로 치수, 왼쪽 · 오른쪽 = 세로 치수)', opts: [['C', '연속'], ['B', '기준선'], ['O', '세로좌표']], sel: this.mode, inp: 'pt' }; }
  option(k) { this.mode = k; this.app.settings.qdimMode = k; this.app.saveSettings(); }
  feats() {
    const pts = [];
    for (const e of this.sel) {
      if (e.t === 'LINE') pts.push(e.a, e.b); else if (e.t === 'CIRCLE' || e.t === 'ARC') pts.push(e.c);
      else if (e.t === 'LWPOLYLINE') for (const v of e.v) pts.push(v); else if (e.t === 'POINT') pts.push(e.p);
    }
    return pts;
  }
  build(p) {
    const pts = this.feats(); if (pts.length < 2) return [];
    let bb = HJ.bboxPts(pts); const inX = p.x > bb[0] && p.x < bb[2], inY = p.y > bb[1] && p.y < bb[3];
    const horiz = inX && !inY ? true : inY && !inX ? false : (Math.abs(p.y - (bb[1] + bb[3]) / 2) / (bb[3] - bb[1] + 1e-9) > Math.abs(p.x - (bb[0] + bb[2]) / 2) / (bb[2] - bb[0] + 1e-9));
    const key = q => horiz ? q.x : q.y, uniq = [];
    for (const q of pts.slice().sort((a, b) => key(a) - key(b))) if (!uniq.length || Math.abs(key(q) - key(uniq[uniq.length - 1])) > 1e-6) uniq.push(q);
    const doc = this.doc, out = [], dli = (dimSt(doc).dimdli || 3.75) * (dimSt(doc).dimscale || 1) * 2;
    { const st = dimSt(doc), off = Math.max(st.dimdli || 3.75, (st.dimtxt || 2.5) * 2.5) * (st.dimscale || 1), gap = Math.max(off * 0.6, 22 / this.app.view.k);   // Ver 3.01: 외형선 위에 얹히지 않게
      if (horiz && p.y < bb[3] + gap && p.y > bb[1] - gap) p = P(p.x, p.y >= (bb[1] + bb[3]) / 2 ? bb[3] + off : bb[1] - off);
      if (!horiz && p.x < bb[2] + gap && p.x > bb[0] - gap) p = P(p.x >= (bb[0] + bb[2]) / 2 ? bb[2] + off : bb[0] - off, p.y); }
    if (this.mode === 'O') { const o = uniq[0]; for (const q of uniq) out.push(HJ.Dim.ordinate(doc, o, q, horiz ? P(q.x, p.y) : P(p.x, q.y), horiz)); return out; }
    for (let i = 1; i < uniq.length; i++) {
      const a = this.mode === 'B' ? uniq[0] : uniq[i - 1], b = uniq[i];
      const sh = this.mode === 'B' ? (i - 1) * dli * (horiz ? (p.y > bb[3] ? 1 : -1) : (p.x > bb[2] ? 1 : -1)) : 0;
      const loc = horiz ? P(p.x, p.y + sh) : P(p.x + sh, p.y);
      out.push(HJ.Dim.linear(doc, a, b, loc, horiz ? 'h' : 'v'));
    }
    return out;
  }
  point(p) { const out = this.build(p); if (!out.length) { this.app.toast('끝점이 2개 이상인 객체를 골라 주세요'); this.done(); return; } this.tx('빠른 치수', d => out.forEach(e => d.add(e))); this.app.clearSel(); this.done(); }
  preview() { if (!this.sel || !this.cur) return []; const out = this.build(this.cur); const r = []; for (const e of out.slice(0, 40)) r.push(...preview(this.doc, e)); return r; }
}

// ================================================================== 호 길이 치수 (DIMARC) · 세로좌표 치수 (DIMORDINATE)
class DimArcTool extends Tool {
  constructor(app) { super(app); this.arc = null; }
  wants() { return this.arc ? 'point' : 'ent'; }
  accepts(e) { return e.t === 'ARC' || e.t === 'LWPOLYLINE'; }
  prompt() { return { t: this.arc ? '치수 위치' : '호 고르기 (호 또는 폴리선의 호 부분)', inp: 'pt' }; }
  pick(e, p) {
    const pr = e && HJ.prim3(this.doc, e, p);
    if (!pr || pr.k !== 'C') { this.app.toast('호를 골라 주세요'); return; }
    if (e.t === 'ARC') this.arc = e;
    else { let best = null; for (const q of HJ.pieces(e)) if (q.k === 'A') { const d = dist(HJ.nearestOnPiece(q, p).p, p); if (!best || d < best.d) best = { d, q }; } const q = best.q; this.arc = { c: q.c, r: q.r, a1: normD(q.s * R2D), a2: normD(q.e * R2D) }; }
  }
  point(p) { this.tx('호 길이 치수', d => d.add(HJ.Dim.arcLength(d, this.arc, p))); this.arc = null; }
  preview() { return this.arc && this.cur ? preview(this.doc, HJ.Dim.arcLength(this.doc, this.arc, this.cur)) : []; }
  highlight() { return this.arc && this.arc.id ? [this.arc] : []; }
}
class DimOrdTool extends Tool {
  constructor(app) { super(app); this.f = null; this.force = null; this.setO = false; }
  get origin() { const o = this.doc.header.ordOrigin; return o ? P(o.x, o.y) : P(0, 0); }
  prompt() { if (this.setO) return { t: '세로좌표 원점 (0 기준점)', inp: 'pt' }; const o = this.origin; return this.f ? { t: '지시선 끝점 (위아래로 끌면 X 값, 좌우로 끌면 Y 값)', opts: [['X', 'X 값'], ['Y', 'Y 값']], sel: this.force || '', inp: 'pt' } : { t: `잴 점 (원점 ${HJ.fmt(o.x)}, ${HJ.fmt(o.y)})`, opts: [['O', '원점 바꾸기']], inp: 'pt' }; }
  option(k) { if (k === 'O') this.setO = true; if (k === 'X' || k === 'Y') this.force = k; }
  make(q) { const f = this.f, dx = q.x - f.x, dy = q.y - f.y, xT = this.force === 'X' || (this.force == null && Math.abs(dy) >= Math.abs(dx)); return HJ.Dim.ordinate(this.doc, this.origin, f, q, xT); }
  point(p) {
    if (this.setO) { this.doc.header.ordOrigin = P(p.x, p.y); this.setO = false; return; }
    if (!this.f) { this.f = P(p.x, p.y); return; }
    this.tx('세로좌표 치수', d => d.add(this.make(p))); this.f = null; this.force = null;
  }
  get base() { return this.f; }
  preview() { return this.f && this.cur ? preview(this.doc, this.make(this.cur)) : []; }
}

// ================================================================== 기하 공차 (TOLERANCE) - 기입틀 블록 (데스크톱판 build_fcf 와 같은 모양)
const GDT = [['', '(없음)'], ['STRAIGHT', '진직도 ─'], ['FLAT', '평면도 ▱'], ['CIRC', '진원도 ○'], ['CYL', '원통도 ⌭'], ['PLINE', '선의 윤곽도 ⌒'], ['PSURF', '면의 윤곽도 ⌓'],
  ['PERP', '직각도 ⊥'], ['ANG', '경사도 ∠'], ['PARA', '평행도 //'], ['POS', '위치도 ⌖'], ['CONC', '동심도 ◎'], ['SYM', '대칭도 ⌯'], ['CRUN', '원주 흔들림 ↗'], ['TRUN', '온 흔들림 ⌰']];
function arrowTri(a, b, size, half) { const u = unit(sub(b, a)), n = perp(u), base = sub(b, mul(u, size)); return [b, add(base, mul(n, half)), sub(base, mul(n, half))]; }
function gdtPrims(k) {
  const L = (a, b) => ['L', P(...a), P(...b)], Cc = (c, r) => ['C', P(...c), r];
  switch (k) {
    case 'STRAIGHT': return [L([-0.8, 0], [0.8, 0])];
    case 'FLAT': { const p = [[-0.8, -0.45], [0.45, -0.45], [0.8, 0.45], [-0.45, 0.45]]; return p.map((q, i) => L(q, p[(i + 1) % 4])); }
    case 'CIRC': return [Cc([0, 0], 0.7)];
    case 'CYL': return [Cc([0, 0], 0.5), L([-0.858, -0.486], [-0.008, 0.986]), L([0.008, -0.986], [0.858, 0.486])];
    case 'PLINE': return [['A', P(0, -0.35), 0.75, 0, 180]];
    case 'PSURF': return [['A', P(0, -0.35), 0.75, 0, 180], L([-0.75, -0.35], [0.75, -0.35])];
    case 'PERP': return [L([-0.8, -0.7], [0.8, -0.7]), L([0, -0.7], [0, 0.8])];
    case 'ANG': return [L([-0.8, -0.6], [0.8, -0.6]), L([-0.8, -0.6], [0.7, 0.55])];
    case 'PARA': return [L([-0.7, -0.7], [-0.1, 0.7]), L([0.1, -0.7], [0.7, 0.7])];
    case 'POS': return [Cc([0, 0], 0.5), L([-0.85, 0], [0.85, 0]), L([0, -0.85], [0, 0.85])];
    case 'CONC': return [Cc([0, 0], 0.32), Cc([0, 0], 0.72)];
    case 'SYM': return [L([-0.5, 0.45], [0.5, 0.45]), L([-0.85, 0], [0.85, 0]), L([-0.5, -0.45], [0.5, -0.45])];
    case 'CRUN': { const a = P(-0.55, -0.75), b = P(0.5, 0.75); return [['L', a, b], ['F', arrowTri(a, b, 0.42, 0.17)]]; }
    case 'TRUN': { const a1 = P(-0.8, -0.75), b1 = P(-0.05, 0.75), a2 = P(-0.05, -0.75), b2 = P(0.7, 0.75); return [['L', a1, b1], ['F', arrowTri(a1, b1, 0.38, 0.15)], ['L', a2, b2], ['F', arrowTri(a2, b2, 0.38, 0.15)], L([-0.8, -0.75], [-0.05, -0.75])]; }
  }
  return [];
}
function primsTo(prims, ox, oy, s) {
  const tf = q => P(ox + q.x * s, oy + q.y * s), out = [];
  for (const pr of prims) {
    if (pr[0] === 'L') out.push(bl('LINE', { a: tf(pr[1]), b: tf(pr[2]) }));
    else if (pr[0] === 'C') out.push(bl('CIRCLE', { c: tf(pr[1]), r: pr[2] * s }));
    else if (pr[0] === 'A') out.push(bl('ARC', { c: tf(pr[1]), r: pr[2] * s, a1: pr[3], a2: pr[4] }));
    else if (pr[0] === 'F') { const q = pr[1].map(tf); out.push(bl('SOLID', { q: [q[0], q[1], q[2], q[2]] })); }
  }
  return out;
}
HJ.gdtPrims = gdtPrims; HJ.primsTo = primsTo;
function buildFCF(doc, rows, h) {
  const out = [], H = 2 * h, pad = 0.6 * h, yTop = H * rows.length / 2, widths = [];
  rows.forEach((row, k) => {
    const y0 = yTop - H * (k + 1), yc = y0 + H / 2; let x = 0;
    const tol = (row.dia ? 'Ø' : '') + (row.tol || ''), mod = row.mod || '';
    const cells = [H, Math.max(tw(tol, h) + 2 * pad + (mod ? 1.6 * h : 0), H)];
    const dl = [];
    for (let dn of row.datums || []) { if (!dn) continue; let dm = ''; for (const [t, m] of [['Ⓜ', 'M'], ['(M)', 'M'], ['Ⓛ', 'L'], ['(L)', 'L']]) if (dn.endsWith(t) && dn.length > t.length) { dn = dn.slice(0, -t.length); dm = m; break; } dl.push([dn, dm]); cells.push(Math.max(tw(dn, h) + 2 * pad + (dm ? 1.6 * h : 0), H)); }
    for (const w of cells) { out.push(bl('LWPOLYLINE', { closed: true, v: [[x, y0], [x + w, y0], [x + w, y0 + H], [x, y0 + H]].map(([a, b]) => ({ x: a, y: b, b: 0 })) })); x += w; }
    widths.push(x);
    out.push(...primsTo(gdtPrims(row.sym || ''), H / 2, yc, H * 0.33));
    const x1 = H;
    if (tol) out.push(txt(tol, P(x1 + pad, yc), h, { ha: 0, va: 2 }));
    if (mod) { const mx = x1 + cells[1] - pad - 0.8 * h; out.push(bl('CIRCLE', { c: P(mx, yc), r: 0.75 * h }), txt(mod, P(mx, yc), h * 0.85)); }
    let x2 = x1 + cells[1];
    dl.forEach(([dn, dm], i) => { const w = cells[2 + i]; if (dm) { out.push(txt(dn, P(x2 + pad + tw(dn, h) / 2, yc), h)); const mx = x2 + w - pad - 0.8 * h; out.push(bl('CIRCLE', { c: P(mx, yc), r: 0.75 * h }), txt(dm, P(mx, yc), h * 0.85)); } else out.push(txt(dn, P(x2 + w / 2, yc), h)); x2 += w; });
  });
  return { ents: out, w: Math.max(0, ...widths), H: H * rows.length };
}
class ToleranceTool extends Tool {
  constructor(app) { super(app); this.fcf = null; this.leader = null; }
  start() {
    const s = this.app.settings.gdt || { sym: 'POS', dia: true, tol: '0.05', mod: '', d1: 'A', d2: '', d3: '', two: false, sym2: '', tol2: '' }, h = dimH(this.doc);
    form(this.app, '기하 공차 (GD&T)', [['sym', '기호', s.sym, 's', GDT], ['dia', 'Ø (지름 공차역)', s.dia, 'c'], ['tol', '공차 값', s.tol, 't'], ['mod', '재료 조건', s.mod, 's', [['', '없음'], ['M', 'Ⓜ 최대 실체'], ['L', 'Ⓛ 최소 실체']]],
      ['d1', '데이텀 1 (예: A, A(M))', s.d1, 't'], ['d2', '데이텀 2', s.d2, 't'], ['d3', '데이텀 3', s.d3, 't'], ['two', '둘째 줄도 넣기', s.two, 'c'], ['sym2', '둘째 줄 기호', s.sym2 || '', 's', GDT], ['tol2', '둘째 줄 공차 값', s.tol2 || '', 't'], ['h', '문자 높이', h]], v => {
      this.app.settings.gdt = v; this.app.saveSettings();
      const rows = [{ sym: v.sym, dia: v.dia, tol: v.tol, mod: v.mod, datums: [v.d1, v.d2, v.d3] }]; if (v.two && (v.sym2 || v.tol2)) rows.push({ sym: v.sym2, tol: v.tol2, datums: [] });
      this.fcf = buildFCF(this.doc, rows, v.h > 0 ? v.h : h); this.app.refreshPrompt();
    });
    return this;
  }
  prompt() { if (!this.fcf) return { t: '창에서 공차를 넣어 주세요', opts: [['F', '창 다시 열기']] }; return { t: this.leader === 0 ? '화살표 끝 (가리킬 형체)' : '기입틀 위치 (왼쪽 가운데)', opts: this.leader == null ? [['L', '지시선 붙이기']] : [], inp: 'pt' }; }
  option(k) { if (k === 'F') this.start(); if (k === 'L') this.leader = 0; }
  insP(p) { return this.leader && p.x < this.leader.x ? P(p.x - this.fcf.w, p.y) : p; }
  point(p) {
    if (!this.fcf) return;
    if (this.leader === 0) { this.leader = P(p.x, p.y); return; }
    const q = this.insP(p), lay = this.app.autoLayer('leader');
    this.tx('기하 공차', d => { const name = anonBlock(d, this.fcf.ents.map(HJ.clone)); if (this.leader) this.add(ent('LEADER', { pts: [this.leader, P(p.x, p.y)], arrow: true }), lay); this.add(ent('INSERT', { name, p: q, sx: 1, sy: 1, rot: 0 }), lay); });
    this.done();
  }
  get base() { return this.leader || null; }
  preview() {
    if (!this.fcf || !this.cur || this.leader === 0) return [];
    const q = this.insP(this.cur), m = M.T(q.x, q.y), out = this.fcf.ents.map(e => { const c = HJ.clone(e); c.layer = this.doc.clayer; HJ.xformEnt(c, m, null); return c; });
    if (this.leader) out.push(ent('LEADER', { pts: [this.leader, this.cur], arrow: true }));
    return out;
  }
}

// ================================================================== 데이텀 기호 (DATUM)
class DatumTool extends Tool {
  constructor(app) { super(app); this.p0 = null; this.h = dimH(this.doc); }
  get letter() { return this.app.settings.datumL || 'A'; }
  prompt() { return { t: this.p0 ? '문자 상자 방향' : `데이텀을 붙일 점 (형체 위) · 문자 ${this.letter}`, opts: this.p0 ? [] : [['T', '문자 바꾸기']], inp: 'pt' }; }
  option(k) { if (k === 'T') this.app.ask('데이텀 문자', this.letter, v => { if (v.trim()) { this.app.settings.datumL = v.trim().toUpperCase(); this.app.saveSettings(); this.app.refreshPrompt(); } }); }
  geom(p) {
    const h = this.h, p0 = this.p0, u = dist(p0, p) > 1e-9 ? unit(sub(p, p0)) : P(0, 1), n = perp(u), th = 0.9 * h, bw = 0.6 * h;
    const apex = add(p0, mul(u, th)), tri = [add(p0, mul(n, bw)), sub(p0, mul(n, bw)), apex], B = 2 * h, dd = Math.max(dist(p0, p), th + 1.5 * B), bc = add(p0, mul(u, dd));
    const t = Math.min(Math.abs(u.x) > 1e-9 ? B / 2 / Math.abs(u.x) : 1e9, Math.abs(u.y) > 1e-9 ? B / 2 / Math.abs(u.y) : 1e9), edge = sub(bc, mul(u, t));
    const rel = q => sub(q, p0), c = rel(bc);
    return [bl('SOLID', { q: [rel(tri[0]), rel(tri[1]), rel(tri[2]), rel(tri[2])] }), bl('LINE', { a: rel(apex), b: rel(edge) }),
      bl('LWPOLYLINE', { closed: true, v: [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => ({ x: c.x + a * B / 2, y: c.y + b * B / 2, b: 0 })) }), txt(this.letter, c, h)];
  }
  point(p) {
    if (!this.p0) { this.p0 = P(p.x, p.y); return; }
    const ents = this.geom(p), L = this.letter, lay = this.app.autoLayer('leader');
    this.tx('데이텀', d => { const name = anonBlock(d, ents); this.add(ent('INSERT', { name, p: this.p0, sx: 1, sy: 1, rot: 0 }), lay); });
    if (L.length === 1 && L >= 'A' && L < 'Z') { this.app.settings.datumL = String.fromCharCode(L.charCodeAt(0) + 1); this.app.saveSettings(); }
    this.done();
  }
  get base() { return this.p0; }
  preview() { if (!this.p0 || !this.cur) return []; const m = M.T(this.p0.x, this.p0.y); return this.geom(this.cur).map(e => { const c = HJ.clone(e); c.layer = this.doc.clayer; HJ.xformEnt(c, m, null); return c; }); }
}

// ================================================================== 표면 거칠기 기호 (ROUGHNESS) - ISO 1302
function roughEnts(kind, text, h) {
  const k = Math.tan(30 * D2R), H1 = 1.4 * h, H2 = Math.max(3 * h, 2.1 * H1), left = P(-k * H1, H1), right = P(k * H2, H2), out = [bl('LINE', { a: P(0, 0), b: left }), bl('LINE', { a: P(0, 0), b: right })];
  if (kind === 1) out.push(bl('LINE', { a: left, b: P(k * H1, H1) }));
  else if (kind === 2) { const r = H1 / 3; out.push(bl('CIRCLE', { c: P(0, 2 * r), r })); }
  if (text) { const w = tw(text, h) + 0.6 * h; out.push(bl('LINE', { a: right, b: P(right.x + w, right.y) }), txt(text, P(right.x + 0.3 * h, right.y - 0.6 * h), h, { ha: 0, va: 2 })); }
  return out;
}
class SymbolPlaceTool extends Tool {   // 블록 모양을 점 → 각도로 놓는 공통 도구
  constructor(app, name, ents) { super(app); this.name = name; this.ents = ents; this.p = null; }
  prompt() { return { t: this.p ? '회전 각도 (점 또는 숫자 °, Enter = 0)' : '기호 끝점 (표면 위)', inp: this.p ? 'num' : 'pt' }; }
  make(rot) { const lay = this.app.autoLayer('leader'); this.tx(this.name, d => { const nm = anonBlock(d, this.ents.map(HJ.clone)); this.add(ent('INSERT', { name: nm, p: this.p, sx: 1, sy: 1, rot }), lay); }); this.done(); }
  point(p) { if (!this.p) { this.p = P(p.x, p.y); return; } this.make(normD(ang(this.p, p) * R2D - 90)); }
  input(s) { const v = NUM(s); if (v == null || !this.p) return false; this.make(v); return true; }
  end() { if (this.p) this.make(0); else this.done(); }
  get base() { return this.p; }
  preview() { const q = this.p || this.cur; if (!q) return []; const rot = this.p && this.cur && dist(this.p, this.cur) > 1e-9 ? ang(this.p, this.cur) - Math.PI / 2 : 0; const m = M.mul(M.T(q.x, q.y), M.R(rot)); return this.ents.map(e => { const c = HJ.clone(e); c.layer = this.doc.clayer; HJ.xformEnt(c, m, null); return c; }); }
}
HJ.SymbolPlaceTool = SymbolPlaceTool;
function roughness(app) {
  const s = app.settings.rough || { kind: 1, text: 'Ra 0.8' }, h = dimH(app.doc);
  form(app, '표면 거칠기 기호', [['kind', '종류', s.kind, 's', [[0, '기본 기호 √ (가공 방법 지정 없음)'], [1, '제거 가공 필요 (√ + 가로선)'], [2, '제거 가공 허용 안 함 (√ + 원)']]], ['text', '요구 사항 (가로선 아래, 예: Ra 0.8)', s.text, 't'], ['h', '문자 높이', s.h || h]], v => {
    app.settings.rough = { kind: +v.kind, text: v.text, h: v.h }; app.saveSettings();
    app.setToolObj(Object.assign(new SymbolPlaceTool(app, '표면 거칠기', roughEnts(+v.kind, String(v.text || '').trim(), v.h > 0 ? v.h : h)), { _cmd: 'ROUGHNESS', _name: '표면 거칠기' }));
  }, { head: 'ISO 1302 방식 - 기호 끝을 표면 위에 누른 뒤 회전 각도를 줍니다.' });
}
// 표면 다듬질 · 처리 기호 (SURFSYM) - 다듬질 기호 ▽ (KS 옛 기호) · 처리 범위 · 일괄 지시
function triMarks(n, h, wave) {
  const out = [], s = h * 1.2, gap = s * 1.05;
  const x0 = -(n - 1) * gap / 2;
  if (wave) { const pts = []; for (let i = 0; i <= 16; i++) { const t = i / 16; pts.push(P(-s + 2 * s * t, Math.sin(t * TAU) * s * 0.3 + s * 0.5)); } out.push(bl('LWPOLYLINE', { closed: false, v: pts.map(q => ({ x: q.x, y: q.y, b: 0 })) })); return out; }
  for (let i = 0; i < n; i++) { const cx = x0 + i * gap; out.push(bl('LWPOLYLINE', { closed: true, v: [P(cx - s / 2, s), P(cx + s / 2, s), P(cx, 0)].map(q => ({ x: q.x, y: q.y, b: 0 })) })); }
  return out;
}
function surfSym(app) {
  const s = app.settings.surf || { kind: '3', text: '' }, h = dimH(app.doc);
  form(app, '표면 다듬질 · 처리 기호', [['kind', '종류', s.kind, 's', [['1', '▽ 거친 다듬질'], ['2', '▽▽ 보통 다듬질'], ['3', '▽▽▽ 정밀 다듬질'], ['4', '▽▽▽▽ 초정밀 다듬질'], ['0', '～ 다듬질 안 함'], ['R', '처리 범위 (굵은 1점 쇄선 + 지시)'], ['G', '일괄 지시 (√ (√ ▽ …) 표제란 옆)']]],
    ['text', '처리 · 가공 방법 (예: 열처리 HRC 58~62, 연삭)', s.text, 't'], ['h', '크기 (문자 높이)', h]], v => {
    app.settings.surf = { kind: v.kind, text: v.text }; app.saveSettings();
    const hh = v.h > 0 ? v.h : h, t = String(v.text || '').trim();
    if (v.kind === 'R') { app.setToolObj(Object.assign(new RangeTool(app, t, hh), { _cmd: 'SURFSYM', _name: '처리 범위' })); return; }
    let ents;
    if (v.kind === 'G') { ents = roughEnts(1, '', hh); ents.push(txt('(', P(tw('', hh) + hh * 2.4, hh * 1.6), hh * 1.6)); const m = triMarks(3, hh * 0.8, false).map(e => { HJ.xformEnt(e, M.T(hh * 5, hh * 0.9), null); return e; }); ents.push(...m, txt(')', P(hh * 7.6, hh * 1.6), hh * 1.6)); }
    else ents = triMarks(+v.kind || 0, hh, v.kind === '0');
    if (t) ents.push(txt(t, P(hh * (v.kind === 'G' ? 8.6 : 2.4), hh * 0.6), hh, { ha: 0 }));
    app.setToolObj(Object.assign(new SymbolPlaceTool(app, '다듬질 기호', ents), { _cmd: 'SURFSYM', _name: '다듬질 기호' }));
  });
}
class RangeTool extends Tool {   // 처리 범위: 두 점 사이 굵은 1점 쇄선 (외형선에서 조금 띄움) + 지시 문자
  constructor(app, t, h) { super(app); this.t = t; this.h = h; }
  prompt() { return { t: ['처리 범위 시작점', '처리 범위 끝점', '띄울 쪽 (외형선 바깥)', '지시 문자 위치'][this.pts.length], inp: 'pt' }; }
  seg(side) { const [a, b] = this.pts, n = perp(unit(sub(b, a))), sg = Math.sign(dot(sub(side, a), n)) || 1, o = mul(n, sg * this.h * 0.6); return [add(a, o), add(b, o)]; }
  point(p) {
    this.pts.push(P(p.x, p.y)); if (this.pts.length < 4) return;
    const [a, b] = this.seg(this.pts[2]), lay = this.app.autoLayer('leader');
    this.tx('처리 범위', d => {
      this.add(ent('LWPOLYLINE', { v: [{ x: a.x, y: a.y, b: 0 }, { x: b.x, y: b.y, b: 0 }], closed: false, cw: this.h * 0.25, lt: 'CENTER' }), lay);
      if (this.t) { const m = lerp(a, b, 0.5), q = this.pts[3]; this.add(ent('LEADER', { pts: [m, q, add(q, P(q.x >= m.x ? this.h : -this.h, 0))], arrow: true }), lay); this.add(ent('MTEXT', { p: add(q, P(q.x >= m.x ? this.h * 1.3 : -this.h * 1.3, 0)), h: this.h, w: 0, attach: q.x >= m.x ? 4 : 6, rot: 0, s: this.t, style: 'HJ_KOR' }), lay); }
    });
    this.done();
  }
  preview() { if (!this.cur) return []; if (this.pts.length === 1) return [ent('LINE', { a: this.pts[0], b: this.cur })]; if (this.pts.length >= 2) { const [a, b] = this.seg(this.pts[2] || this.cur); return [ent('LINE', { a, b })]; } return []; }
}

// ================================================================== 치수 꾸밈: 검사 치수 · 꺾인 치수선 · 치수 끊기 (XDATA HJDECO)
function setDeco(app, list, key, val, name) {
  const doc = app.doc; doc.begin(name);
  list.forEach((e, i) => { doc.modify(e); const d = Object.assign({}, e.deco || {}); const v = typeof val === 'function' ? val(e, i) : val; if (v == null) delete d[key]; else d[key] = v; e.deco = Object.keys(d).length ? d : undefined; if (!e.deco) delete e.deco; HJ.Dim.regen(doc, e); });
  doc.commit(); app.redraw(true);
}
const nextLabel = (lab, k) => { const m = /^(.*?)(\d+)$/.exec(lab); if (m) return m[1] + String(+m[2] + k).padStart(m[2].length, '0'); if (/^[A-Z]$/.test(lab)) return String.fromCharCode(lab.charCodeAt(0) + k); return lab; };
class InspectDimTool extends SelTool {
  selected(ents) {
    const ds = dims(ents); if (!ds.length) { this.app.toast('치수를 골라 주세요'); this.done(); return; }
    const s = this.app.settings.insp || { shape: 0, label: '1', rate: '100%', ul: true, ur: true, auto: true };
    form(this.app, `검사 치수 (${ds.length}개)`, [['shape', '틀 모양', s.shape, 's', [[0, '둥근 틀'], [1, '각진 틀'], [2, '틀 없음 (라벨 · 빈도만)']]], ['ul', '라벨 넣기', s.ul, 'c'], ['label', '라벨 (예: 1, A, P01)', s.label, 't'], ['auto', '라벨 자동 번호 (고른 순서)', s.auto, 'c'], ['ur', '검사 빈도 넣기', s.ur, 'c'], ['rate', '검사 빈도 (예: 100%)', s.rate, 't'], ['off', '검사 치수 빼기', false, 'c']], v => {
      if (v.off) { setDeco(this.app, ds, 'insp', null, '검사 치수 빼기'); return; }
      this.app.settings.insp = { shape: +v.shape, label: v.label, rate: v.rate, ul: v.ul, ur: v.ur, auto: v.auto };
      setDeco(this.app, ds, 'insp', (e, i) => ({ shape: +v.shape, label: v.ul ? (v.auto ? nextLabel(String(v.label), i) : v.label) : '', rate: v.ur ? v.rate : '' }), '검사 치수');
      if (v.ul && v.auto) this.app.settings.insp.label = nextLabel(String(v.label), ds.length); this.app.saveSettings();
    });
    this.app.clearSel(); this.done();
  }
}
class DimJogLineTool extends Tool {
  constructor(app) { super(app); this.d = null; }
  wants() { return this.d ? 'point' : 'ent'; }
  accepts(e) { return e.t === 'DIMENSION' && (e.dt === 0 || e.dt === 1); }
  prompt() { return { t: this.d ? '꺾기 기호 자리 (치수선 위, Enter = 1/4 자리)' : '선형 · 정렬 치수 고르기', opts: this.d ? [['R', '꺾기 빼기']] : [], inp: 'pt' }; }
  pick(e) { if (!e || !this.accepts(e)) { this.app.toast('선형 · 정렬 치수를 골라 주세요'); return; } this.d = e; }
  option(k) { if (k === 'R' && this.d) { setDeco(this.app, [this.d], 'jog', null, '꺾기 빼기'); this.done(); } }
  point(p) {
    const e = this.d, u = e.dt === 0 ? P(Math.cos((e.ang || 0) * D2R), Math.sin((e.ang || 0) * D2R)) : unit(sub(e.p14, e.p13));
    const s1 = dot(e.p13, u), s2 = dot(e.p14, u), t = Math.max(0.05, Math.min(0.95, (dot(p, u) - s1) / ((s2 - s1) || 1)));
    setDeco(this.app, [e], 'jog', { t: +t.toFixed(4) }, '꺾인 치수선'); this.done();
  }
  end() { if (this.d) { setDeco(this.app, [this.d], 'jog', { t: 0.25 }, '꺾인 치수선'); } this.done(); }
  highlight() { return this.d ? [this.d] : []; }
}
class DimBreakTool extends SelTool {
  constructor(app) { super(app); this.dims = null; }
  prompt() { return { t: this.dims ? `치수 ${this.dims.length}개 - 끊을 때 기준이 될 객체 고르기 → [완료] (Enter = 자동)` : '' , opts: this.dims ? [['A', '자동 (겹친 객체 모두)'], ['R', '끊기 빼기'], ['G', '간격 ' + HJ.fmt(this.gap())]] : [] }; }
  gap() { return this.app.settings.dimBrkGap > 0 ? this.app.settings.dimBrkGap : dimH(this.doc) * 1.5; }
  selected(ents) {
    if (!this.dims) { this.dims = dims(ents); if (!this.dims.length) { this.app.toast('치수를 골라 주세요'); this.done(); return; } this.app.clearSel(); this.sel = null; this.app.refreshPrompt(); return; }
    this.apply(ents.filter(e => e.t !== 'DIMENSION'));
  }
  wants() { return 'sel'; }
  option(k) {
    if (!this.dims) return;
    if (k === 'A') this.apply(null);
    if (k === 'R') { setDeco(this.app, this.dims, 'breaks', null, '치수 끊기 빼기'); this.done(); }
    if (k === 'G') this.app.ask('끊는 간격 (0 = 문자 높이 × 1.5)', String(this.app.settings.dimBrkGap || 0), v => { const g = NUM(v); if (g != null && g >= 0) { this.app.settings.dimBrkGap = g; this.app.saveSettings(); this.app.refreshPrompt(); } });
  }
  end() { if (this.dims) this.apply(null); else this.done(); }
  apply(objs) {
    const doc = this.doc;
    setDeco(this.app, this.dims, 'breaks', e => {
      let w = objs;
      if (!w) { const bb = HJ.entBBox(doc, e); w = HJ.bboxValid(bb) ? doc.ents.filter(o => o !== e && o.t !== 'DIMENSION' && o.t !== 'TEXT' && o.t !== 'MTEXT' && this.app.isVisible(o) && G.bbHit(HJ.entBBox(doc, o), bb)) : []; }
      return w.length ? { gap: +this.gap().toFixed(4), with: w.map(o => o.id) } : null;
    }, '치수 끊기');
    this.app.clearSel(); this.done();
  }
}
// 꺾인 반지름 치수 (DIMJOGGED) - 중심이 먼 큰 호 (블록)
class JoggedRadiusTool extends Tool {
  constructor(app) { super(app); this.cc = null; this.co = null; this.pd = null; }
  wants() { return this.cc ? 'point' : 'ent'; }
  accepts(e) { return e.t === 'CIRCLE' || e.t === 'ARC'; }
  prompt() { return { t: !this.cc ? '원 · 호 고르기' : !this.co ? '중심 대신 쓸 점 (치수선이 시작하는 곳)' : !this.pd ? '치수선 위치 (호 위 화살표 쪽)' : '꺾기 위치', inp: 'pt' }; }
  pick(e) { if (!e || !this.accepts(e)) { this.app.toast('원이나 호를 골라 주세요'); return; } this.cc = e; }
  geom(jog) {   // 대신 쓸 중심 co → (반지름 방향과 나란히) → 꺾기 → 호 위 화살표
    const c = this.cc.c, r = this.cc.r, co = this.co, pd = this.pd, h = dimH(this.doc), asz = dimA(this.doc);
    const u = unit(sub(pd, c)), n = perp(u), tip = add(c, mul(u, r));
    const sj = Math.max(dot(sub(co, c), u) + asz, Math.min(r - asz * 2.5, dot(sub(jog || lerp(co, tip, 0.5), c), u)));
    const jp = add(c, mul(u, sj)), k = add(co, mul(u, sj - dot(sub(co, c), u) - asz * 1.5));
    const out = [bl('LINE', { a: co, b: k }), bl('LINE', { a: k, b: jp }), bl('LINE', { a: jp, b: tip })];
    const ah = sub(tip, mul(u, asz)), w = asz / 6; out.push(bl('SOLID', { q: [tip, add(ah, mul(n, w)), sub(ah, mul(n, w)), sub(ah, mul(n, w))] }));
    const st = dimSt(this.doc), val = 'R' + HJ.Dim.fmtDim(r * (st.dimlfac || 1), st.dimdec ?? 2, 8), rot = Math.atan2(u.y, u.x), rr = Math.cos(rot) < 0 ? rot + Math.PI : rot;
    out.push(txt(val, add(lerp(jp, tip, 0.5), mul(perp(P(Math.cos(rr), Math.sin(rr))), h * 0.8)), h, { rot: normD(rr * R2D) }));
    return out;
  }
  point(p) {
    if (!this.co) { this.co = P(p.x, p.y); return; }
    if (!this.pd) { this.pd = P(p.x, p.y); return; }
    const g = this.geom(p), lay = this.app.autoLayer('dim'); this.tx('꺾인 반지름 치수', d => { const nm = anonBlock(d, g); this.add(ent('INSERT', { name: nm, p: P(0, 0), sx: 1, sy: 1, rot: 0 }), lay); }); this.done();
  }
  preview() { if (!this.cc || !this.cur) return []; if (!this.co) return [ent('LINE', { a: this.cc.c, b: this.cur })]; if (!this.pd) { const u = unit(sub(this.cur, this.cc.c)); return [ent('LINE', { a: this.co, b: add(this.cc.c, mul(u, this.cc.r)) })]; } return this.geom(this.cur).map(e => Object.assign(HJ.clone(e), { layer: this.doc.clayer })); }
  highlight() { return this.cc ? [this.cc] : []; }
}

// ================================================================== 치수 간격 맞추기 (DIMSPACE) · Ø 붙이기/빼기 · 업데이트 · 문자 맞춤
class DimSpaceTool extends Tool {
  constructor(app) { super(app); this.bd = null; }
  wants() { return this.bd ? 'sel' : 'ent'; }
  accepts(e) { return e.t === 'DIMENSION' && (e.dt === 0 || e.dt === 1); }
  prompt() { return { t: this.bd ? '간격을 맞출 치수들 고르기 → [완료]' : '기준 치수 (그대로 있을 치수)' }; }
  pick(e) { if (!e || !this.accepts(e)) { this.app.toast('선형 · 정렬 치수를 골라 주세요'); return; } this.bd = e; }
  selected(ents) {
    const ds = dims(ents, [0, 1]).filter(e => e !== this.bd); if (!ds.length) { this.done(); return; }
    const b = this.bd, u = b.dt === 0 ? P(Math.cos((b.ang || 0) * D2R), Math.sin((b.ang || 0) * D2R)) : unit(sub(b.p14, b.p13)), n = perp(u);
    const st = dimSt(this.doc), def = (st.dimdli || 3.75) * (st.dimscale || 1) * 2;
    form(this.app, '치수 간격 맞추기', [['g', '간격 (0 = 한 줄로)', this.app.settings.dimSpace != null ? this.app.settings.dimSpace : def]], v => {
      const g = v.g >= 0 ? v.g : def; this.app.settings.dimSpace = g; this.app.saveSettings();
      const o0 = dot(b.p10, n), side = Math.sign(dot(sub(b.p10, b.p13), n)) || 1;
      ds.sort((p, q) => Math.abs(dot(p.p10, n) - o0) - Math.abs(dot(q.p10, n) - o0));
      this.tx('치수 간격', d => ds.forEach((e, i) => { d.modify(e); const want = o0 + side * g * (i + 1), cur = dot(e.p10, n); e.p10 = add(e.p10, mul(n, want - cur)); if (e.f70 & 128 && e.p11) e.p11 = add(e.p11, mul(n, want - cur)); HJ.Dim.regen(d, e); }));
    });
    this.app.clearSel(); this.done();
  }
  highlight() { return this.bd ? [this.bd] : []; }
}
function dimDiaSet(app, ents, on) {
  const ds = dims(ents, [0, 1]); if (!ds.length) { app.toast('선형 · 정렬 치수를 골라 주세요'); return; }
  app.doc.begin(on ? 'Ø 붙이기' : 'Ø 빼기');
  for (const e of ds) { app.doc.modify(e); const info = Object.assign({}, HJ.Dim.readInfo(e)); let b = info.base == null ? '<>' : info.base; b = b.replace(/^(%%[cC]|Ø|⌀)+/, ''); if (on && e.dt !== 3) b = 'Ø' + (b || '<>'); info.base = b; e.info = info; HJ.Dim.regen(app.doc, e); }
  app.doc.commit(); app.redraw(true);
}
class DimSelTool extends SelTool { constructor(app, fn) { super(app); this.fn = fn; } selected(ents) { this.fn(this.app, ents); this.app.clearSel(); this.done(); } }
class DimTextEditTool extends Tool {
  constructor(app) { super(app); this.d = null; }
  wants() { return this.d ? 'point' : 'ent'; }
  accepts(e) { return e.t === 'DIMENSION'; }
  prompt() { return { t: this.d ? '치수 문자 새 위치' : '문자를 옮길 치수 고르기', opts: this.d ? [['H', '처음 자리'], ['A', '문자 각도']] : [], inp: 'pt' }; }
  pick(e) { if (!e || e.t !== 'DIMENSION') { this.app.toast('치수를 골라 주세요'); return; } this.d = e; }
  option(k) {
    const e = this.d; if (!e) return;
    if (k === 'H') { this.tx('치수 문자 맞춤', d => { d.modify(e); e.f70 = (e.f70 || 0) & ~128; delete e.trot; HJ.Dim.regen(d, e); }); this.done(); }
    if (k === 'A') this.app.ask('문자 각도 (°)', String(e.trot || 0), v => { const a = NUM(v); if (a != null) { this.tx('치수 문자 각도', d => { d.modify(e); e.trot = a; HJ.Dim.regen(d, e); }); this.done(); } });
  }
  point(p) { const e = this.d; this.tx('치수 문자 맞춤', d => { d.modify(e); e.p11 = P(p.x, p.y); e.f70 = (e.f70 || 0) | 128; HJ.Dim.regen(d, e); }); this.done(); }
  highlight() { return this.d ? [this.d] : []; }
}
function dimUpdate(app, ents) { const ds = dims(ents); app.doc.begin('치수 업데이트'); for (const e of ds) { app.doc.modify(e); e.ds = 'HJCAD'; delete e.ovr; delete e.dsc; HJ.Dim.regen(app.doc, e); } app.doc.commit(); app.toast(`치수 ${ds.length}개를 지금 스타일로 맞췄습니다`); }

// ================================================================== 치수 스타일 · 축척 · 배율
function dimStyle(app) {
  const doc = app.doc, st = doc.dimstyles.get('HJCAD') || {}, s = Object.assign({}, dimSt(doc), st);
  form(app, '치수 스타일 (HJCAD)', [['dimtxt', '문자 높이', s.dimtxt], ['dimasz', '화살표 크기', s.dimasz], ['dimexo', '보조선 띄우기', s.dimexo], ['dimexe', '보조선 연장', s.dimexe], ['dimgap', '문자 간격', s.dimgap],
    ['dimdli', '기준선 간격', s.dimdli || 3.75], ['dimdec', '소수 자리', s.dimdec], ['dimtdec', '공차 소수 자리', s.dimtdec ?? s.dimdec], ['dimtfac', '공차 문자 배율', s.dimtfac || 0.7], ['dimtad', '문자를 치수선 위로 (1 = 위, 0 = 가운데)', s.dimtad], ['dimlfac', '측정 배율', s.dimlfac || 1], ['dimscale', '전체 축척', doc.header.dimscale || 1]], v => {
    const ds = Object.assign({}, doc.dimstyles.get('HJCAD') || {});
    for (const k of ['dimtxt', 'dimasz', 'dimexo', 'dimexe', 'dimgap', 'dimdli', 'dimtfac', 'dimlfac']) if (isFinite(v[k]) && v[k] >= 0) ds[k] = v[k];
    for (const k of ['dimdec', 'dimtdec', 'dimtad']) if (isFinite(v[k])) ds[k] = v[k] | 0;
    doc.dimstyles.set('HJCAD', ds); if (v.dimscale > 0) doc.header.dimscale = v.dimscale;
    doc.begin('치수 스타일'); regenAll(doc, doc.ents.filter(e => e.t === 'DIMENSION' && (!e.ds || String(e.ds).toUpperCase() === 'HJCAD'))); doc.commit(); app.toast('치수 스타일을 바꾸고 치수를 다시 그렸습니다');
  });
}
function dwgScale(app) {
  const doc = app.doc, cur = doc.header.dimscale || 1;
  form(app, '도면 축척', [['sc', '도면 축척 1 : n (n = 치수 · 선종류 · 문자 배율)', cur], ['lt', '선종류 축척도 같이', true, 'c'], ['tx', '문자 높이 설정도 같이 (2.5 × n)', false, 'c']], v => {
    if (!(v.sc > 0)) return; doc.header.dimscale = v.sc; if (v.lt) doc.header.ltscale = v.sc; if (v.tx) { app.settings.textH = 2.5 * v.sc; app.saveSettings(); }
    doc.begin('도면 축척'); regenAll(doc, doc.ents.filter(e => e.t === 'DIMENSION')); doc.commit(); app.redraw(true); app.toast(`도면 축척 1 : ${HJ.fmt(v.sc)}`);
  }, { head: '큰 물체를 실제 크기로 그리고 작게 출력할 때, 치수 글자 · 화살표 · 선종류를 n 배로 키웁니다.' });
}
function dimLfac(app, ents) {
  const ds = dims(ents); if (!ds.length) { app.toast('치수를 골라 주세요'); return; }
  form(app, `치수 측정 배율 (${ds.length}개)`, [['f', '배율 (값 = 길이 × 배율)', (ds[0].ovr && ds[0].ovr.dimlfac) || 1]], v => { if (!(v.f > 0)) return; app.doc.begin('측정 배율'); for (const e of ds) { app.doc.modify(e); e.ovr = Object.assign({}, e.ovr || {}, { dimlfac: v.f }); HJ.Dim.regen(app.doc, e); } app.doc.commit(); });
}
function dimScaleSel(app, ents) {
  const ds = dims(ents); if (!ds.length) { app.toast('치수를 골라 주세요'); return; }
  form(app, `치수 전체 축척 (${ds.length}개)`, [['f', '글자 · 화살표 크기 배율', ds[0].dsc || app.doc.header.dimscale || 1]], v => { if (!(v.f > 0)) return; app.doc.begin('치수 축척'); for (const e of ds) { app.doc.modify(e); e.dsc = v.f; HJ.Dim.regen(app.doc, e); } app.doc.commit(); });
}

// ================================================================== 다중 지시선 (MLEADER) · 부품번호 풍선 (BALLOON) · 표 (TABLE)
class MLeaderTool extends Tool {
  constructor(app, balloon) { super(app); this.balloon = balloon; }
  get num() { return this.app.settings.balloonN || 1; }
  prompt() { return { t: this.pts.length ? (this.balloon ? '풍선 위치' : '문자가 올 곳 (끝나면 Enter)') : (this.balloon ? `부품번호 풍선 ${this.num} - 가리킬 곳` : '화살표 끝 (가리킬 곳)'), opts: this.balloon ? [['N', '번호 바꾸기'], ['D', '점 화살표 ' + (this.app.settings.balloonDot !== false ? '켜짐' : '꺼짐')]] : (this.pts.length >= 2 ? [['OK', '문자 넣기']] : []), inp: 'pt' }; }
  option(k) {
    if (k === 'N') this.app.ask('풍선 번호', String(this.num), v => { const n = parseInt(v, 10); if (n > 0) { this.app.settings.balloonN = n; this.app.saveSettings(); this.app.refreshPrompt(); } });
    if (k === 'D') { this.app.settings.balloonDot = this.app.settings.balloonDot === false; this.app.saveSettings(); }
    if (k === 'OK') this.end();
  }
  point(p) { this.pts.push(P(p.x, p.y)); if (this.balloon && this.pts.length === 2) this.makeBalloon(); else if (!this.balloon && this.pts.length >= 3) this.end(); }
  makeBalloon() {
    const [a, c] = this.pts, h = dimH(this.doc) * 1.2, r = h * 1.3, lay = this.app.autoLayer('leader'), n = this.num, u = unit(sub(a, c)), edge = add(c, mul(u, r));
    this.tx('부품번호 풍선', d => {
      this.add(ent('LINE', { a: edge, b: a }), lay); this.add(ent('CIRCLE', { c, r }), lay);
      this.add(ent('TEXT', { p: c, p2: c, h, rot: 0, s: String(n), style: 'HJ_KOR', wf: 1, ha: 1, va: 2 }), lay);
      if (this.app.settings.balloonDot !== false) this.add(ent('LWPOLYLINE', { v: [{ x: a.x - h * 0.15, y: a.y, b: 1 }, { x: a.x + h * 0.15, y: a.y, b: 1 }], closed: true, cw: h * 0.3 }), lay);
    });
    this.app.settings.balloonN = n + 1; this.app.saveSettings(); this.pts = [];
  }
  end() {
    if (this.balloon || this.pts.length < 2) { this.done(); return; }
    const pts = this.pts.slice(), last = pts[pts.length - 1], prev = pts[pts.length - 2], right = last.x >= prev.x, h = this.app.settings.textH, lay = this.app.autoLayer('leader');
    this.app.askText('다중 지시선 문자', '', true, s => {
      this.tx('다중 지시선', d => {
        const land = add(last, P((right ? 1 : -1) * h * 1.6, 0)); pts.push(land);
        this.add(ent('LEADER', { pts, arrow: true }), lay);
        if (s) this.add(ent('MTEXT', { p: add(land, P(right ? h * 0.3 : -h * 0.3, 0)), h, w: 0, attach: right ? 4 : 6, rot: 0, s: s.replace(/\r?\n/g, '\\P'), style: 'HJ_KOR' }), lay);
      });
    });
    this.done();
  }
  preview() {
    if (!this.cur || !this.pts.length) return [];
    if (this.balloon) { const r = dimH(this.doc) * 1.56, u = dist(this.pts[0], this.cur) > 1e-9 ? unit(sub(this.pts[0], this.cur)) : P(1, 0); return [ent('CIRCLE', { c: this.cur, r }), ent('LINE', { a: add(this.cur, mul(u, r)), b: this.pts[0] })]; }
    return [ent('LEADER', { pts: this.pts.concat([this.cur]), arrow: true })];
  }
}
class TableTool extends Tool {
  constructor(app) { super(app); this.cfg = null; }
  start() {
    const s = this.app.settings.table || { rows: 4, cols: 3, w: 25, h: 8, th: 3.5, head: true };
    form(this.app, '표', [['rows', '줄 수 (머리 줄 빼고)', s.rows], ['cols', '칸 수', s.cols], ['w', '칸 폭', s.w], ['h', '줄 높이', s.h], ['th', '문자 높이', s.th], ['head', '머리 줄', s.head, 'c'], ['data', '내용 (줄은 Enter, 칸은 Tab 또는 쉼표 - 엑셀에서 복사해 붙여도 됨)', '', 'ta']], v => {
      const rows = Math.max(1, v.rows | 0), cols = Math.max(1, v.cols | 0); this.app.settings.table = { rows, cols, w: v.w, h: v.h, th: v.th, head: v.head }; this.app.saveSettings();
      const data = String(v.data || '').split(/\r?\n/).filter((l, i, a) => l.length || i < a.length - 1).map(l => l.split(l.includes('\t') ? '\t' : ','));
      this.cfg = { rows: Math.max(rows + (v.head ? 1 : 0), data.length), cols: Math.max(cols, ...data.map(r => r.length), 1), w: v.w > 0 ? v.w : 25, h: v.h > 0 ? v.h : 8, th: v.th > 0 ? v.th : 3.5, head: v.head, data };
      this.app.refreshPrompt();
    });
    return this;
  }
  prompt() { return { t: this.cfg ? '표의 왼쪽 위 구석' : '창에서 표 크기를 넣어 주세요', opts: this.cfg ? [] : [['F', '창 다시 열기']], inp: 'pt' }; }
  option(k) { if (k === 'F') this.start(); }
  build(o) {
    const c = this.cfg, out = [], W = c.cols * c.w, H = c.rows * c.h;
    for (let i = 0; i <= c.rows; i++) out.push(ent('LINE', { a: P(o.x, o.y - i * c.h), b: P(o.x + W, o.y - i * c.h) }));
    for (let j = 0; j <= c.cols; j++) out.push(ent('LINE', { a: P(o.x + j * c.w, o.y), b: P(o.x + j * c.w, o.y - H) }));
    c.data.forEach((row, i) => row.forEach((s, j) => { s = String(s).trim(); if (!s || i >= c.rows || j >= c.cols) return; const q = P(o.x + (j + 0.5) * c.w, o.y - (i + 0.5) * c.h); out.push(ent('TEXT', { p: q, p2: q, h: c.th, rot: 0, s, style: 'HJ_KOR', wf: 1, ha: 1, va: 2 })); }));
    return out;
  }
  point(p) { if (!this.cfg) return; const out = this.build(p), lay = this.app.autoLayer('text'); this.tx('표', () => { for (const e of out) this.add(e, lay); }); this.done(); }
  preview() { return this.cfg && this.cur ? this.build(this.cur) : []; }
}

// ================================================================== 문자: 축척 · 자리맞추기 · 스타일
const texts = ents => ents.filter(e => e.t === 'TEXT' || e.t === 'MTEXT');
function scaleText(app, ents) {
  const ts = texts(ents); if (!ts.length) { app.toast('문자를 골라 주세요'); return; }
  form(app, `문자 축척 (${ts.length}개)`, [['mode', '방법', 'h', 's', [['h', '새 높이로'], ['f', '배율로']]], ['v', '높이 또는 배율', ts[0].h]], v => {
    if (!(v.v > 0)) return; app.doc.begin('문자 축척'); for (const e of ts) { app.doc.modify(e); e.h = v.mode === 'f' ? e.h * v.v : v.v; } app.doc.commit(); app.redraw(true);
  });
}
const JUST = [['L', '왼쪽'], ['C', '가운데'], ['R', '오른쪽'], ['ML', '중간 왼쪽'], ['MC', '정 중앙'], ['MR', '중간 오른쪽'], ['TL', '맨 위 왼쪽'], ['TC', '맨 위 가운데'], ['TR', '맨 위 오른쪽']];
function justifyText(app, ents) {
  const ts = texts(ents); if (!ts.length) { app.toast('문자를 골라 주세요'); return; }
  form(app, `문자 자리맞추기 (${ts.length}개)`, [['j', '자리맞추기', 'L', 's', JUST]], v => {
    const ha = { L: 0, C: 1, R: 2 }[v.j.slice(-1)], vv = v.j.length === 1 ? 0 : { M: 2, T: 3 }[v.j[0]], attach = (vv === 3 ? 0 : vv === 2 ? 3 : 6) + ha + 1;
    app.doc.begin('문자 자리맞추기');
    for (const e of ts) {
      const bx = HJ.textBox ? HJ.textBox(e) : null; app.doc.modify(e);
      if (!bx) continue; const [p0, p1, , p3] = bx, u = sub(p1, p0), up = sub(p3, p0);
      const at = add(add(p0, mul(u, ha / 2)), mul(up, vv === 3 ? 1 : vv === 2 ? 0.5 : 0));
      if (e.t === 'TEXT') { e.ha = ha; e.va = vv; e.p2 = at; if (!ha && !vv) e.p = at; } else { e.attach = attach; e.p = at; }
      HJ.touch(e);
    }
    app.doc.commit(); app.redraw(true);
  });
}
function textStyle(app) {
  const s = app.settings, st = app.doc.styles && app.doc.styles.get ? app.doc.styles.get('HJ_KOR') : null;
  form(app, '문자 스타일 (HJ_KOR)', [['h', '새 문자 높이', s.textH], ['wf', '폭 배율 (HJ_KOR)', (st && st.wf) || 1], ['rot', '새 문자 각도 (°)', s.textRot || 0]], v => {
    if (v.h > 0) s.textH = v.h; s.textRot = v.rot || 0; app.saveSettings();
    if (st && v.wf > 0) { st.wf = v.wf; app.doc.dirty = true; app.doc.ents.forEach(HJ.touch); app.redraw(true); }
  }, { head: '문자 스타일은 맑은 고딕(HJ_KOR) 하나를 씁니다 (데스크톱판과 같음).' });
}

// ================================================================== 편의 기능 (자주 쓰는 LISP 루틴)
const lenOf = e => e.t === 'ARC' ? e.r * (normA((e.a2 - e.a1) * D2R) || TAU) : e.t === 'CIRCLE' ? TAU * e.r : HJ.entLength(e);
const areaOf = e => { if (e.t === 'CIRCLE') return Math.PI * e.r * e.r; if (e.t === 'ELLIPSE') { const a = len(e.mj); return Math.PI * a * a * e.ratio * Math.abs(normA(e.t2 - e.t1) || TAU) / TAU; } if (e.t === 'LWPOLYLINE' || e.t === 'SPLINE' || e.t === 'HATCH') return Math.abs(HJ.area(e)); return 0; };
const center = (doc, e) => { const b = HJ.entBBox(doc, e); return HJ.bboxValid(b) ? P((b[0] + b[2]) / 2, (b[1] + b[3]) / 2) : null; };
const numOf = s => { const m = String(s || '').replace(/\\[A-Za-z][^;]*;|[{}]/g, '').replace(/,/g, '').match(/-?\d+(\.\d+)?/); return m ? +m[0] : null; };
function sumSheet(app, title, rows, total, unit, writeFn) {
  app.sheet(title, `<p style="font-size:20px"><b>합계 ${HJ.fmt(total, 4)} ${unit}</b> · ${rows.length}개</p><pre style="font:14px ui-monospace,Menlo,monospace;max-height:40vh;overflow:auto">${esc(rows.map((r, i) => `${i + 1}\t${HJ.fmt(r[1], 4)}\t${r[0]}`).join('\n'))}</pre>`,
    [['복사', '', () => { try { navigator.clipboard.writeText(rows.map(r => r[0] + '\t' + r[1]).join('\n') + '\n합계\t' + total); app.toast('복사했습니다'); } catch (e) { /* 무시 */ } return false; }]].concat(writeFn ? [['각 객체에 쓰기', '', writeFn]] : []).concat([['닫기', 'pri']]));
}
function tLen(app, ents) {
  const ok = ents.filter(e => ['LINE', 'ARC', 'CIRCLE', 'LWPOLYLINE', 'ELLIPSE', 'SPLINE'].includes(e.t)); if (!ok.length) { app.toast('선 · 호 · 폴리선을 골라 주세요'); return; }
  const rows = ok.map(e => [HJ.TYPE_KO[e.t] || e.t, lenOf(e)]), tot = rows.reduce((a, r) => a + r[1], 0), h = app.settings.textH;
  sumSheet(app, '길이 합계', rows, tot, '', () => { app.doc.begin('길이 쓰기'); ok.forEach((e, i) => { const w = G.walk(e), r = G.pointAtLen(w, w.total / 2); if (!r) return; const t = G.tangentAt(r.q, r.t), rot = Math.atan2(t.y, t.x), rr = Math.cos(rot) < 0 ? rot + Math.PI : rot, q = add(r.p, mul(perp(P(Math.cos(rr), Math.sin(rr))), h * 0.8)); app.doc.add(ent('TEXT', { p: q, p2: q, h, rot: normD(rr * R2D), s: HJ.fmt(rows[i][1], 2), style: 'HJ_KOR', wf: 1, ha: 1, va: 2, layer: app.autoLayer('text') })); }); app.doc.commit(); app.redraw(true); });
}
function aSum(app, ents) {
  const ok = ents.filter(e => areaOf(e) > 0 && (e.t !== 'LWPOLYLINE' || e.closed)); if (!ok.length) { app.toast('닫힌 폴리선 · 원 · 해치를 골라 주세요'); return; }
  const rows = ok.map(e => [HJ.TYPE_KO[e.t] || e.t, areaOf(e)]), tot = rows.reduce((a, r) => a + r[1], 0), h = app.settings.textH;
  sumSheet(app, '면적 합계', rows, tot, '', () => { app.doc.begin('면적 쓰기'); ok.forEach((e, i) => { const c = center(app.doc, e); if (c) app.doc.add(ent('TEXT', { p: c, p2: c, h, rot: 0, s: HJ.fmt(rows[i][1], 2), style: 'HJ_KOR', wf: 1, ha: 1, va: 2, layer: app.autoLayer('text') })); }); app.doc.commit(); app.redraw(true); });
}
function tSum(app, ents) {
  const ts = texts(ents).concat(dims(ents)), rows = ts.map(e => [String(e.s || e.txt || ''), e.t === 'DIMENSION' ? HJ.Dim.nominal(app.doc, e) : numOf(e.s)]).filter(r => r[1] != null);
  if (!rows.length) { app.toast('숫자가 든 문자 · 치수를 골라 주세요'); return; }
  const tot = rows.reduce((a, r) => a + r[1], 0);
  sumSheet(app, '숫자 문자 합계', rows, tot, '', () => { app.setToolObj(Object.assign(new PlaceTextTool(app, HJ.fmt(tot, 4)), { _cmd: 'TSUM', _name: '합계 쓰기' })); });
}
class PlaceTextTool extends Tool { constructor(app, s) { super(app); this.s = s; } prompt() { return { t: `'${this.s}' 을 쓸 곳`, inp: 'pt' }; } point(p) { const h = this.app.settings.textH; this.tx('문자', () => this.add(ent('TEXT', { p, p2: p, h, rot: 0, s: this.s, style: 'HJ_KOR', wf: 1, ha: 1, va: 2 }), this.app.autoLayer('text'))); this.done(); } }
class TNumTool extends Tool {   // 연속 번호: 누르는 곳마다 번호 (문자를 누르면 그 문자를 번호로 바꿈)
  constructor(app) { super(app); const s = app.settings.tnum || { start: 1, step: 1, pre: '', suf: '', w: 0, enc: 'none' }; this.s = Object.assign({}, s); this.n = s.start; }
  start() { form(this.app, '연속 번호', [['start', '시작 번호', this.s.start], ['step', '증분', this.s.step], ['pre', '앞 글자', this.s.pre, 't'], ['suf', '뒤 글자', this.s.suf, 't'], ['w', '자릿수 (0 = 그대로, 3 = 001)', this.s.w], ['enc', '둘레', this.s.enc, 's', [['none', '없음'], ['circle', '원'], ['rect', '사각형']]]], v => { Object.assign(this.s, { start: v.start, step: v.step || 1, pre: v.pre, suf: v.suf, w: v.w | 0, enc: v.enc }); this.n = v.start; this.app.settings.tnum = this.s; this.app.saveSettings(); this.app.refreshPrompt(); }); return this; }
  wants() { return 'both'; }
  label() { const s = this.s; let k = String(Math.round(this.n * 1e6) / 1e6); if (s.w > 0) k = k.padStart(s.w, '0'); return s.pre + k + s.suf; }
  prompt() { return { t: `번호 '${this.label()}' 놓을 곳 (문자를 누르면 그 문자를 바꿈, 계속)`, opts: [['F', '설정']] }; }
  option(k) { if (k === 'F') this.start(); }
  pick(e, p, snapped) {
    const s = this.label(), h = this.app.settings.textH, lay = this.app.autoLayer('text');
    if (e && (e.t === 'TEXT' || e.t === 'MTEXT') && !snapped) this.tx('연속 번호', d => { d.modify(e); e.s = s; HJ.touch(e); });
    else this.tx('연속 번호', () => { this.add(ent('TEXT', { p, p2: p, h, rot: 0, s, style: 'HJ_KOR', wf: 1, ha: 1, va: 2 }), lay); if (this.s.enc === 'circle') this.add(ent('CIRCLE', { c: p, r: Math.max(tw(s, h) / 2 + h * 0.4, h * 0.9) }), lay); if (this.s.enc === 'rect') { const w = tw(s, h) / 2 + h * 0.4, hh = h * 0.9; this.add(ent('LWPOLYLINE', { closed: true, v: [[-w, -hh], [w, -hh], [w, hh], [-w, hh]].map(([a, b]) => ({ x: p.x + a, y: p.y + b, b: 0 })) }), lay); } });
    this.n += this.s.step;
  }
}
class TCopyTool extends Tool {   // 문자 내용 복사: 원본 → 대상들
  constructor(app) { super(app); this.src = null; }
  wants() { return 'ent'; }
  accepts(e) { return e.t === 'TEXT' || e.t === 'MTEXT' || e.t === 'DIMENSION'; }
  prompt() { return { t: this.src ? `'${String(this.src.s || this.src.txt || '').slice(0, 20)}' 을 넣을 문자 (계속)` : '내용을 가져올 문자' }; }
  pick(e) {
    if (!e || !this.accepts(e)) return;
    if (!this.src) { this.src = e; return; }
    const s = this.src.t === 'DIMENSION' ? HJ.Dim.fmtDim(HJ.Dim.nominal(this.doc, this.src), 2, 8) : this.src.s;
    this.tx('문자 복사', d => { d.modify(e); if (e.t === 'DIMENSION') { const info = Object.assign({}, HJ.Dim.readInfo(e), { base: HJ.Dim.fromDxf(s) }); e.info = info; HJ.Dim.regen(d, e); } else { e.s = e.t === this.src.t ? s : String(s).replace(/\\P/g, ' '); HJ.touch(e); } });
  }
  highlight() { return this.src ? [this.src] : []; }
}
function tAdd(app, ents) {
  const ts = texts(ents); if (!ts.length) { app.toast('문자를 골라 주세요'); return; }
  form(app, `문자 일괄 고치기 (${ts.length}개)`, [['pre', '앞에 붙일 글자', '', 't'], ['suf', '뒤에 붙일 글자', '', 't'], ['f', '찾을 글자', '', 't'], ['r', '바꿀 글자', '', 't'], ['add', '숫자에 더할 값 (0 = 그대로)', 0], ['mul', '숫자에 곱할 값 (1 = 그대로)', 1]], v => {
    app.doc.begin('문자 일괄 고치기');
    for (const e of ts) {
      app.doc.modify(e); let s = String(e.s);
      if (v.f) s = s.split(v.f).join(v.r || '');
      if ((v.add && isFinite(v.add)) || (v.mul !== 1 && isFinite(v.mul))) s = s.replace(/-?\d+(\.\d+)?/, m => { const dec = (m.split('.')[1] || '').length; return (+m * (isFinite(v.mul) ? v.mul : 1) + (v.add || 0)).toFixed(dec); });
      e.s = (v.pre || '') + s + (v.suf || ''); HJ.touch(e);
    }
    app.doc.commit(); app.redraw(true);
  });
}
class TAlignTool extends SelTool {   // 문자 줄 맞추기: 기준 점 → 왼쪽 · 오른쪽 · 가운데 · 세로 줄 · 같은 간격
  constructor(app) { super(app); this.mode = 'L'; }
  prompt() { return { t: '맞출 기준 점 (그 X · Y 에 맞춤)', opts: [['L', '왼쪽 끝 X'], ['C', '가운데 X'], ['R', '오른쪽 끝 X'], ['Y', '같은 Y (가로 한 줄)'], ['E', '세로 같은 간격']], sel: this.mode, inp: 'pt' }; }
  option(k) { this.mode = k; if (k === 'E' && this.sel) this.even(); }
  even() {
    const ts = texts(this.sel).sort((a, b) => b.p.y - a.p.y); if (ts.length < 3) { this.app.toast('문자를 3개 이상 고르세요'); return; }
    const y0 = ts[0].p.y, y1 = ts[ts.length - 1].p.y, st = (y1 - y0) / (ts.length - 1);
    this.tx('문자 줄 맞추기', d => ts.forEach((e, i) => { d.modify(e); const dy = y0 + st * i - e.p.y; HJ.xformEnt(e, M.T(0, dy), d); })); this.done();
  }
  point(p) {
    const ts = texts(this.sel);
    this.tx('문자 줄 맞추기', d => ts.forEach(e => {
      const bx = HJ.textBox ? HJ.textBox(e) : null; if (!bx) return; const xs = bx.map(q => q.x), ys = bx.map(q => q.y); let dx = 0, dy = 0;
      if (this.mode === 'L') dx = p.x - Math.min(...xs); if (this.mode === 'R') dx = p.x - Math.max(...xs); if (this.mode === 'C') dx = p.x - (Math.min(...xs) + Math.max(...xs)) / 2; if (this.mode === 'Y') dy = p.y - Math.min(...ys);
      d.modify(e); HJ.xformEnt(e, M.T(dx, dy), d);
    }));
    this.done();
  }
}
function tEnclose(app, ents) {
  const ts = texts(ents); if (!ts.length) { app.toast('문자를 골라 주세요'); return; }
  form(app, `문자 둘레 (${ts.length}개)`, [['k', '모양', app.settings.tencK || 'rect', 's', [['rect', '사각형'], ['circle', '원'], ['slot', '장공 (둥근 끝)']]], ['off', '띄우기 (문자 높이 배)', 0.4]], v => {
    app.settings.tencK = v.k; app.saveSettings(); app.doc.begin('문자 둘레');
    for (const e of ts) {
      const bx = HJ.textBox ? HJ.textBox(e) : null; if (!bx) continue; const o = (v.off >= 0 ? v.off : 0.4) * e.h, c = lerp(bx[0], bx[2], 0.5), u = unit(sub(bx[1], bx[0])), up = perp(u), hw = dist(bx[0], bx[1]) / 2 + o, hh = dist(bx[0], bx[3]) / 2 + o;
      const Q = (a, b) => add(add(c, mul(u, a)), mul(up, b)), lay = e.layer;
      if (v.k === 'circle') app.doc.add(ent('CIRCLE', { c, r: Math.hypot(hw, hh), layer: lay }));
      else if (v.k === 'slot') { const w2 = Math.max(0, hw - hh); app.doc.add(ent('LWPOLYLINE', { closed: true, layer: lay, v: [Q(-w2, -hh), Q(w2, -hh), Q(w2, hh), Q(-w2, hh)].map((q, i) => ({ x: q.x, y: q.y, b: i % 2 ? 1 : 0 })) })); }
      else app.doc.add(ent('LWPOLYLINE', { closed: true, layer: lay, v: [Q(-hw, -hh), Q(hw, -hh), Q(hw, hh), Q(-hw, hh)].map(q => ({ x: q.x, y: q.y, b: 0 })) }));
    }
    app.doc.commit(); app.redraw(true);
  });
}
function txt2mtxt(app, ents) {
  const ts = ents.filter(e => e.t === 'TEXT').sort((a, b) => b.p.y - a.p.y || a.p.x - b.p.x); if (!ts.length) { app.toast('단일 행 문자를 골라 주세요'); return; }
  const top = ts[0], bx = HJ.textBox ? ts.map(HJ.textBox).filter(Boolean) : [], x0 = bx.length ? Math.min(...bx.flat().map(q => q.x)) : top.p.x, y0 = bx.length ? Math.max(...bx.flat().map(q => q.y)) : top.p.y + top.h;
  app.doc.begin('여러 줄 문자로'); for (const e of ts) app.doc.remove(e);
  app.doc.add(ent('MTEXT', { p: P(x0, y0), h: top.h, w: 0, attach: 1, rot: top.rot || 0, s: ts.map(e => e.s).join('\\P'), style: 'HJ_KOR', layer: top.layer, color: top.color })); app.doc.commit(); app.clearSel(); app.redraw(true);
}
class CoordLabelTool extends Tool {
  constructor(app) { super(app); this.p0 = null; }
  prompt() { return { t: this.p0 ? '문자 위치' : '좌표를 적을 점', opts: [['F', '형식 ' + (this.app.settings.coordFmt || 'X=,Y=')]], inp: 'pt' }; }
  option(k) { if (k === 'F') HJ.UI.choose(this.app, '좌표 형식', [['X=,Y=', 'X=10, Y=20 (두 줄)'], ['(x,y)', '(10, 20)'], ['N,E', 'N 20 / E 10 (측량)']], f => { this.app.settings.coordFmt = f; this.app.saveSettings(); this.app.refreshPrompt(); }); }
  label(p) { const f = this.app.settings.coordFmt || 'X=,Y=', x = HJ.fmt(p.x, 3), y = HJ.fmt(p.y, 3); return f === '(x,y)' ? `(${x}, ${y})` : f === 'N,E' ? `N ${y}\\PE ${x}` : `X=${x}\\PY=${y}`; }
  point(p) {
    if (!this.p0) { this.p0 = P(p.x, p.y); return; }
    const a = this.p0, h = this.app.settings.textH, right = p.x >= a.x, lay = this.app.autoLayer('leader'), land = add(p, P(right ? h : -h, 0));
    this.tx('좌표 기입', () => { this.add(ent('LEADER', { pts: [a, p, land], arrow: true }), lay); this.add(ent('MTEXT', { p: add(land, P(right ? h * 0.3 : -h * 0.3, 0)), h, w: 0, attach: right ? 4 : 6, rot: 0, s: this.label(a), style: 'HJ_KOR' }), lay); });
    this.p0 = null;
  }
  get base() { return this.p0; }
  preview() { return this.p0 && this.cur ? [ent('LEADER', { pts: [this.p0, this.cur], arrow: true })] : []; }
}
function xyExport(app, ents) {
  const pts = [];
  for (const e of ents) { if (e.t === 'POINT') pts.push(['점', e.p]); else if (e.t === 'CIRCLE' || e.t === 'ARC') pts.push([(e.t === 'CIRCLE' ? '원 Ø' : '호 R') + HJ.fmt(e.t === 'CIRCLE' ? e.r * 2 : e.r), e.c]); else if (e.t === 'INSERT') pts.push(['블록 ' + e.name, e.p]); else if (e.t === 'LINE') pts.push(['선 시작', e.a], ['선 끝', e.b]); else if (e.t === 'LWPOLYLINE') e.v.forEach((v, i) => pts.push(['꼭짓점 ' + (i + 1), v])); }
  if (!pts.length) { app.toast('점 · 원 · 블록 · 폴리선을 골라 주세요'); return; }
  const tsv = 'No\t종류\tX\tY\n' + pts.map((r, i) => `${i + 1}\t${r[0]}\t${HJ.fmt(r[1].x, 4)}\t${HJ.fmt(r[1].y, 4)}`).join('\n');
  app.sheet('좌표 목록', `<p class="note">${pts.length}개 · [복사] 하면 엑셀에 그대로 붙여 넣을 수 있습니다.</p><pre style="font:14px ui-monospace,Menlo,monospace;max-height:45vh;overflow:auto">${esc(tsv)}</pre>`, [
    ['복사', '', () => { try { navigator.clipboard.writeText(tsv); app.toast('복사했습니다'); } catch (e) { /* 무시 */ } return false; }],
    ['번호 쓰기', '', () => { const h = app.settings.textH; app.doc.begin('좌표 번호'); pts.forEach((r, i) => { const q = add(r[1], P(h * 0.6, h * 0.6)); app.doc.add(ent('TEXT', { p: q, p2: q, h, rot: 0, s: String(i + 1), style: 'HJ_KOR', wf: 1, ha: 0, va: 0, layer: app.autoLayer('text') })); }); app.doc.commit(); app.redraw(true); }],
    ['닫기', 'pri']]);
}
function bCount(app, ents) {
  const list = (ents.length ? ents : app.doc.ents).filter(e => e.t === 'INSERT' && !String(e.name).startsWith('*')), m = new Map();
  for (const e of list) m.set(e.name, (m.get(e.name) || 0) + 1);
  if (!m.size) { app.toast('블록이 없습니다'); return; }
  const rows = [...m.entries()].sort((a, b) => b[1] - a[1]);
  app.sheet('블록 개수', `<table class="tbl" style="width:100%">${rows.map(([n, c]) => `<tr><td>${esc(n)}</td><td style="text-align:right"><b>${c}</b></td></tr>`).join('')}</table><p class="note">합계 ${list.length}개 (${ents.length ? '고른 것' : '도면 전체'})</p>`,
    [['복사', '', () => { try { navigator.clipboard.writeText(rows.map(r => r.join('\t')).join('\n')); app.toast('복사했습니다'); } catch (e) { /* 무시 */ } return false; }], ['닫기', 'pri']]);
}
function breakAll(app, ents) {
  const ok = ents.filter(e => ['LINE', 'ARC', 'CIRCLE', 'LWPOLYLINE'].includes(e.t)); if (ok.length < 2) { app.toast('서로 만나는 선 · 호를 2개 이상 고르세요'); return; }
  const out = [], kill = [];
  for (const e of ok) {
    const own = HJ.pieces(e), cuts = [];
    for (const o of ok) if (o !== e) for (const q2 of HJ.pieces(o)) for (const q1 of own) for (const p of HJ.interPieces(q1, q2, false, false)) cuts.push(p);
    if (!cuts.length) continue;
    // 매개변수 순서로 차례로 끊음
    let parts = [e];
    for (const c of cuts) { const np = []; for (const x of parts) { const r = x.t === 'CIRCLE' ? null : HJ.breakEnt(x, c, c); if (r && r.length === 2 && r.every(y => HJ.entLength(y) > 1e-7)) np.push(...r); else np.push(x); } parts = np; }
    if (parts.length > 1) { kill.push(e); out.push(...parts); }
  }
  if (!kill.length) { app.toast('끊을 교차점이 없습니다'); return; }
  app.doc.begin('교차점에서 모두 끊기'); for (const e of kill) app.doc.remove(e); for (const x of out) { x.id = 0; app.doc.add(x); } app.doc.commit(); app.clearSel(); app.toast(`${kill.length}개를 ${out.length}개로 끊었습니다`); app.redraw(true);
}
function burst(app, ents) {
  const ins = ents.filter(e => e.t === 'INSERT'); if (!ins.length) { app.toast('블록을 골라 주세요'); return; }
  app.doc.begin('블록 분해 (속성 유지)'); let n = 0;
  for (const e of ins) { const parts = HJ.explode(app.doc, e); if (!parts) continue; app.doc.remove(e); for (const x of parts) { if (x.t === 'ATTDEF') continue; x.id = 0; delete x.h; app.doc.add(x); } n++; }
  app.doc.commit(); app.clearSel(); app.toast(`블록 ${n}개를 분해했습니다 (속성 값은 문자로)`); app.redraw(true);
}
function layMrg(app) {
  const names = [...app.doc.layers.values()].map(l => l.name);
  app.sheet('레이어 합치기', `<p class="note">합칠 레이어를 고르고, 아래에서 남길 레이어를 고르세요. 고른 레이어의 객체는 남길 레이어로 옮겨지고 레이어는 지워집니다.</p><div class="mlist">${names.map(n => `<label class="mi"><input type="checkbox" data-l="${esc(n)}"> ${esc(n)}</label>`).join('')}</div><div class="fld"><label>남길 레이어</label><select id="lmT">${names.map(n => `<option>${esc(n)}</option>`).join('')}</select></div>`,
    [['취소', ''], ['합치기', 'pri', () => {
      const tgt = document.getElementById('lmT').value, src = [...document.querySelectorAll('#shBody input[data-l]:checked')].map(i => i.dataset.l).filter(n => n !== tgt && n !== '0');
      if (!src.length) return; const doc = app.doc; doc.begin('레이어 합치기');
      for (const e of doc.ents) if (src.includes(e.layer)) { doc.modify(e); e.layer = tgt; }
      const before = src.map(n => [n.toUpperCase(), doc.layers.get(n.toUpperCase())]); for (const n of src) doc.layers.delete(n.toUpperCase());
      doc.tx.extra = { undo: d => { for (const [n, l] of before) d.layers.set(n, l); }, redo: d => { for (const [n] of before) d.layers.delete(n); } };
      doc.commit(); app.renderLayers && app.renderLayers(); app.toast(`${src.length}개 레이어를 '${tgt}' 로 합쳤습니다`);
    }]]);
}

// ================================================================== Ver 3.01: 치수 (자동 인식) - 데스크톱판 DimSmartTool 처럼
//   변(선 · 폴리선 변)을 누르거나 잡고 당기면 그 길이, 원 = 지름, 호 = 반지름, 점 근처를 누르면 그 점 (두 점 치수)
//   치수선은 외형선에서 떨어진 바깥쪽에 놓임 (너무 가까이 누르면 기본 간격만큼 띄움), 고르면 바로 미리 보이고 ✓ = 그 자리에
const STRONG = ['END', 'INT', 'CEN', 'NOD', 'INS', 'PER'];   // 사분점(QUA)은 원 둘레를 누른 것으로 = 지름 · 반지름
class SmartDimTool extends Tool {
  constructor(app, mode) { super(app); this.fixMode = mode || null; this.reset(); }
  reset() { this.st = 'obj'; this.pts = []; this.obj = null; this.mode = this.fixMode; }
  fresh() { return this.st === 'obj' && !this.pts.length; }
  wants() { return this.st === 'obj' && !this.pts.length ? 'both' : 'point'; }
  marks() { return this.obj && this.obj.k === 'L' && !this.obj.e ? [this.obj.a, this.obj.b] : this.pts; }
  prompt() {
    if (this.st === 'loc') { const v = this.value(); return { t: `치수 위치 (✓ = 바깥 기본 자리) · ${v}`, opts: this.obj.k === 'L' ? [['h', '수평'], ['v', '수직'], ['aligned', '정렬'], ['auto', '자동']] : [['R', '반지름'], ['D', '지름']], sel: this.obj.k === 'L' ? (this.mode || 'auto') : (this.obj.dia ? 'D' : 'R'), inp: 'pt' }; }
    return { t: this.pts.length ? '두 번째 점 (점 근처를 누르면 잡힘)' : '치수 넣을 변 · 원 · 호를 누르거나 잡고 당기기, 또는 첫 점', opts: [['A', '각도'], ['C', '연속'], ['B', '기준선'], ['O', '세로좌표']], inp: 'pt' };
  }
  option(k) {
    if (this.st === 'loc' && this.obj.k === 'L' && ['h', 'v', 'aligned', 'auto'].includes(k)) { this.mode = k === 'auto' ? null : k; return; }
    if (this.st === 'loc' && this.obj.k === 'C' && (k === 'R' || k === 'D')) { this.obj.dia = k === 'D'; return; }
    const other = { A: 'DIMANGULAR', C: 'DIMCONTINUE', B: 'DIMBASELINE', O: 'DIMORDINATE' }[k]; if (other) { this.done(); this.app.command(other); }
  }
  value() { const st = dimSt(this.doc), f = v => HJ.Dim.fmtDim(v * (st.dimlfac || 1), st.dimdec ?? 2, 8); if (this.obj.k === 'C') return (this.obj.dia ? 'Ø' : 'R') + f(this.obj.dia ? this.obj.r * 2 : this.obj.r); const m = this.lmode(this.cur || this.autoLoc()), a = this.obj.a, b = this.obj.b; return f(m === 'h' ? Math.abs(b.x - a.x) : m === 'v' ? Math.abs(b.y - a.y) : dist(a, b)); }
  pick(e, p, snapped) {
    const sn = snapped ? this.app.snap : null, sk = sn && sn.k;
    if (sk && STRONG.includes(sk)) { this.point(p); return; }                    // 끝점 · 교점 · 중심 근처 = 그 점
    if (!e && sn && sn.e) e = sn.e;                                              // 변 중간점 · 변 위 = 그 변
    if (!e && this.app._tapS) e = this.app.hitTest(this.app._tapS, this.app._tapType);
    if (!e || e.t === 'DIMENSION' || e.t === 'TEXT' || e.t === 'MTEXT') { this.point(p); return; }
    const pr = HJ.prim3(this.doc, e, p);
    if (!pr) { if (snapped) this.point(p); else this.app.toast('선 · 원 · 호를 눌러 주세요'); return; }
    if (pr.k === 'L') this.obj = { k: 'L', a: P(pr.a.x, pr.a.y), b: P(pr.b.x, pr.b.y), e };
    else this.obj = { k: 'C', c: pr.c, r: pr.r, dia: e.t === 'CIRCLE', e, pk: P(p.x, p.y) };
    this.center = this.shapeCenter(e);
    this.st = 'loc'; this.cur = null; this.app.cursor = null; this.app.hover = null; this.app.snap = null; this.app.needOver = true;
    try { navigator.vibrate && navigator.vibrate(12); } catch (er) { /* 없음 */ }
    this.app.toast((pr.k === 'L' ? '변을 골랐습니다 · ' : this.obj.dia ? '원을 골랐습니다 · ' : '호를 골랐습니다 · ') + this.value());
  }
  point(p) {
    if (this.st === 'loc') { this.place(p); return; }
    this.pts.push(P(p.x, p.y));
    if (this.pts.length === 2) { if (dist(this.pts[0], this.pts[1]) < 1e-9) { this.pts.pop(); return; } this.obj = { k: 'L', a: this.pts[0], b: this.pts[1], e: null }; this.center = this.nearCenter(this.pts); this.st = 'loc'; this.cur = null; }
  }
  end() { if (this.st === 'loc') this.place(null); else this.done(); }
  // 모양의 가운데 (바깥쪽을 정하려고): 고른 객체와 끝이 이어진 객체들의 범위 가운데
  shapeCenter(e) {
    const doc = this.doc, seen = new Set([e.id]), list = [e], q = [e], ends = o => HJ.entPieces(doc, o).flatMap(pc => pc.k === 'L' ? [pc.a, pc.b] : pc.full ? [] : [HJ.pieceAt(pc, 0), HJ.pieceAt(pc, 1)]);
    while (q.length && list.length < 300) {
      const o = q.shift(), es = ends(o); if (!es.length) continue;
      for (const x of doc.ents) { if (seen.has(x.id) || !(x.t === 'LINE' || x.t === 'ARC' || x.t === 'LWPOLYLINE') || !this.app.isVisible(x)) continue; const xe = ends(x); if (xe.some(a => es.some(b => dist(a, b) < 1e-6))) { seen.add(x.id); list.push(x); q.push(x); } }
    }
    let bb = null; for (const o of list) { const b = HJ.entBBox(doc, o); if (HJ.bboxValid(b)) bb = bb ? HJ.bboxUnion(bb, b) : b; }
    return bb ? P((bb[0] + bb[2]) / 2, (bb[1] + bb[3]) / 2) : null;
  }
  nearCenter(pts) {   // 두 점 치수: 그 점이 끝인 객체들로
    const doc = this.doc; let bb = null;
    for (const o of doc.ents) { if (!this.app.isVisible(o) || o.t === 'DIMENSION' || o.t === 'TEXT' || o.t === 'MTEXT') continue; const es = HJ.entPieces(doc, o).flatMap(pc => pc.k === 'L' ? [pc.a, pc.b] : [pc.c]); if (es.some(a => pts.some(b => dist(a, b) < 1e-6))) { const c = this.shapeCenter(o), b = HJ.entBBox(doc, o); if (HJ.bboxValid(b)) bb = bb ? HJ.bboxUnion(bb, b) : b; void c; } }
    return bb ? P((bb[0] + bb[2]) / 2, (bb[1] + bb[3]) / 2) : null;
  }
  defOff() { const st = dimSt(this.doc), sc = st.dimscale || 1; return Math.max((st.dimdli || 3.75), (st.dimtxt || 2.5) * 2.5) * sc; }
  minGap() { return Math.max(this.defOff() * 0.6, 22 / this.app.view.k); }
  lmode(p) {
    if (this.mode) return this.mode;
    const a = this.obj.a, b = this.obj.b, dx = Math.abs(b.x - a.x), dy = Math.abs(b.y - a.y), L = Math.hypot(dx, dy);
    if (this.obj.e) { if (dy < 1e-9 * L) return 'h'; if (dx < 1e-9 * L) return 'v'; }
    if (!p) return this.obj.e ? 'aligned' : (dx >= dy ? 'h' : 'v');
    const inX = p.x > Math.min(a.x, b.x) && p.x < Math.max(a.x, b.x), inY = p.y > Math.min(a.y, b.y) && p.y < Math.max(a.y, b.y);
    if (this.obj.e) return inX && inY ? 'aligned' : inX ? 'h' : inY ? 'v' : 'aligned';
    return inX && !inY ? 'h' : inY && !inX ? 'v' : (dx >= dy ? 'h' : 'v');
  }
  // 바깥쪽 단위 방향 (치수선이 놓일 쪽)
  outDir(m) {
    const a = this.obj.a, b = this.obj.b, mid = lerp(a, b, 0.5), c = this.center;
    let n = m === 'h' ? P(0, 1) : m === 'v' ? P(1, 0) : perp(unit(sub(b, a)));
    const cs = c ? dot(sub(mid, c), n) : 0;
    if (cs < -1e-6) n = mul(n, -1);
    else if (Math.abs(cs) <= 1e-6 && m !== 'h' && m !== 'v' && n.y < 0) n = mul(n, -1);   // 혼자 있는 선: 위쪽
    return n;
  }
  autoLoc() {
    if (this.obj.k === 'C') { const o = this.obj, u = o.e && o.e.t === 'ARC' ? polar(P(0, 0), 1, (o.e.a1 + normD(o.e.a2 - o.e.a1) / 2) * D2R) : unit(P(1, 1)); return add(o.c, mul(u, o.r + this.defOff())); }
    const m = this.lmode(null), n = this.outDir(m), a = this.obj.a, b = this.obj.b, mid = lerp(a, b, 0.5);
    if (m === 'h') { const y = n.y > 0 ? Math.max(a.y, b.y) : Math.min(a.y, b.y); return P(mid.x, y + n.y * this.defOff()); }
    if (m === 'v') { const x = n.x > 0 ? Math.max(a.x, b.x) : Math.min(a.x, b.x); return P(x + n.x * this.defOff(), mid.y); }
    return add(mid, mul(n, this.defOff()));
  }
  // 치수선이 재는 선 · 외형선에 얹히면 바깥쪽으로 기본 간격만큼 띄움
  clear(p, m) {
    const a = this.obj.a, b = this.obj.b, gap = this.minGap(), off = this.defOff();
    if (m === 'h' || m === 'v') {
      const i = m === 'h' ? 'y' : 'x', lo = Math.min(a[i], b[i]), hi = Math.max(a[i], b[i]);
      if (p[i] > hi + gap || p[i] < lo - gap) return p;
      if (p[i] > lo + gap && p[i] < hi - gap && hi - lo > 3 * gap) return p;   // 두 점 사이 안쪽은 그대로 (일부러 안쪽에 둔 것)
      const n = this.outDir(m), out = hi - lo > gap ? p[i] > (lo + hi) / 2 : n[i] > 0;
      const v = out ? hi + off : lo - off;
      return m === 'h' ? P(p.x, v) : P(v, p.y);
    }
    const n = perp(unit(sub(b, a))), d = dot(sub(p, a), n);
    if (Math.abs(d) >= gap) return p;
    const c = this.center, cs = c ? dot(sub(lerp(a, b, 0.5), c), n) : 0;
    const sg = Math.abs(cs) > 1e-6 ? Math.sign(cs) : (Math.sign(d) || 1);   // 바깥쪽이 분명하면 바깥, 아니면 누른 쪽
    return add(p, mul(n, sg * off - d));
  }
  build(p) {
    const doc = this.doc, o = this.obj; if (!o) return null;
    if (o.k === 'C') { const loc = p || this.autoLoc(), u = unit(sub(loc, o.c)), ln = Math.max(dist(loc, o.c), o.r + this.minGap()); return HJ.Dim.radial(doc, o.e && o.e.t === 'CIRCLE' ? o.e : { c: o.c, r: o.r }, o.pk || add(o.c, mul(u, o.r)), add(o.c, mul(u, ln)), o.dia); }
    const m = this.lmode(p), loc = p ? this.clear(p, m) : this.autoLoc();
    return HJ.Dim.linear(doc, o.a, o.b, loc, m);
  }
  place(p) {
    const e = this.build(p ? P(p.x, p.y) : null); if (!e) return;
    this.tx('치수', d => d.add(e)); this.app.toast('치수 ' + this.value()); this.reset();
  }
  preview() {
    if (this.st === 'loc') { const tmp = this.build(this.cur); return tmp ? preview(this.doc, tmp) : []; }
    return this.pts.length === 1 && this.cur ? [ent('LINE', { a: this.pts[0], b: this.cur })] : [];
  }
  get idlePreview() { return this.st === 'loc'; }
  get noSnap() { return this.st === 'loc'; }   // 치수선 자리는 누른 그대로 (외형선에 스냅해 얹히지 않게)
  highlight() { const o = this.obj; if (!o) return []; if (o.k === 'L') return [ent('LINE', { a: o.a, b: o.b })]; return o.e ? [o.e] : []; }   // 고른 변만 굵게
}
HJ.SmartDimTool = SmartDimTool;
{ const row = HJ.COMMANDS.find(c => c[0] === 'DIM'); C('DIM', 'dim', row ? row[2] : '치수 (자동)', row ? row[3] : 'dim', row ? row[4] : ['D', 'DLI', 'DIMLINEAR'], a => new SmartDimTool(a, null)); }
{ const row = HJ.COMMANDS.find(c => c[0] === 'DIMALIGNED'); if (row) C('DIMALIGNED', row[1], row[2], row[3], row[4], a => new SmartDimTool(a, 'aligned')); }

// ================================================================== 고르고 실행하는 작은 도구 (편의 기능)
class SelRun extends SelTool { constructor(app, fn, allowEmpty) { super(app); this.fn = fn; this.allowEmpty = allowEmpty; } prompt() { return { t: this.allowEmpty ? '고르기 (Enter = 도면 전체)' : '' }; } end() { if (this.allowEmpty) { this.fn(this.app, []); this.done(); } } selected(ents) { this.fn(this.app, ents); this.app.clearSel(); this.done(); } }
const S = fn => a => new SelRun(a, fn);

// ================================================================== 등록
C('DIMCONTINUE', 'dim', '연속 치수', 'dimcont', ['DCO'], a => new DimContTool(a, false));
C('DIMBASELINE', 'dim', '기준선 치수', 'dimbase', ['DBA'], a => new DimContTool(a, true));
C('QDIM', 'dim', '빠른 치수', 'qdim', [], a => new QDimTool(a));
C('DIMARC', 'dim', '호 길이 치수', 'dimarc', ['DAR'], a => new DimArcTool(a));
C('DIMORDINATE', 'dim', '세로좌표 치수', 'dimord', ['DOR'], a => new DimOrdTool(a));
C('TOLERANCE', 'dim', '기하 공차', 'tolerance', ['TOL', 'GDT'], a => new ToleranceTool(a).start());
C('DATUM', 'dim', '데이텀 기호', 'datum', [], a => new DatumTool(a));
A('ROUGHNESS', 'dim', '표면 거칠기', 'roughness', ['RGH'], roughness);
A('SURFSYM', 'dim', '다듬질 · 처리 기호', 'surfsym', ['SFS'], surfSym);
C('DIMINSPECT', 'dim', '검사 치수', 'diminspect', ['DI2'], a => new InspectDimTool(a));
C('DIMJOGLINE', 'dim', '꺾인 치수선', 'dimjogline', ['DJL'], a => new DimJogLineTool(a));
C('DIMJOGGED', 'dim', '꺾인 반지름', 'dimjogged', ['DJO', 'JOG'], a => new JoggedRadiusTool(a));
C('DIMBREAK', 'dim', '치수 끊기', 'dimbreak', [], a => new DimBreakTool(a));
C('DIMSPACE', 'dim', '치수 간격', 'dimspace', [], a => new DimSpaceTool(a));
C('DIMDIA', 'dim', 'Ø 붙이기', 'dimpre_dia', [], a => new DimSelTool(a, (app, e) => dimDiaSet(app, e, true)));
C('DIMDIAOFF', 'dim', 'Ø 빼기', 'dimpre_dia_off', [], a => new DimSelTool(a, (app, e) => dimDiaSet(app, e, false)));
C('DIMUPDATE', 'annot', '치수 업데이트', 'dimupdate', ['-DIMSTYLE'], a => new DimSelTool(a, dimUpdate));
C('DIMTEDIT', 'annot', '치수 문자 맞춤', 'dimtedit', ['DIMTED'], a => new DimTextEditTool(a));
C('DIMLFAC', 'dim', '측정 배율', 'dimlfac', [], a => new DimSelTool(a, dimLfac));
C('DIMSCALE', 'dim', '치수 축척 (고른 것)', 'dimscale', [], a => new DimSelTool(a, dimScaleSel));
A('DIMSTYLE', 'dim', '치수 스타일', 'dimstyle', ['D', 'DST'], dimStyle);
A('DWGSCALE', 'dim', '도면 축척', 'dwgscale', ['DSC'], dwgScale);
C('MLEADER', 'annot', '다중 지시선', 'mleader', ['MLD'], a => new MLeaderTool(a, false));
C('BALLOON', 'mech', '부품번호 풍선', 'balloon', ['BL'], a => new MLeaderTool(a, true));
C('TABLE', 'annot', '표', 'table', ['TB'], a => new TableTool(a).start());
C('SCALETEXT', 'annot', '문자 축척', 'scaletext', [], S(scaleText));
C('JUSTIFYTEXT', 'annot', '문자 자리맞추기', 'justifytext', [], S(justifyText));
A('STYLE', 'annot', '문자 스타일', 'style', ['ST'], textStyle);
C('TLEN', 'util', '길이 합계', 'tlen', [], S(tLen));
C('ASUM', 'util', '면적 합계', 'asum', [], S(aSum));
C('TSUM', 'util', '숫자 합계', 'tsum', [], S(tSum));
C('TNUM', 'util', '연속 번호', 'tnum', [], a => new TNumTool(a).start());
C('TCOPY', 'util', '문자 복사', 'tcopy', [], a => new TCopyTool(a));
C('TADD', 'util', '문자 일괄 고치기', 'tadd', [], S(tAdd));
C('TALIGN', 'util', '문자 줄 맞추기', 'talign', [], a => new TAlignTool(a));
C('TENCLOSE', 'util', '문자 둘레', 'tenclose', [], S(tEnclose));
C('TXT2MTXT', 'util', '여러 줄 문자로', 't2m', ['T2M'], S(txt2mtxt));
C('COORDLABEL', 'util', '좌표 기입', 'coordlabel', [], a => new CoordLabelTool(a));
C('XYEXPORT', 'util', '좌표 목록', 'xyexport', [], S(xyExport));
C('BCOUNT', 'util', '블록 개수', 'bcount', [], a => new SelRun(a, bCount, true));
C('BREAKALL', 'util', '교차점에서 끊기', 'breakall', [], S(breakAll));
C('BURST', 'util', '블록 분해 (속성 유지)', 'burst', [], S(burst));
A('LAYMRG', 'util', '레이어 합치기', 'laymrg', [], layMrg);
HJ.Anno3 = { buildFCF, roughEnts, triMarks, anonBlock, dimH, lenOf, areaOf, setDeco, nextLabel };
})();
