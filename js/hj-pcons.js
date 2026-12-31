/* HJ-CAD Mobile - 파라메트릭 구속 (PCONS): 기하 구속 · 치수 구속 · 매개변수
   Ver 2.00 (2026-12-31 최초 작성) 작성자: Lee Ho Jeong
   데스크톱판 hjcad_pcons 와 같은 구속 종류 · 같은 식(잔차) · 같은 저장 형식 (DXF 루트 사전 HJCAD_PARAM XRECORD, JSON)
   → PC 판에서 만든 구속을 휴대기기에서 열어 고치고, 다시 PC 판에서 그대로 이어서 씀
   기하 구속 : 수평 H · 수직 V · 수평/수직(두 점) H2 · V2 · 평행 PAR · 직교 PERP · 일치 COIN · 동심 CONC · 같음 EQ · 고정 FIX
               접선 TAN · 동일선상 COL · 대칭 SYM
   치수 구속 : 가로 DH · 세로 DV · 정렬 DA · 반지름 RAD · 지름 DIA · 각도 ANG - 이름(d1 · rad1 · dia1 · ang1)과 식 (d2 = d1*2)
   풀이      : 모든 구속을 잔차 식으로 → 가중 최소 노름 뉴턴 반복 (형상을 가장 조금 움직여 정확히 맞춤)
               고친 객체(손잡이 · 이동 등)는 붙잡고 구속으로 이어진 묶음만 다시 맞춤, 붙은 치수도 따라감 */
