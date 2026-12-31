/* HJ-CAD Mobile - 핵심: 수학 · 객체 모델 · 형상 계산 (스냅 · 교차 · 변환 · 간격띄우기 · 자르기 · 연장 · 모깎기)
   Ver 1.00 (2026-12-31 최초 작성) 작성자: Lee Ho Jeong
   Ver 2.00 (2026-12-31 10:55) 묶음을 닫기 직전 파라메트릭 구속 다시 맞추기 (HJ.preCommit)
   Ver 3.02 (2026-12-31 18:11) 범위 자르기용으로 cutParams 내보냄 (HJ.cutParams), 경계가 스플라인 · 타원이면 교점 다시 맞춤 (HJ.refineFree)
   데스크톱 HJ-CAD Ver 3.03 의 hjcad_geom / hjcad_doc / hjcad_edit 를 기준으로 iPhone · iPad 용으로 새로 작성 */
(function () {
'use strict';
const HJ = window.HJ = window.HJ || {};
const EPS = 1e-9, D2R = Math.PI / 180, R2D = 180 / Math.PI, TAU = Math.PI * 2;
HJ.EPS = EPS; HJ.D2R = D2R; HJ.R2D = R2D;

// ------------------------------------------------------------------ 점 · 벡터
const P = (x, y) => ({ x, y });
const add = (a, b) => P(a.x + b.x, a.y + b.y);
const sub = (a, b) => P(a.x - b.x, a.y - b.y);
const mul = (a, k) => P(a.x * k, a.y * k);
const dot = (a, b) => a.x * b.x + a.y * b.y;
const cross = (a, b) => a.x * b.y - a.y * b.x;
const len = a => Math.hypot(a.x, a.y);
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const unit = a => { const l = len(a) || 1; return P(a.x / l, a.y / l); };
const perp = a => P(-a.y, a.x);
const lerp = (a, b, t) => P(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t);
const ang = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
const polar = (c, r, a) => P(c.x + r * Math.cos(a), c.y + r * Math.sin(a));
const normA = a => { a %= TAU; return a < 0 ? a + TAU : a; };          // 0 ~ 2π
const normD = a => { a %= 360; return a < 0 ? a + 360 : a; };
const cp = p => p ? P(p.x, p.y) : p;
HJ.V = { P, add, sub, mul, dot, cross, len, dist, unit, perp, lerp, ang, polar, normA, normD, cp };

// 각 a 가 a1 → a2 (반시계) 구간 안인가 (라디안)
function angIn(a, a1, a2, tol = 1e-9) {
  const s = normA(a2 - a1) || TAU, d = normA(a - a1);
  return d <= s + tol || d >= TAU - tol;
}
HJ.angIn = angIn;

// ------------------------------------------------------------------ 2D 변환 행렬 [a b c d e f] : x' = a x + c y + e, y' = b x + d y + f
const M = {
  I: () => [1, 0, 0, 1, 0, 0],
  T: (dx, dy) => [1, 0, 0, 1, dx, dy],
  S: (sx, sy, c) => { c = c || P(0, 0); return [sx, 0, 0, sy, c.x - sx * c.x, c.y - sy * c.y]; },
  R: (a, c) => { c = c || P(0, 0); const co = Math.cos(a), si = Math.sin(a); return [co, si, -si, co, c.x - co * c.x + si * c.y, c.y - si * c.x - co * c.y]; },
  mul: (m, n) => [  // m · n (n 먼저 적용)
    m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1],
    m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3],
    m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]],
  ap: (m, p) => P(m[0] * p.x + m[2] * p.y + m[4], m[1] * p.x + m[3] * p.y + m[5]),
  av: (m, v) => P(m[0] * v.x + m[2] * v.y, m[1] * v.x + m[3] * v.y),
  det: m => m[0] * m[3] - m[1] * m[2],
  inv: m => { const d = m[0] * m[3] - m[1] * m[2] || 1e-30; return [m[3] / d, -m[1] / d, -m[2] / d, m[0] / d, (m[2] * m[5] - m[3] * m[4]) / d, (m[1] * m[4] - m[0] * m[5]) / d]; },
  // 대칭: 직선 p1-p2 기준
  mirror: (p1, p2) => { const a = ang(p1, p2), c = Math.cos(2 * a), s = Math.sin(2 * a); const m = [c, s, s, -c, 0, 0]; const q = M.ap(m, p1); m[4] = p1.x - q.x; m[5] = p1.y - q.y; return m; },
  // 닮음 변환인가 (회전 · 균등 배율 · 대칭)
  similar: m => Math.abs(Math.hypot(m[0], m[1]) - Math.hypot(m[2], m[3])) < 1e-9 * (1 + Math.hypot(m[0], m[1])) && Math.abs(m[0] * m[2] + m[1] * m[3]) < 1e-9 * (1 + Math.abs(m[0]) + Math.abs(m[1])),
  scale: m => Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2])),
};
HJ.M = M;

// ------------------------------------------------------------------ ACI 색
HJ.ACI = [];
(function () { const h = HJ.ACI_HEX || ''; for (let i = 0; i < 256; i++) HJ.ACI.push('#' + (h.substr(i * 6, 6) || 'ffffff')); })();
HJ.rgbHex = v => '#' + (v & 0xffffff).toString(16).padStart(6, '0');

// ------------------------------------------------------------------ 기본 레이어 (데스크톱판 hjcad_io.STD_LAYERS 와 같음)
HJ.STD_LAYERS = [
  ['외형선', 7, 'CONTINUOUS', 50, '보이는 윤곽 - 굵은 실선'],
  ['숨은선', 4, 'HIDDEN', 35, '보이지 않는 윤곽 - 파선'],
  ['중심선', 1, 'CENTER', 25, '중심·대칭축·피치원 - 가는 1점쇄선'],
  ['가상선', 6, 'PHANTOM', 25, '인접 부품·이동 위치·가공 전 모양 - 가는 2점쇄선'],
  ['가는선', 7, 'CONTINUOUS', 25, '나사 골지름·보조선·특수 지정 - 가는 실선'],
  ['치수', 3, 'CONTINUOUS', 25, '치수선·치수보조선·치수 문자'],
  ['지시선', 3, 'CONTINUOUS', 25, '지시선·표면 거칠기·기하공차·용접 기호'],
  ['문자', 2, 'CONTINUOUS', 25, '주기·노트·문자'],
  ['해칭', 8, 'CONTINUOUS', 18, '단면 해칭'],
  ['절단선', 1, 'DASHDOT', 25, '단면 위치 표시 - 가는 1점쇄선 (끝은 굵게)'],
  ['파단선', 7, 'CONTINUOUS', 25, '파단 경계 - 프리핸드·지그재그 가는 실선'],
  ['도곽', 7, 'CONTINUOUS', 70, '도면 테두리'],
  ['표제란', 7, 'CONTINUOUS', 25, '표제란·부품표'],
];
// 객체 종류별 자동 레이어 (데스크톱판 AUTO_KINDS 기본값)
HJ.AUTO_LAYER = { dim: '치수', text: '문자', leader: '지시선', hatch: '해칭', center: '중심선' };

