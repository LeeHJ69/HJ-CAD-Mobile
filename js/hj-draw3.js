/* HJ-CAD Mobile - 3차판 그리기 명령 (데스크톱판 HJ-CAD 와 같은 명령 · 작성 방법)
   Ver 3.00 (2026-12-31 15:25 최초 작성) 작성자: Lee Ho Jeong
   원 6가지 (중심·반지름 / 중심·지름 / 2점 / 3점 / 접선·접선·반지름 / 접선 3개) · 호 11가지 · 타원 3가지 · 스플라인 3가지 ·
   구성선 · 광선 · 공통 접선 · 도넛 · 구름형 수정기호 · 등분할 · 길이분할 · 점 스타일 · 그라데이션 · 해치 편집 ·
   중심선 (두 선 사이 / 원 · 호는 십자) · 호를 따라 문자 · 블록 만들기 · 블록 넣기 · 같은 모양 → 블록 */
(function () {
'use strict';
const HJ = window.HJ; const { P, add, sub, mul, dot, cross, len, dist, unit, perp, lerp, ang, polar, normA, normD } = HJ.V;
const D2R = HJ.D2R, R2D = HJ.R2D, TAU = Math.PI * 2, M = HJ.M;
const G = HJ.G3, ent = G.ent, NUM = HJ.UI.num, esc = HJ.esc;
const Tool = HJ.Tool;
const circle3 = HJ.circle3;

// ================================================================== 원 (CIRCLE) - 6가지
class CircleTool extends Tool {
  constructor(app, mode) { super(app); this.mode = mode || 'cr'; this.tans = []; }
  static get lastR() { return HJ._lastR || 10; }
  wants() { return this.mode === 'ttr' || this.mode === 'ttt' ? (this.mode === 'ttr' && this.tans.length === 2 ? 'point' : 'ent') : 'point'; }
  accepts(e) { return e.t === 'LINE' || e.t === 'CIRCLE' || e.t === 'ARC' || e.t === 'LWPOLYLINE'; }
  prompt() {
    const m = this.mode, n = this.pts.length, k = this.tans.length;
    const opts = n || k ? [] : [['cr', '중심·반지름'], ['cd', '중심·지름'], ['2p', '2점'], ['3p', '3점'], ['ttr', '접선·접선·반지름'], ['ttt', '접선 3개']];
    let t;
    if (m === 'ttr') t = k < 2 ? `${k ? '두' : '첫'} 번째 접할 객체 (접점 근처를 누름)` : `반지름 <${HJ.fmt(CircleTool.lastR)}> (숫자, Enter = 그대로)`;
    else if (m === 'ttt') t = `${['첫', '두', '세'][k]} 번째 접할 객체 (접점 근처를 누름)`;
    else if (m === '3p') t = ['원 위의 첫 점', '두 번째 점', '세 번째 점'][n];
    else if (m === '2p') t = ['지름의 한 끝', '지름의 다른 끝'][n];
    else t = n ? (m === 'cd' ? `지름 <${HJ.fmt(CircleTool.lastR * 2)}> (숫자 또는 점)` : `반지름 <${HJ.fmt(CircleTool.lastR)}> (숫자 또는 점)`) : '중심점';
    return { t, opts, sel: m, inp: (n && (m === 'cr' || m === 'cd')) || (m === 'ttr' && k === 2) ? 'num' : 'pt' };
  }
  option(k) { this.mode = k; this.pts = []; this.tans = []; }
  input(s) {
    const v = NUM(s); if (!(v > 0)) return false;
    if (this.mode === 'ttr' && this.tans.length === 2) { this.ttr(v); return true; }
    if (this.pts.length !== 1 || (this.mode !== 'cr' && this.mode !== 'cd')) return false;
    this.make(this.pts[0], this.mode === 'cd' ? v / 2 : v); return true;
  }
  end() { if (this.mode === 'ttr' && this.tans.length === 2) this.ttr(CircleTool.lastR); else if (this.pts.length === 1 && (this.mode === 'cr' || this.mode === 'cd')) this.make(this.pts[0], CircleTool.lastR); else this.done(); }
  make(c, r) { if (r > 1e-9) { HJ._lastR = r; this.tx('원', () => this.add(ent('CIRCLE', { c: P(c.x, c.y), r }))); } this.done(); }
  calc(p) {
    const m = this.mode, q = this.pts;
    if ((m === 'cr' || m === 'cd') && q.length === 1) return { c: q[0], r: dist(q[0], p) / (m === 'cd' ? 2 : 1) };
    if (m === '2p' && q.length === 1) return { c: lerp(q[0], p, 0.5), r: dist(q[0], p) / 2 };
    if (m === '3p' && q.length === 2) return circle3(q[0], q[1], p);
    return null;
  }
  point(p) {
    if (this.mode === 'ttr' && this.tans.length === 2) { this.ttr(CircleTool.lastR); return; }
    const c = this.calc(p); if (c) { this.make(c.c, c.r); return; }
    this.pts.push(P(p.x, p.y));
  }
  pick(e, p) {
    const pr = prim(this.doc, e, p); if (!pr) { this.app.toast('선 · 원 · 호를 골라 주세요'); return; }
    this.tans.push({ pr, p });
    if (this.mode === 'ttt' && this.tans.length === 3) {
      const r = circleTTT(this.tans); if (!r) { this.app.toast('세 객체에 모두 접하는 원이 없습니다'); this.tans.pop(); return; }
      this.make(r.c, r.r);
    }
  }
  ttr(R) {
    const c = ttrCenter(this.tans[0], this.tans[1], R);
    if (!c) { this.app.toast('그 반지름으로 두 객체에 접하는 원이 없습니다'); return; }
    this.make(c, R);
  }
  preview() {
    if (this.mode === 'ttr' && this.tans.length === 2) { const c = ttrCenter(this.tans[0], this.tans[1], CircleTool.lastR); return c ? [ent('CIRCLE', { c, r: CircleTool.lastR })] : []; }
    const c = this.cur && this.calc(this.cur); return c ? [ent('CIRCLE', { c: c.c, r: c.r })].concat(this.pts.length && this.mode !== '3p' ? [ent('LINE', { a: this.pts[0], b: this.cur })] : []) : (this.pts.length && this.cur ? [ent('LINE', { a: this.base, b: this.cur })] : []);
  }
  highlight() { return this.tans.map(t => t.pr.e); }
}
// 객체 → 접선 계산용 기본 모양 {k:'L', a, b} | {k:'C', c, r}  (폴리선은 누른 곳의 조각)
function prim(doc, e, p) {
  if (!e) return null;
  if (e.t === 'LINE') return { k: 'L', a: e.a, b: e.b, e };
  if (e.t === 'CIRCLE' || e.t === 'ARC') return { k: 'C', c: e.c, r: e.r, e };
  if (e.t === 'LWPOLYLINE') { let best = null; for (const q of HJ.pieces(e)) { const d = dist(HJ.nearestOnPiece(q, p).p, p); if (!best || d < best.d) best = { d, q }; } if (!best) return null; const q = best.q; return q.k === 'L' ? { k: 'L', a: q.a, b: q.b, e } : { k: 'C', c: q.c, r: q.r, e }; }
  return null;
}
HJ.prim3 = prim;
function footOn(pr, c) { if (pr.k === 'L') { const d = sub(pr.b, pr.a), t = dot(sub(c, pr.a), d) / (dot(d, d) || 1); return add(pr.a, mul(d, t)); } const u = unit(sub(c, pr.c)); return add(pr.c, mul(len(u) ? u : P(1, 0), pr.r)); }
function offsetsOf(pr, R) {
  if (pr.k === 'L') { const L = dist(pr.a, pr.b); if (L < 1e-12) return []; const u = unit(sub(pr.b, pr.a)), n = perp(u), k = (L + R) * 1000; return [1, -1].map(s => ({ k: 'L', a: add(sub(pr.a, mul(u, k)), mul(n, R * s)), b: add(add(pr.b, mul(u, k)), mul(n, R * s)) })); }
  return [pr.r + R, pr.r - R, R - pr.r].filter(rr => rr > 1e-9).map(rr => ({ k: 'C', c: pr.c, r: rr }));
}
function interPrim(a, b) {
  if (a.k === 'L' && b.k === 'L') return HJ.interLL(a.a, a.b, b.a, b.b, true).map(x => x.p);
  if (a.k === 'L') return HJ.interLC(a.a, a.b, b.c, b.r, true).map(x => x.p || x);
  if (b.k === 'L') return HJ.interLC(b.a, b.b, a.c, a.r, true).map(x => x.p || x);
  return HJ.interCC(a.c, a.r, b.c, b.r).map(x => x.p || x);
}
function ttrCenter(t1, t2, R) {
  let best = null;
  for (const o1 of offsetsOf(t1.pr, R)) for (const o2 of offsetsOf(t2.pr, R)) for (const c of interPrim(o1, o2)) {
    const sc = dist(footOn(t1.pr, c), t1.p) + dist(footOn(t2.pr, c), t2.p);
    if (!best || sc < best.s) best = { s: sc, c };
  }
  return best && best.c;
}
HJ.ttrCenter = ttrCenter;
// 세 객체에 접하는 원 - 부호 조합마다 뉴턴법 (데스크톱판 hjcad_drawx.circle_ttt 와 같은 방식)
function circleTTT(items) {
  const prs = items.map(i => i.pr), picks = items.map(i => i.p);
  const xs = picks.map(p => p.x), ys = picks.map(p => p.y);
  let size = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys), 1e-6);
  for (const pr of prs) if (pr.k === 'C') size = Math.max(size, pr.r);
  const res = (x, sg) => prs.map((pr, i) => {
    if (pr.k === 'L') { const u = unit(sub(pr.b, pr.a)), n = perp(u); return dot(sub(P(x[0], x[1]), pr.a), n) - sg[i] * x[2]; }
    const d = Math.hypot(x[0] - pr.c.x, x[1] - pr.c.y); return sg[i] === 0 ? d - (pr.r + x[2]) : sg[i] === 1 ? d - (pr.r - x[2]) : d - (x[2] - pr.r);
  });
  const opts = prs.map(pr => pr.k === 'L' ? [1, -1] : [0, 1, 2]);
  const combos = [[]]; for (const o of opts) { const nx = []; for (const c of combos) for (const v of o) nx.push(c.concat([v])); combos.length = 0; combos.push(...nx); }
  const cx = xs.reduce((a, b) => a + b) / 3, cy = ys.reduce((a, b) => a + b) / 3, seeds = [];
  for (const [dx, dy] of [[0, 0], [0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3], [0.25, 0.25], [-0.25, -0.25]]) seeds.push(P(cx + dx * size, cy + dy * size));
  seeds.push(...picks);
  const sols = [];
  for (const sg of combos) for (const s0 of seeds) {
    const r0 = prs.reduce((a, pr) => a + dist(s0, footOn(pr, s0)), 0) / 3 || size * 0.3;
    let x = [s0.x, s0.y, r0], ok = false;
    for (let it = 0; it < 60; it++) {
      const f = res(x, sg), J = [];
      for (let j = 0; j < 3; j++) { const h = 1e-7 * Math.max(1, size), x2 = x.slice(); x2[j] += h; const f2 = res(x2, sg); J.push(f2.map((v, i) => (v - f[i]) / h)); }
      const A = [[J[0][0], J[1][0], J[2][0]], [J[0][1], J[1][1], J[2][1]], [J[0][2], J[1][2], J[2][2]]];
      const dx = solve3(A, f.map(v => -v)); if (!dx) break;
      let st = Math.hypot(...dx); if (st > size * 4) { const k = size * 4 / st; dx.forEach((v, i) => { dx[i] = v * k; }); st = size * 4; }
      x = x.map((v, i) => v + dx[i]);
      if (st < 1e-11 * Math.max(1, size)) { ok = true; break; }
    }
    if (!ok || !(x[2] > 1e-9 * size) || !x.every(isFinite)) continue;
    if (Math.max(...res(x, sg).map(Math.abs)) > 1e-7 * Math.max(1, size)) continue;
    const c = P(x[0], x[1]), r = x[2];
    if (sols.some(s => dist(s.c, c) < 1e-7 * Math.max(1, size) && Math.abs(s.r - r) < 1e-7 * Math.max(1, size))) continue;
    sols.push({ c, r });
  }
  if (!sols.length) return null;
  const score = s => prs.reduce((a, pr, i) => { let q = footOn(pr, s.c); if (pr.k === 'C' && dist(pr.c, s.c) + pr.r <= s.r + 1e-9 * s.r && dist(pr.c, s.c) > 1e-12) q = sub(mul(pr.c, 2), q); return a + dist(q, picks[i]); }, 0);
  sols.sort((a, b) => score(a) - score(b));
  return sols[0];
}
function solve3(A, b) {
  const m = A.map((r, i) => r.concat([b[i]]));
  for (let c = 0; c < 3; c++) {
    let pv = c; for (let r = c + 1; r < 3; r++) if (Math.abs(m[r][c]) > Math.abs(m[pv][c])) pv = r;
    if (Math.abs(m[pv][c]) < 1e-300) return null; [m[c], m[pv]] = [m[pv], m[c]];
    for (let r = 0; r < 3; r++) if (r !== c) { const f = m[r][c] / m[c][c]; for (let k = c; k < 4; k++) m[r][k] -= f * m[c][k]; }
  }
  return [m[0][3] / m[0][0], m[1][3] / m[1][1], m[2][3] / m[2][2]];
}