(function () {
'use strict';
const HJ = window.HJ; const { P, sub, dist, dot, cross } = HJ.V;
const D2R = Math.PI / 180;
const GEOM_NAMES = { H: '수평', V: '수직', H2: '수평 (두 점)', V2: '수직 (두 점)', PAR: '평행', PERP: '직교', COIN: '일치', CONC: '동심', EQ: '같음', FIX: '고정', TAN: '접선', COL: '동일선상', SYM: '대칭' };
const DIM_KINDS = ['DH', 'DV', 'DA', 'RAD', 'DIA', 'ANG'], DIM_NAMES = { DH: '가로', DV: '세로', DA: '정렬', RAD: '반지름', DIA: '지름', ANG: '각도' };
const GLYPH = { H: '═', V: '‖', H2: '═', V2: '‖', PAR: '∥', PERP: '⊥', COIN: '●', CONC: '◎', EQ: '=', FIX: '⚓', TAN: '⌒', COL: '⋯', SYM: '⫼' };

// ================================================================== 저장소 (doc.pcons)
function store(doc) { if (!doc.pcons) doc.pcons = { cons: [], params: {}, seq: 1, bar: true }; return doc.pcons; }
const snapshot = st => JSON.stringify({ cons: st.cons, params: st.params, seq: st.seq, bar: st.bar });
const restore = (doc, s) => { doc.pcons = JSON.parse(s); };
function newId(st) { st.seq = (st.seq || 1) + 1; return st.seq - 1; }
function dimNames(st) { return new Set(st.cons.filter(c => c.name).map(c => c.name)); }
function nextName(st, kind) { const pre = { RAD: 'rad', DIA: 'dia', ANG: 'ang' }[kind] || 'd', used = new Set([...dimNames(st), ...Object.keys(st.params || {})]); let i = 1; while (used.has(pre + i)) i++; return pre + i; }
function alive(doc, c) { return c.refs.every(r => !!doc.byId(r.h)); }
function live(doc) { const st = store(doc); return st.cons.filter(c => alive(doc, c)); }
// 묶음 기록 (실행취소에 구속 목록도 같이)
function recordStore(doc, before) {
  const tx = doc.tx; if (!tx) return;
  const prev = tx.extra, after = () => snapshot(store(doc));
  if (prev && prev._pc) { prev._pcAfter = after; return; }
  const ex = { _pc: true, _pcBefore: before, _pcAfter: after, undo: d => { if (prev && prev.undo) prev.undo(d); restore(d, ex._pcBefore); }, redo: d => { if (prev && prev.redo) prev.redo(d); restore(d, ex._pcAfterVal); } };
  tx.extra = ex;
}
function finalizeStore(doc) { const tx = doc.tx; if (tx && tx.extra && tx.extra._pc) tx.extra._pcAfterVal = tx.extra._pcAfter(); }

// ================================================================== 식 계산 (이름 · 사칙 · ^ · 함수)
const FN = { sin: Math.sin, cos: Math.cos, tan: Math.tan, asin: Math.asin, acos: Math.acos, atan: Math.atan, sqrt: Math.sqrt, log: Math.log, exp: Math.exp, floor: Math.floor, ceil: Math.ceil, radians: x => x * D2R, degrees: x => x / D2R, abs: Math.abs, min: Math.min, max: Math.max, round: Math.round };
const CONST = { pi: Math.PI, e: Math.E };
function parseExpr(src) {
  const toks = []; const re = /\s*(?:(\d+\.?\d*(?:[eE][-+]?\d+)?|\.\d+(?:[eE][-+]?\d+)?)|([A-Za-z_가-힣][A-Za-z_0-9가-힣]*)|(\*\*|[-+*/^(),%]))/y;
  let m; re.lastIndex = 0; const s = String(src);
  while (re.lastIndex < s.length) { const i0 = re.lastIndex; m = re.exec(s); if (!m) { if (/^\s*$/.test(s.slice(i0))) break; throw new Error('읽을 수 없는 글자: ' + s.slice(i0, i0 + 6)); } toks.push(m[1] != null ? { n: parseFloat(m[1]) } : m[2] != null ? { id: m[2] } : { op: m[3] === '**' ? '^' : m[3] }); }
  let k = 0; const peek = () => toks[k], take = () => toks[k++];
  const prim = () => {
    const t = take(); if (!t) throw new Error('식이 끝났습니다');
    if (t.n != null) return { t: 'n', v: t.n };
    if (t.op === '(') { const e = add(); if (!take() || toks[k - 1].op !== ')') throw new Error('괄호가 맞지 않습니다'); return e; }
    if (t.op === '-') return { t: 'neg', a: pw() };
    if (t.op === '+') return pw();
    if (t.id) { if (peek() && peek().op === '(') { take(); const args = []; if (!(peek() && peek().op === ')')) { args.push(add()); while (peek() && peek().op === ',') { take(); args.push(add()); } } if (!take() || toks[k - 1].op !== ')') throw new Error('괄호가 맞지 않습니다'); return { t: 'f', f: t.id, args }; } return { t: 'id', id: t.id }; }
    throw new Error('알 수 없는 기호 ' + (t.op || ''));
  };
  const pw = () => { const a = prim(); if (peek() && peek().op === '^') { take(); return { t: 'b', o: '^', a, b: pw2() }; } return a; };
  const pw2 = () => { if (peek() && peek().op === '-') { take(); return { t: 'neg', a: pw() }; } return pw(); };
  const mul = () => { let a = pw2(); while (peek() && ['*', '/', '%'].includes(peek().op)) { const o = take().op; a = { t: 'b', o, a, b: pw2() }; } return a; };
  const add = () => { let a = mul(); while (peek() && ['+', '-'].includes(peek().op)) { const o = take().op; a = { t: 'b', o, a, b: mul() }; } return a; };
  const tree = add(); if (k < toks.length) throw new Error('식 끝에 남은 글자가 있습니다'); return tree;
}
function names(tree, out) { out = out || new Set(); if (!tree) return out; if (tree.t === 'id') out.add(tree.id); if (tree.a) names(tree.a, out); if (tree.b) names(tree.b, out); if (tree.args) tree.args.forEach(x => names(x, out)); return out; }
function evalTree(t, get) {
  switch (t.t) {
    case 'n': return t.v;
    case 'neg': return -evalTree(t.a, get);
    case 'id': return CONST[t.id] != null && !get.has(t.id) ? CONST[t.id] : get(t.id);
    case 'f': { const f = FN[t.f]; if (!f) throw new Error('없는 함수 ' + t.f); return f(...t.args.map(x => evalTree(x, get))); }
    case 'b': { const a = evalTree(t.a, get), b = evalTree(t.b, get); return t.o === '+' ? a + b : t.o === '-' ? a - b : t.o === '*' ? a * b : t.o === '/' ? a / b : t.o === '%' ? a % b : Math.pow(a, b); }
  }
  throw new Error('식 오류');
}
function evalAll(st) {
  const exprs = Object.assign({}, st.params || {}); for (const c of st.cons) if (c.name) exprs[c.name] = String(c.expr != null ? c.expr : '0');
  const vals = {}, busy = new Set();
  const get = n => {
    if (n in vals) return vals[n];
    if (busy.has(n)) throw new Error(`식이 서로를 가리킵니다: ${n}`);
    if (!(n in exprs)) { if (CONST[n] != null) return CONST[n]; throw new Error(`없는 이름: ${n}`); }
    busy.add(n);
    let v; try { v = +evalTree(parseExpr(String(exprs[n]).replace(/\^/g, '^')), get); } catch (e) { busy.delete(n); throw new Error(`${n} = ${exprs[n]} : ${e.message}`); }
    if (!isFinite(v)) throw new Error(`${n} = ${exprs[n]} : 값이 숫자가 아닙니다`);
    busy.delete(n); vals[n] = v; return v;
  };
  get.has = n => n in exprs;
  for (const n of Object.keys(exprs)) get(n);
  return vals;
}

// ================================================================== 형상 변수
const ekind = e => e && ({ LINE: 'L', CIRCLE: 'C', ARC: 'A', LWPOLYLINE: 'P' })[e.t];
function readVars(e) {
  const k = ekind(e);
  if (k === 'L') return [e.a.x, e.a.y, e.b.x, e.b.y];
  if (k === 'C') return [e.c.x, e.c.y, e.r];
  if (k === 'A') return [e.c.x, e.c.y, e.r, e.a1 * D2R, e.a2 * D2R];
  if (k === 'P') return e.v.flatMap(q => [q.x, q.y]);
  return [];
}
function writeVars(e, v) {
  const k = ekind(e);
  if (k === 'L') { e.a = P(v[0], v[1]); e.b = P(v[2], v[3]); }
  else if (k === 'C') { e.c = P(v[0], v[1]); e.r = Math.abs(v[2]); }
  else if (k === 'A') { e.c = P(v[0], v[1]); e.r = Math.abs(v[2]); e.a1 = HJ.V.normD(v[3] / D2R); e.a2 = HJ.V.normD(v[4] / D2R); }
  else if (k === 'P') e.v = e.v.map((q, i) => Object.assign({}, q, { x: v[2 * i], y: v[2 * i + 1] }));
  HJ.touch(e);
}
function pointKeys(e) { const k = ekind(e); return k === 'L' ? ['s', 'e'] : k === 'C' ? ['c'] : k === 'A' ? ['c', 'as', 'ae'] : k === 'P' ? e.v.map((_, i) => 'v' + i) : []; }
function lineKeys(e) { const k = ekind(e); if (k === 'L') return ['line']; if (k === 'P') { const n = e.v.length, o = []; for (let i = 0; i < (e.closed ? n : n - 1); i++) if (Math.abs(e.v[i].b || 0) < 1e-12) o.push('seg' + i); return o; } return []; }
class Model {
  constructor(doc, cons) {
    this.idx = new Map(); const x = [];
    for (const c of cons) for (const r of c.refs) { if (this.idx.has(r.h)) continue; const e = doc.byId(r.h); if (!e || !ekind(e)) continue; const v = readVars(e); this.idx.set(r.h, [x.length, v.length, ekind(e)]); x.push(...v); }
    this.x0 = Float64Array.from(x);
  }
  ent(x, h) { const [i, n, k] = this.idx.get(h); return [x.subarray ? x.subarray(i, i + n) : x.slice(i, i + n), k]; }
  point(x, r) {
    const [v, k] = this.ent(x, r.h), key = r.k;
    if (k === 'L') return key === 's' ? [v[0], v[1]] : [v[2], v[3]];
    if (k === 'C') return [v[0], v[1]];
    if (k === 'A') { if (key === 'c') return [v[0], v[1]]; const a = key === 'as' ? v[3] : v[4]; return [v[0] + v[2] * Math.cos(a), v[1] + v[2] * Math.sin(a)]; }
    if (k === 'P') { const i = parseInt(key.slice(1), 10); return [v[2 * i], v[2 * i + 1]]; }
    throw new Error('점 ' + key);
  }
  line(x, r) {
    const [v, k] = this.ent(x, r.h);
    if (k === 'L') return [[v[0], v[1]], [v[2], v[3]]];
    if (k === 'P') { const i = parseInt(r.k.slice(3), 10), n = v.length / 2, j = (i + 1) % n; return [[v[2 * i], v[2 * i + 1]], [v[2 * j], v[2 * j + 1]]]; }
    throw new Error('선 ' + r.k);
  }
  circ(x, r) { const [v] = this.ent(x, r.h); return [[v[0], v[1]], v[2]]; }
  slicePt(r) {
    const [i, n, k] = this.idx.get(r.h), key = r.k;
    if (k === 'L') return key === 's' ? [i, i + 1] : [i + 2, i + 3];
    if ((k === 'C' || k === 'A') && key === 'c') return [i, i + 1];
    if (k === 'P') { const j = parseInt(key.slice(1), 10); return [i + 2 * j, i + 2 * j + 1]; }
    return Array.from({ length: n }, (_, q) => i + q);
  }
}
const _sub = (a, b) => [a[0] - b[0], a[1] - b[1]], _cross = (a, b) => a[0] * b[1] - a[1] * b[0], _dot = (a, b) => a[0] * b[0] + a[1] * b[1], _len = a => Math.hypot(a[0], a[1]);
function residuals(M, x, cons, vals) {
  const out = [];
  for (const c of cons) {
    const t = c.type, R = c.refs;
    try {
      if (t === 'H' || t === 'V') { const [p, q] = M.line(x, R[0]); out.push(t === 'H' ? q[1] - p[1] : q[0] - p[0]); }
      else if (t === 'H2' || t === 'V2') { const a = M.point(x, R[0]), b = M.point(x, R[1]); out.push(t === 'H2' ? b[1] - a[1] : b[0] - a[0]); }
      else if (t === 'PAR' || t === 'PERP') { const [p1, q1] = M.line(x, R[0]), [p2, q2] = M.line(x, R[1]), d1 = _sub(q1, p1), d2 = _sub(q2, p2), L = Math.max(_len(d1) * _len(d2), 1e-12); out.push((t === 'PAR' ? _cross(d1, d2) : _dot(d1, d2)) / L * 100); }
      else if (t === 'COIN') { const a = M.point(x, R[0]), b = M.point(x, R[1]); out.push(a[0] - b[0], a[1] - b[1]); }
      else if (t === 'CONC') { const a = M.circ(x, R[0])[0], b = M.circ(x, R[1])[0]; out.push(a[0] - b[0], a[1] - b[1]); }
      else if (t === 'EQ') { if (c.what === 'circ') out.push(M.circ(x, R[0])[1] - M.circ(x, R[1])[1]); else { const [p1, q1] = M.line(x, R[0]), [p2, q2] = M.line(x, R[1]); out.push(_len(_sub(q1, p1)) - _len(_sub(q2, p2))); } }
      else if (t === 'TAN') {
        if (c.what === 'lc') { const [p, q] = M.line(x, R[0]), [cc, r] = M.circ(x, R[1]), d = _sub(q, p), sd = _cross(d, _sub(cc, p)) / Math.max(_len(d), 1e-12); out.push(Math.abs(sd) - Math.abs(r)); }
        else { const [c1, r1] = M.circ(x, R[0]), [c2, r2] = M.circ(x, R[1]), D = _len(_sub(c2, c1)); out.push(c.outer !== false ? D - (Math.abs(r1) + Math.abs(r2)) : D - Math.abs(Math.abs(r1) - Math.abs(r2))); }
      }
      else if (t === 'COL') { const [p1, q1] = M.line(x, R[0]), [p2, q2] = M.line(x, R[1]), d1 = _sub(q1, p1), L = Math.max(_len(d1), 1e-12); out.push(_cross(d1, _sub(p2, p1)) / L, _cross(d1, _sub(q2, p1)) / L); }
      else if (t === 'SYM') { const a = M.point(x, R[0]), b = M.point(x, R[1]), [p, q] = M.line(x, R[2]), d = _sub(q, p), L = Math.max(_len(d), 1e-12), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; out.push(_cross(d, _sub(m, p)) / L, _dot(d, _sub(b, a)) / L); }
      else if (t === 'DH' || t === 'DV' || t === 'DA') { const a = M.point(x, R[0]), b = M.point(x, R[1]), v = vals[c.name]; if (t === 'DA') out.push(_len(_sub(b, a)) - v); else { const k = t === 'DH' ? 0 : 1; out.push((b[k] - a[k]) * (c.sgn != null ? c.sgn : 1) - v); } }
      else if (t === 'RAD' || t === 'DIA') { const r = Math.abs(M.circ(x, R[0])[1]); out.push((t === 'RAD' ? r : 2 * r) - vals[c.name]); }
      else if (t === 'ANG') { const [p1, q1] = M.line(x, R[0]), [p2, q2] = M.line(x, R[1]); let d1 = _sub(q1, p1), d2 = _sub(q2, p2); const s1 = c.s1 != null ? c.s1 : 1, s2 = c.s2 != null ? c.s2 : 1; d1 = [d1[0] * s1, d1[1] * s1]; d2 = [d2[0] * s2, d2[1] * s2]; const a = Math.atan2(_cross(d1, d2), _dot(d1, d2)) / D2R; out.push((Math.abs(a) - vals[c.name]) * 0.1); }
    } catch (e) { /* 없는 참조 */ }
  }
  return out;
}
function fixedMask(M, cons) {
  const fx = new Uint8Array(M.x0.length);
  for (const c of cons) { if (c.type !== 'FIX') continue; const r = c.refs[0]; if (!M.idx.has(r.h)) continue; if (r.k == null || r.k === 'ent') { const [i, n] = M.idx.get(r.h); for (let q = i; q < i + n; q++) fx[q] = 1; } else for (const q of M.slicePt(r)) fx[q] = 1; }
  return fx;
}
// 선형 방정식 (작은 조정 λ 를 더해 겹친 구속도 풀림)
function solveLin(A, b, n) {
  const M = A.map((row, i) => row.concat([b[i]]));
  for (let c = 0; c < n; c++) {
    let p = c, mx = Math.abs(M[c][c]); for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > mx) { mx = Math.abs(M[r][c]); p = r; }
    if (mx < 1e-300) continue;
    if (p !== c) { const t = M[p]; M[p] = M[c]; M[c] = t; }
    const pv = M[c][c];
    for (let r = c + 1; r < n; r++) { const f = M[r][c] / pv; if (!f) continue; for (let q = c; q <= n; q++) M[r][q] -= f * M[c][q]; }
  }
  const y = new Float64Array(n);
  for (let r = n - 1; r >= 0; r--) { let s = M[r][n]; for (let q = r + 1; q < n; q++) s -= M[r][q] * y[q]; y[r] = Math.abs(M[r][r]) < 1e-300 ? 0 : s / M[r][r]; }
  return y;
}
function solveModel(M, cons, vals, holdW, pin, maxit) {
  maxit = maxit || 60;
  const fixed = fixedMask(M, cons); if (pin) for (let i = 0; i < pin.length; i++) if (pin[i]) fixed[i] = 1;
  const free = []; for (let i = 0; i < fixed.length; i++) if (!fixed[i]) free.push(i);
  const F = x => Float64Array.from(residuals(M, x, cons, vals));
  let x = Float64Array.from(M.x0), r = F(x);
  const maxAbs = a => { let m = 0; for (const v of a) m = Math.max(m, Math.abs(v)); return m; };
  if (!r.length || !free.length) return [x, r.length ? maxAbs(r) : 0];
  const winv = free.map(k => 1 / Math.max(holdW[k], 1e-9)), m = r.length, nf = free.length;
  for (let it = 0; it < maxit; it++) {
    if (maxAbs(r) < 1e-10) break;
    const J = Array.from({ length: m }, () => new Float64Array(nf));
    for (let j = 0; j < nf; j++) { const k = free[j], h = 1e-7 * Math.max(1, Math.abs(x[k])), xp = Float64Array.from(x); xp[k] += h; const rp = F(xp); for (let i = 0; i < m; i++) J[i][j] = (rp[i] - r[i]) / h; }
    const A = Array.from({ length: m }, () => new Array(m).fill(0)); let tr = 0;
    for (let i = 0; i < m; i++) for (let q = i; q < m; q++) { let s = 0; const Ji = J[i], Jq = J[q]; for (let j = 0; j < nf; j++) s += Ji[j] * winv[j] * Jq[j]; A[i][q] = A[q][i] = s; if (i === q) tr += s; }
    const lam = 1e-12 * (tr / m) + 1e-14; for (let i = 0; i < m; i++) A[i][i] += lam;
    const y = solveLin(A, Array.from(r, v => -v), m), dx = new Float64Array(nf);
    for (let j = 0; j < nf; j++) { let s = 0; for (let i = 0; i < m; i++) s += J[i][j] * y[i]; dx[j] = winv[j] * s; }
    const n0 = r.reduce((s, v) => s + v * v, 0); let step = 1, xn, rn;
    for (;;) { xn = Float64Array.from(x); for (let j = 0; j < nf; j++) xn[free[j]] += step * dx[j]; rn = F(xn); if (rn.reduce((s, v) => s + v * v, 0) < n0 || step < 1e-4) break; step *= 0.5; }
    if (rn.reduce((s, v) => s + v * v, 0) >= n0) break;
    x = xn; r = rn;
  }
  return [x, maxAbs(r)];
}
function component(cons, seeds) {
  const hs = new Set(seeds); let ch = true;
  while (ch) { ch = false; for (const c of cons) { const s = c.refs.map(r => r.h); if (s.some(h => hs.has(h)) && !s.every(h => hs.has(h))) { s.forEach(h => hs.add(h)); ch = true; } } }
  return cons.filter(c => c.refs.some(r => hs.has(r.h)));
}
let BUSY = false;
// 풀기 → 형상에 적용 (doc 묶음 안에서 부름). 반환 { ok, msg, changed }
function solve(doc, o) {
  o = o || {};
  const st = store(doc); let cons = live(doc);
  if (o.only) cons = component(cons, [...o.only]);
  if (!cons.length) return { ok: true, msg: '', changed: 0 };
  let vals; try { vals = evalAll(st); } catch (e) { return { ok: false, msg: e.message }; }
  const M = new Model(doc, cons); if (!M.idx.size) return { ok: true, msg: '', changed: 0 };
  const N = M.x0.length, pw = new Float64Array(N).fill(1);
  for (const h of o.hold || []) if (M.idx.has(h)) { const [i, n] = M.idx.get(h); for (let q = i; q < i + n; q++) pw[q] = 100; }
  let pin = null;
  for (const r of o.holdPts || []) if (r && M.idx.has(r.h)) { pin = pin || new Uint8Array(N); for (const q of M.slicePt(r)) pin[q] = 1; }
  let x = null, err = 1;
  if (o.merge && o.hold && o.hold.length) {   // 방금 옮긴 객체는 그 자리 그대로 (먼저 묶고 풀어 봄)
    const ph = pin ? Uint8Array.from(pin) : new Uint8Array(N);
    for (const h of o.hold) if (M.idx.has(h)) { const [i, n] = M.idx.get(h); for (let q = i; q < i + n; q++) ph[q] = 1; }
    if (ph.some(v => v) && !ph.every(v => v)) [x, err] = solveModel(M, cons, vals, pw, ph);
  }
  if (err > 1e-6) [x, err] = solveModel(M, cons, vals, pw, pin);
  if (pin && err > 1e-6) { for (let i = 0; i < N; i++) if (pin[i]) pw[i] = 1e4; [x, err] = solveModel(M, cons, vals, pw, null); }
  if (err > 1e-6) return { ok: false, msg: `구속을 모두 만족할 수 없습니다 (남은 차이 ${err.toPrecision(4)}) - 서로 맞지 않거나 과하게 구속됨` };
  const changes = [];
  for (const [h, [i, n, k]] of M.idx) { let mx = 0; for (let q = i; q < i + n; q++) mx = Math.max(mx, Math.abs(x[q] - M.x0[q])); if (mx > 1e-10) changes.push([h, Array.from(x.subarray(i, i + n)), Array.from(M.x0.subarray(i, i + n)), k]); }
  if (changes.length) {
    BUSY = true;
    try {
      for (const [h, v] of changes) { const e = doc.byId(h); doc.modify(e); writeVars(e, v); }
      followDims(doc, changes);
    } finally { BUSY = false; }
  }
  return { ok: true, msg: changes.length ? `구속 ${cons.length}개 만족 (객체 ${changes.length}개 맞춤)` : '', changed: changes.length };
}
// 형상에 붙은 치수 따라가기: 정의점이 옛 꼭짓점 · 원 위에 있으면 새 자리로
function followDims(doc, changes) {
  const map = [], tol = 1e-6;
  for (const [h, nv, ov, k] of changes) {
    const e = doc.byId(h);
    for (const key of pointKeys(e)) { const m0 = new Model(doc, []); m0.idx.set(h, [0, ov.length, k]); const a = m0.point(Float64Array.from(ov), { h, k: key }), b = m0.point(Float64Array.from(nv), { h, k: key }); map.push({ a: P(a[0], a[1]), b: P(b[0], b[1]) }); }
    if (k === 'C' || k === 'A') map.push({ circ: true, c0: P(ov[0], ov[1]), r0: Math.abs(ov[2]), c1: P(nv[0], nv[1]), r1: Math.abs(nv[2]) });
  }
  const mv = p => {
    if (!p) return null;
    for (const m of map) if (!m.circ && dist(p, m.a) < tol * Math.max(1, Math.abs(p.x) + Math.abs(p.y))) return m.b;
    for (const m of map) if (m.circ && Math.abs(dist(p, m.c0) - m.r0) < 1e-6 * Math.max(1, m.r0)) { const a = Math.atan2(p.y - m.c0.y, p.x - m.c0.x); return P(m.c1.x + m.r1 * Math.cos(a), m.c1.y + m.r1 * Math.sin(a)); }
    return null;
  };
  for (const d of doc.ents) {
    if (d.t !== 'DIMENSION') continue;
    const keys = d.dt === 3 || d.dt === 4 ? ['p10', 'p15'] : d.dt === 2 || d.dt === 5 ? ['p13', 'p14', 'p15', 'p10'] : ['p13', 'p14'];
    const nw = {}; let any = false; for (const k of keys) { const q = mv(d[k]); if (q && dist(q, d[k]) > 1e-12) { nw[k] = q; any = true; } }
    if (!any) continue;
    doc.modify(d);
    if (d.dt === 0 || d.dt === 1) {   // 치수선 위치는 같은 만큼 옮김 (두 점 가운데의 이동)
      const m0 = P((d.p13.x + d.p14.x) / 2, (d.p13.y + d.p14.y) / 2), a = nw.p13 || d.p13, b = nw.p14 || d.p14, m1 = P((a.x + b.x) / 2, (a.y + b.y) / 2);
      if (d.p10) d.p10 = P(d.p10.x + m1.x - m0.x, d.p10.y + m1.y - m0.y);
    }
    Object.assign(d, nw);
    try { HJ.Dim.regen(doc, d); } catch (e) { /* 무시 */ }
  }
}

// ================================================================== 구속 넣기 · 지우기
function addConstraint(app, con, hold, holdPts) {
  const doc = app.doc, st = store(doc), before = snapshot(st);
  doc.begin('구속: ' + label(con)); recordStore(doc, before);
  con.id = newId(st); st.cons.push(con);
  const auto = [];
  if (app.settings.pcAutoCoin !== false) for (const c of autoCoincident(doc, con.refs.map(r => r.h))) { c.id = newId(st); c.auto = 1; st.cons.push(c); auto.push(c); }
  const r = solve(doc, { hold, holdPts, only: new Set([con].concat(auto).flatMap(c => c.refs.map(x => x.h))) });
  if (!r.ok) { restore(doc, before); doc.cancel(); app.toast('구속을 넣지 못했습니다: ' + r.msg, 4500); app.redraw(true); return false; }
  finalizeStore(doc); doc.changed(); doc.commit(); app.redraw(true);
  app.toast(`${label(con)} 구속${r.msg ? ' - ' + r.msg : ''}${auto.length ? ` · 맞닿은 꼭짓점 ${auto.length}곳 일치 자동` : ''}`, 3200);
  return true;
}
function label(c) { return DIM_KINDS.includes(c.type) ? `${DIM_NAMES[c.type]} 치수 구속 ${c.name} = ${c.expr}` : (GEOM_NAMES[c.type] || c.type); }
function removeWhere(app, pred, title) {
  const doc = app.doc, st = store(doc), before = snapshot(st), n0 = st.cons.length;
  const keep = st.cons.filter(c => !pred(c)); if (keep.length === n0) return 0;
  doc.begin(title || '구속 지우기'); recordStore(doc, before); st.cons = keep; finalizeStore(doc); doc.changed(); doc.commit(); app.redraw(true);
  return n0 - keep.length;
}
// 값 · 식 바꾸기 → 다시 풀기
function setExpr(app, c, expr, name) {
  const doc = app.doc, st = store(doc), before = snapshot(st);
  doc.begin('치수 구속 값'); recordStore(doc, before);
  const cc = st.cons.find(x => x.id === c.id); if (!cc) { doc.cancel(); return false; }
  if (name && name !== cc.name) {
    if (dimNames(st).has(name) || name in (st.params || {})) { restore(doc, before); doc.cancel(); app.toast('이미 쓰는 이름입니다: ' + name); return false; }
    const old = cc.name; cc.name = name; for (const x of st.cons) if (x.expr != null && x !== cc) x.expr = String(x.expr).replace(new RegExp(`\\b${old}\\b`, 'g'), name);
  }
  cc.expr = String(expr);
  const r = solve(doc, { only: new Set(cc.refs.map(x => x.h)) });
  if (!r.ok) { restore(doc, before); doc.cancel(); app.toast(r.msg, 4500); app.redraw(true); return false; }
  finalizeStore(doc); doc.changed(); doc.commit(); app.redraw(true); if (r.msg) app.toast(r.msg); return true;
}
function setParams(app, params) {
  const doc = app.doc, st = store(doc), before = snapshot(st);
  doc.begin('매개변수'); recordStore(doc, before); st.params = params;
  const r = solve(doc, {});
  if (!r.ok) { restore(doc, before); doc.cancel(); app.toast(r.msg, 4500); app.redraw(true); return false; }
  finalizeStore(doc); doc.changed(); doc.commit(); app.redraw(true); if (r.msg) app.toast(r.msg); return true;
}

// ================================================================== 자동 구속 (끝점 일치 · 수평 · 수직 · 동심 · 접선)
function ptOf(doc, r) { const e = doc.byId(r.h), v = readVars(e), m = new Model(doc, []); m.idx.set(r.h, [0, v.length, ekind(e)]); const q = m.point(Float64Array.from(v), r); return P(q[0], q[1]); }
function lineOf(doc, r) { const e = doc.byId(r.h), v = readVars(e), m = new Model(doc, []); m.idx.set(r.h, [0, v.length, ekind(e)]); const [a, b] = m.line(Float64Array.from(v), r); return [P(a[0], a[1]), P(b[0], b[1])]; }
function circOf(doc, r) { const e = doc.byId(r.h); return [P(e.c.x, e.c.y), e.r]; }
const rkey = r => JSON.stringify([r.h, r.k]);
function autoConstraints(doc, ids, tol) {
  const st = store(doc), ents = ids.map(id => doc.byId(id)).filter(e => e && ekind(e)); if (!ents.length) return [];
  const allp = [];
  for (const e of ents) for (const k of pointKeys(e)) { if (ekind(e) === 'P' && (e.closed || (k !== 'v0' && k !== 'v' + (e.v.length - 1)))) continue; if (k === 'c') continue; allp.push([{ h: e.id, k }, ptOf(doc, { h: e.id, k })]); }
  let bb = [Infinity, Infinity, -Infinity, -Infinity]; for (const [, q] of allp) bb = [Math.min(bb[0], q.x), Math.min(bb[1], q.y), Math.max(bb[2], q.x), Math.max(bb[3], q.y)];
  const size = Math.max(bb[2] - bb[0], bb[3] - bb[1], 1); tol = tol || Math.max(1e-6, size * 1e-6);
  const have = new Set(st.cons.map(c => c.type + '|' + c.refs.map(rkey).sort().join(',')));
  const add = (t, refs, kw) => { const key = t + '|' + refs.map(rkey).sort().join(','); if (have.has(key)) return null; have.add(key); return Object.assign({ type: t, refs }, kw || {}); };
  const out = [], used = new Set();
  for (let i = 0; i < allp.length; i++) for (let j = i + 1; j < allp.length; j++) { const [ri, pi] = allp[i], [rj, pj] = allp[j]; if (ri.h === rj.h || used.has(j)) continue; if (dist(pi, pj) <= tol) { const c = add('COIN', [ri, rj]); if (c) out.push(c); used.add(j); } }
  for (const e of ents) for (const k of lineKeys(e)) { const r = { h: e.id, k }, [a, b] = lineOf(doc, r); if (dist(a, b) < 1e-9) continue; const an = HJ.V.normD(Math.atan2(b.y - a.y, b.x - a.x) / D2R) % 180; if (Math.min(an, 180 - an) <= 0.5) { const c = add('H', [r]); if (c) out.push(c); } else if (Math.abs(an - 90) <= 0.5) { const c = add('V', [r]); if (c) out.push(c); } }
  const circs = ents.filter(e => ekind(e) === 'C' || ekind(e) === 'A');
  for (let i = 0; i < circs.length; i++) for (let j = i + 1; j < circs.length; j++) if (dist(circs[i].c, circs[j].c) <= tol) { const c = add('CONC', [{ h: circs[i].id, k: 'circ' }, { h: circs[j].id, k: 'circ' }]); if (c) out.push(c); }
  const lines = ents.flatMap(e => lineKeys(e).map(k => ({ h: e.id, k })));
  for (const a of circs) { if (ekind(a) !== 'A') continue; for (const ak of ['as', 'ae']) { const q = ptOf(doc, { h: a.id, k: ak }); for (const r of lines) { const [p1, p2] = lineOf(doc, r); if (Math.min(dist(q, p1), dist(q, p2)) > tol) continue; const d = sub(p2, p1), rad = sub(q, a.c); if (Math.abs(dot(d, rad)) <= 1e-3 * Math.hypot(d.x, d.y) * Math.hypot(rad.x, rad.y)) { const c = add('TAN', [r, { h: a.id, k: 'circ' }], { what: 'lc' }); if (c) out.push(c); } } } }
  return out;
}
function endPoints(e) { const k = ekind(e); const keys = k === 'L' ? ['s', 'e'] : k === 'A' ? ['as', 'ae'] : (k === 'P' && !e.closed && e.v.length >= 2) ? ['v0', 'v' + (e.v.length - 1)] : []; return keys.map(kk => [kk, ptOf({ byId: () => e }, { h: e.id, k: kk })]); }
function connectedChain(doc, ids, limit) {
  limit = limit || 60; const cands = doc.ents.filter(e => ['L', 'A', 'P'].includes(ekind(e))), pts = new Map(cands.map(e => [e.id, endPoints(e)]));
  const all = [...pts.values()].flat(); if (!all.length) return ids.slice();
  const xs = all.map(q => q[1].x), ys = all.map(q => q[1].y), size = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys), 1), tol = Math.max(1e-6, size * 1e-6), cell = tol * 10, grid = new Map();
  for (const [h, v] of pts) for (const [, q] of v) { const key = Math.round(q.x / cell) + ',' + Math.round(q.y / cell); if (!grid.has(key)) grid.set(key, new Set()); grid.get(key).add(h); }
  const out = [], seen = new Set(), todo = ids.filter(h => doc.byId(h));
  while (todo.length && out.length < limit) {
    const h = todo.shift(); if (seen.has(h)) continue; seen.add(h); out.push(h);
    for (const [, q] of pts.get(h) || []) { const gx = Math.round(q.x / cell), gy = Math.round(q.y / cell); for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (const h2 of grid.get((gx + dx) + ',' + (gy + dy)) || []) if (!seen.has(h2) && (pts.get(h2) || []).some(([, q2]) => dist(q, q2) <= tol)) todo.push(h2); }
  }
  return out;
}
function autoCoincident(doc, ids) { const ch = connectedChain(doc, ids); return ch.length < 2 ? [] : autoConstraints(doc, ch).filter(c => c.type === 'COIN'); }