// 표준 선종류 (데스크톱판과 같은 ezdxf 패턴, 단위 mm)
HJ.STD_LTYPES = {
  CONTINUOUS: { name: 'Continuous', desc: 'Solid line', pat: [] },
  CENTER: { name: 'CENTER', desc: 'Center ____ _ ____ _ ____', pat: [3.175, -0.635, 0.635, -0.635] },
  CENTER2: { name: 'CENTER2', desc: 'Center (.5x) ___ _ ___ _', pat: [1.587, -0.318, 0.318, -0.318] },
  CENTERX2: { name: 'CENTERX2', desc: 'Center (2x) ________  __', pat: [6.35, -0.635, 1.27, -0.635] },
  HIDDEN: { name: 'HIDDEN', desc: 'Hidden __ __ __ __ __ __', pat: [0.25, -0.125] },
  HIDDEN2: { name: 'HIDDEN2', desc: 'Hidden (.5x) _ _ _ _ _ _', pat: [0.125, -0.0625] },
  HIDDENX2: { name: 'HIDDENX2', desc: 'Hidden (2x) ____ ____', pat: [0.5, -0.25] },
  DASHED: { name: 'DASHED', desc: 'Dashed __ __ __ __', pat: [1.27, -0.254] },
  DASHED2: { name: 'DASHED2', desc: 'Dashed (.5x) _ _ _ _', pat: [0.635, -0.127] },
  PHANTOM: { name: 'PHANTOM', desc: 'Phantom ______  __  __', pat: [3.175, -0.635, 0.635, -0.635, 0.635, -0.635] },
  PHANTOM2: { name: 'PHANTOM2', desc: 'Phantom (.5x) ___ _ _ ___', pat: [1.587, -0.318, 0.318, -0.318, 0.318, -0.318] },
  DASHDOT: { name: 'DASHDOT', desc: 'Dash dot __ . __ . __', pat: [2.54, -0.508, 0, -0.508] },
  DASHDOT2: { name: 'DASHDOT2', desc: 'Dash dot (.5x) _ . _ .', pat: [1.27, -0.254, 0, -0.254] },
  DOT: { name: 'DOT', desc: 'Dot . . . . . .', pat: [0, -0.508] },
  DIVIDE: { name: 'DIVIDE', desc: 'Divide ____ . . ____', pat: [2.54, -0.508, 0, -0.508, 0, -0.508] },
};

// ------------------------------------------------------------------ 도면 문서
let DOC_SEQ = 1;
class Doc {
  constructor(name) {
    this.uid = 'd' + Date.now().toString(36) + (DOC_SEQ++);
    this.name = name || '새 도면';
    this.ents = [];
    this.blocks = new Map();
    this.layers = new Map();
    this.ltypes = new Map();
    this.styles = new Map();
    this.dimstyles = new Map();
    this.header = { ltscale: 1, celtscale: 1, dimscale: 1, insunits: 4 };
    this.clayer = '0';
    this.seq = 1;
    this.undoStack = []; this.redoStack = []; this.tx = null;
    this.dirty = false; this.rev = 0;
    this.view = null;
    this.fileName = '';
    this.blkSeq = 1;
    this.skipped = {};
    this.addLayer('0', { color: 7, lt: 'Continuous', lw: -3 });
    this.addLayer('Defpoints', { color: 7, lt: 'Continuous', lw: -3, plot: false });
    for (const k in HJ.STD_LTYPES) { const t = HJ.STD_LTYPES[k]; if (t.pat.length) this.ltypes.set(t.name.toUpperCase(), { name: t.name, desc: t.desc, pat: t.pat.slice() }); }
    this.styles.set('HJ_KOR', { name: 'HJ_KOR', font: 'malgun.ttf', wf: 1, h: 0 });
    this.styles.set('STANDARD', { name: 'Standard', font: 'txt', wf: 1, h: 0 });
  }
  addLayer(name, o = {}) {
    const k = name.toUpperCase();
    if (this.layers.has(k)) return this.layers.get(k);
    const L = { name, color: o.color ?? 7, tc: o.tc ?? null, lt: o.lt || 'Continuous', lw: o.lw ?? -3, on: o.on ?? true, frozen: !!o.frozen, locked: !!o.locked, plot: o.plot ?? true, desc: o.desc || '' };
    this.layers.set(k, L); return L;
  }
  layer(name) { return this.layers.get((name || '0').toUpperCase()) || this.layers.get('0'); }
  ensureLayer(name) {
    if (!name) return this.layer('0');
    if (this.layers.has(name.toUpperCase())) return this.layer(name);
    const s = HJ.STD_LAYERS.find(x => x[0] === name);
    return s ? this.addLayer(s[0], { color: s[1], lt: s[2], lw: s[3], desc: s[4] }) : this.addLayer(name);
  }
  addStdLayers() { for (const s of HJ.STD_LAYERS) this.addLayer(s[0], { color: s[1], lt: s[2], lw: s[3], desc: s[4] }); }
  newId() { return this.seq++; }
  // ---------------- 실행취소 묶음
  begin(name) { if (!this.tx) this.tx = { name: name || '', add: [], del: [], mod: new Map(), extra: null, depth: 1 }; else this.tx.depth++; return this.tx; }
  add(e, where) {
    if (!e.id) e.id = this.newId();
    if (!e.layer) e.layer = this.clayer;
    this.ensureLayer(e.layer);
    (where || this.ents).push(e);
    if (this.tx && !where) this.tx.add.push(e);
    HJ.touch(e); this.changed(); return e;
  }
  modify(e) {   // 고치기 전에 부름
    if (this.tx && !this.tx.mod.has(e.id) && !this.tx.add.includes(e)) this.tx.mod.set(e.id, HJ.clone(e));
    HJ.touch(e);
  }
  remove(e) {
    const i = this.ents.indexOf(e); if (i < 0) return;
    this.ents.splice(i, 1);
    if (this.tx) { const j = this.tx.add.indexOf(e); if (j >= 0) this.tx.add.splice(j, 1); else this.tx.del.push({ e, i }); }
    this.changed();
  }
  saveBlock(name) {  // 블록 내용이 바뀔 때 (치수 블록 등) - 묶음에 블록 이전 상태 기록
    if (!this.tx) return;
    this.tx.blk = this.tx.blk || new Map();
    if (!this.tx.blk.has(name)) { const b = this.blocks.get(name); this.tx.blk.set(name, b ? HJ.cloneBlock(b) : null); }
  }
  commit() {
    const tx = this.tx; if (!tx) return;
    if (--tx.depth > 0) return;
    if (HJ.preCommit && !tx._noHook) { try { HJ.preCommit(this, tx); } catch (e) { console.warn('구속 다시 맞추기', e); } }   // Ver 2.00: 파라메트릭 구속
    this.tx = null;
    if (!tx.add.length && !tx.del.length && !tx.mod.size && !(tx.blk && tx.blk.size) && !tx.extra) return;
    // 바뀐 뒤 상태 기록
    tx.after = new Map(); for (const [id] of tx.mod) { const e = this.ents.find(x => x.id === id); if (e) tx.after.set(id, HJ.clone(e)); }
    if (tx.blk) { tx.blkAfter = new Map(); for (const [n] of tx.blk) { const b = this.blocks.get(n); tx.blkAfter.set(n, b ? HJ.cloneBlock(b) : null); } }
    tx.addSnap = tx.add.map(e => HJ.clone(e));
    this.undoStack.push(tx); if (this.undoStack.length > 80) this.undoStack.shift();
    this.redoStack = [];
    this.changed();
  }
  cancel() { if (this.tx) { const t = this.tx; this.tx = null; t.depth = 1; this.undoTx(t); } }
  undoTx(tx) {
    for (const e of tx.add) { const i = this.ents.findIndex(x => x.id === e.id); if (i >= 0) this.ents.splice(i, 1); }
    for (const [id, before] of tx.mod) { const i = this.ents.findIndex(x => x.id === id); if (i >= 0) this.ents[i] = HJ.clone(before); }
    for (const d of tx.del.slice().reverse()) this.ents.splice(Math.min(d.i, this.ents.length), 0, HJ.clone(d.e));
    if (tx.blk) for (const [n, b] of tx.blk) { if (b) this.blocks.set(n, HJ.cloneBlock(b)); else this.blocks.delete(n); }
    if (tx.extra && tx.extra.undo) tx.extra.undo(this);
    this.ents.forEach(HJ.touch);
    this.changed();
  }
  undo() { const tx = this.undoStack.pop(); if (!tx) return null; this.undoTx(tx); this.redoStack.push(tx); return tx.name; }
  redo() {
    const tx = this.redoStack.pop(); if (!tx) return null;
    for (const d of tx.del) { const i = this.ents.findIndex(x => x.id === d.e.id); if (i >= 0) this.ents.splice(i, 1); }
    for (const [id, after] of tx.after) { const i = this.ents.findIndex(x => x.id === id); if (i >= 0) this.ents[i] = HJ.clone(after); }
    for (const e of tx.addSnap) this.ents.push(HJ.clone(e));
    if (tx.blkAfter) for (const [n, b] of tx.blkAfter) { if (b) this.blocks.set(n, HJ.cloneBlock(b)); else this.blocks.delete(n); }
    if (tx.extra && tx.extra.redo) tx.extra.redo(this);
    this.ents.forEach(HJ.touch);
    this.undoStack.push(tx); this.changed(); return tx.name;
  }
  changed() { this.dirty = true; this.rev++; }
  byId(id) { return this.ents.find(e => e.id === id); }
  uniqueBlockName(prefix) { let n; do { n = prefix + (this.blkSeq++); } while (this.blocks.has(n)); return n; }
}
HJ.Doc = Doc;