// ================================================================== 호 (ARC) - 11가지 (데스크톱판 ArcTool.PLAN)
const ARC_PLAN = { '3P': ['S', 'M', 'E'], SCE: ['S', 'C', 'E'], SCA: ['S', 'C', 'A'], SCL: ['S', 'C', 'L'], SEA: ['S', 'E', 'A'], SED: ['S', 'E', 'D'], SER: ['S', 'E', 'R'], CSE: ['C', 'S', 'E'], CSA: ['C', 'S', 'A'], CSL: ['C', 'S', 'L'], CONT: ['E'] };
const ARC_ASK = { S: '시작점', M: '두 번째 점 (호 위)', E: '끝점', C: '중심점', A: '사이 각도 (° · 음수 = 시계 방향) 또는 점', L: '현의 길이 (음수 = 큰 호) 또는 점', D: '시작점에서의 접선 방향 (점 또는 각도 °)', R: '반지름 (음수 = 큰 호) 또는 점' };
const arcOf = (c, r, a1, a2) => ({ c: P(c.x, c.y), r, a1: normD(a1 * R2D), a2: normD(a2 * R2D) });
// 중심 · 시작 · 사이 각(라디안, + 반시계)
function arcCSA(c, S, sw) { const r = dist(c, S), a = ang(c, S); return r > 1e-12 && Math.abs(sw) > 1e-12 ? (sw > 0 ? arcOf(c, r, a, a + sw) : arcOf(c, r, a + sw, a)) : null; }
function arcSEA(S, E, sw) {   // 시작 · 끝 · 사이 각
  const ch = dist(S, E); if (ch < 1e-12 || Math.abs(sw) < 1e-9 || Math.abs(sw) >= TAU) return null;
  const r = ch / (2 * Math.sin(Math.abs(sw) / 2)), d = (ch / 2) / Math.tan(Math.abs(sw) / 2), n = perp(unit(sub(E, S)));
  const c = add(lerp(S, E, 0.5), mul(n, sw > 0 ? d : -d));
  return sw > 0 ? arcOf(c, r, ang(c, S), ang(c, E)) : arcOf(c, r, ang(c, E), ang(c, S));
}
function arcSER(S, E, R) {   // 시작 · 끝 · 반지름 (반시계, 음수 = 큰 호)
  const ch = dist(S, E), r = Math.abs(R); if (ch < 1e-12 || r < ch / 2 - 1e-12) return null;
  const d = Math.sqrt(Math.max(0, r * r - ch * ch / 4)), n = perp(unit(sub(E, S)));
  const c = add(lerp(S, E, 0.5), mul(n, R > 0 ? d : -d));
  return arcOf(c, r, ang(c, S), ang(c, E));
}
function arcSED(S, E, t) {   // 시작 · 끝 · 시작 접선 방향
  t = unit(t); const n = perp(t), v = sub(E, S), den = 2 * dot(n, v); if (Math.abs(den) < 1e-12) return null;
  const k = dot(v, v) / den, c = add(S, mul(n, k)), r = Math.abs(k);
  return k > 0 ? arcOf(c, r, ang(c, S), ang(c, E)) : arcOf(c, r, ang(c, E), ang(c, S));
}
HJ.arc3 = { arcCSA, arcSEA, arcSER, arcSED };
// 마지막으로 그린 선 · 호 · 폴리선의 끝점과 그 방향
function lastEnd(doc) {
  for (let i = doc.ents.length - 1; i >= 0; i--) {
    const e = doc.ents[i];
    if (e.t === 'LINE') return { p: e.b, t: unit(sub(e.b, e.a)) };
    if (e.t === 'ARC') { const a = e.a2 * D2R; return { p: polar(e.c, e.r, a), t: P(-Math.sin(a), Math.cos(a)) }; }
    if (e.t === 'LWPOLYLINE' && !e.closed && e.v.length >= 2) { const pc = HJ.pieces(e), q = pc[pc.length - 1]; return { p: HJ.pieceAt(q, 1), t: G.tangentAt(q, 1) }; }
  }
  return null;
}
class ArcTool extends Tool {
  constructor(app, plan) { super(app); this.plan = plan || '3P'; this.v = {}; this.step = 0; if (this.plan === 'CONT') this.startCont(); }
  startCont() { const le = lastEnd(this.doc); if (!le) { this.app.toast('이어 그릴 선 · 호가 없습니다'); this.plan = '3P'; return; } this.v.S = le.p; this.v.D = le.t; }
  get keys() { return ARC_PLAN[this.plan]; }
  get need() { return this.keys[this.step]; }
  prompt() {
    const k = this.need, first = this.step === 0 && this.plan !== 'CONT';
    return { t: (this.plan === 'CONT' ? '연속 호 - ' : '') + ARC_ASK[k], opts: first ? [['3P', '3점'], ['SCE', '시작·중심·끝'], ['SEA', '시작·끝·각도'], ['SER', '시작·끝·반지름'], ['CSE', '중심·시작·끝'], ['CONT', '연속'], ['MORE', '방법 더 ▾']] : [], sel: this.plan, inp: 'AL R D'.includes(k) && k !== ' ' ? 'num' : 'pt' };
  }
  option(k) {
    if (k === 'MORE') { this.app.groupSheet('ARC'); return; }
    this.plan = k; this.step = 0; this.v = {}; if (k === 'CONT') this.startCont();
  }
  calc(v) {
    const { S, M: Mi, E, C, A, L, D, R } = v;
    switch (this.plan) {
      case '3P': { if (!S || !Mi || !E) return null; const c = circle3(S, Mi, E); if (!c) return null; let a1 = ang(c.c, S), a2 = ang(c.c, E); if (!HJ.angIn(ang(c.c, Mi), a1, a2)) [a1, a2] = [a2, a1]; return arcOf(c.c, c.r, a1, a2); }
      case 'SCE': case 'CSE': return S && C && E ? arcCSA(C, S, normA(ang(C, E) - ang(C, S)) || TAU) : null;
      case 'SCA': case 'CSA': return S && C && A != null ? arcCSA(C, S, A * D2R) : null;
      case 'SCL': case 'CSL': { if (!S || !C || L == null) return null; const r = dist(C, S); if (Math.abs(L) > 2 * r + 1e-12) return null; let sw = 2 * Math.asin(Math.min(1, Math.abs(L) / (2 * r))); if (L < 0) sw = TAU - sw; return arcCSA(C, S, sw); }
      case 'SEA': return S && E && A != null ? arcSEA(S, E, A * D2R) : null;
      case 'SED': case 'CONT': return S && E && D ? arcSED(S, E, D) : null;
      case 'SER': return S && E && R != null ? arcSER(S, E, R) : null;
    }
    return null;
  }
  // 점을 값으로 (각도 · 길이 · 방향 · 반지름 단계에서 점을 찍은 경우)
  fromPoint(k, p) {
    const { S, C, E } = this.v;
    if (k === 'A') { if (C && S) return normA(ang(C, p) - ang(C, S)) * R2D; if (S && E) return normA(ang(S, p) - ang(S, E)) * R2D * 2 || null; }
    if (k === 'L') return S ? dist(S, p) : null;
    if (k === 'D') return S ? sub(p, S) : null;
    if (k === 'R') return E ? dist(E, p) : null;
    return p;
  }
  feed(k, val) {
    this.v[k] = val; this.step++;
    if (this.step >= this.keys.length) {
      const a = this.calc(this.v);
      if (!a) { this.app.toast('그 값으로는 호를 만들 수 없습니다'); this.step--; delete this.v[k]; return; }
      this.tx('호', () => this.add(ent('ARC', a))); this.done();
    }
  }
  point(p) { const k = this.need; if ('ALDR'.includes(k)) { const v = this.fromPoint(k, p); if (v == null) return; this.feed(k, v); } else this.feed(k, P(p.x, p.y)); }
  input(s) {
    const k = this.need; if (!'ALDR'.includes(k)) return false;
    const v = NUM(s); if (v == null) return false;
    this.feed(k, k === 'D' ? P(Math.cos(v * D2R), Math.sin(v * D2R)) : v); return true;
  }
  get base() { const k = this.need; const v = this.v; return k === 'E' || k === 'A' || k === 'L' || k === 'D' || k === 'R' || k === 'M' ? (v.C && (k === 'A') ? v.C : (v.S || v.C || null)) : (v.C && k === 'S' ? v.C : (v.S || null)); }
  preview() {
    if (!this.cur) return [];
    const k = this.need; if (!k) return [];
    const v = Object.assign({}, this.v); v[k] = 'ALDR'.includes(k) ? this.fromPoint(k, this.cur) : this.cur;
    if (this.step === this.keys.length - 1) { const a = v[k] != null && this.calc(v); if (a) return [ent('ARC', a)]; }
    const b = this.base; return b ? [ent('LINE', { a: b, b: this.cur })] : [];
  }
}