// ================================================================== 고르기 도우미
function pointRef(e, p) { let best = null; for (const k of pointKeys(e)) { const q = ptOf({ byId: () => e }, { h: e.id, k }), d = dist(q, p); if (!best || d < best[0]) best = [d, k, q]; } return best ? [{ h: e.id, k: best[1] }, best[2]] : [null, null]; }
function lineRef(e, p) { const ks = lineKeys(e); if (!ks.length) return null; let best = null; for (const k of ks) { const [a, b] = lineOf({ byId: () => e }, { h: e.id, k }), n = HJ.nearestOnPiece({ k: 'L', a, b }, p), d = dist(n.p, p); if (!best || d < best[0]) best = [d, k]; } return { h: e.id, k: best[1] }; }
const circRef = e => (ekind(e) === 'C' || ekind(e) === 'A') ? { h: e.id, k: 'circ' } : null;

// ---------------------------------------------------------------- 기하 구속 도구
const GC = {
  H: { need: ['line'], prompts: ['선 고르기 (원 · 호를 고르면 두 중심을 수평으로)'] }, V: { need: ['line'], prompts: ['선 고르기 (원 · 호를 고르면 두 중심을 수직으로)'] },
  PAR: { need: ['line', 'line'], prompts: ['기준 선', '평행하게 맞출 선'] }, PERP: { need: ['line', 'line'], prompts: ['기준 선', '직각으로 맞출 선'] },
  COIN: { need: ['point', 'point'], prompts: ['첫 번째 점 (선 끝 · 원 중심 가까이)', '붙일 두 번째 점'] }, CONC: { need: ['circ', 'circ'], prompts: ['기준 원 · 호', '같은 중심으로 맞출 원 · 호'] },
  EQ: { need: ['lc', 'lc'], prompts: ['기준 선 또는 원', '같은 길이(반지름)로 맞출 객체'] }, FIX: { need: ['ent'], prompts: ['고정할 점(끝점 가까이) 또는 객체'] },
  TAN: { need: ['lc', 'circ'], prompts: ['기준 선 또는 원', '접하게 맞출 원 · 호'] }, COL: { need: ['line', 'line'], prompts: ['기준 선', '같은 직선 위로 맞출 선'] },
  SYM: { need: ['point', 'point', 'line'], prompts: ['첫 번째 점', '두 번째 점', '대칭 축(선)'] },
};
class GCTool extends HJ.Tool {
  constructor(app, kind) { super(app); this.kind = kind; this.def = GC[kind]; this.refs = []; this.ids = []; this.two = false; }
  wants() { return 'ent'; }
  need() { return this.two ? 'point' : this.def.need[this.refs.length]; }
  accepts(e) { const k = ekind(e), n = this.need(); if (!k) return false; if (n === 'line') return (k === 'L' || k === 'P') || ((this.kind === 'H' || this.kind === 'V') && !this.refs.length); if (n === 'circ') return k === 'C' || k === 'A'; return true; }
  prompt() {
    const on = this.app.settings.pcAutoCoin !== false;
    const t = this.two ? (this.refs.length ? `${GEOM_NAMES[this.kind]}으로 맞출 두 번째 원 · 점` : '기준 점 (원 · 호 중심 · 선 끝 가까이)') : this.def.prompts[this.refs.length];
    return { t: `${GEOM_NAMES[this.kind]} 구속 - ${t} (Enter: 끝)`, opts: [['J', `이어진 선 따라옴 ${on ? '켬' : '끔'}`]].concat((this.kind === 'H' || this.kind === 'V') && !this.refs.length ? [['P', '두 점']] : []) };
  }
  option(k) { if (k === 'J') { this.app.settings.pcAutoCoin = !(this.app.settings.pcAutoCoin !== false); this.app.saveSettings(); this.app.toast('이어진 선 따라옴: ' + (this.app.settings.pcAutoCoin ? '켬 - 맞닿은 꼭짓점에 일치 구속을 넣어 같이 움직임' : '끔 - 고른 객체만 움직임'), 3000); } if (k === 'P' && !this.refs.length) this.two = true; }
  highlight() { return this.ids.map(id => this.doc.byId(id)); }
  hvPointRef(e, p) { const k = ekind(e); if (k === 'C') return { h: e.id, k: 'c' }; if (k === 'A') { const [r, q] = pointRef(e, p); if (r && r.k !== 'c' && dist(q, p) < e.r * 0.3) return r; return { h: e.id, k: 'c' }; } return pointRef(e, p)[0]; }
  pick(e, p) {
    if (!e) { this.app.toast('객체를 골라 주세요'); return; }
    const k = ekind(e); if (!k) { this.app.toast('선 · 원 · 호 · 폴리선을 골라 주세요'); return; }
    if ((this.kind === 'H' || this.kind === 'V')) {
      if (!this.two && !this.refs.length && (k === 'C' || k === 'A')) this.two = true;
      if (this.two) {
        const r = this.hvPointRef(e, p); if (!r) return;
        if (!this.refs.length) { this.refs = [r]; this.ids = [e.id]; return; }
        if (e.id === this.ids[0] && r.k === this.refs[0].k) return;
        const con = { type: this.kind + '2', refs: [this.refs[0], r] }, why = wouldMerge(this.doc, con);
        if (why) this.app.toast(why, 4000); else addConstraint(this.app, con, this.ids.slice(0, 1), [this.refs[0]]);
        this.refs = []; this.ids = []; this.two = false; return;
      }
    }
    const n = this.need(); let r = null;
    if (n === 'line') { r = lineRef(e, p); if (!r) { this.app.toast('직선(선 · 폴리선의 곧은 부분)을 골라 주세요'); return; } }
    else if (n === 'circ') { r = circRef(e); if (!r) { this.app.toast('원 또는 호를 골라 주세요'); return; } }
    else if (n === 'point') r = pointRef(e, p)[0];
    else if (n === 'lc') r = lineRef(e, p) || circRef(e);
    else if (n === 'ent') { r = { h: e.id, k: 'ent' }; const [pr, q] = pointRef(e, p); if (pr && k !== 'C') { const bb = HJ.entBBox(this.doc, e), sz = Math.max(bb[2] - bb[0], bb[3] - bb[1], 1e-9); if (dist(q, p) <= 0.15 * sz) r = pr; } }
    if (!r) return;
    this.refs.push(r); this.ids.push(e.id); if (this.refs.length === 1) this.pickP = p;
    if (this.refs.length < this.def.need.length) return;
    const con = this.make(this.refs);
    if (con) addConstraint(this.app, con, this.ids.slice(0, 1), this.pivot());
    this.refs = []; this.ids = [];
  }
  make(refs) {
    if (this.kind === 'EQ') { const [a, b] = refs; if ((a.k === 'circ') !== (b.k === 'circ')) { this.app.toast('선은 선끼리, 원은 원끼리 고르세요'); return null; } return { type: 'EQ', refs, what: a.k === 'circ' ? 'circ' : 'line' }; }
    if (this.kind === 'TAN') { const [a, b] = refs; if (a.k === 'circ') { const [c1, r1] = circOf(this.doc, a), [c2, r2] = circOf(this.doc, b), D = dist(c1, c2); return { type: 'TAN', refs, what: 'cc', outer: Math.abs(D - (r1 + r2)) <= Math.abs(D - Math.abs(r1 - r2)) }; } return { type: 'TAN', refs, what: 'lc' }; }
    return { type: this.kind, refs };
  }
  pivot() {   // 첫 선의 고른 자리에서 가까운 끝점은 제자리
    const r = this.refs[0], p = this.pickP; if (!r || !p || this.def.need[0] !== 'line' || !['H', 'V', 'PAR', 'PERP', 'COL'].includes(this.kind)) return [];
    const e = this.doc.byId(r.h); let keys; if (r.k === 'line') keys = ['s', 'e']; else if (r.k.startsWith('seg')) { const i = parseInt(r.k.slice(3), 10); keys = ['v' + i, 'v' + ((i + 1) % e.v.length)]; } else return [];
    const best = keys.reduce((a, b) => dist(ptOf(this.doc, { h: r.h, k: a }), p) <= dist(ptOf(this.doc, { h: r.h, k: b }), p) ? a : b);
    return [{ h: r.h, k: best }];
  }
}
function wouldMerge(doc, con) {   // 수평 + 수직이 겹쳐 두 중심이 한 점이 되는 구속은 넣지 않음
  const other = con.type === 'H2' ? 'V2' : 'H2', key = r => r.h + ':' + r.k, a = key(con.refs[0]), b = key(con.refs[1]);
  for (const c of live(doc)) if (c.type === other) { const s = c.refs.map(key); if (s.includes(a) && s.includes(b)) return '이미 반대쪽(수평/수직) 구속이 있어 두 점이 한 점으로 모입니다 - 넣지 않았습니다'; }
  return '';
}
// ---------------------------------------------------------------- 치수 구속 도구
class DCTool extends HJ.Tool {
  constructor(app, kind) { super(app); this.kind = kind; this.refs = []; this.ids = []; this.picks = []; this.loc = false; }
  wants() { return this.loc ? 'point' : 'ent'; }
  accepts(e) { const k = ekind(e); if (!k) return false; if (this.kind === 'RAD' || this.kind === 'DIA') return k === 'C' || k === 'A'; if (this.kind === 'ANG') return k === 'L' || k === 'P'; return true; }
  prompt() {
    const nm = { DL: '선형', DA: '정렬', DH: '가로', DV: '세로', RAD: '반지름', DIA: '지름', ANG: '각도' }[this.kind];
    if (this.loc) return { t: `${nm} 치수 구속 - 치수 위치`, inp: 'pt' };
    if (this.kind === 'RAD' || this.kind === 'DIA') return { t: `${nm} 치수 구속 - 원 또는 호 고르기` };
    if (this.kind === 'ANG') return { t: `각도 치수 구속 - ${this.refs.length ? '두 번째' : '첫 번째'} 선 고르기 (각을 잴 쪽 가까이)` };
    return { t: `${nm} 치수 구속 - ${this.refs.length ? '두 번째 점' : '첫 번째 점 (선 끝 · 원 중심 가까이) 또는 선 하나 (선 가운데)'}` };
  }
  highlight() { return this.ids.map(id => this.doc.byId(id)); }
  pick(e, p) {
    if (!e || !ekind(e)) { this.app.toast('선 · 원 · 호 · 폴리선을 골라 주세요'); return; }
    const k = this.kind;
    if (k === 'RAD' || k === 'DIA') { const r = circRef(e); if (!r) { this.app.toast('원 또는 호를 골라 주세요'); return; } this.refs = [r]; this.ids = [e.id]; this.loc = true; return; }
    if (k === 'ANG') { const r = lineRef(e, p); if (!r) { this.app.toast('직선을 골라 주세요'); return; } this.refs.push(r); this.ids.push(e.id); this.picks.push(p); if (this.refs.length === 2) this.loc = true; return; }
    if (!this.refs.length) {
      const lr = lineRef(e, p), [r, q] = pointRef(e, p);
      if (lr && q) { const [a, b] = lineOf(this.doc, lr), L = dist(a, b); if (L > 1e-9 && Math.min(dist(p, a), dist(p, b)) > 0.25 * L) { if (ekind(e) === 'L') this.refs = [{ h: e.id, k: 's' }, { h: e.id, k: 'e' }]; else { const i = parseInt(lr.k.slice(3), 10); this.refs = [{ h: e.id, k: 'v' + i }, { h: e.id, k: 'v' + ((i + 1) % e.v.length) }]; } this.ids = [e.id]; this.loc = true; return; } }
      this.refs.push(r); this.ids.push(e.id); return;
    }
    this.refs.push(pointRef(e, p)[0]); this.ids.push(e.id); this.loc = true;
  }
  measure(loc) {
    const d = this.doc, k = this.kind;
    if (k === 'RAD' || k === 'DIA') { const [, r] = circOf(d, this.refs[0]); return [k, k === 'RAD' ? r : 2 * r, {}]; }
    if (k === 'ANG') {
      const [p1, q1] = lineOf(d, this.refs[0]), [p2, q2] = lineOf(d, this.refs[1]); let d1 = sub(q1, p1), d2 = sub(q2, p2);
      const s1 = dot(d1, sub(this.picks[0], p1)) >= 0 ? 1 : -1, s2 = dot(d2, sub(this.picks[1], p2)) >= 0 ? 1 : -1; d1 = P(d1.x * s1, d1.y * s1); d2 = P(d2.x * s2, d2.y * s2);
      return [k, Math.abs(Math.atan2(cross(d1, d2), dot(d1, d2)) / D2R), { s1, s2 }];
    }
    const a = ptOf(d, this.refs[0]), b = ptOf(d, this.refs[1]); let kk = k;
    if (k === 'DL') { const m = P((a.x + b.x) / 2, (a.y + b.y) / 2); kk = Math.abs(loc.x - m.x) > Math.abs(loc.y - m.y) ? 'DV' : 'DH'; }
    if (kk === 'DA') return [kk, dist(a, b), {}];
    const dd = kk === 'DH' ? b.x - a.x : b.y - a.y; return [kk, Math.abs(dd), { sgn: dd >= 0 ? 1 : -1 }];
  }
  preview() {
    if (!this.loc || !this.cur) return [];
    const L = (a, b) => ({ t: 'LINE', a, b, color: 256, lt: 'BYLAYER', lw: -1 });
    try {
      if (this.kind === 'RAD' || this.kind === 'DIA') return [L(circOf(this.doc, this.refs[0])[0], this.cur)];
      if (this.kind === 'ANG') return [];
      const a = ptOf(this.doc, this.refs[0]), b = ptOf(this.doc, this.refs[1]); return [L(a, this.cur), L(this.cur, b)];
    } catch (e) { return []; }
  }
  point(p) {
    if (!this.loc) return;
    const [kk, cur, extra] = this.measure(p), st = store(this.doc), nm = nextName(st, kk);
    askValue(this.app, `${DIM_NAMES[kk]} 치수 구속`, nm, HJ.fmt(cur, 4), (name, expr) => {
      if (dimNames(st).has(name) || name in (st.params || {})) { this.app.toast('이미 쓰는 이름입니다: ' + name); return; }
      const con = Object.assign({ type: kk, refs: this.refs, name, expr, loc: [p.x, p.y] }, extra);
      addConstraint(this.app, con, kk === 'RAD' || kk === 'DIA' ? [] : this.ids.slice(0, 1), []);
    });
    this.done();
  }
}
function askValue(app, title, name, val, cb) {
  app.sheet(title, `<div class="row2"><div class="fld"><label for="pcN">이름</label><input id="pcN" value="${HJ.esc(name)}" autocomplete="off" autocapitalize="off"></div><div class="fld"><label for="pcE">값 또는 식</label><input id="pcE" value="${HJ.esc(val)}" autocomplete="off" autocapitalize="off"></div></div><p class="note">식 예: d1*2 · (d1+d2)/2 · sqrt(d3^2+d4^2) · 다른 치수 구속 이름 · 매개변수 이름을 쓸 수 있습니다</p>`,
    [['취소', ''], ['확인', 'pri', () => { const n = document.getElementById('pcN').value.trim(), e = document.getElementById('pcE').value.trim(); if (!/^[A-Za-z_가-힣][A-Za-z_0-9가-힣]*$/.test(n)) { app.toast('이름은 글자로 시작 (예: d1, 폭)'); return false; } try { parseExpr(e); } catch (er) { app.toast('식 오류: ' + er.message); return false; } cb(n, e); }]]);
  setTimeout(() => { const i = document.getElementById('pcE'); if (i) { i.focus(); i.select(); } }, 60);
}
// ---------------------------------------------------------------- 자동 구속 · 구속 지우기 (먼저 고르기)
class SelTool extends HJ.Tool {
  constructor(app, fn, what) { super(app); this.fn = fn; this.what = what; }
  wants() { return 'sel'; }
  prompt() { return { t: this.what + ' - 객체 고르기 → [완료]' }; }
  selected(ents) { this.done(); this.app.clearSel(); this.fn(ents); }
}
function autoConstrain(app, ents) {
  const doc = app.doc, cs = autoConstraints(doc, ents.map(e => e.id)); if (!cs.length) { app.toast('새로 넣을 구속이 없습니다'); return; }
  const st = store(doc), before = snapshot(st); doc.begin('자동 구속'); recordStore(doc, before);
  for (const c of cs) { c.id = newId(st); st.cons.push(c); }
  const r = solve(doc, { only: new Set(ents.map(e => e.id)) });
  if (!r.ok) { restore(doc, before); doc.cancel(); app.toast(r.msg, 4500); return; }
  finalizeStore(doc); doc.changed(); doc.commit(); app.redraw(true);
  const cnt = {}; for (const c of cs) cnt[GEOM_NAMES[c.type]] = (cnt[GEOM_NAMES[c.type]] || 0) + 1;
  app.toast('자동 구속 ' + cs.length + '개: ' + Object.entries(cnt).map(([k, v]) => `${k} ${v}`).join(' · '), 4000);
}
function delConstraint(app, ents) { const ids = new Set(ents.map(e => e.id)), n = removeWhere(app, c => c.refs.some(r => ids.has(r.h)), '구속 지우기'); app.toast(n ? `구속 ${n}개를 지웠습니다` : '고른 객체에 구속이 없습니다'); }