HJ.clone = e => JSON.parse(JSON.stringify(e, (k, v) => k === '_c' ? undefined : v));
HJ.cloneBlock = b => ({ name: b.name, base: cp(b.base), flags: b.flags, ents: b.ents.map(HJ.clone), desc: b.desc });
let TOUCH = 1;
HJ.touch = e => { e._v = TOUCH++; e._c = null; };

// ------------------------------------------------------------------ 객체 조각 (선 L · 호 A) - 선택 · 스냅 · 교차 · 자르기의 기본
// L: {k:'L', a, b}  A: {k:'A', c, r, s, e}  (s → e 반시계, 라디안; 원은 s=0, e=2π, full:true)
// 볼록(bulge) 조각 → 호: 사잇각 θ = 4·atan(b), 중심 = 현 중점 + 왼쪽 법선 × r·cos(θ/2) × 부호
function bulgeArc(a, b, bulge) {
  const th = 4 * Math.atan(bulge);
  const d = dist(a, b); if (Math.abs(bulge) < 1e-12 || d < EPS) return null;
  const r = d / 2 / Math.sin(Math.abs(th) / 2);
  const m = lerp(a, b, 0.5), n = perp(unit(sub(b, a)));
  const off = r * Math.cos(Math.abs(th) / 2);   // θ>180° 이면 음수
  const C = add(m, mul(n, off * Math.sign(bulge)));
  let s = ang(C, a), e = ang(C, b);
  if (bulge < 0) { const t = s; s = e; e = t; }
  return { c: C, r, s: normA(s), e: normA(e), ccw: bulge > 0 };
}
HJ.bulgeArc = bulgeArc;

function arcPoint(A, t) { return polar(A.c, A.r, t); }
function arcSweep(A) { return A.full ? TAU : (normA(A.e - A.s) || TAU); }
HJ.arcSweep = arcSweep;

// 표시용 다각형 근사 (타원 · 스플라인 · 비균등 배율)
function ellipsePts(e, n) {
  const mj = e.mj, a = len(mj), b = a * e.ratio, rot = Math.atan2(mj.y, mj.x);
  let t1 = e.t1 ?? 0, t2 = e.t2 ?? TAU; if (t2 <= t1 + 1e-12) t2 += TAU;
  const N = n || Math.max(16, Math.ceil((t2 - t1) / TAU * 96));
  const out = [], co = Math.cos(rot), si = Math.sin(rot);
  for (let i = 0; i <= N; i++) { const t = t1 + (t2 - t1) * i / N, x = a * Math.cos(t), y = b * Math.sin(t); out.push(P(e.c.x + x * co - y * si, e.c.y + x * si + y * co)); }
  return out;
}
HJ.ellipsePts = ellipsePts;