// ================================================================== 타원 (ELLIPSE) - 중심 / 축·끝점 / 타원형 호
class EllipseTool extends Tool {
  constructor(app, mode) { super(app); this.mode = mode || 'axis'; this.ellipse = null; this.t1 = null; }
  prompt() {
    const n = this.pts.length;
    if (this.ellipse) return { t: this.t1 == null ? '호의 시작 각도 (점 또는 °)' : '호의 끝 각도 (점 또는 °)', inp: 'num' };
    if (this.mode === 'center') return { t: ['중심점', '한 축의 끝점', '다른 축 길이 (반, 숫자 또는 점)'][n], opts: n ? [] : [['center', '중심'], ['axis', '축·끝점'], ['arc', '타원형 호']], sel: 'center', inp: n === 2 ? 'num' : 'pt' };
    return { t: ['축의 한 끝점', '축의 다른 끝점', '다른 축 길이 (반, 숫자 또는 점)'][n], opts: n ? [] : [['center', '중심'], ['axis', '축·끝점'], ['arc', '타원형 호']], sel: this.mode, inp: n === 2 ? 'num' : 'pt' };
  }
  option(k) { this.mode = k; this.pts = []; this.ellipse = null; }
  axis() { const [a, b] = this.pts; return this.mode === 'center' ? { c: a, e: b } : { c: lerp(a, b, 0.5), e: b }; }
  make(rb) {
    const { c, e } = this.axis(), mj = sub(e, c), ra = len(mj); if (ra < 1e-12 || !(rb > 1e-12)) return null;
    return rb > ra ? ent('ELLIPSE', { c: P(c.x, c.y), mj: mul(perp(unit(mj)), rb), ratio: ra / rb, t1: 0, t2: TAU }) : ent('ELLIPSE', { c: P(c.x, c.y), mj, ratio: rb / ra, t1: 0, t2: TAU });
  }
  rb(p) { const { c, e } = this.axis(), u = unit(sub(e, c)); return Math.abs(cross(u, sub(p, c))); }
  paramAt(el, p) { const u = unit(el.mj), v = perp(u), d = sub(p, el.c), A = len(el.mj), B = A * el.ratio; return normA(Math.atan2(dot(d, v) / B, dot(d, u) / A)); }
  finish(el) { this.tx(this.mode === 'arc' ? '타원형 호' : '타원', () => this.add(el)); this.done(); }
  take(el) { if (!el) return; if (this.mode === 'arc') { this.ellipse = el; return; } this.finish(el); }
  input(s) {
    const v = NUM(s); if (v == null) return false;
    if (this.ellipse) { const t = v * D2R; if (this.t1 == null) { this.t1 = t; return true; } this.finish(Object.assign(this.ellipse, { t1: normA(this.t1), t2: normA(t) || TAU })); return true; }
    if (this.pts.length !== 2) return false; this.take(this.make(v)); return true;
  }
  point(p) {
    if (this.ellipse) { const t = this.paramAt(this.ellipse, p); if (this.t1 == null) { this.t1 = t; return; } this.finish(Object.assign(this.ellipse, { t1: this.t1, t2: t })); return; }
    if (this.pts.length < 2) { this.pts.push(P(p.x, p.y)); return; }
    this.take(this.make(this.rb(p)));
  }
  preview() {
    if (!this.cur) return [];
    if (this.ellipse) { const t = this.paramAt(this.ellipse, this.cur); return [Object.assign(HJ.clone(this.ellipse), this.t1 == null ? { t1: 0, t2: TAU } : { t1: this.t1, t2: t })]; }
    if (this.pts.length === 2) { const el = this.make(Math.max(1e-6, this.rb(this.cur))); return el ? [el] : []; }
    return this.pts.length ? [ent('LINE', { a: this.pts[this.pts.length - 1], b: this.cur })] : [];
  }
}