// ================================================================== 매개변수 관리자
function parametersSheet(app) {
  const doc = app.doc; if (!doc) return; const st = store(doc);
  let vals = {}, err = ''; try { vals = evalAll(st); } catch (e) { err = e.message; }
  const dims = st.cons.filter(c => c.name && alive(doc, c)), geo = st.cons.filter(c => !c.name && alive(doc, c));
  const params = Object.entries(st.params || {});
  const row = (n, ex, v, del, kind) => `<div class="pcrow" data-n="${HJ.esc(n)}" data-kind="${kind}"><input class="pcn" value="${HJ.esc(n)}" ${kind === 'dim' ? '' : ''} aria-label="이름"><input class="pce" value="${HJ.esc(ex)}" aria-label="식"><span class="pcv">${v == null ? '' : HJ.fmt(v, 4)}</span><button class="btn" data-del="${del}" aria-label="지우기">✕</button></div>`;
  const cnt = {}; for (const c of geo) cnt[GEOM_NAMES[c.type]] = (cnt[GEOM_NAMES[c.type]] || 0) + 1;
  app.sheet('매개변수 관리자', `${err ? `<p class="note" style="color:var(--red)">⚠ ${HJ.esc(err)}</p>` : ''}
    <div class="sec">치수 구속 (${dims.length})</div>${dims.map(c => row(c.name, c.expr, vals[c.name], 'c' + c.id, 'dim')).join('') || '<p class="note">없음 - [구속] 도구 막대의 치수 구속으로 넣습니다</p>'}
    <div class="sec">사용자 매개변수 (${params.length})</div><div id="pcUser">${params.map(([n, e]) => row(n, e, vals[n], 'p' + n, 'user')).join('')}</div><button class="btn" id="pcAdd">＋ 매개변수 추가</button>
    <div class="sec">기하 구속 (${geo.length})</div><p class="note">${Object.entries(cnt).map(([k, v]) => `${k} ${v}`).join(' · ') || '없음'}</p>
    <label class="chk"><input type="checkbox" id="pcBar"${st.bar !== false ? ' checked' : ''}> 구속 표시 (기호 · 치수 구속 글자)</label>
    <p class="note">식에 다른 이름을 쓸 수 있습니다 (예: d2 = d1*2, rad1 = d1/4). 숫자를 바꾸고 [적용] 하면 형상이 따라 바뀝니다.</p>`,
    [['모든 구속 지우기', 'warn', () => { app.confirm('모든 구속 지우기', '이 도면의 구속을 모두 지웁니다 (형상은 그대로).', '지우기', () => { const n = removeWhere(app, () => true, '모든 구속 지우기'); app.toast(`구속 ${n}개를 지웠습니다`); }); return false; }], ['닫기', ''], ['적용', 'pri', () => apply()]]);
  const body = document.getElementById('shBody');
  document.getElementById('pcAdd').onclick = () => { const used = new Set([...dimNames(st), ...Object.keys(st.params || {}), ...[...body.querySelectorAll('.pcn')].map(i => i.value)]); let i = 1; while (used.has('p' + i)) i++; document.getElementById('pcUser').insertAdjacentHTML('beforeend', row('p' + i, '10', null, 'new', 'user')); };
  body.onclick = e => { const b = e.target.closest('[data-del]'); if (!b) return; b.closest('.pcrow').remove(); };
  document.getElementById('pcBar').onchange = e => { st.bar = e.target.checked; app.needOver = true; };
  const apply = () => {
    const rows = [...body.querySelectorAll('.pcrow')], newParams = {}, dimSet = new Map();
    for (const r of rows) { const n = r.querySelector('.pcn').value.trim(), ex = r.querySelector('.pce').value.trim(); if (!/^[A-Za-z_가-힣][A-Za-z_0-9가-힣]*$/.test(n)) { app.toast('이름 오류: ' + n); return false; } try { parseExpr(ex); } catch (er) { app.toast(`${n}: ${er.message}`); return false; } if (r.dataset.kind === 'user') newParams[n] = ex; else dimSet.set(r.dataset.n, [n, ex]); }
    const keepDims = new Set(dimSet.keys()), before = snapshot(st);
    doc.begin('매개변수'); recordStore(doc, before);
    st.cons = st.cons.filter(c => !c.name || keepDims.has(c.name) || !alive(doc, c));
    for (const c of st.cons) if (c.name && dimSet.has(c.name)) { const [n, ex] = dimSet.get(c.name); c.name = n; c.expr = ex; }
    st.params = newParams;
    const r = solve(doc, {});
    if (!r.ok) { restore(doc, before); doc.cancel(); app.toast(r.msg, 4500); app.redraw(true); return false; }
    finalizeStore(doc); doc.changed(); doc.commit(); app.redraw(true); app.toast(r.msg || '적용했습니다');
  };
}