function splinePts(e) {
  const cps = e.cp || [], deg = e.deg || 3;
  if (cps.length >= 2 && e.kn && e.kn.length === cps.length + deg + 1) {
    const kn = e.kn, w = e.w && e.w.length === cps.length ? e.w : null;
    const t0 = kn[deg], t1 = kn[kn.length - deg - 1], N = Math.max(24, cps.length * 12), out = [];
    for (let i = 0; i <= N; i++) {
      let t = t0 + (t1 - t0) * i / N; if (i === N) t = t1 - 1e-10;
      let k = deg; while (k < kn.length - deg - 2 && t >= kn[k + 1]) k++;
      const d = [];
      for (let j = 0; j <= deg; j++) { const q = cps[k - deg + j], ww = w ? w[k - deg + j] : 1; d.push([q.x * ww, q.y * ww, ww]); }
      for (let r = 1; r <= deg; r++) for (let j = deg; j >= r; j--) {
        const ii = k - deg + j, den = kn[ii + deg - r + 1] - kn[ii]; const al = den > 0 ? (t - kn[ii]) / den : 0;
        for (let q = 0; q < 3; q++) d[j][q] = (1 - al) * d[j - 1][q] + al * d[j][q];
      }
      out.push(P(d[deg][0] / d[deg][2], d[deg][1] / d[deg][2]));
    }
    return out;
  }
  const fp = e.fp && e.fp.length ? e.fp : cps;   // 맞춤점만 있으면 Catmull-Rom
  if (fp.length < 3) return fp.map(cp);
  const out = [];
  for (let i = 0; i < fp.length - 1; i++) {
    const p0 = fp[Math.max(0, i - 1)], p1 = fp[i], p2 = fp[i + 1], p3 = fp[Math.min(fp.length - 1, i + 2)];
    for (let s = 0; s < 10; s++) {
      const t = s / 10, t2 = t * t, t3 = t2 * t;
      out.push(P(0.5 * (2 * p1.x + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
        0.5 * (2 * p1.y + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3)));
    }
  }
  out.push(cp(fp[fp.length - 1]));
  return out;
}
HJ.splinePts = splinePts;

// 객체 → 조각 목록 (선택 · 스냅 · 교차용). 블록 · 치수는 펼친 표시 목록에서
function pieces(e) {
  switch (e.t) {
    case 'LINE': return [{ k: 'L', a: e.a, b: e.b }];
    case 'XLINE': { const d = unit(e.d), L = 1e6; return [{ k: 'L', a: sub(e.p, mul(d, L)), b: add(e.p, mul(d, L)) }]; }
    case 'RAY': { const d = unit(e.d); return [{ k: 'L', a: e.p, b: add(e.p, mul(d, 1e6)) }]; }
    case 'CIRCLE': return [{ k: 'A', c: e.c, r: e.r, s: 0, e: TAU, full: true }];
    case 'ARC': return [{ k: 'A', c: e.c, r: e.r, s: normA(e.a1 * D2R), e: normA(e.a2 * D2R) }];
    case 'LWPOLYLINE': {
      const out = [], v = e.v, n = v.length; if (n < 2) return out;
      const m = e.closed ? n : n - 1;
      for (let i = 0; i < m; i++) {
        const a = v[i], b = v[(i + 1) % n];
        if (a.b && Math.abs(a.b) > 1e-12) { const A = bulgeArc(a, b, a.b); if (A) { out.push({ k: 'A', c: A.c, r: A.r, s: A.s, e: A.e, seg: i, rev: !A.ccw }); continue; } }
        out.push({ k: 'L', a, b, seg: i });
      }
      return out;
    }
    case 'ELLIPSE': return polyPieces(ellipsePts(e));
    case 'SPLINE': return polyPieces(splinePts(e));
    case 'SOLID': case '3DFACE': { const q = e.t === 'SOLID' ? [e.q[0], e.q[1], e.q[3], e.q[2]] : e.q; return polyPieces(q.concat([q[0]])); }
    case 'LEADER': return polyPieces(e.pts);
    case 'POINT': return [{ k: 'L', a: e.p, b: e.p }];
    case 'HATCH': { const out = []; for (const lp of e.loops || []) { const fake = { t: 'LWPOLYLINE', v: lp, closed: true }; out.push(...pieces(fake)); } return out; }
    case 'TEXT': case 'MTEXT': case 'ATTRIB': case 'ATTDEF': { const b = HJ.textBox ? HJ.textBox(e) : null; return b ? polyPieces(b.concat([b[0]])) : []; }
    default: return [];
  }
}
function polyPieces(pts) { const out = []; for (let i = 0; i < pts.length - 1; i++) out.push({ k: 'L', a: pts[i], b: pts[i + 1] }); return out; }
HJ.pieces = pieces;

// 조각 길이 · 위치 · 가까운 점
function pieceLen(q) { return q.k === 'L' ? dist(q.a, q.b) : q.r * arcSweep(q); }
function pieceAt(q, t) { return q.k === 'L' ? lerp(q.a, q.b, t) : arcPoint(q, q.s + arcSweep(q) * t); }
function nearestOnPiece(q, p) {
  if (q.k === 'L') { const d = sub(q.b, q.a), L2 = dot(d, d); let t = L2 > 0 ? dot(sub(p, q.a), d) / L2 : 0; t = Math.max(0, Math.min(1, t)); return { p: lerp(q.a, q.b, t), t }; }
  const a = ang(q.c, p), sw = arcSweep(q);
  if (q.full || angIn(a, q.s, q.e)) { const t = normA(a - q.s) / sw; return { p: polar(q.c, q.r, a), t: q.full ? normA(a) / TAU : Math.min(1, t) }; }
  const p1 = arcPoint(q, q.s), p2 = arcPoint(q, q.e);
  return dist(p, p1) < dist(p, p2) ? { p: p1, t: 0 } : { p: p2, t: 1 };
}
HJ.pieceLen = pieceLen; HJ.pieceAt = pieceAt; HJ.nearestOnPiece = nearestOnPiece;

// ------------------------------------------------------------------ 교차점
function interLL(a1, a2, b1, b2, ext) {
  const r = sub(a2, a1), s = sub(b2, b1), den = cross(r, s);
  if (Math.abs(den) < 1e-14 * (len(r) * len(s) + 1e-30)) return [];
  const t = cross(sub(b1, a1), s) / den, u = cross(sub(b1, a1), r) / den;
  const tol = 1e-9;
  if (!ext && (t < -tol || t > 1 + tol || u < -tol || u > 1 + tol)) return [];
  return [{ p: add(a1, mul(r, t)), t, u }];
}
function interLC(a, b, c, r) {   // 무한 직선과 원 → 매개변수 t (a→b)
  const d = sub(b, a), f = sub(a, c), A = dot(d, d), B = 2 * dot(f, d), C = dot(f, f) - r * r;
  let disc = B * B - 4 * A * C; if (A < 1e-30) return [];
  if (disc < -1e-12 * Math.max(1, B * B)) return [];
  disc = Math.max(0, disc); const sq = Math.sqrt(disc);
  const ts = sq < 1e-14 ? [-B / (2 * A)] : [(-B - sq) / (2 * A), (-B + sq) / (2 * A)];
  return ts.map(t => ({ t, p: add(a, mul(d, t)) }));
}
function interCC(c1, r1, c2, r2) {
  const d = dist(c1, c2); if (d < 1e-12 || d > r1 + r2 + 1e-9 || d < Math.abs(r1 - r2) - 1e-9) return [];
  const a = (r1 * r1 - r2 * r2 + d * d) / (2 * d), h2 = r1 * r1 - a * a, h = h2 > 0 ? Math.sqrt(h2) : 0;
  const m = add(c1, mul(sub(c2, c1), a / d)), n = perp(unit(sub(c2, c1)));
  return h < 1e-12 ? [m] : [add(m, mul(n, h)), sub(m, mul(n, h))];
}
// 두 조각의 교차 (ext: 선 · 호를 늘인 교차도)
function interPieces(q1, q2, ext1, ext2) {
  const out = [];
  if (q1.k === 'L' && q2.k === 'L') {
    for (const x of interLL(q1.a, q1.b, q2.a, q2.b, true)) {
      const ok1 = ext1 || (x.t >= -1e-9 && x.t <= 1 + 1e-9), ok2 = ext2 || (x.u >= -1e-9 && x.u <= 1 + 1e-9);
      if (ok1 && ok2) out.push(x.p);
    }
  } else if (q1.k === 'L' || q2.k === 'L') {
    const L = q1.k === 'L' ? q1 : q2, A = q1.k === 'L' ? q2 : q1, eL = q1.k === 'L' ? ext1 : ext2, eA = q1.k === 'L' ? ext2 : ext1;
    for (const x of interLC(L.a, L.b, A.c, A.r)) {
      if (!eL && (x.t < -1e-9 || x.t > 1 + 1e-9)) continue;
      if (!eA && !A.full && !angIn(ang(A.c, x.p), A.s, A.e, 1e-9)) continue;
      out.push(x.p);
    }
  } else {
    for (const p of interCC(q1.c, q1.r, q2.c, q2.r)) {
      if (!ext1 && !q1.full && !angIn(ang(q1.c, p), q1.s, q1.e, 1e-9)) continue;
      if (!ext2 && !q2.full && !angIn(ang(q2.c, p), q2.s, q2.e, 1e-9)) continue;
      out.push(p);
    }
  }
  return out;
}
HJ.interPieces = interPieces; HJ.interLL = interLL; HJ.interLC = interLC; HJ.interCC = interCC;

// ------------------------------------------------------------------ 경계 상자
function bboxPts(pts, bb) {
  bb = bb || [Infinity, Infinity, -Infinity, -Infinity];
  for (const p of pts) { if (!p) continue; if (p.x < bb[0]) bb[0] = p.x; if (p.y < bb[1]) bb[1] = p.y; if (p.x > bb[2]) bb[2] = p.x; if (p.y > bb[3]) bb[3] = p.y; }
  return bb;
}
function bboxPiece(q, bb) {
  if (q.k === 'L') return bboxPts([q.a, q.b], bb);
  const pts = [arcPoint(q, q.s), arcPoint(q, q.e)];
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; if (q.full || angIn(a, q.s, q.e)) pts.push(polar(q.c, q.r, a)); }
  return bboxPts(pts, bb);
}
HJ.bboxPts = bboxPts; HJ.bboxPiece = bboxPiece;
HJ.bboxUnion = (a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])];
HJ.bboxValid = b => b && isFinite(b[0]) && isFinite(b[2]);