// ================================================================== 스플라인 (맞춤점 / 조정점 / 폴리선 → 스플라인)
// 맞춤점을 지나는 3차 B-스플라인 (현 길이 매개변수 · 끝 맞춤 매듭) → 조정점 · 매듭
function interpSpline(fp, deg) {
  const n = fp.length - 1; deg = Math.min(deg || 3, n); if (n < 1) return null;
  const d = []; let tot = 0; for (let i = 1; i <= n; i++) { const L = Math.sqrt(dist(fp[i - 1], fp[i])) ** 2; d.push(L); tot += L; }
  if (tot < 1e-12) return null;
  const u = [0]; for (let i = 1; i < n; i++) u.push(u[i - 1] + d[i - 1] / tot); u.push(1);
  const kn = []; for (let i = 0; i <= deg; i++) kn.push(0);
  for (let j = 1; j <= n - deg; j++) { let s = 0; for (let i = j; i < j + deg; i++) s += u[i]; kn.push(s / deg); }
  for (let i = 0; i <= deg; i++) kn.push(1);
  const N = (i, p, t) => {   // 기저 함수 (Cox-de Boor)
    if (p === 0) return (kn[i] <= t && t < kn[i + 1]) || (t === 1 && kn[i + 1] === 1 && kn[i] < 1) ? 1 : 0;
    let a = 0, b = 0; const d1 = kn[i + p] - kn[i], d2 = kn[i + p + 1] - kn[i + 1];
    if (d1 > 0) a = (t - kn[i]) / d1 * N(i, p - 1, t); if (d2 > 0) b = (kn[i + p + 1] - t) / d2 * N(i + 1, p - 1, t);
    return a + b;
  };
  const A = []; for (let r = 0; r <= n; r++) { const row = []; for (let c = 0; c <= n; c++) row.push(N(c, deg, u[r])); A.push(row); }
  const solve = b => { const m = A.map((r, i) => r.concat([b[i]])), k = n + 1;
    for (let c = 0; c < k; c++) { let pv = c; for (let r = c + 1; r < k; r++) if (Math.abs(m[r][c]) > Math.abs(m[pv][c])) pv = r; if (Math.abs(m[pv][c]) < 1e-14) return null; [m[c], m[pv]] = [m[pv], m[c]];
      for (let r = 0; r < k; r++) if (r !== c) { const f = m[r][c] / m[c][c]; if (f) for (let q = c; q <= k; q++) m[r][q] -= f * m[c][q]; } }
    return m.map((r, i) => r[k] / r[i]); };
  const xs = solve(fp.map(p => p.x)), ys = solve(fp.map(p => p.y)); if (!xs || !ys) return null;
  return { deg, cp: xs.map((x, i) => P(x, ys[i])), kn };
}
function clampedKnots(nCp, deg) { const kn = []; const m = nCp - deg; for (let i = 0; i <= deg; i++) kn.push(0); for (let i = 1; i < m; i++) kn.push(i / m); for (let i = 0; i <= deg; i++) kn.push(1); return kn; }
HJ.spline3 = { interpSpline, clampedKnots };
function splineFromFit(fp) { const s = interpSpline(fp, 3); return s ? ent('SPLINE', { deg: s.deg, cp: s.cp, kn: s.kn, fp: fp.map(p => P(p.x, p.y)), closed: false }) : null; }
function splineFromCV(cp) { const deg = Math.min(3, cp.length - 1); return ent('SPLINE', { deg, cp: cp.map(p => P(p.x, p.y)), kn: clampedKnots(cp.length, deg), closed: false }); }
class SplineTool extends Tool {
  constructor(app, cv) { super(app); this.cv = cv; }
  prompt() { return { t: this.pts.length ? (this.cv ? '다음 조정점 (끝나면 [끝])' : '다음 맞춤점 (끝나면 [끝])') : (this.cv ? '첫 조정점' : '첫 맞춤점'), opts: this.pts.length >= 2 ? [['U', '한 칸 취소'], ['OK', '끝']] : [], inp: 'pt' }; }
  point(p) { this.pts.push(P(p.x, p.y)); }
  option(k) { if (k === 'U') this.pts.pop(); if (k === 'OK') this.end(); }
  build(pts) { return pts.length >= 2 ? (this.cv ? splineFromCV(pts) : splineFromFit(pts)) : null; }
  end() { const e = this.build(this.pts); if (e) this.tx('스플라인', () => this.add(e)); this.done(); }
  preview() { const v = this.pts.concat(this.cur ? [this.cur] : []); const e = this.build(v); const out = e ? [e] : []; if (this.cv && v.length >= 2) out.push(ent('LWPOLYLINE', { v: v.map(q => ({ x: q.x, y: q.y, b: 0 })), closed: false, color: 8 })); return out; }
}
class SplinePLTool extends Tool {
  wants() { return 'ent'; }
  accepts(e) { return e.t === 'LWPOLYLINE'; }
  prompt() { return { t: '스플라인으로 바꿀 폴리선 고르기' }; }
  pick(e) {
    if (!e || e.t !== 'LWPOLYLINE') { this.app.toast('폴리선을 골라 주세요'); return; }
    let v = e.v.map(q => P(q.x, q.y)); if (e.closed) v = v.concat([v[0], v[1], v[2]].filter(Boolean).slice(0, 3));
    const s = splineFromCV(v); Object.assign(s, G.props(e));
    this.tx('폴리선 → 스플라인', d => { d.remove(e); d.add(s); }); this.done();
  }
}

// ================================================================== 구성선 (XLINE) · 광선 (RAY)
class XLineTool extends Tool {
  constructor(app, ray) { super(app); this.ray = ray; this.fix = null; }
  prompt() {
    if (this.ray) return { t: this.pts.length ? '지나는 점 (계속)' : '시작점', inp: 'pt' };
    return { t: this.fix != null ? (this.fix === 'O' ? '' : '지나는 점 (계속)') : this.pts.length ? '지나는 점 (계속)' : '첫 점 (또는 수평 · 수직 · 각도)', opts: this.pts.length ? [] : [['H', '수평'], ['V', '수직'], ['A', '각도']], sel: this.fix || '', inp: 'pt' };
  }
  option(k) {
    if (k === 'H') this.fix = 0; if (k === 'V') this.fix = 90;
    if (k === 'A') this.app.ask('구성선 각도 (°)', '45', v => { const a = NUM(v); if (a != null) { this.fix = a; this.app.refreshPrompt(); } });
  }
  dir(p) { return this.fix != null ? P(Math.cos(this.fix * D2R), Math.sin(this.fix * D2R)) : unit(sub(p, this.pts[0])); }
  point(p) {
    if (this.fix != null) { this.tx('구성선', () => this.add(ent('XLINE', { p: P(p.x, p.y), d: this.dir(p) }))); return; }
    if (!this.pts.length) { this.pts.push(P(p.x, p.y)); return; }
    if (dist(p, this.pts[0]) < 1e-9) return;
    this.tx(this.ray ? '광선' : '구성선', () => this.add(ent(this.ray ? 'RAY' : 'XLINE', { p: P(this.pts[0].x, this.pts[0].y), d: this.dir(p) })));
  }
  preview() { if (!this.cur) return []; if (this.fix != null) return [ent('XLINE', { p: this.cur, d: this.dir(this.cur) })]; if (!this.pts.length || dist(this.cur, this.pts[0]) < 1e-9) return []; return [ent(this.ray ? 'RAY' : 'XLINE', { p: this.pts[0], d: this.dir(this.cur) })]; }
}