// ================================================================== 화면 표시 (기호 · 치수 구속)
function anchorOf(doc, c) {
  try {
    const r = c.refs[0];
    if (r.k === 'circ') { const [cc, rr] = circOf(doc, r); return [P(cc.x + rr * 0.72, cc.y + rr * 0.72), null]; }
    if (r.k === 'line' || (r.k && r.k.startsWith('seg'))) { const [a, b] = lineOf(doc, r); return [P((a.x + b.x) / 2, (a.y + b.y) / 2), sub(b, a)]; }
    if (r.k === 'ent') { const e = doc.byId(r.h), bb = HJ.entBBox(doc, e); return [P((bb[0] + bb[2]) / 2, (bb[1] + bb[3]) / 2), null]; }
    return [ptOf(doc, r), null];
  } catch (e) { return [null, null]; }
}
function drawOverlay(app, ctx, R) {
  const doc = app.doc; if (!doc || !doc.pcons || doc.pcons.bar === false) return;
  const cons = live(doc); if (!cons.length) return;
  let vals = {}; try { vals = evalAll(doc.pcons); } catch (e) { /* 표시만 */ }
  const col = '#c77dff', dark = app.settings.dark; ctx.save(); ctx.font = '12px ' + HJ.FONT; ctx.textBaseline = 'middle';
  app._pcLabels = [];
  const stack = new Map();
  for (const c of cons) {
    if (DIM_KINDS.includes(c.type)) { drawDimCon(app, ctx, R, doc, c, vals, col); continue; }
    if (c.type === 'COIN' && c.auto) continue;
    const [p, dir] = anchorOf(doc, c); if (!p) continue;
    let x = R.sx(p.x), y = R.sy(p.y);
    if (dir) { const L = Math.hypot(dir.x, dir.y) || 1; x += -dir.y / L * 14; y -= dir.x / L * 14; }
    const key = Math.round(x / 18) + ',' + Math.round(y / 18), n = stack.get(key) || 0; stack.set(key, n + 1); x += n * 18;
    if (c.type === 'COIN') { ctx.fillStyle = col; ctx.fillRect(R.sx(p.x) - 3, R.sy(p.y) - 3, 6, 6); continue; }
    ctx.fillStyle = dark ? '#2a1f3a' : '#f3e8ff'; ctx.strokeStyle = col; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x - 8, y - 8, 16, 16, 4) : ctx.rect(x - 8, y - 8, 16, 16); ctx.fill(); ctx.stroke();
    ctx.fillStyle = col; ctx.textAlign = 'center'; ctx.fillText(GLYPH[c.type] || '?', x, y + 0.5);
    app._pcLabels.push({ x, y, r: 11, c });
  }
  ctx.restore();
}
function drawDimCon(app, ctx, R, doc, c, vals, col) {
  const v = vals[c.name], txt = `${c.name}=${String(c.expr) === HJ.fmt(v, 6) || /^[-+\d.eE]+$/.test(String(c.expr)) ? HJ.fmt(v, 4) : `${c.expr} (${HJ.fmt(v, 4)})`}${c.type === 'ANG' ? '°' : ''}`;
  const S = q => [R.sx(q.x), R.sy(q.y)];
  ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 1; ctx.setLineDash([]);
  let tx, ty, ang = 0;
  try {
    if (c.type === 'RAD' || c.type === 'DIA') {
      const [cc, r] = circOf(doc, c.refs[0]), loc = c.loc ? P(c.loc[0], c.loc[1]) : P(cc.x + r, cc.y), u = sub(loc, cc), L = Math.hypot(u.x, u.y) || 1, e1 = P(cc.x + u.x / L * r, cc.y + u.y / L * r), e0 = c.type === 'DIA' ? P(cc.x - u.x / L * r, cc.y - u.y / L * r) : cc;
      const [ax, ay] = S(e0), [bx, by] = S(e1), [lx, ly] = S(loc); ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.lineTo(lx, ly); ctx.stroke(); arrow(ctx, bx, by, ax, ay); tx = lx; ty = ly - 10;
    } else if (c.type === 'ANG') {
      const [p1, q1] = lineOf(doc, c.refs[0]), loc = c.loc ? P(c.loc[0], c.loc[1]) : p1; const [lx, ly] = S(loc), [ax, ay] = S(P((p1.x + q1.x) / 2, (p1.y + q1.y) / 2));
      ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(lx, ly); ctx.stroke(); ctx.setLineDash([]); tx = lx; ty = ly - 10;
    } else {
      const a = ptOf(doc, c.refs[0]), b = ptOf(doc, c.refs[1]), loc = c.loc ? P(c.loc[0], c.loc[1]) : P((a.x + b.x) / 2, (a.y + b.y) / 2 + 5);
      let pa, pb;
      if (c.type === 'DH') { pa = P(a.x, loc.y); pb = P(b.x, loc.y); } else if (c.type === 'DV') { pa = P(loc.x, a.y); pb = P(loc.x, b.y); ang = -Math.PI / 2; }
      else { const d = sub(b, a), L = Math.hypot(d.x, d.y) || 1, n = P(-d.y / L, d.x / L), off = dot(sub(loc, a), n); pa = P(a.x + n.x * off, a.y + n.y * off); pb = P(b.x + n.x * off, b.y + n.y * off); ang = -Math.atan2(d.y, d.x); if (ang < -Math.PI / 2 || ang > Math.PI / 2) ang += Math.PI; }
      const [x1, y1] = S(a), [x2, y2] = S(b), [X1, Y1] = S(pa), [X2, Y2] = S(pb);
      ctx.globalAlpha = 0.7; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(X1, Y1); ctx.moveTo(x2, y2); ctx.lineTo(X2, Y2); ctx.stroke(); ctx.globalAlpha = 1;
      ctx.beginPath(); ctx.moveTo(X1, Y1); ctx.lineTo(X2, Y2); ctx.stroke(); arrow(ctx, X1, Y1, X2, Y2); arrow(ctx, X2, Y2, X1, Y1);
      tx = (X1 + X2) / 2; ty = (Y1 + Y2) / 2;
    }
  } catch (e) { return; }
  ctx.save(); ctx.translate(tx, ty); ctx.rotate(ang); ctx.font = '600 12px ' + HJ.FONT; ctx.textAlign = 'center';
  const w = ctx.measureText(txt).width + 10; ctx.fillStyle = app.settings.dark ? '#000000d0' : '#ffffffe0'; ctx.fillRect(-w / 2, -16, w, 14); ctx.fillStyle = col; ctx.fillText(txt, 0, -9); ctx.restore();
  app._pcLabels.push({ x: tx, y: ty - 9, r: Math.max(14, w / 2), c });
}
function arrow(ctx, x, y, fx, fy) { const a = Math.atan2(y - fy, x - fx), s = 7; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - s * Math.cos(a - 0.35), y - s * Math.sin(a - 0.35)); ctx.lineTo(x - s * Math.cos(a + 0.35), y - s * Math.sin(a + 0.35)); ctx.closePath(); ctx.fill(); }
// 표시를 누르면: 치수 구속 → 값 고치기, 기하 구속 → 지우기 묻기
function tapLabel(app, s) {
  const L = app._pcLabels; if (!L || !L.length || !app.doc || !app.doc.pcons || app.doc.pcons.bar === false) return false;
  let best = null; for (const l of L) { const d = Math.hypot(s.x - l.x, s.y - l.y); if (d <= l.r && (!best || d < best[0])) best = [d, l]; }
  if (!best) return false;
  const c = best[1].c;
  if (c.name) askValue(app, `${DIM_NAMES[c.type]} 치수 구속 고치기`, c.name, c.expr, (n, e) => setExpr(app, c, e, n));
  else app.confirm(`${GEOM_NAMES[c.type]} 구속`, `이 구속을 지울까요? (형상은 그대로 둡니다)`, '지우기', () => removeWhere(app, x => x.id === c.id, '구속 지우기'));
  return true;
}