// ------------------------------------------------------------------ 객체 변환 (이동 · 회전 · 배율 · 대칭 - 일반 행렬)
// 닮음 변환이 아니면 원 · 호는 타원으로, 볼록 폴리선은 꺾은선으로 바꿈
function xformEnt(e, m, doc) {
  const ap = p => M.ap(m, p), sim = M.similar(m), det = M.det(m), sc = M.scale(m), refl = det < 0;
  const rotOf = a => { const v = M.av(m, P(Math.cos(a * D2R), Math.sin(a * D2R))); return Math.atan2(v.y, v.x) * R2D; };
  switch (e.t) {
    case 'LINE': e.a = ap(e.a); e.b = ap(e.b); break;
    case 'XLINE': case 'RAY': e.p = ap(e.p); e.d = M.av(m, e.d); break;
    case 'POINT': e.p = ap(e.p); break;
    case 'TOLERANCE': { e.p = ap(e.p); const v = M.av(m, P(Math.cos((e.rot || 0) * D2R), Math.sin((e.rot || 0) * D2R))); e.rot = normD(Math.atan2(v.y, v.x) * R2D); e.h *= sc; break; }
    case 'SOLID': case '3DFACE': e.q = e.q.map(ap); break;
    case 'LEADER': e.pts = e.pts.map(ap); break;
    case 'CIRCLE':
      if (sim) { e.c = ap(e.c); e.r *= sc; }
      else { const c = ap(e.c); Object.assign(e, { t: 'ELLIPSE', c, mj: M.av(m, P(e.r, 0)), ratio: 1, t1: 0, t2: TAU }); delete e.r; fixEllipse(e, m, P(0, e.ratio)); }
      break;
    case 'ARC': {
      if (sim) {
        const p1 = ap(polar(e.c, e.r, e.a1 * D2R)), p2 = ap(polar(e.c, e.r, e.a2 * D2R)); e.c = ap(e.c); e.r *= sc;
        let a1 = ang(e.c, p1) * R2D, a2 = ang(e.c, p2) * R2D; if (refl) { const t = a1; a1 = a2; a2 = t; }
        e.a1 = normD(a1); e.a2 = normD(a2);
      } else {
        const pts = []; const s = e.a1 * D2R; let sw = normA(e.a2 * D2R - s) || TAU;
        for (let i = 0; i <= 48; i++) pts.push(ap(polar(e.c, e.r, s + sw * i / 48)));
        Object.assign(e, { t: 'LWPOLYLINE', v: pts.map(p => ({ x: p.x, y: p.y, b: 0 })), closed: false }); delete e.c; delete e.r; delete e.a1; delete e.a2;
      }
      break;
    }
    case 'LWPOLYLINE': {
      const hasB = e.v.some(v => v.b);
      if (sim || !hasB) { e.v = e.v.map(v => { const q = ap(v); return { x: q.x, y: q.y, b: refl ? -(v.b || 0) : (v.b || 0), sw: v.sw, ew: v.ew }; }); if (e.cw) e.cw *= sc; }
      else {
        const pts = []; const pc = pieces(e);
        pc.forEach((q, i) => { const n = q.k === 'A' ? 24 : 1; for (let j = (i ? 1 : 0); j <= n; j++) { let p = pieceAt(q, j / n); if (q.rev) p = pieceAt(q, 1 - j / n); pts.push(ap(p)); } });
        if (e.closed && pts.length > 1) pts.pop();
        e.v = pts.map(p => ({ x: p.x, y: p.y, b: 0 }));
      }
      break;
    }
    case 'ELLIPSE': {
      const minor = mul(perp(e.mj), e.ratio);
      e.c = ap(e.c); const mj = M.av(m, e.mj), mn = M.av(m, minor);
      if (sim) { e.mj = mj; if (refl) { const t1 = e.t1 ?? 0, t2 = e.t2 ?? TAU; e.t1 = normA(-t2); e.t2 = normA(-t1); if (Math.abs((t2 - t1) - TAU) < 1e-9) { e.t1 = 0; e.t2 = TAU; } } }
      else { e.mj = mj; fixEllipse(e, null, null, mn); }
      break;
    }
    case 'SPLINE': e.cp = (e.cp || []).map(ap); e.fp = (e.fp || []).map(ap); break;
    case 'TEXT': case 'ATTRIB': case 'ATTDEF': {
      const r0 = e.rot || 0; e.p = ap(e.p); if (e.p2) e.p2 = ap(e.p2);
      let r = rotOf(r0); const sy = len(M.av(m, P(-Math.sin(r0 * D2R), Math.cos(r0 * D2R)))), sx = len(M.av(m, P(Math.cos(r0 * D2R), Math.sin(r0 * D2R))));
      if (refl && !e._mirrorAsIs) { r += 180; } // 글자는 읽을 수 있게 (MIRRTEXT 0)
      e.rot = normD(r); e.h *= sy; if (sx > 0 && sy > 0 && Math.abs(sx - sy) > 1e-9) e.wf = (e.wf || 1) * sx / sy;
      if (refl && (e.ha === 0 || e.ha == null) && !e.p2 && !e._mirrorAsIs) { /* 왼쪽 맞춤 글자는 위치 보정 */ }
      break;
    }
    case 'MTEXT': { const r0 = e.rot || 0; e.p = ap(e.p); let r = rotOf(r0); if (refl) r += 180; e.rot = normD(r); e.h *= sc; if (e.w) e.w *= sc; break; }
    case 'INSERT': {
      const r0 = (e.rot || 0) * D2R;
      const ex = M.av(m, P(Math.cos(r0) * e.sx, Math.sin(r0) * e.sx)), ey = M.av(m, P(-Math.sin(r0) * e.sy, Math.cos(r0) * e.sy));
      e.p = ap(e.p); e.rot = normD(Math.atan2(ex.y, ex.x) * R2D); e.sx = len(ex); e.sy = len(ey) * Math.sign(cross(ex, ey) || 1);
      if (e.att) for (const a of e.att) xformEnt(a, m, doc);
      break;
    }
    case 'HATCH': {
      e.loops = (e.loops || []).map(lp => { const f = { t: 'LWPOLYLINE', v: lp, closed: true }; xformEnt(f, m); return f.v; });
      if (e.seeds) e.seeds = e.seeds.map(ap);
      const rr = rotOf(0); e.ang = normD((e.ang || 0) + rr); e.sc = (e.sc || 1) * sc;
      if (e.plines) e.plines = e.plines.map(pl => { const b = ap(P(pl.x, pl.y)); const o = M.av(m, P(pl.dx, pl.dy)); return { ang: normD(rotOf(pl.ang)), x: b.x, y: b.y, dx: o.x, dy: o.y, dash: pl.dash.map(d => d * sc) }; });
      break;
    }
    case 'DIMENSION': {
      for (const k of ['p10', 'p11', 'p12', 'p13', 'p14', 'p15', 'p16']) if (e[k]) e[k] = ap(e[k]);
      if (e.ang != null) e.ang = normD(rotOf(e.ang));
      if (e.gen && HJ.Dim && doc) HJ.Dim.regen(doc, e);   // 직접 만든 치수는 다시 그림
      else if (doc && e.blk && doc.blocks.has(e.blk)) {   // 들여온 치수는 블록 내용을 같이 변환
        doc.saveBlock(e.blk);
        const b = doc.blocks.get(e.blk);
        for (const x of b.ents) xformEnt(x, m, null);
      }
      break;
    }
    default: break;
  }
  HJ.touch(e); return e;
}
function fixEllipse(e, m, minorUnit, mn) {   // 비균등 변환 뒤 타원 축 다시 구함 (켤레 지름 → 주축)
  const u = e.mj, v = mn || (m ? M.av(m, mul(minorUnit, len(e.mj))) : mul(perp(u), e.ratio));
  // 켤레 반지름 u, v → 주축: x(t) = u cos t + v sin t 의 최대 길이
  const t0 = 0.5 * Math.atan2(2 * dot(u, v), dot(u, u) - dot(v, v));
  const a1 = add(mul(u, Math.cos(t0)), mul(v, Math.sin(t0))), a2 = add(mul(u, Math.cos(t0 + Math.PI / 2)), mul(v, Math.sin(t0 + Math.PI / 2)));
  const big = len(a1) >= len(a2) ? a1 : a2, sm = len(a1) >= len(a2) ? a2 : a1;
  e.mj = big; e.ratio = Math.min(1, len(sm) / (len(big) || 1)); e.t1 = 0; e.t2 = TAU;
}
HJ.xformEnt = xformEnt;