// ================================================================== 공통 접선 (TANLINE) - 두 원 / 점에서 원
function tangentLines(A, B) {   // A: {c, r} 또는 {p}, B: {c, r} → [[p1, p2]]
  const out = [];
  if (A.p) { const d = dist(A.p, B.c); if (d <= B.r) return out; const a = ang(B.c, A.p), b = Math.acos(B.r / d); for (const s of [1, -1]) out.push([A.p, polar(B.c, B.r, a + s * b)]); return out; }
  const d = dist(A.c, B.c); if (d < 1e-12) return out; const u = unit(sub(B.c, A.c));
  for (const s1 of [1, -1]) {   // s1 = 1 바깥 접선, -1 안쪽 접선
    const c = (A.r - s1 * B.r) / d; if (Math.abs(c) > 1) continue;
    const h = Math.sqrt(Math.max(0, 1 - c * c));
    for (const s2 of [1, -1]) { const n = P(u.x * c - s2 * h * u.y, u.y * c + s2 * h * u.x); out.push([add(A.c, mul(n, A.r)), add(B.c, mul(n, s1 * B.r))]); }
  }
  return out;
}
HJ.tangentLines = tangentLines;
class TanLineTool extends Tool {
  constructor(app) { super(app); this.A = null; }
  wants() { return 'both'; }
  accepts(e) { return e.t === 'CIRCLE' || e.t === 'ARC'; }
  prompt() { return { t: this.A ? '두 번째 원 · 호 (접점 근처를 누름)' : '첫 원 · 호, 또는 점 (스냅)' }; }
  pick(e, p, snapped) {
    const circ = e && (e.t === 'CIRCLE' || e.t === 'ARC') ? e : null;
    if (!this.A) { this.A = circ ? { c: circ.c, r: circ.r, pk: P(p.x, p.y), e: circ } : { p: P(p.x, p.y) }; return; }
    if (!circ) { this.app.toast('두 번째는 원이나 호를 골라 주세요'); return; }
    const B = { c: circ.c, r: circ.r }, L = tangentLines(this.A, B);
    if (!L.length) { this.app.toast('접선이 없습니다 (점이 원 안이거나 원이 겹침)'); return; }
    const sc = ([q1, q2]) => (this.A.pk ? dist(q1, this.A.pk) : 0) + dist(q2, p);
    L.sort((a, b) => sc(a) - sc(b));
    this.tx('공통 접선', () => this.add(ent('LINE', { a: L[0][0], b: L[0][1] }))); this.A = null;
  }
  highlight() { return this.A && this.A.e ? [this.A.e] : []; }
  preview() { return this.A && this.A.p && this.cur ? [ent('LINE', { a: this.A.p, b: this.cur })] : []; }
}

// ================================================================== 도넛 (DONUT)
class DonutTool extends Tool {
  constructor(app) { super(app); const s = app.settings; this.di = s.donutIn != null ? s.donutIn : 5; this.do = s.donutOut || 10; }
  prompt() { return { t: `도넛 중심 (계속) · 안지름 ${HJ.fmt(this.di)} · 바깥지름 ${HJ.fmt(this.do)}`, opts: [['D', '지름 바꾸기']], inp: 'pt' }; }
  option(k) { if (k === 'D') HJ.UI.form(this.app, '도넛', [['di', '안지름 (0 = 채운 원)', this.di], ['do', '바깥지름', this.do]], v => { if (v.do > 0 && v.di >= 0 && v.di < v.do) { this.di = v.di; this.do = v.do; this.app.settings.donutIn = v.di; this.app.settings.donutOut = v.do; this.app.saveSettings(); this.app.refreshPrompt(); } }); }
  shape(c) { const r = (this.di + this.do) / 4, w = (this.do - this.di) / 2; return ent('LWPOLYLINE', { v: [{ x: c.x - r, y: c.y, b: 1 }, { x: c.x + r, y: c.y, b: 1 }], closed: true, cw: w }); }
  point(p) { this.tx('도넛', () => this.add(this.shape(p))); }
  preview() { return this.cur ? [this.shape(this.cur)] : []; }
}

// ================================================================== 구름형 수정기호 (REVCLOUD)
function cloudPath(pts, closed, arcLen) {   // 경로를 따라 바깥쪽으로 볼록한 호 조각
  const path = closed ? pts.concat([pts[0]]) : pts.slice();
  let area = 0; for (let i = 0; i < path.length - 1; i++) area += cross(path[i], path[i + 1]);
  const out = [];
  for (let i = 0; i < path.length - 1; i++) {
    const a = path[i], b = path[i + 1], L = dist(a, b), n = Math.max(1, Math.round(L / arcLen));
    for (let j = 0; j < n; j++) out.push(lerp(a, b, j / n));
  }
  if (!closed) out.push(path[path.length - 1]);
  const bulge = area >= 0 ? -0.45 : 0.45;   // 반시계 경로 → 오른쪽(바깥)으로 볼록
  return ent('LWPOLYLINE', { v: out.map((q, i) => ({ x: q.x, y: q.y, b: closed || i < out.length - 1 ? bulge : 0 })), closed });
}
function outlinePts(e) {   // 닫힌 객체의 둘레 점 (호는 잘게)
  const out = [];
  for (const q of HJ.pieces(e)) { if (q.k === 'L') out.push(P(q.a.x, q.a.y)); else { const n = Math.max(2, Math.ceil(HJ.arcSweep(q) / (Math.PI / 12))); for (let i = 0; i < n; i++) out.push(HJ.pieceAt(q, i / n)); } }
  return out;
}
HJ.outlinePts = outlinePts;
class RevCloudTool extends Tool {
  constructor(app) { super(app); this.mode = 'R'; this.al = app.settings.cloudArc || 0; }
  arcLen() { return this.al > 0 ? this.al : Math.max(1e-6, 40 / this.app.view.k); }
  wants() { return this.mode === 'O' ? 'ent' : 'point'; }
  accepts(e) { return ['LWPOLYLINE', 'CIRCLE', 'ELLIPSE', 'SPLINE'].includes(e.t); }
  prompt() { return { t: this.mode === 'R' ? (this.pts.length ? '반대쪽 구석' : '사각형의 첫 구석') : this.mode === 'P' ? (this.pts.length ? '다음 점 (끝나면 [닫기])' : '첫 점') : '구름으로 바꿀 닫힌 객체', opts: [['R', '사각형'], ['P', '다각형'], ['O', '객체'], ['A', '호 길이 ' + (this.al > 0 ? HJ.fmt(this.al) : '자동')]].concat(this.mode === 'P' && this.pts.length >= 3 ? [['C', '닫기']] : []), sel: this.mode, inp: 'pt' }; }
  option(k) {
    if (k === 'A') { this.app.ask('호 길이 (0 = 화면에 맞춰 자동)', String(this.al || 0), v => { const a = NUM(v); if (a != null && a >= 0) { this.al = a; this.app.settings.cloudArc = a; this.app.saveSettings(); this.app.refreshPrompt(); } }); return; }
    if (k === 'C' && this.pts.length >= 3) { this.make(this.pts, true); return; }
    this.mode = k; this.pts = [];
  }
  make(pts, closed) { this.tx('구름형 수정기호', () => this.add(cloudPath(pts, closed, this.arcLen()))); this.done(); }
  rect(a, b) { return [a, P(b.x, a.y), b, P(a.x, b.y)]; }
  point(p) {
    if (this.mode === 'R') { if (!this.pts.length) { this.pts.push(P(p.x, p.y)); return; } this.make(this.rect(this.pts[0], p), true); return; }
    this.pts.push(P(p.x, p.y));
  }
  end() { if (this.mode === 'P' && this.pts.length >= 2) this.make(this.pts, this.pts.length >= 3); else this.done(); }
  pick(e) {
    if (!e) return; const pts = outlinePts(e);
    if (pts.length < 3) { this.app.toast('닫힌 폴리선 · 원을 골라 주세요'); return; }
    const c = cloudPath(pts, true, this.arcLen()); Object.assign(c, { layer: e.layer });
    this.tx('구름형 수정기호', d => { d.remove(e); d.add(c); }); this.done();
  }
  preview() {
    if (!this.cur) return [];
    if (this.mode === 'R' && this.pts.length) return [cloudPath(this.rect(this.pts[0], this.cur), true, this.arcLen())];
    if (this.mode === 'P' && this.pts.length) return [cloudPath(this.pts.concat([this.cur]), false, this.arcLen())];
    return [];
  }
}