// ================================================================== 편집 뒤 다시 맞추기 (묶음을 닫기 직전 - 같은 실행취소 한 번)
HJ.preCommit = function (doc, tx) {
  if (BUSY || !doc.pcons || !doc.pcons.cons.length || !tx.mod.size || tx._pcDone) return;
  if (tx.extra && tx.extra._pc) return;   // 구속을 넣고 지우는 묶음 (이미 풂)
  const refs = new Set(); for (const c of doc.pcons.cons) for (const r of c.refs) refs.add(r.h);
  const hs = [...tx.mod.keys()].filter(h => refs.has(h)); if (!hs.length) return;
  tx._pcDone = true; tx.depth++;
  try { const r = solve(doc, { hold: hs, merge: true, only: new Set(hs) }); if (!r.ok && HJ._app) HJ._app.toast('※ ' + r.msg, 4000); else if (r.msg && HJ._app) HJ._app.toast(r.msg, 1800); }
  finally { tx.depth--; }
};

// ================================================================== 명령
function start(app, cmd) {
  if (!app.doc) return;
  const set = t => { t._cmd = cmd; app.escape(true); app.setToolObj(t); };
  const map = { GCHORIZONTAL: 'H', GCVERTICAL: 'V', GCPARALLEL: 'PAR', GCPERPENDICULAR: 'PERP', GCCOINCIDENT: 'COIN', GCCONCENTRIC: 'CONC', GCEQUAL: 'EQ', GCFIX: 'FIX', GCTANGENT: 'TAN', GCCOLLINEAR: 'COL', GCSYMMETRIC: 'SYM' };
  const dmap = { DCLINEAR: 'DL', DCALIGNED: 'DA', DCHORIZONTAL: 'DH', DCVERTICAL: 'DV', DCRADIUS: 'RAD', DCDIAMETER: 'DIA', DCANGULAR: 'ANG' };
  if (map[cmd]) { const t = new GCTool(app, map[cmd]); t._name = GEOM_NAMES[map[cmd]] + ' 구속'; set(t); return; }
  if (dmap[cmd]) { const t = new DCTool(app, dmap[cmd]); t._name = '치수 구속'; set(t); return; }
  if (cmd === 'AUTOCONSTRAIN') { const t = new SelTool(app, ents => autoConstrain(app, ents), '자동 구속'); t._name = '자동 구속'; set(t); if (app.sel.size) app.submit(); return; }
  if (cmd === 'DELCONSTRAINT') { const t = new SelTool(app, ents => delConstraint(app, ents), '구속 지우기'); t._name = '구속 지우기'; set(t); if (app.sel.size) app.submit(); return; }
  if (cmd === 'PARAMETERS') { parametersSheet(app); return; }
  if (cmd === 'CONSTRAINTBAR') { const st = store(app.doc); st.bar = st.bar === false; app.needOver = true; app.toast('구속 표시 ' + (st.bar ? '켬' : '끔')); }
}
HJ.PCons = { start, solve, store, evalAll, parseExpr, residuals, Model, autoConstraints, addConstraint, drawOverlay, tapLabel, setExpr, GEOM_NAMES, DIM_NAMES, live };
})();