// ------------------------------------------------------------------ 간격띄우기 (OFFSET)
function offsetEnt(e, d, side) {   // side: 그 쪽을 가리키는 점
  if (e.t === 'LINE') {
    const n = perp(unit(sub(e.b, e.a))), s = Math.sign(dot(sub(side, e.a), n)) || 1;
    return Object.assign(HJ.clone(e), { id: 0, a: add(e.a, mul(n, d * s)), b: add(e.b, mul(n, d * s)) });
  }
  if (e.t === 'CIRCLE' || e.t === 'ARC') {
    const out = dist(side, e.c) > e.r ? 1 : -1, r = e.r + out * d;
    if (r <= EPS) return null; return Object.assign(HJ.clone(e), { id: 0, r });
  }
  if (e.t === 'ELLIPSE' || e.t === 'SPLINE') {   // 꺾은선으로 근사
    const pts = e.t === 'ELLIPSE' ? ellipsePts(e) : splinePts(e);
    const f = { t: 'LWPOLYLINE', layer: e.layer, color: e.color, lt: e.lt, lw: e.lw, v: pts.map(p => ({ x: p.x, y: p.y, b: 0 })), closed: false };
    return offsetEnt(f, d, side);
  }
  if (e.t === 'LWPOLYLINE') {
    const pc = pieces(e); if (!pc.length) return null;
    // 쪽 정하기: 가장 가까운 조각 기준
    let best = null, bd = Infinity;
    for (const q of pc) { const n = nearestOnPiece(q, side), dd = dist(n.p, side); if (dd < bd) { bd = dd; best = { q, n }; } }
    let sgn;
    if (best.q.k === 'L') sgn = Math.sign(cross(sub(best.q.b, best.q.a), sub(side, best.q.a))) || 1;   // +1 = 왼쪽
    else { const outside = dist(side, best.q.c) > best.q.r; sgn = (best.q.rev ? -1 : 1) * (outside ? -1 : 1); }
    const off = pc.map(q => {
      if (q.k === 'L') { const n = perp(unit(sub(q.b, q.a))); return { k: 'L', a: add(q.a, mul(n, d * sgn)), b: add(q.b, mul(n, d * sgn)) }; }
      const ccw = !q.rev, r = q.r + (ccw ? -1 : 1) * d * sgn;   // 반시계 호 왼쪽 = 안쪽
      return r > EPS ? { k: 'A', c: q.c, r, s: q.s, e: q.e, rev: q.rev } : null;
    });
    if (off.some(x => !x)) return null;
    // 조각 시작 · 끝 점 (진행 방향)
    const st = q => q.k === 'L' ? q.a : arcPoint(q, q.rev ? q.e : q.s), en = q => q.k === 'L' ? q.b : arcPoint(q, q.rev ? q.s : q.e);
    const n = off.length, verts = [];
    const join = (q1, q2) => {   // q1 끝 ~ q2 시작 이음점
      const pts = interPieces(q1, q2, true, true); const ref = en(q1);
      if (!pts.length) return en(q1);
      return pts.reduce((a, b) => dist(a, ref) < dist(b, ref) ? a : b);
    };
    for (let i = 0; i < n; i++) {
      let p;
      if (i === 0 && !e.closed) p = st(off[0]); else p = join(off[(i - 1 + n) % n], off[i]);
      verts.push(p);
    }
    if (!e.closed) verts.push(en(off[n - 1]));
    const nv = verts.map((p, i) => {
      const q = off[i]; let b = 0;
      if (q && q.k === 'A' && (e.closed || i < n)) {
        const p2 = verts[(i + 1) % verts.length]; const a1 = ang(q.c, p), a2 = ang(q.c, p2);
        let sw = q.rev ? -normA(a1 - a2) : normA(a2 - a1); b = Math.tan(sw / 4);
      }
      return { x: p.x, y: p.y, b };
    });
    return Object.assign(HJ.clone(e), { id: 0, v: nv });
  }
  return null;
}
HJ.offsetEnt = offsetEnt;

// ------------------------------------------------------------------ 길이 위치 (매개변수) - 자르기 · 연장
// 선: 0~1, 호: 시작각에서 반시계 각, 원: 0~2π, 폴리선: 조각 번호 + 조각 안 비율
function paramOf(e, p) {
  if (e.t === 'LINE') { const d = sub(e.b, e.a); return dot(sub(p, e.a), d) / (dot(d, d) || 1); }
  if (e.t === 'ARC') return normA(ang(e.c, p) - e.a1 * D2R);
  if (e.t === 'CIRCLE') return normA(ang(e.c, p));
  if (e.t === 'LWPOLYLINE') {
    const pc = pieces(e); let best = 0, bd = Infinity;
    pc.forEach((q, i) => { const n = nearestOnPiece(q, p), dd = dist(n.p, p); let t = q.k === 'A' && q.rev ? 1 - n.t : n.t; if (dd < bd - 1e-12) { bd = dd; best = i + t; } });
    return best;
  }
  return 0;
}
HJ.paramOf = paramOf;

// 폴리선 일부 (매개변수 s0 ~ s1, s0<s1, 닫힌 경우 s1 이 n 을 넘을 수 있음)
function polySub(e, s0, s1) {
  const v = e.v, n = e.closed ? v.length : v.length - 1, pc = pieces(e);
  const ptAt = s => { let i = Math.floor(s + 1e-12); let t = s - i; if (!e.closed && i >= n) { i = n - 1; t = 1; } else i = ((i % n) + n) % n; if (t < 0) t = 0; const q = pc[i]; return q.k === 'A' ? pieceAt(q, q.rev ? 1 - t : t) : pieceAt(q, t); };
  const bulgeOf = (i, t0, t1) => { const b = v[((i % n) + n) % n].b || 0; if (!b) return 0; const th = 4 * Math.atan(b); return Math.tan(th * (t1 - t0) / 4); };
  const out = [];
  let s = s0;
  while (s < s1 - 1e-12) {
    const i = Math.floor(s + 1e-12), t0 = s - i, segEnd = Math.min(s1, i + 1), t1 = segEnd - i;
    const p = ptAt(s); out.push({ x: p.x, y: p.y, b: bulgeOf(i, t0, t1) });
    s = segEnd;
  }
  const pe = ptAt(s1); out.push({ x: pe.x, y: pe.y, b: 0 });
  return Object.assign(HJ.clone(e), { id: 0, v: out, closed: false });
}
HJ.polySub = polySub;