// ================================================================== 등분할 (DIVIDE) · 길이분할 (MEASURE)
class DivideTool extends Tool {
  constructor(app, measure) { super(app); this.measure = measure; this.target = null; }
  wants() { return 'ent'; }
  accepts(e) { return ['LINE', 'ARC', 'CIRCLE', 'LWPOLYLINE', 'ELLIPSE', 'SPLINE'].includes(e.t); }
  prompt() { return { t: this.measure ? '길이로 나눌 객체 (누른 쪽 끝에서 시작)' : '똑같이 나눌 객체' }; }
  pick(e, p) {
    if (!e || !this.accepts(e)) { this.app.toast('선 · 호 · 원 · 폴리선을 골라 주세요'); return; }
    const w = G.walk(e), s = this.app.settings, blocks = [...this.doc.blocks.keys()].filter(n => !n.startsWith('*'));
    const fields = this.measure ? [['v', '길이', s.measureL || 10]] : [['v', '나눌 개수', s.divideN || 5]];
    fields.push(['blk', '놓을 것', '', 's', [['', '점 (POINT)']].concat(blocks.map(b => [b, '블록 ' + b]))], ['al', '블록을 객체 방향으로 돌림', true, 'c']);
    HJ.UI.form(this.app, this.measure ? '길이분할' : '등분할', fields, v => {
      if (!(v.v > 0)) return;
      const out = [];
      if (this.measure) { s.measureL = v.v; let L0 = 0; if (!(e.t === 'CIRCLE' || e.closed) && G.lenAtPoint(w, p) > w.total / 2) { /* 누른 쪽이 끝 쪽 → 끝에서 거꾸로 */ for (let L = w.total - v.v; L > 1e-9; L -= v.v) out.push(L); } else for (let L = L0 + v.v; L < w.total - 1e-9; L += v.v) out.push(L); }
      else { s.divideN = v.v | 0; const n = Math.max(2, v.v | 0); for (let i = 1; i < n; i++) out.push(w.total * i / n); }
      this.app.saveSettings();
      this.tx(this.measure ? '길이분할' : '등분할', d => {
        for (const L of out) {
          const r = G.pointAtLen(w, L); if (!r) continue;
          if (v.blk) { const t = G.tangentAt(r.q, r.t); d.add(Object.assign(ent('INSERT', { name: v.blk, p: r.p, sx: 1, sy: 1, rot: v.al ? normD(Math.atan2(t.y, t.x) * R2D) : 0 }), { layer: this.doc.clayer })); }
          else d.add(Object.assign(ent('POINT', { p: r.p }), { layer: this.doc.clayer }));
        }
      });
      if (!v.blk && !(this.doc.header.pdmode)) this.app.toast(`${out.length}개 점을 놓았습니다 · 점이 잘 안 보이면 [점 스타일]`);
      this.done();
    });
  }
}

// ================================================================== 점 스타일 (PTYPE) - $PDMODE · $PDSIZE
HJ.act('PTYPE', 'draw', '점 스타일', 'ptype', ['DDPTYPE'], app => {
  const h = app.doc.header, modes = [[0, '· 점'], [2, '+ 더하기'], [3, '× 곱하기'], [34, '⊕ 원 + 더하기'], [35, '⊗ 원 + 곱하기'], [33, '○ 원'], [66, '⊞ 네모 + 더하기'], [65, '□ 네모']];
  HJ.UI.form(app, '점 스타일', [['m', '모양', h.pdmode || 0, 's', modes], ['s', '크기 (0 = 화면의 5%, 음수 = 화면 비율 %)', h.pdsize || 0]], v => { h.pdmode = +v.m || 0; h.pdsize = isFinite(v.s) ? v.s : 0; app.doc.dirty = true; app.doc.ents.forEach(HJ.touch); app.redraw(true); });
});

// ================================================================== 해치 편집 (HATCHEDIT) · 그라데이션 (GRADIENT)
const PATS = [['ANSI31', '빗금 (ANSI31)'], ['ANSI32', '강철 (ANSI32)'], ['ANSI37', '격자 (ANSI37)'], ['ANSI38', '격자 2 (ANSI38)'], ['SOLID', '칠하기 (SOLID)'], ['__GRAD', '그라데이션']];
function hatchForm(app, e, done) {
  const g = e.grad || {};
  HJ.UI.form(app, '해치 편집', [['pat', '무늬', e.grad ? '__GRAD' : e.solid ? 'SOLID' : (e.pat || 'ANSI31'), 's', PATS], ['sc', '배율', e.sc || 1], ['ang', '각도 (°)', e.ang || 0],
    ['c1', '그라데이션 색 1 (색 번호 1~255)', g.c1 || 5], ['c2', '그라데이션 색 2', g.c2 || 7], ['ga', '그라데이션 방향 (°)', g.ang || 0]], v => {
    app.doc.begin('해치 편집'); app.doc.modify(e);
    if (v.pat === '__GRAD') { e.solid = true; e.pat = 'SOLID'; e.grad = { c1: v.c1 | 0 || 5, c2: v.c2 | 0 || 7, ang: v.ga || 0, name: 'LINEAR' }; }
    else { delete e.grad; e.solid = v.pat === 'SOLID'; e.pat = v.pat; e.sc = v.sc > 0 ? v.sc : 1; e.ang = v.ang || 0; }
    HJ.touch(e); app.doc.commit(); app.redraw(true); if (done) done();
  });
}
HJ.hatchForm = hatchForm;
class HatchEditTool extends Tool {
  wants() { return 'ent'; }
  accepts(e) { return e.t === 'HATCH'; }
  prompt() { return { t: '고칠 해치 고르기' }; }
  pick(e) { if (!e || e.t !== 'HATCH') { this.app.toast('해치를 골라 주세요'); return; } hatchForm(this.app, e); this.done(); }
}
class GradientTool extends Tool {   // 닫힌 곳 안을 누르면 그라데이션 해치
  constructor(app) { super(app); this.h = HJ.COMMANDS.find(c => c[0] === 'HATCH')[5](app); }
  prompt() { return { t: '그라데이션으로 칠할 영역 안을 누르기', inp: 'pt' }; }
  point(p) {
    const n0 = this.doc.ents.length; this.h.point(p);
    const e = this.doc.ents.slice(n0).find(x => x.t === 'HATCH');
    if (e) { Object.assign(e, { solid: true, pat: 'SOLID', grad: { c1: this.app.settings.gradC1 || 5, c2: this.app.settings.gradC2 || 7, ang: 0, name: 'LINEAR' } }); HJ.touch(e); this.app.redraw(true); }
  }
}