// 자를 위치들 (다른 객체와의 교차)
function cutParams(e, others) {
  const own = pieces(e), out = [];
  for (const o of others) for (const q2 of o) for (const q1 of own) for (const p of interPieces(q1, q2, false, false)) out.push(paramOf(e, o.fc && HJ.refineFree ? HJ.refineFree(q1, o.fc, q2, p).p : p));   // Ver 3.02: 경계가 스플라인 · 타원이면 교점을 곡선 위에서 다시 맞춤
  return out;
}

// 자르기: pick 쪽 구간 지움 → 남는 객체 목록 (없으면 [])
function trimEnt(e, pick, othersPieces) {
  const cuts = cutParams(e, othersPieces);
  const tp = paramOf(e, pick), tol = 1e-7;
  if (e.t === 'LINE') {
    const cs = cuts.filter(t => t > tol && t < 1 - tol).sort((a, b) => a - b);
    if (!cs.length) return { erase: true };
    const lo = Math.max(0, ...cs.filter(t => t < tp)), hi = Math.min(1, ...cs.filter(t => t > tp));
    const res = [];
    if (lo > tol) res.push(Object.assign(HJ.clone(e), { id: 0, b: lerp(e.a, e.b, lo) }));
    if (hi < 1 - tol) res.push(Object.assign(HJ.clone(e), { id: 0, a: lerp(e.a, e.b, hi) }));
    return { res };
  }
  if (e.t === 'ARC') {
    const sw = normA((e.a2 - e.a1) * D2R) || TAU;
    const cs = cuts.filter(t => t > tol && t < sw - tol).sort((a, b) => a - b);
    if (!cs.length) return { erase: true };
    const lo = Math.max(0, ...cs.filter(t => t < tp)), hi = Math.min(sw, ...cs.filter(t => t > tp));
    const res = [], a1 = e.a1 * D2R;
    if (lo > tol) res.push(Object.assign(HJ.clone(e), { id: 0, a2: normD((a1 + lo) * R2D) }));
    if (hi < sw - tol) res.push(Object.assign(HJ.clone(e), { id: 0, a1: normD((a1 + hi) * R2D) }));
    return { res };
  }
  if (e.t === 'CIRCLE') {
    const cs = [...new Set(cuts.map(t => +t.toFixed(10)))].sort((a, b) => a - b);
    if (cs.length < 2) return cs.length ? { res: [] } : { erase: true };
    let lo = cs.filter(t => t < tp).pop(), hi = cs.find(t => t > tp);
    if (lo == null) lo = cs[cs.length - 1] - TAU; if (hi == null) hi = cs[0] + TAU;
    return { res: [{ t: 'ARC', layer: e.layer, color: e.color, lt: e.lt, lw: e.lw, lts: e.lts, c: cp(e.c), r: e.r, a1: normD(hi * R2D), a2: normD(lo * R2D) }] };
  }
  if (e.t === 'LWPOLYLINE') {
    const n = e.closed ? e.v.length : e.v.length - 1;
    let cs = cuts.filter(t => e.closed || (t > tol && t < n - tol)).sort((a, b) => a - b);
    // 꼭짓점 자체는 자르지 않음 (같은 폴리선 안의 꺾임) - 다른 객체만 대상이므로 그대로 둠
    if (!cs.length) return { erase: true };
    if (!e.closed) {
      const lo = Math.max(0, ...cs.filter(t => t < tp)), hi = Math.min(n, ...cs.filter(t => t > tp));
      const res = [];
      if (lo > tol) res.push(polySub(e, 0, lo));
      if (hi < n - tol) res.push(polySub(e, hi, n));
      return { res };
    }
    cs = [...new Set(cs.map(t => ((t % n) + n) % n))].sort((a, b) => a - b);
    if (cs.length < 2) return { erase: true };
    let lo = cs.filter(t => t < tp).pop(), hi = cs.find(t => t > tp);
    if (lo == null) lo = cs[cs.length - 1] - n; if (hi == null) hi = cs[0] + n;
    return { res: [polySub(e, hi, lo + n)] };
  }
  return { res: null };
}
HJ.trimEnt = trimEnt; HJ.cutParams = cutParams;   // Ver 3.01: 범위 자르기에서 씀

// 연장: pick 에 가까운 끝을 경계까지
function extendEnt(e, pick, othersPieces) {
  const big = 1e5;
  if (e.t === 'LINE') {
    const atB = dist(pick, e.b) < dist(pick, e.a), from = atB ? e.a : e.b, to = atB ? e.b : e.a;
    const d = unit(sub(to, from)), ray = { k: 'L', a: to, b: add(to, mul(d, big)) };
    let best = null;
    for (const o of othersPieces) for (const q of o) for (const p of interPieces(ray, q, false, false)) { const dd = dist(p, to); if (dd > 1e-7 && (!best || dd < best.d)) best = { p, d: dd }; }
    if (!best) return null;
    const n = HJ.clone(e); if (atB) n.b = best.p; else n.a = best.p; return n;
  }
  if (e.t === 'ARC') {
    const pe = polar(e.c, e.r, e.a2 * D2R), ps = polar(e.c, e.r, e.a1 * D2R), atEnd = dist(pick, pe) < dist(pick, ps);
    const full = { k: 'A', c: e.c, r: e.r, s: 0, e: TAU, full: true };
    let best = null;
    for (const o of othersPieces) for (const q of o) for (const p of interPieces(full, q, true, false)) {
      const a = ang(e.c, p);
      const dd = atEnd ? normA(a - e.a2 * D2R) : normA(e.a1 * D2R - a);
      if (dd > 1e-7 && !angIn(a, e.a1 * D2R, e.a2 * D2R, 1e-9) && (!best || dd < best.d)) best = { a, d: dd };
    }
    if (!best) return null;
    const n = HJ.clone(e); if (atEnd) n.a2 = normD(best.a * R2D); else n.a1 = normD(best.a * R2D); return n;
  }
  if (e.t === 'LWPOLYLINE' && !e.closed && e.v.length >= 2) {
    const v = e.v, atEnd = dist(pick, v[v.length - 1]) < dist(pick, v[0]);
    const a = atEnd ? v[v.length - 2] : v[1], b = atEnd ? v[v.length - 1] : v[0];
    if ((atEnd ? a.b : b.b)) return null;   // 끝 조각이 호면 생략
    const d = unit(sub(b, a)), ray = { k: 'L', a: b, b: add(b, mul(d, big)) };
    let best = null;
    for (const o of othersPieces) for (const q of o) for (const p of interPieces(ray, q, false, false)) { const dd = dist(p, b); if (dd > 1e-7 && (!best || dd < best.d)) best = { p, d: dd }; }
    if (!best) return null;
    const n = HJ.clone(e); const k = atEnd ? n.v.length - 1 : 0; n.v[k].x = best.p.x; n.v[k].y = best.p.y; return n;
  }
  return null;
}
HJ.extendEnt = extendEnt;