// ================================================================== 중심선 (CENTERLINE) - 두 선 사이 / 원 · 호는 십자
function centerCross(app, c, r, ext) {
  const L = r + ext, lay = app.autoLayer('center');
  return [ent('LINE', { a: P(c.x - L, c.y), b: P(c.x + L, c.y), layer: lay }), ent('LINE', { a: P(c.x, c.y - L), b: P(c.x, c.y + L), layer: lay })];
}
HJ.centerCross = centerCross;
class CenterLineTool extends Tool {
  constructor(app) { super(app); this.l1 = null; }
  wants() { return 'ent'; }
  accepts(e) { return e.t === 'LINE' || e.t === 'CIRCLE' || e.t === 'ARC' || e.t === 'LWPOLYLINE'; }
  prompt() { return { t: this.l1 ? '두 번째 선' : '첫 번째 선 (원 · 호를 고르면 십자 중심선)' }; }
  pick(e, p) {
    const pr = prim(this.doc, e, p); if (!pr) { this.app.toast('선 · 원 · 호를 골라 주세요'); return; }
    if (pr.k === 'C' && !this.l1) { this.tx('중심선', () => { for (const x of centerCross(this.app, pr.c, pr.r, Math.min(Math.max(pr.r * 0.25, 0.3), 3))) this.add(x, x.layer); }); return; }
    if (pr.k !== 'L') { this.app.toast('선을 골라 주세요'); return; }
    if (!this.l1) { this.l1 = pr; return; }
    let { a: a1, b: b1 } = this.l1, { a: a2, b: b2 } = pr;
    if (dot(sub(b1, a1), sub(b2, a2)) < 0) [a2, b2] = [b2, a2];
    let s = lerp(a1, a2, 0.5), t = lerp(b1, b2, 0.5); const L = dist(s, t);
    if (L < 1e-9) { this.app.toast('두 선이 같은 자리입니다'); return; }
    const u = unit(sub(t, s)), ext = Math.min(Math.max(L * 0.05, 0.5), 3);
    s = sub(s, mul(u, ext)); t = add(t, mul(u, ext));
    const lay = this.app.autoLayer('center');
    this.tx('중심선', () => this.add(ent('LINE', { a: s, b: t, lt: /CENTER/i.test(this.doc.layer(lay).lt || '') ? 'BYLAYER' : 'CENTER' }), lay));
    this.l1 = null;
  }
  highlight() { return this.l1 ? [this.l1.e] : []; }
}

// ================================================================== 호를 따라 문자 (ARCTEXT)
class ArcTextTool extends Tool {
  wants() { return 'ent'; }
  accepts(e) { return e.t === 'ARC' || e.t === 'CIRCLE'; }
  prompt() { return { t: '문자를 놓을 호 · 원 고르기' }; }
  pick(e) {
    if (!e || !this.accepts(e)) { this.app.toast('호나 원을 골라 주세요'); return; }
    const s = this.app.settings;
    HJ.UI.form(this.app, '호를 따라 문자', [['s', '문자', '', 't'], ['h', '높이', s.textH], ['off', '호에서 띄울 거리 (+ 바깥)', s.textH * 0.4], ['side', '읽는 방향', 'out', 's', [['out', '호 바깥 (위로 볼록)'], ['in', '호 안쪽 (아래로 오목)']]], ['sp', '글자 간격 배율', 1]], v => {
      const txt = String(v.s || ''); if (!txt.trim()) return;
      const h = v.h > 0 ? v.h : s.textH, inside = v.side === 'in', R = e.r + (inside ? -(v.off || 0) - h : (v.off || 0)), rr = Math.max(R, h);
      const mid = e.t === 'ARC' ? (e.a1 * D2R + normA((e.a2 - e.a1) * D2R) / 2) : Math.PI / 2;
      const chars = [...txt], adv = h * 0.9 * (v.sp > 0 ? v.sp : 1), tot = adv * (chars.length - 1), dA = adv / rr;
      const lay = this.app.autoLayer('text');
      this.tx('호를 따라 문자', d => chars.forEach((ch, i) => {
        const a = inside ? mid - tot / rr / 2 + i * dA : mid + tot / rr / 2 - i * dA, p = polar(e.c, rr, a);
        const rot = normD((inside ? a + Math.PI / 2 : a - Math.PI / 2) * R2D);
        if (ch.trim()) this.add(ent('TEXT', { p, p2: p, h, rot, s: ch, style: 'HJ_KOR', wf: 1, ha: 1, va: 2 }), lay);
      }));
      this.done();
    });
  }
}

// ================================================================== 블록 만들기 (BLOCK) · 블록 넣기 (INSERT) · 같은 모양 → 블록 (BLOCKIFY)
class BlockTool extends HJ.Tools.SelTool {
  prompt() { return { t: this.pts.length ? '' : '블록 기준점', inp: 'pt' }; }
  point(p) {
    const sel = this.sel; const app = this.app;
    HJ.UI.form(app, '블록 만들기', [['n', '블록 이름', 'BLK' + (this.doc.blocks.size + 1), 't'], ['keep', '고른 객체를 블록으로 바꿈 (끄면 그대로 둠)', true, 'c']], v => {
      const name = String(v.n || '').trim(); if (!name || /[<>\/\\":;?*|=`]/.test(name)) { app.toast('블록 이름을 바르게 넣어 주세요'); return false; }
      if (this.doc.blocks.has(name)) { app.toast('같은 이름의 블록이 있습니다'); return false; }
      const m = HJ.M.T(-p.x, -p.y);
      this.tx('블록 만들기', d => {
        const ents = sel.map(e => { const c = HJ.clone(e); c.id = 0; delete c.h; HJ.xformEnt(c, m, d); return c; });
        d.saveBlock(name); d.blocks.set(name, { name, base: P(0, 0), flags: 0, ents });
        if (v.keep) { for (const e of sel) d.remove(e); d.add(ent('INSERT', { name, p: P(p.x, p.y), sx: 1, sy: 1, rot: 0, layer: d.clayer })); }
      });
      app.clearSel(); app.toast(`블록 '${name}' 을 만들었습니다`);
    });
    this.done();
  }
}
function makeAttribs(doc, ins, vals) {   // 블록의 속성 정의(ATTDEF) → 넣은 블록의 속성(ATTRIB)
  const b = doc.blocks.get(ins.name); if (!b) return;
  const m = HJ.insertMatrix(ins, b); ins.att = [];
  b.ents.filter(x => x.t === 'ATTDEF').forEach((a, i) => { const c = HJ.clone(a); c.t = 'ATTRIB'; c.id = 0; delete c.h; c.s = vals && vals[i] != null ? vals[i] : (a.s || ''); HJ.xformEnt(c, m, doc); c.layer = c.layer === '0' ? ins.layer : c.layer; ins.att.push(c); });
}
HJ.makeAttribs = makeAttribs;
class InsertTool extends Tool {
  constructor(app) { super(app); this.name = null; this.sc = 1; this.rot = 0; }
  prompt() { return { t: this.name ? `'${this.name}' 넣을 곳 (계속)` : '블록 고르기', opts: [['B', '블록 고르기'], ['S', '배율 ' + HJ.fmt(this.sc)], ['R', '회전 ' + HJ.fmt(this.rot) + '°']], inp: 'pt' }; }
  start() { this.choose(); return this; }
  choose() {
    const names = [...this.doc.blocks.keys()].filter(n => !n.startsWith('*'));
    if (!names.length) { this.app.toast('도면에 블록이 없습니다 (블록 만들기로 먼저 만드세요)'); this.done(); return; }
    HJ.UI.choose(this.app, '블록 넣기', names.map(n => [n, n, `객체 ${this.doc.blocks.get(n).ents.length}개`]), n => { this.name = n; this.app.refreshPrompt(); });
  }
  option(k) {
    if (k === 'B') this.choose();
    if (k === 'S') this.app.ask('배율', String(this.sc), v => { const s = NUM(v); if (s) { this.sc = s; this.app.refreshPrompt(); } });
    if (k === 'R') this.app.ask('회전 각도 (°)', String(this.rot), v => { const s = NUM(v); if (s != null) { this.rot = s; this.app.refreshPrompt(); } });
  }
  make(p) { return ent('INSERT', { name: this.name, p: P(p.x, p.y), sx: this.sc, sy: this.sc, rot: this.rot }); }
  point(p) {
    if (!this.name) { this.choose(); return; }
    const b = this.doc.blocks.get(this.name), attdefs = b.ents.filter(x => x.t === 'ATTDEF');
    const ins = this.make(p);
    const put = vals => { this.tx('블록 넣기', d => { const e = this.add(ins); if (attdefs.length) makeAttribs(d, e, vals); }); };
    if (attdefs.length) HJ.UI.form(this.app, '속성 값', attdefs.map((a, i) => ['a' + i, a.prompt || a.tag, a.s || '', 't']), v => put(attdefs.map((a, i) => v['a' + i])));
    else put(null);
  }
  preview() { return this.name && this.cur ? [this.make(this.cur)] : []; }
}
// 같은 모양 → 블록: 고른 객체 묶음과 똑같은 모양(평행 이동)을 도면에서 찾아 모두 블록으로 바꿈
function shapeKey(e, o) {
  const r = v => Math.round(v * 1e4) / 1e4, pt = q => r(q.x - o.x) + ',' + r(q.y - o.y);
  switch (e.t) {
    case 'LINE': { const a = pt(e.a), b = pt(e.b); return 'L' + (a < b ? a + ';' + b : b + ';' + a); }
    case 'CIRCLE': return 'C' + pt(e.c) + ';' + r(e.r);
    case 'ARC': return 'A' + pt(e.c) + ';' + r(e.r) + ';' + r(e.a1) + ';' + r(e.a2);
    case 'LWPOLYLINE': return 'P' + (e.closed ? 'c' : 'o') + e.v.map(v => pt(v) + ':' + r(v.b || 0)).join(';');
    case 'POINT': return 'O' + pt(e.p);
    default: return null;
  }
}
function refPoint(e) { return e.t === 'LINE' ? (e.a.x < e.b.x || (e.a.x === e.b.x && e.a.y < e.b.y) ? e.a : e.b) : e.t === 'CIRCLE' || e.t === 'ARC' ? e.c : e.t === 'LWPOLYLINE' ? e.v[0] : e.t === 'POINT' ? e.p : null; }
class BlockifyTool extends HJ.Tools.SelTool {
  selected(ents) {
    const sel = ents.filter(e => shapeKey(e, P(0, 0)));
    if (!sel.length) { this.app.toast('선 · 원 · 호 · 폴리선을 골라 주세요'); this.done(); return; }
    const anchor = sel.reduce((a, e) => { const q = refPoint(e); return !a || q.x < a.x - 1e-9 || (Math.abs(q.x - a.x) < 1e-9 && q.y < a.y) ? q : a; }, null);
    const keys = sel.map(e => shapeKey(e, anchor)).sort(), first = sel.find(e => { const q = refPoint(e); return dist(q, anchor) < 1e-9; }), fk = shapeKey(first, anchor);
    const doc = this.doc, used = new Set(sel.map(e => e.id)), groups = [];
    const cand = doc.ents.filter(e => !used.has(e.id) && e.t === first.t && this.app.isVisible(e));
    for (const c of cand) {   // c 가 first 와 같은 자리라고 보고 나머지를 찾음
      if (used.has(c.id)) continue;
      const q = refPoint(c); if (!q) continue;
      const off = sub(q, refPoint(first)), o2 = add(anchor, off);
      if (shapeKey(c, o2) !== fk) continue;
      const want = new Map(); for (const k of keys) want.set(k, (want.get(k) || 0) + 1);
      const got = [];
      const bb = [o2.x - 1e9, o2.y - 1e9];
      for (const e of doc.ents) { if (used.has(e.id) || got.includes(e)) continue; const k = shapeKey(e, o2); if (k && want.get(k)) { want.set(k, want.get(k) - 1); got.push(e); } }
      void bb;
      if ([...want.values()].every(v => v === 0)) { got.forEach(e => used.add(e.id)); groups.push({ o: o2, ents: got }); }
    }
    HJ.UI.form(this.app, '같은 모양 → 블록', [['n', '블록 이름', 'SAME' + (doc.blocks.size + 1), 't']], v => {
      const name = String(v.n || '').trim(); if (!name || doc.blocks.has(name)) { this.app.toast('다른 블록 이름을 넣어 주세요'); return false; }
      this.tx('같은 모양 → 블록', d => {
        const m = HJ.M.T(-anchor.x, -anchor.y);
        d.saveBlock(name); d.blocks.set(name, { name, base: P(0, 0), flags: 0, ents: sel.map(e => { const c = HJ.clone(e); c.id = 0; delete c.h; HJ.xformEnt(c, m, d); return c; }) });
        for (const g of [{ o: anchor, ents: sel }].concat(groups)) { for (const e of g.ents) d.remove(e); d.add(ent('INSERT', { name, p: P(g.o.x, g.o.y), sx: 1, sy: 1, rot: 0, layer: sel[0].layer })); }
      });
      this.app.clearSel(); this.app.toast(`같은 모양 ${groups.length + 1}곳을 블록 '${name}' 으로 바꿨습니다`);
    }, { head: `고른 모양과 똑같은 곳을 ${groups.length}곳 더 찾았습니다 (옮겨 놓은 것만 · 돌린 것은 제외)` });
    this.done();
  }
}

// ================================================================== 등록
const C = HJ.cmd;
C('CIRCLE', 'draw', '원', 'circle', ['C'], a => new CircleTool(a, 'cr'));
C('CIRCLED', 'draw', '원 (중심점, 지름)', 'circle_cd', [], a => new CircleTool(a, 'cd'));
C('CIRCLE2P', 'draw', '원 (2점)', 'circle_2p', ['2P'], a => new CircleTool(a, '2p'));
C('CIRCLE3P', 'draw', '원 (3점)', 'circle_3p', ['3P'], a => new CircleTool(a, '3p'));
C('CIRCLETTR', 'draw', '원 (접선, 접선, 반지름)', 'circle_ttr', ['TTR'], a => new CircleTool(a, 'ttr'));
C('CIRCLETTT', 'draw', '원 (접선, 접선, 접선)', 'circle_ttt', ['TTT'], a => new CircleTool(a, 'ttt'));
C('ARC', 'draw', '호', 'arc', ['A'], a => new ArcTool(a, '3P'));
for (const [k, n] of [['SCE', '시작점, 중심점, 끝점'], ['SCA', '시작점, 중심점, 각도'], ['SCL', '시작점, 중심점, 길이'], ['SEA', '시작점, 끝점, 각도'], ['SED', '시작점, 끝점, 방향'], ['SER', '시작점, 끝점, 반지름'],
  ['CSE', '중심점, 시작점, 끝점'], ['CSA', '중심점, 시작점, 각도'], ['CSL', '중심점, 시작점, 길이'], ['CONT', '연속']]) C('ARC' + k, 'draw', `호 (${n})`, 'arc_' + k.toLowerCase(), [], a => new ArcTool(a, k));
C('ELLIPSE', 'draw', '타원', 'ellipse', ['EL'], a => new EllipseTool(a, 'axis'));
C('ELLIPSEC', 'draw', '타원 (중심점)', 'ellipse_c', [], a => new EllipseTool(a, 'center'));
C('ELLIPSEARC', 'draw', '타원형 호', 'ellipse_arc', [], a => new EllipseTool(a, 'arc'));
C('SPLINE', 'draw', '스플라인', 'spline', ['SPL'], a => new SplineTool(a, false));
C('SPLINECV', 'draw', '스플라인 (조정점)', 'spline_cv', [], a => new SplineTool(a, true));
C('SPLINEPL', 'draw', '폴리선 → 스플라인', 'spline_pl', [], a => new SplinePLTool(a));
C('XLINE', 'draw', '구성선', 'xline', ['XL'], a => new XLineTool(a, false));
C('RAY', 'draw', '광선', 'ray', [], a => new XLineTool(a, true));
C('TANLINE', 'draw', '공통 접선', 'tanline', ['TANL'], a => new TanLineTool(a));
C('DONUT', 'draw', '도넛', 'donut', ['DO'], a => new DonutTool(a));
C('REVCLOUD', 'draw', '구름형 수정기호', 'revcloud', ['REVC'], a => new RevCloudTool(a));
C('DIVIDE', 'draw', '등분할', 'divide', ['DIV'], a => new DivideTool(a, false));
C('MEASURE', 'draw', '길이분할', 'measure', ['ME'], a => new DivideTool(a, true));
C('HATCHEDIT', 'draw', '해치 편집', 'hatchedit', ['HE'], a => new HatchEditTool(a));
C('GRADIENT', 'draw', '그라데이션', 'gradient', ['GD'], a => new GradientTool(a));
C('CENTERLINE', 'dim', '중심선', 'centerline', ['CL'], a => new CenterLineTool(a));
C('ARCTEXT', 'annot', '호를 따라 문자', 'arctext', [], a => new ArcTextTool(a));
C('BLOCK', 'draw', '블록 만들기', 'block', ['B'], a => new BlockTool(a));
C('INSERT', 'draw', '블록 넣기', 'insert', ['I'], a => new InsertTool(a).start());
C('BLOCKIFY', 'draw', '같은 모양 → 블록', 'blockify', [], a => new BlockifyTool(a));
HJ.Draw3 = { CircleTool, ArcTool, EllipseTool, SplineTool, interpSpline, circleTTT, ttrCenter, tangentLines, cloudPath, lastEnd, prim };
})();