// 모깎기 (두 선) - r=0 이면 모서리 맞춤. 고른 점 쪽을 남김
function filletLines(L1, pk1, L2, pk2, r) {
  const X = interLL(L1.a, L1.b, L2.a, L2.b, true); if (!X.length) return null;
  const x = X[0].p;
  const far = (L, pk) => { const da = dist(L.a, x), db = dist(L.b, x); // 남길 쪽 끝 = 교차점에서 고른 점 쪽
    const u = unit(sub(pk, x)); const ea = dot(sub(L.a, x), u), eb = dot(sub(L.b, x), u); return ea > eb ? L.a : L.b; void da; void db; };
  const f1 = far(L1, pk1), f2 = far(L2, pk2);
  const u1 = unit(sub(f1, x)), u2 = unit(sub(f2, x));
  if (r <= 1e-12) return { l1: { a: f1, b: x }, l2: { a: f2, b: x }, arc: null };
  const half = Math.acos(Math.max(-1, Math.min(1, dot(u1, u2)))) / 2; if (half < 1e-6) return null;
  const t = r / Math.tan(half), t1 = add(x, mul(u1, t)), t2 = add(x, mul(u2, t));
  const bis = unit(add(u1, u2)), c = add(x, mul(bis, r / Math.sin(half)));
  let a1 = ang(c, t1), a2 = ang(c, t2);
  if (normA(a2 - a1) > Math.PI) { const tt = a1; a1 = a2; a2 = tt; }
  return { l1: { a: f1, b: t1 }, l2: { a: f2, b: t2 }, arc: { c, r, a1: normD(a1 * R2D), a2: normD(a2 * R2D) } };
}
HJ.filletLines = filletLines;
function chamferLines(L1, pk1, L2, pk2, d1, d2) {
  const f = filletLines(L1, pk1, L2, pk2, 0); if (!f) return null;
  const x = f.l1.b, u1 = unit(sub(f.l1.a, x)), u2 = unit(sub(f.l2.a, x));
  const c1 = add(x, mul(u1, d1)), c2 = add(x, mul(u2, d2));
  return { l1: { a: f.l1.a, b: c1 }, l2: { a: f.l2.a, b: c2 }, seg: { a: c1, b: c2 } };
}
HJ.chamferLines = chamferLines;

// ------------------------------------------------------------------ 면적 · 길이
function polyArea(e) {
  if (e.t === 'CIRCLE') return Math.PI * e.r * e.r;
  if (e.t === 'ELLIPSE') return Math.PI * len(e.mj) * len(e.mj) * e.ratio;
  if (e.t !== 'LWPOLYLINE') return 0;
  const v = e.v; let a = 0;
  for (let i = 0; i < v.length; i++) {
    const p = v[i], q = v[(i + 1) % v.length]; a += cross(p, q);
    if (p.b) { const th = 4 * Math.atan(p.b), c = dist(p, q), r = c / 2 / Math.sin(Math.abs(th) / 2); a += Math.sign(p.b) * (r * r * (Math.abs(th) - Math.sin(Math.abs(th)))); }
  }
  return Math.abs(a / 2);
}
HJ.area = polyArea;
HJ.entLength = e => pieces(e).reduce((s, q) => s + pieceLen(q), 0);

// ------------------------------------------------------------------ 연결된 윤곽 찾기 (3D · 해치 경계용)
// 선 · 호 · 폴리선을 끝점으로 이어 닫힌 고리 / 열린 사슬로
function chainEntities(ents, tol) {
  tol = tol || 1e-4;
  const segs = [];
  for (const e of ents) {
    if (e.t === 'CIRCLE') { segs.push({ closedCircle: e }); continue; }
    for (const q of pieces(e)) {
      if (q.k === 'L') segs.push({ a: q.a, b: q.b, bulge: 0 });
      else { const s = q.rev ? q.e : q.s, en = q.rev ? q.s : q.e, sw = arcSweep(q) * (q.rev ? -1 : 1); segs.push({ a: arcPoint(q, s), b: arcPoint(q, en), bulge: Math.tan(sw / 4) }); }
    }
  }
  const loops = [], used = new Array(segs.length).fill(false);
  for (let i = 0; i < segs.length; i++) {
    if (used[i]) continue; const s0 = segs[i]; used[i] = true;
    if (s0.closedCircle) { const c = s0.closedCircle; loops.push({ closed: true, v: [{ x: c.c.x + c.r, y: c.c.y, b: 1 }, { x: c.c.x - c.r, y: c.c.y, b: 1 }] }); continue; }
    const chain = [{ x: s0.a.x, y: s0.a.y, b: s0.bulge }, { x: s0.b.x, y: s0.b.y, b: 0 }];
    let grew = true;
    while (grew) {
      grew = false;
      const head = chain[chain.length - 1];
      for (let j = 0; j < segs.length; j++) {
        if (used[j] || segs[j].closedCircle) continue; const s = segs[j];
        if (dist(s.a, head) < tol) { head.b = s.bulge; chain.push({ x: s.b.x, y: s.b.y, b: 0 }); used[j] = true; grew = true; break; }
        if (dist(s.b, head) < tol) { head.b = -s.bulge; chain.push({ x: s.a.x, y: s.a.y, b: 0 }); used[j] = true; grew = true; break; }
      }
      if (!grew) {   // 앞쪽으로도
        const tail = chain[0];
        for (let j = 0; j < segs.length; j++) {
          if (used[j] || segs[j].closedCircle) continue; const s = segs[j];
          if (dist(s.b, tail) < tol) { chain.unshift({ x: s.a.x, y: s.a.y, b: s.bulge }); used[j] = true; grew = true; break; }
          if (dist(s.a, tail) < tol) { chain.unshift({ x: s.b.x, y: s.b.y, b: -s.bulge }); used[j] = true; grew = true; break; }
        }
      }
    }
    const closed = chain.length > 2 && dist(chain[0], chain[chain.length - 1]) < tol;
    if (closed) chain.pop();
    loops.push({ closed, v: chain });
  }
  return loops;
}
HJ.chainEntities = chainEntities;

// 점이 닫힌 꺾은선 안인가 (짝수 · 홀수)
function inPoly(p, pts) {
  let c = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const a = pts[i], b = pts[j];
    if (((a.y > p.y) !== (b.y > p.y)) && (p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x)) c = !c;
  }
  return c;
}
HJ.inPoly = inPoly;
// 고리(bulge 포함) → 점 목록
function loopPts(v, seg) {
  const out = [], n = v.length;
  for (let i = 0; i < n; i++) {
    const a = v[i], b = v[(i + 1) % n]; out.push(P(a.x, a.y));
    if (a.b) { const A = bulgeArc(a, b, a.b); if (A) { const N = seg || 16; const sw = (A.ccw ? 1 : -1) * (normA(A.e - A.s) || TAU); const s0 = A.ccw ? A.s : A.e; for (let k = 1; k < N; k++) out.push(polar(A.c, A.r, s0 + sw * k / N)); } }
  }
  return out;
}
HJ.loopPts = loopPts;

// ------------------------------------------------------------------ 숫자 형식
HJ.fmt = (v, dec = 3, trim = true) => {
  if (!isFinite(v)) return '';
  let s = (+v).toFixed(Math.max(0, dec));
  if (trim && s.includes('.')) s = s.replace(/0+$/, '').replace(/\.$/, '');
  if (s === '-0') s = '0';
  return s;
};
HJ.esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
})();
