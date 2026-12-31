/* HJ-CAD Mobile - 기계요소 (MECH): 구멍 마법사 · 볼트 · 너트 · 와셔 · 멈춤링 · 키 · 핀 · 키홈 · 베어링 · 평기어
   Ver 2.00 (2026-12-31 최초 작성) 작성자: Lee Ho Jeong
   데스크톱판 HJ-CAD Ver 3.03 의 hjcad_mech · hjcad_melem · hjcad_bearing · hjcad_gear 를 같은 규격 표 · 같은 그리는 법으로 옮김
   · 그림은 지역 좌표(원점 = 놓을 점, x = 축 방향)로 만든 뒤 놓을 점 · 각도로 옮김
   · 선 종류별 레이어: 외형선 · 가는선(나사 골지름) · 중심선 · 숨은선 · 해칭 · 치수
   · 기본은 블록 하나로 묶음 (한 번에 고르고 옮기기) - 창에서 끌 수 있음 */
(function () {
'use strict';
const HJ = window.HJ; const { P, sub, dist, ang } = HJ.V;
const T = HJ.MECH_T, D2R = Math.PI / 180, SQ3 = Math.sqrt(3);
const ent = (t, o) => Object.assign({ t, color: 256, lt: 'BYLAYER', lw: -1, lts: 1 }, o);
const fmt = (v, n) => HJ.fmt(v, n == null ? 3 : n);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const numKeys = o => Object.keys(o).sort((a, b) => parseFloat(a) - parseFloat(b));
const sizeKeys = o => Object.keys(o).sort((a, b) => parseFloat(a.replace(/^M/, '')) - parseFloat(b.replace(/^M/, '')));
const clExt = size => Math.min(Math.max(0.05 * size, 2.0), 8.0);

// ================================================================== 그림 조각 (데스크톱판 _Geo · GGeo)
class Geo {
  constructor() { this.items = []; this.hatches = []; this.texts = []; this.dims = []; }
  L(a, b, k) { if (Math.hypot(a[0] - b[0], a[1] - b[1]) > 1e-9) this.items.push(['L', a, b, k || 'o']); }
  PL(pts, k, closed) { if (pts.length >= 2) this.items.push(['PL', pts, !!closed, k || 'o']); }
  poly(pts, k, closed) { const n = pts.length, c = closed !== false; for (let i = 0; i < (c ? n : n - 1); i++) this.L(pts[i], pts[(i + 1) % n], k); }
  C(c, r, k) { if (r > 1e-9) this.items.push(['C', c, r, k || 'o']); }
  ARC(c, r, a0, a1, k) { if (r > 1e-9) this.items.push(['ARC', c, r, ((a0 % 360) + 360) % 360, ((a1 % 360) + 360) % 360, k || 'o']); }
  A3(p1, pm, p2, k) { if (!circ3(p1, pm, p2)) this.L(p1, p2, k); else this.items.push(['A3', p1, pm, p2, k || 'o']); }
  hatch(loop, pat, angle) { if (loop.length >= 3) this.hatches.push({ loops: [loop], pat: pat || 'ANSI31', ang: angle || 0 }); }
  dim(p1, p2, at, a, pre) { this.dims.push({ p1, p2, at, ang: a || 0, pre: pre || '' }); }
  text(s, p, h, align) { this.texts.push({ s, p, h, align: align || 'L' }); }
  extent() {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; const add = (x, y) => { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); };
    for (const it of this.items) { if (it[0] === 'L') { add(...it[1]); add(...it[2]); } else if (it[0] === 'PL') it[1].forEach(p => add(...p)); else if (it[0] === 'A3') { add(...it[1]); add(...it[2]); add(...it[3]); } else { add(it[1][0] - it[2], it[1][1] - it[2]); add(it[1][0] + it[2], it[1][1] + it[2]); } }
    return isFinite(x0) ? [x0, y0, x1, y1] : [0, 0, 0, 0];
  }
  static arcPts(c, r, a0, a1, n) { const sw = (((a1 - a0) % 360) + 360) % 360 || 360; n = n || Math.max(8, Math.floor(sw / 6)); const o = []; for (let i = 0; i <= n; i++) { const a = (a0 + sw * i / n) * D2R; o.push([c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)]); } return o; }
}
function circ3(p1, p2, p3) {
  const [ax, ay] = p1, [bx, by] = p2, [cx, cy] = p3, d = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by)); if (Math.abs(d) < 1e-12) return null;
  const ux = ((ax * ax + ay * ay) * (by - cy) + (bx * bx + by * by) * (cy - ay) + (cx * cx + cy * cy) * (ay - by)) / d, uy = ((ax * ax + ay * ay) * (cx - bx) + (bx * bx + by * by) * (ax - cx) + (cx * cx + cy * cy) * (bx - ax)) / d;
  return [ux, uy];
}
const LAYER = { o: '외형선', t: '가는선', c: '중심선', h: '숨은선', p: '가상선' };
// 지역 그림 → 객체 (놓을 점 o, 각도 rot 도)
function toEnts(doc, g, o, rot, opt) {
  const r = (rot || 0) * D2R, ca = Math.cos(r), sa = Math.sin(r), X = p => P(o.x + p[0] * ca - p[1] * sa, o.y + p[0] * sa + p[1] * ca);
  const lay = k => { const n = LAYER[k] || '외형선'; doc.ensureLayer(n); return n; }, out = [], dims = [];
  for (const it of g.items) {
    if (it[0] === 'L') out.push(ent('LINE', { a: X(it[1]), b: X(it[2]), layer: lay(it[3]) }));
    else if (it[0] === 'PL') out.push(ent('LWPOLYLINE', { v: it[1].map(p => { const q = X(p); return { x: q.x, y: q.y, b: 0 }; }), closed: it[2], layer: lay(it[3]) }));
    else if (it[0] === 'C') out.push(ent('CIRCLE', { c: X(it[1]), r: it[2], layer: lay(it[3]) }));
    else if (it[0] === 'ARC') out.push(ent('ARC', { c: X(it[1]), r: it[2], a1: HJ.V.normD(it[3] + rot), a2: HJ.V.normD(it[4] + rot), layer: lay(it[5]) }));
    else if (it[0] === 'A3') {
      const p1 = X(it[1]), pm = X(it[2]), p2 = X(it[3]), c = circ3([p1.x, p1.y], [pm.x, pm.y], [p2.x, p2.y]); const C = P(c[0], c[1]), R = dist(C, p1);
      let a1 = ang(C, p1) / D2R, a2 = ang(C, p2) / D2R; const am = ang(C, pm) / D2R;
      if (HJ.V.normD(am - a1) > HJ.V.normD(a2 - a1)) { const t = a1; a1 = a2; a2 = t; }
      out.push(ent('ARC', { c: C, r: R, a1: HJ.V.normD(a1), a2: HJ.V.normD(a2), layer: lay(it[4]) }));
    }
  }
  if (g.hatches.length) {
    const hl = doc.autoLayer ? doc.autoLayer('hatch') : '해칭'; doc.ensureLayer(hl);
    const [x0, y0, x1, y1] = g.extent(), sz = Math.max(x1 - x0, y1 - y0), sc = sz < 12 ? 0.2 : sz < 30 ? 0.35 : sz < 80 ? 0.6 : sz < 200 ? 1 : 2;
    for (const h of g.hatches) {
      const solid = h.pat === 'SOLID', a = (h.ang || 0) + (rot || 0);
      out.push(ent('HATCH', { layer: hl, solid, pat: solid ? 'SOLID' : h.pat, ang: a, sc, loops: h.loops.map(lp => lp.map(p => { const q = X(p); return { x: q.x, y: q.y, b: 0 }; })), plines: solid ? [] : HJ.hatchPatternLines(h.pat, a, sc) }));
    }
  }
  for (const t of g.texts) { const tl = doc.autoLayer ? doc.autoLayer('text') : '문자'; out.push(ent('MTEXT', { layer: tl, p: X(t.p), h: t.h, w: 0, attach: t.align === 'C' ? 5 : 4, rot: rot || 0, s: String(t.s).replace(/\n/g, '\\P'), style: 'HJ_KOR' })); }
  if (!opt || opt.dims !== false) for (const d of g.dims) {
    try { const at = X(d.at), e = HJ.Dim.linear(doc, X(d.p1), X(d.p2), at, 'h'); e.dt = 0; e.ang = HJ.V.normD(d.ang + (rot || 0)); e.p10 = P(at.x, at.y); if (d.pre) e.info = Object.assign({}, e.info, { base: d.pre + '<>' }); HJ.Dim.regen(doc, e, true); dims.push(e); } catch (er) { console.warn('치수', er); }
  }
  return { ents: out, dims };
}
// 만든 그림 넣기: 블록 하나 (기본) 또는 낱개
function place(app, g, o, rot, info) {
  const doc = app.doc, asBlock = app.settings.mechBlock !== false;
  doc.begin(info.label || '기계요소');
  try {
    if (asBlock) {
      const loc = toEnts(doc, g, P(0, 0), 0, { dims: false });
      let name = ('HJ_' + (info.block || 'PART')).replace(/[^\w.-]/g, '_').replace(/\./g, '_');
      if (doc.blocks.has(name)) name = doc.uniqueBlockName(name + '_');
      for (const e of loc.ents) e.id = 0;
      doc.blocks.set(name, { name, base: P(0, 0), flags: 0, ents: loc.ents });
      if (doc.saveBlock) { /* 새 블록: 되돌리면 삽입만 사라짐 */ }
      doc.add(ent('INSERT', { name, p: P(o.x, o.y), sx: 1, sy: 1, rot: rot || 0, att: [], layer: '0' }));
      const w = toEnts(doc, Object.assign(new Geo(), { dims: g.dims }), o, rot); for (const d of w.dims) doc.add(d);
    } else { const w = toEnts(doc, g, o, rot); for (const e of w.ents.concat(w.dims)) doc.add(e); }
  } finally { doc.commit(); }
  app.redraw(true);
}

// ================================================================== 놓기 도구 (놓을 점 → 각도)
class PlaceTool extends HJ.Tool {
  constructor(app, make, opt) { super(app); this.make = make; this.opt = opt || {}; this.o = null; this.rot = this.opt.rot || 0; this.built = make(); this.count = 0; }
  prompt() {
    const nm = this.built.label || '기계요소';
    if (!this.o) return { t: `${nm} - 놓을 점${this.opt.repeat && this.count ? ` (${this.count}개 넣음, 끝 = Enter)` : ''}${this.opt.hint ? ' · ' + this.opt.hint : ''}`, opts: [['R', `방향 ${fmt(this.rot)}°`], ['S', '다시 고르기']], inp: 'pt' };
    return { t: '방향 (점 · 각도, Enter = ' + fmt(this.rot) + '°)', opts: [['0', '0°'], ['90', '90°'], ['180', '180°'], ['270', '270°']], inp: 'num' };
  }
  option(k) {
    if (k === 'S') { this.done(); this.opt.again && this.opt.again(); return; }
    if (k === 'R') { this.app.ask('방향 (도)', fmt(this.rot), v => { const a = parseFloat(v); if (isFinite(a)) { this.rot = a; this.app.refreshPrompt(); } }); return; }
    if (this.o && /^\d+$/.test(k)) this.put(parseFloat(k));
  }
  input(s) { if (!this.o) return false; const a = parseFloat(s); if (!isFinite(a)) return false; this.put(a); return true; }
  point(p) {
    if (!this.o) { if (this.opt.noAngle) { this.o = P(p.x, p.y); this.put(this.rot); return; } this.o = P(p.x, p.y); return; }
    if (dist(p, this.o) < 1e-9) { this.put(this.rot); return; }
    this.put(ang(this.o, p) / D2R);
  }
  put(a) {
    this.rot = a; place(this.app, this.built.g, this.o, a, this.built); this.count++;
    if (this.opt.after) this.opt.after(this, this.o, a);
    this.o = null;
    if (!this.opt.repeat) this.done(); else this.app.refreshPrompt();
  }
  end() { if (this.o) { this.put(this.rot); return; } if (this.opt.onEnd) { const f = this.opt.onEnd; this.done(); f(); return; } this.done(); }
  preview() {
    const p = this.o || this.cur; if (!p) return [];
    const a = this.o && this.cur && dist(this.cur, this.o) > 1e-9 ? ang(this.o, this.cur) / D2R : this.rot;
    const w = toEnts({ ensureLayer: () => {}, autoLayer: () => '0' }, this.built.g, p, a, { dims: false });
    const out = w.ents.filter(e => e.t !== 'HATCH' && e.t !== 'MTEXT');
    if (this.o && this.cur) out.push(ent('LINE', { a: this.o, b: this.cur }));
    return out;
  }
}

// ================================================================== 구멍 (HOLE) - KS 식 표시
const HOLE_KINDS = ['탭 (암나사)', '볼트 관통 구멍 (KS B 1007)', '카운터보어 (렌치볼트 자리파기)', '카운터싱크 (접시 자리)', '드릴 구멍'];
function holeSpec(s) {
  const size = s.size, k = s.kind, [d, , tapd] = T.METRIC[size];
  const sp = { kind: k, size, major: d, hole: k === 0 ? tapd : k === 1 ? T.CLEARANCE[size][s.grade || 1] : k === 2 ? T.CBORE[size][0] : k === 3 ? T.CSINK[size][0] : s.dia, tap_depth: k === 0 ? s.tapDepth : 0, drill_depth: s.drillDepth || 0, cs_ang: s.csAng || 90, thick: s.thick || 10, view: s.view, cl: s.cl !== false };
  if (k === 2) { sp.cb_d = T.CBORE[size][1]; sp.cb_h = T.CBORE[size][2]; }
  if (k === 3) sp.cs_d = T.CSINK[size][1];
  return sp;
}
function holeNote(sp, count) {
  const pre = count > 1 ? `${count}-` : '', k = sp.kind, dd = sp.drill_depth || 0, thr = dd <= 0 ? '관통' : `깊이 ${fmt(dd)}`;
  if (k === 0) { const t = sp.tap_depth || 0; return `${pre}${sp.size}` + (t > 0 ? ` 깊이 ${fmt(t)}` : ' 관통') + (t > 0 ? `\n드릴 Ø${fmt(sp.hole)} ${thr}` : ''); }
  if (k === 1) return `${pre}Ø${fmt(sp.hole)} ${thr} (${sp.size} 볼트)`;
  if (k === 2) return `${pre}Ø${fmt(sp.hole)} ${thr}\n자리파기 Ø${fmt(sp.cb_d)} 깊이 ${fmt(sp.cb_h)} (${sp.size} 렌치볼트)`;
  if (k === 3) return `${pre}Ø${fmt(sp.hole)} ${thr}\n접시 Ø${fmt(sp.cs_d)} × ${fmt(sp.cs_ang)}° (${sp.size})`;
  return `${pre}Ø${fmt(sp.hole)} ${thr}`;
}
function centerLines(g, c, R, ext) { g.L([c[0] - R - ext, c[1]], [c[0] + R + ext, c[1]], 'c'); g.L([c[0], c[1] - R - ext], [c[0], c[1] + R + ext], 'c'); }
function holePlan(sp) {
  const g = new Geo(), r = sp.hole / 2; let rmax = r;
  g.C([0, 0], r);
  if (sp.kind === 0) { const R = sp.major / 2; g.ARC([0, 0], R, 100, 350, 't'); rmax = R; }   // 나사 바깥지름: 3/4 가는 원 (KS · ISO 6410)
  else if (sp.kind === 2) { rmax = sp.cb_d / 2; g.C([0, 0], rmax); }
  else if (sp.kind === 3) { rmax = sp.cs_d / 2; g.C([0, 0], rmax); }
  if (sp.cl) centerLines(g, [0, 0], rmax, Math.min(Math.max(rmax * 0.25, 0.5), 3.0));
  return g;
}
function holeProfile(sp, Tk) {
  const k = sp.kind, r = sp.hole / 2, dd = sp.drill_depth || 0, through = dd <= 0, pts = [];
  if (k === 2) { const R = sp.cb_d / 2, H = sp.cb_h; pts.push([0, R], [H, R], [H, r]); }
  else if (k === 3) { const R = sp.cs_d / 2, h = (R - r) / Math.tan(sp.cs_ang / 2 * D2R); pts.push([0, R], [h, r]); }
  else pts.push([0, r]);
  if (through) pts.push([Tk, r]); else { const tip = r / Math.tan(59 * D2R); pts.push([dd, r], [dd + tip, 0]); }
  return pts;
}
function holeSection(sp) {   // 원점 = 구멍 입구 가운데, +x = 재료 안쪽 (뷰: 절단도 실선 / 측면도 숨은선)
  const g = new Geo(), hid = sp.view === 'hidden', K = hid ? 'h' : 'o', KT = hid ? 'h' : 't';
  const r = sp.hole / 2, Tk = sp.thick, dd = sp.drill_depth || 0, through = dd <= 0, depth = through ? Tk : dd, half = holeProfile(sp, Tk);
  for (const s of [1, -1]) for (let i = 0; i + 1 < half.length; i++) g.L([half[i][0], s * half[i][1]], [half[i + 1][0], s * half[i + 1][1]], K);
  if (sp.kind === 2) g.L([sp.cb_h, r], [sp.cb_h, -r], K); else if (sp.kind === 3) g.L([half[1][0], r], [half[1][0], -r], K);
  if (!through) g.L([depth, r], [depth, -r], K);
  if (sp.kind === 0) { const R = sp.major / 2, L = sp.tap_depth || Tk; for (const y of [R, -R]) g.L([0, y], [L, y], KT); g.L([L, R], [L, -R], K); }
  if (sp.cl) { const ext = Math.min(Math.max(r, 1), 3), L = depth + (through ? 0 : r / Math.tan(59 * D2R)) + ext; g.L([-ext, 0], [L, 0], 'c'); }
  return g;
}

// ================================================================== 볼트 · 너트 (KS B 1002 · 1003 · 1012 · ISO 10642 · 7380 · 7045 · 1580)
const HEADS = [['hex', '육각 머리 (KS B 1002)'], ['socket', '육각 구멍붙이 · 소켓헤드 (KS B 1003)'], ['csk', '접시머리 육각 구멍붙이 (ISO 10642)'], ['button', '둥근머리 육각 구멍붙이 (ISO 7380-1)'], ['pan_x', '둥근머리 십자 작은 나사 (ISO 7045)'], ['pan_s', '둥근머리 일자 작은 나사 (ISO 1580)']];
const HEAD_TABLE = { csk: T.CSK_HEAD, button: T.BTN_HEAD, pan_x: T.PAN_X, pan_s: T.PAN_S };
const headKind = sp => (sp.part === 'nut' || !HEADS.some(h => h[0] === sp.head)) ? 'hex' : sp.head;
const isRound = sp => ['socket', 'csk', 'button', 'pan_x', 'pan_s'].includes(headKind(sp));
const isPan = sp => ['pan_x', 'pan_s'].includes(headKind(sp));
const isSocket = sp => sp.head === 'socket' && sp.part !== 'nut';
const headSizes = h => HEAD_TABLE[h] ? sizeKeys(HEAD_TABLE[h]) : sizeKeys(T.HEX);
function boltDims(size, oldS) {
  let [Pp, s, k, m, m2, d1, d2, hw] = T.HEX[size] || T.SMALL[size];
  if (oldS && T.HEX_OLD_S[size]) s = T.HEX_OLD_S[size];
  const d = T.METRIC[size] ? T.METRIC[size][0] : parseFloat(size.slice(1));
  const o = { size, d, P: Pp, s, e: 2 * s / SQ3, k, m, m2, d1, d2, hw, d3: d - 1.22687 * Pp, D1: d - 1.0825 * Pp, r0: 0.475 * s };
  if (T.SOCKET[size]) { const [dk, sk, ss, st] = T.SOCKET[size]; Object.assign(o, { dk, sk, ss, se: 2 * ss / SQ3, st, sc: Math.max(0.2, Math.round(0.06 * dk * 10) / 10) }); }
  return o;
}
function boltDimsSp(sp) {
  const D = boltDims(sp.size, sp.old_s), hk = headKind(sp);
  if (hk === 'pan_x') { const [dk, k, rf, no, m, pen] = T.PAN_X[sp.size]; Object.assign(D, { dk, sk: k, prf: rf, pno: no, pm: m, ppen: pen, sc: 0 }); }
  else if (hk === 'pan_s') { const [dk, k, n, t] = T.PAN_S[sp.size]; Object.assign(D, { dk, sk: k, pn: n, pt: t, sc: 0 }); }
  else if (HEAD_TABLE[hk]) { const [dk, k, ss, st] = HEAD_TABLE[hk][sp.size]; Object.assign(D, { dk, sk: k, ss, se: 2 * ss / SQ3, st, sc: 0 }); }
  return D;
}
const threadB = (d, l) => 2 * d + (l <= 125 ? 6 : l <= 200 ? 12 : 25);
function boltThread(sp, D) {
  const d = D.d, l = sp.l, Pp = D.P, hk = headKind(sp);
  if (hk === 'button') return [l, true];
  if (hk === 'pan_x' || hk === 'pan_s') { const small = d <= 3 + 1e-9, b = small ? 25 : 38; if (sp.full || l <= (small ? 30 : 40) + 1e-9 || l - b <= 1e-9) return [l, true]; return [b, false]; }
  if (hk === 'csk') { const b = 2 * d + 12; return [b, !!sp.full || (l - D.sk) - b <= d + 1e-9]; }
  if (isSocket(sp)) { const b = 2 * d + 12; return [b, !!sp.full || l - b <= d + 1e-9]; }
  const b = threadB(d, l); return [b, !!sp.full || b >= l - 2 * Pp];
}
const headK = (sp, D) => isRound(sp) ? D.sk : D.k;
function recommendLength(size, grip, wHead, wNut, thin) {
  const D = boltDims(size), need = (wHead ? D.hw : 0) + grip + (wNut ? D.hw : 0) + (thin ? D.m2 : D.m) + 2 * D.P;
  for (const L of T.BOLT_LENGTHS) if (L >= need - 1e-9) return [need, L];
  return [need, Math.ceil(need / 10) * 10];
}
function hexSide(g, x0, x1, D, faces, ch0, ch1) {
  const s = D.s, e = D.e, r0 = D.r0, xc = rho => Math.max(0, (rho - r0) / SQ3), xk = xc(e / 2), xm = xc(s / 2);
  let W, edges, arcs, sil;
  if (faces === 3) { W = e / 2; edges = [e / 4, -e / 4]; arcs = [[-e / 4, 0, e / 4], [e / 4, s * SQ3 / 4, e / 2], [-e / 2, -s * SQ3 / 4, -e / 4]]; sil = xk; }
  else { W = s / 2; edges = [0]; arcs = [[0, s / 4, s / 2], [-s / 2, -s / 4, 0]]; sil = xm; }
  const sgn = x1 >= x0 ? 1 : -1, a0 = x0 + sgn * (ch0 ? sil : 0), a1 = x1 - sgn * (ch1 ? sil : 0);
  for (const y of [W, -W]) g.L([a0, y], [a1, y]);
  for (const y of edges) g.L([x0 + sgn * (ch0 ? xk : 0), y], [x1 - sgn * (ch1 ? xk : 0), y]);
  for (const [xe, chamf, dirn] of [[x0, ch0, sgn], [x1, ch1, -sgn]]) {
    if (chamf) {
      g.L([xe, -r0], [xe, r0]); g.L([xe, r0], [xe + dirn * sil, W]); g.L([xe, -r0], [xe + dirn * sil, -W]);
      for (const [ya, ym, yb] of arcs) g.A3([xe + dirn * xk, ya], [xe + dirn * xm, ym], [xe + dirn * xk, yb]);
    } else g.L([xe, -W], [xe, W]);
  }
}
function hexEnd(g, D, up, chamfer) { const R = D.e / 2, a0 = up ? 90 : 0, pts = []; for (let i = 0; i < 6; i++) pts.push([R * Math.cos((a0 + 60 * i) * D2R), R * Math.sin((a0 + 60 * i) * D2R)]); g.poly(pts, 'o', true); if (chamfer) g.C([0, 0], D.r0, 'o'); }
function socketSide(g, x0, x1, D, faces) {
  const R = D.dk / 2, c = D.sc, sgn = x1 >= x0 ? 1 : -1;
  g.L([x0, -(R - c)], [x0, R - c]); g.L([x0, R - c], [x0 + sgn * c, R]); g.L([x0, -(R - c)], [x0 + sgn * c, -R]); g.L([x0 + sgn * c, -R], [x0 + sgn * c, R]);
  for (const y of [R, -R]) g.L([x0 + sgn * c, y], [x1, y]);
  g.L([x1, -R], [x1, R]);
  const w = (faces === 3 ? D.se : D.ss) / 2, xt = x0 + sgn * D.st;
  for (const y of [w, -w]) { g.L([x0, y], [xt, y], 'h'); g.L([xt, y], [xt + sgn * w / SQ3, 0], 'h'); }
}
function cskSide(g, x0, x1, D, faces, k) {
  if (k === null) return; k = k || 'o';
  const R = D.dk / 2, r = D.d / 2, sgn = x1 >= x0 ? 1 : -1;
  g.L([x0, -R], [x0, R], k); g.L([x0, R], [x1, r], k); g.L([x0, -R], [x1, -r], k); g.L([x1, -r], [x1, r], k);
  const w = (faces === 3 ? D.se : D.ss) / 2, xt = x0 + sgn * D.st;
  for (const y of [w, -w]) { g.L([x0, y], [xt, y], 'h'); g.L([xt, y], [xt + sgn * w / SQ3, 0], 'h'); }
}
function buttonSide(g, x0, x1, D, faces) {
  const R = D.dk / 2, sgn = x1 >= x0 ? 1 : -1, kk = Math.abs(x1 - x0), band = 0.12 * kk, xa = x1 - sgn * band;
  g.L([x1, -R], [x1, R]); g.L([x1, R], [xa, R]); g.L([x1, -R], [xa, -R]); g.A3([xa, R], [x0, 0], [xa, -R]);
  const hd = kk - band, rho = hd > 1e-9 ? (R * R + hd * hd) / (2 * hd) : 1e9, w = (faces === 3 ? D.se : D.ss) / 2;
  const xw = x0 + sgn * (rho - Math.sqrt(Math.max(rho * rho - w * w, 0))), xt = x0 + sgn * D.st;
  if (Math.abs(xt - x0) <= Math.abs(xw - x0)) return;
  const tip = Math.min(w / SQ3, 0.85 * Math.abs(x1 - xt));
  for (const y of [w, -w]) { g.L([xw, y], [xt, y], 'h'); g.L([xt, y], [xt + sgn * tip, 0], 'h'); }
}
function panSide(g, x0, x1, D, drive) {
  const R = D.dk / 2, sgn = x1 >= x0 ? 1 : -1, kk = Math.abs(x1 - x0);
  g.L([x1, -R], [x1, R]);
  if (drive === 'x') {
    const rf = Math.max(D.prf, R + 1e-6); let hd = rf - Math.sqrt(rf * rf - R * R); hd = Math.min(hd, 0.9 * kk);
    const xa = x1 - sgn * (kk - hd); g.L([x1, R], [xa, R]); g.L([x1, -R], [xa, -R]); g.A3([xa, R], [x0, 0], [xa, -R]);
    const rho = (R * R + hd * hd) / (2 * hd), w = D.pm / 2, xw = x0 + sgn * (rho - Math.sqrt(Math.max(rho * rho - w * w, 0))), xb = x0 + sgn * Math.min(D.ppen, 0.9 * kk);
    for (const y of [w, -w]) g.L([xw, y], [xb, 0], 'h');
    return;
  }
  const rr = Math.min(0.3 * kk, 0.15 * D.dk), n2 = D.pn / 2, t = Math.min(D.pt, 0.9 * kk);
  for (const s of [1, -1]) {
    g.L([x1, s * R], [x0 + sgn * rr, s * R]);
    const c = [x0 + sgn * rr, s * (R - rr)], m = [c[0] - sgn * rr * 0.70710678, c[1] + s * rr * 0.70710678];
    g.A3([x0 + sgn * rr, s * R], m, [x0, s * (R - rr)]); g.L([x0, s * (R - rr)], [x0, s * n2]); g.L([x0, s * n2], [x0 + sgn * t, s * n2]);
  }
  g.L([x0 + sgn * t, -n2], [x0 + sgn * t, n2]);
}
function panEnd(g, D, drive) {
  const R = D.dk / 2; g.C([0, 0], R, 'o');
  if (drive === 'x') { const a = D.pm / 2, b = Math.max(0.11 * D.pm, 0.15), pts = [[b, a], [b, b], [a, b], [a, -b], [b, -b], [b, -a], [-b, -a], [-b, -b], [-a, -b], [-a, b], [-b, b], [-b, a]]; g.poly(pts, 'o', true); return; }
  const n2 = D.pn / 2, x = Math.sqrt(Math.max(R * R - n2 * n2, 0)); g.L([-x, n2], [x, n2]); g.L([-x, -n2], [x, -n2]);
}
function cut(a, b, holes) {
  let out = [[a, b]];
  for (const [h0, h1] of holes) { const lo = Math.min(h0, h1), hi = Math.max(h0, h1), nx = []; for (const [x0, x1] of out) { if (hi <= x0 + 1e-9 || lo >= x1 - 1e-9) { nx.push([x0, x1]); continue; } if (lo > x0 + 1e-9) nx.push([x0, lo]); if (hi < x1 - 1e-9) nx.push([hi, x1]); } out = nx; }
  return out.filter(([x0, x1]) => x1 - x0 > 1e-9);
}
const inAny = (x, holes) => holes.some(h => Math.min(...h) + 1e-9 < x && x < Math.max(...h) - 1e-9);
function boltLayout(sp) {
  const D = boltDimsSp(sp), part = sp.part, hw = D.hw, m = sp.thin ? D.m2 : D.m, lay = { D, m }, csk = headKind(sp) === 'csk';
  if (part === 'nut') { let x = 0; if (sp.w_nut) { lay.washer_n = [0, hw]; x = hw; } lay.nut = [x, x + m]; return lay; }
  lay.kh = headK(sp, D);
  if (part === 'bolt') { if (sp.w_head) lay.washer_h = [0, hw]; Object.assign(lay, csk ? { xb: lay.kh, xt: sp.l } : { xb: 0, xt: sp.l }); return lay; }
  const G = sp.grip, xb = sp.w_head ? -hw : 0; if (sp.w_head) lay.washer_h = [-hw, 0];
  let x = G; if (sp.w_nut) { lay.washer_n = [G, G + hw]; x = G + hw; }
  lay.nut = [x, x + m]; lay.plate = [0, G];
  Object.assign(lay, csk ? { xb: xb + lay.kh, xt: xb + sp.l } : { xb, xt: xb + sp.l });
  return lay;
}
function boltSide(sp) {
  const g = new Geo(), lay = boltLayout(sp), D = lay.D, faces = sp.faces || 3, d = D.d, d3 = D.d3, xs = [], hidden = [], ghost = [];
  for (const key of ['washer_h', 'washer_n']) if (lay[key]) { const [x0, x1] = lay[key]; g.poly([[x0, -D.d2 / 2], [x1, -D.d2 / 2], [x1, D.d2 / 2], [x0, D.d2 / 2]], 'o', true); hidden.push([x0, x1]); xs.push(x0, x1); }
  if (lay.nut) { const [x0, x1] = lay.nut; hexSide(g, x0, x1, D, faces, true, true); hidden.push([x0, x1]); xs.push(x0, x1); }
  if (sp.part === 'bolt' || sp.part === 'set') {
    const xb = lay.xb, xt = lay.xt, kh = lay.kh, pm = sp.plate_mode || 0, hk = headKind(sp);
    if (hk === 'csk') cskSide(g, xb - kh, xb, D, faces, !(lay.plate && pm) ? 'o' : (pm === 1 ? 'h' : null));
    else if (hk === 'button') buttonSide(g, xb - kh, xb, D, faces);
    else if (hk === 'pan_x' || hk === 'pan_s') panSide(g, xb - kh, xb, D, hk === 'pan_x' ? 'x' : 's');
    else if (isSocket(sp)) socketSide(g, xb - kh, xb, D, faces);
    else hexSide(g, xb - kh, xb, D, faces, true, false);
    xs.push(xb - kh, xt);
    if (lay.plate && pm) (pm === 1 ? ghost : hidden).push(lay.plate);
    const c = (d - d3) / 2, [bth, full] = boltThread(sp, D), xth = full ? xb : xt - bth, allh = hidden.concat(ghost);
    for (const y of [d / 2, -d / 2]) for (const [a, b] of cut(xb, xt - c, hidden)) {
      for (const [a2, b2] of cut(a, b, ghost)) g.L([a2, y], [b2, y]);
      for (const gh of ghost) { const lo = Math.max(a, Math.min(...gh)), hi = Math.min(b, Math.max(...gh)); if (hi > lo + 1e-9) g.L([lo, y], [hi, y], 'h'); }
    }
    if (!inAny(xt - c / 2, allh)) { g.L([xt - c, d / 2], [xt, d3 / 2]); g.L([xt - c, -d / 2], [xt, -d3 / 2]); g.L([xt, -d3 / 2], [xt, d3 / 2]); }
    for (const y of [d3 / 2, -d3 / 2]) for (const [a, b] of cut(xth, xt, allh)) g.L([a, y], [b, y], 't');
    if (!full && xth > xb + 1e-9 && !inAny(xth, hidden)) g.L([xth, -d / 2], [xth, d / 2], inAny(xth, ghost) ? 'h' : 'o');
    lay.xth = xth; lay.full = full;
  }
  if (sp.cl !== false && xs.length) { const ext = Math.min(Math.max(0.3 * d, 1.5), 5); g.L([Math.min(...xs) - ext, 0], [Math.max(...xs) + ext, 0], 'c'); }
  return g;
}
function boltEnd(sp) {
  const g = new Geo(), lay = boltLayout(sp), D = lay.D, up = (sp.faces || 3) === 3, part = sp.part, side = sp.end || 'head';
  let R = D.e / 2;
  if (part === 'nut' || (part === 'set' && side === 'tip')) {
    hexEnd(g, D, up, true);
    if (part === 'nut') { g.C([0, 0], D.D1 / 2); g.ARC([0, 0], D.d / 2, 100, 350, 't'); } else { g.C([0, 0], D.d / 2); g.ARC([0, 0], D.d3 / 2, 100, 350, 't'); }
    if (sp.w_nut) { g.C([0, 0], D.d2 / 2); R = Math.max(R, D.d2 / 2); }
  } else if (side === 'head' && isPan(sp)) { R = D.dk / 2; panEnd(g, D, headKind(sp) === 'pan_x' ? 'x' : 's'); if (sp.w_head) { g.C([0, 0], D.d2 / 2); R = Math.max(R, D.d2 / 2); } }
  else if (side === 'head' && isRound(sp)) { R = D.dk / 2; g.C([0, 0], R); if ((D.sc || 0) > 1e-9) g.C([0, 0], R - D.sc); hexEnd(g, { e: D.se }, up, false); if (sp.w_head) { g.C([0, 0], D.d2 / 2); R = Math.max(R, D.d2 / 2); } }
  else if (side === 'head') { hexEnd(g, D, up, true); if (sp.w_head) { g.C([0, 0], D.d2 / 2); R = Math.max(R, D.d2 / 2); } }
  else { if (isRound(sp)) { R = D.dk / 2; g.C([0, 0], R); } else hexEnd(g, D, up, false); g.C([0, 0], D.d / 2); g.ARC([0, 0], D.d3 / 2, 100, 350, 't'); if (sp.w_head) { g.C([0, 0], D.d2 / 2); R = Math.max(R, D.d2 / 2); } }
  if (sp.cl !== false) { const ext = Math.min(Math.max(0.3 * D.d, 1.5), 5); centerLines(g, [0, 0], R, ext); }
  return g;
}
function boltName(sp) {
  const hk = headKind(sp), nm = { hex: '육각 볼트', socket: '육각 구멍붙이 볼트', csk: '접시머리 육각 구멍붙이 볼트', button: '둥근머리 육각 구멍붙이 볼트', pan_x: '십자 구멍붙이 둥근머리 작은 나사', pan_s: '일자 홈붙이 둥근머리 작은 나사' }[hk];
  if (sp.part === 'nut') return `육각 너트 ${sp.size}${sp.thin ? ' (낮은 너트)' : ''}`;
  return `${nm} ${sp.size}×${fmt(sp.l)}${sp.part === 'set' ? ` + 너트 (조임 ${fmt(sp.grip)})` : ''}`;
}

// ================================================================== 멈춤링 · 키 · 핀 · 와셔 (MELEM)
const MELEM_KINDS = [['c_shaft', 'C형 멈춤링 - 축용 (DIN 471 치수)'], ['c_bore', 'C형 멈춤링 - 구멍용 (DIN 472 치수)'], ['e_ring', 'E형 멈춤링 (DIN 6799 치수)'], ['key', '평행키 (KS B 1311)'], ['ppin', '평행 핀 (KS B ISO 2338)'], ['pwasher', '평와셔 (KS B 1326 · ISO 7089 / 7093)'], ['swasher', '스프링 와셔 (DIN 127 B 치수)']];
const SNAP_VIEWS = ['정면도 + 옆면', '정면도만', '장착 상태만 (홈 단면 - 놓을 점 = 홈 왼쪽 면 축 위)', '정면도 + 장착 상태'];
const MELEM_VIEWS = { c_shaft: SNAP_VIEWS, c_bore: SNAP_VIEWS, e_ring: SNAP_VIEWS, key: ['위에서 본 모양 + 끝면', '위에서 본 모양만'], ppin: ['옆 모양 + 끝면', '옆 모양만'], pwasher: ['정면도 + 옆면', '정면도만'], swasher: ['정면도 + 옆면', '정면도만'] };
function melemSizes(k) {
  if (k === 'c_shaft') return numKeys(T.C471).map(x => [`축 지름 ${fmt(+x)}`, x]);
  if (k === 'c_bore') return numKeys(T.C472).map(x => [`구멍 지름 ${fmt(+x)}`, x]);
  if (k === 'e_ring') return numKeys(T.E6799).map(x => [`${fmt(+x)}  (축 지름 ${fmt(T.E6799[x][0])} 초과 ~ ${fmt(T.E6799[x][1])} 이하)`, x]);
  if (k === 'key') return T.KEYS.map((r, i) => [`${r[2]} × ${r[3]}  (축 지름 ${r[0]} 초과 ~ ${r[1]} 이하)`, String(i)]);
  if (k === 'ppin') return numKeys(T.PPIN).map(x => [`Ø${fmt(+x)}`, x]);
  if (k === 'pwasher') return sizeKeys(T.PW7089).map(x => [x, x]);
  return sizeKeys(T.SWASHER).map(x => [x, x]);
}
const melemDefault = k => ({ c_shaft: '20', c_bore: '40', e_ring: '6', key: '4', ppin: '6', pwasher: 'M10', swasher: 'M10' })[k];
const needsLen = k => k === 'key' || k === 'ppin';
function defLen(k, z) { if (k === 'key') return Math.max(T.KEYS[+z][2] * 4, 10); if (k === 'ppin') return T.PIN_LENGTHS.find(x => x >= 4 * parseFloat(z)) || 40; return 0; }
const keyChamfer = b => b <= 4 ? 0.2 : b <= 6 ? 0.3 : b <= 22 ? 0.5 : 0.7;
function melemCalc(sp) {
  const k = sp.kind, z = sp.size, c = { kind: k, warn: [] };
  if (k === 'c_shaft' || k === 'c_bore') { const t = (k === 'c_shaft' ? T.C471 : T.C472)[z]; if (!t) throw new Error('표에 없는 호칭'); const [s, d3, a, b, d5, d2, m, n] = t; Object.assign(c, { d1: +z, s, d3, a, b, d5, d2, m, n, std: k === 'c_shaft' ? 'DIN 471' : 'DIN 472' }); }
  else if (k === 'e_ring') { const [lo, hi, s, a, m, n, d3] = T.E6799[z]; Object.assign(c, { d2: +z, lo, hi, s, a, m, n, d3, d1: Math.round((lo + hi) / 2 * 2) / 2, std: 'DIN 6799' }); }
  else if (k === 'key') { const [lo, hi, b, h, t1, t2] = T.KEYS[+z], L = +(sp.l || defLen(k, z)); Object.assign(c, { lo, hi, b, h, t1, t2, L, ch: keyChamfer(b), form: +(sp.form || 0), std: 'KS B 1311' }); if (L < b) c.warn.push(`키 길이 ${fmt(L)} 가 폭 ${fmt(b)} 보다 짧습니다`); }
  else if (k === 'ppin') { const L = +(sp.l || defLen(k, z)); Object.assign(c, { d: +z, c: T.PPIN[z] != null ? T.PPIN[z] : 0.12 * z, L, std: 'KS B ISO 2338' }); }
  else if (k === 'pwasher') { const big = +(sp.form || 0) === 1, t = (big ? T.PW7093 : T.PW7089)[z]; if (!t) throw new Error(`${big ? 'ISO 7093 (큰 와셔)' : 'ISO 7089'} 에 없는 호칭 ${z}`); Object.assign(c, { name: z, d1: t[0], d2: t[1], h: t[2], big, std: big ? 'ISO 7093' : 'KS B 1326 · ISO 7089' }); }
  else { const [d1, d2, b, s, hmin, hmax] = T.SWASHER[z]; Object.assign(c, { name: z, d1, d2, b, s, hmin, hmax, std: 'DIN 127 B' }); }
  return c;
}
const pol = (r, phi) => [r * Math.sin(phi), r * Math.cos(phi)];   // phi = 위에서 시계 방향
function cross_(g, cx, cy, R) { const e = clExt(2 * R); g.L([cx - R - e, cy], [cx + R + e, cy], 'c'); g.L([cx, cy - R - e], [cx, cy + R + e], 'c'); }
const breakV = (x, y0, y1, amp) => { const h = y1 - y0; amp = amp != null ? amp : 0.06 * Math.abs(h); const o = []; for (let i = 0; i <= 16; i++) o.push([x + amp * Math.sin(2 * Math.PI * i / 16), y0 + h * i / 16]); return o; };
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
function cRingOutline(c, external) {
  const a = c.a, b = c.b, d5 = c.d5, R0 = c.d3 / 2, bmin = 0.55 * b, gc = external ? 0.28 * c.d3 : 0.22 * c.d3, gam = Math.asin(Math.min(0.45, gc / 2 / R0));
  const rmid = external ? R0 + a / 2 : R0 - a / 2; let lam = Math.max(1.9 * d5, 0.9 * a) / Math.max(rmid, 1e-6); lam = Math.min(lam, 55 * D2R);
  const width = phi => { if (phi < gam + 0.7 * lam) return a; const body = bmin + (b - bmin) * (1 - Math.cos(phi)) / 2; if (phi < gam + 1.25 * lam) { const t = (phi - gam - 0.7 * lam) / (0.55 * lam); return a + (body - a) * (3 * t * t - 2 * t ** 3); } return body; };
  const n = 120, phis = []; for (let i = 0; i <= n; i++) phis.push(gam + (2 * Math.PI - 2 * gam) * i / n);
  const v = phis.map(p => { const q = p <= Math.PI ? p : 2 * Math.PI - p, w = width(q); return pol(external ? R0 + w : R0 - w, p); });
  const base = phis.slice().reverse().map(p => pol(R0, p));
  return [v.concat(base), [pol(rmid, gam + lam / 2), pol(rmid, 2 * Math.PI - gam - lam / 2)]];
}
function eRingOutline(c) {
  const R = c.d3 / 2, r = c.d2 / 2, a = c.a, rr = r + 0.38 * (R - r), xt = a / 2, yt = Math.sqrt(Math.max(r * r - xt * xt, 0)), thT = Math.atan2(yt, xt) / D2R;
  const xo = Math.min(xt + 0.45 * (R - r), 0.92 * R), yo = Math.sqrt(R * R - xo * xo), thO = Math.atan2(yo, xo) / D2R;
  const Pp = (rad, deg) => [rad * Math.cos(deg * D2R), rad * Math.sin(deg * D2R)];
  const seg = (r0, r1, d0, d1, n) => { n = n || 6; const o = []; for (let i = 1; i <= n; i++) { const t = i / n, s = 3 * t * t - 2 * t ** 3; o.push(Pp(r0 + (r1 - r0) * s, d0 + (d1 - d0) * t)); } return o; };
  const arc = (rad, d0, d1, step) => { step = step || 4; const n = Math.max(2, Math.floor(Math.abs(d1 - d0) / step)), o = []; for (let i = 1; i <= n; i++) o.push(Pp(rad, d0 + (d1 - d0) * i / n)); return o; };
  let pts = [Pp(R, thO), [xt, yt]]; const d = thT;
  pts = pts.concat(arc(r, d, d - 10), seg(r, rr, d - 10, d - 26), arc(rr, d - 26, -60), seg(rr, r, -60, -76), arc(r, -76, -104), seg(r, rr, -104, -120));
  const d2 = 180 - thT;
  pts = pts.concat(arc(rr, -120, d2 - 360 + 26), seg(rr, r, d2 - 360 + 26, d2 - 360 + 10), arc(r, d2 - 360 + 10, d2 - 360));
  pts.push(Pp(R, 180 - thO)); pts = pts.concat(arc(R, 180 - thO, 360 + thO).slice(0, -1));
  return [pts, yo];
}
function snapFront(g, c, cx) {
  cx = cx || 0;
  if (c.kind === 'e_ring') { const [pts, ytop] = eRingOutline(c); g.PL(pts.map(([x, y]) => [x + cx, y]), 'o', true); const R = c.d3 / 2; cross_(g, cx, 0, R); return [-R, ytop, R]; }
  const [pts, hc] = cRingOutline(c, c.kind === 'c_shaft'); g.PL(pts.map(([x, y]) => [x + cx, y]), 'o', true);
  for (const h of hc) g.C([h[0] + cx, h[1]], c.d5 / 2);
  const ys = pts.map(p => p[1]), R = Math.max(Math.max(...pts.map(p => Math.abs(p[0]))), Math.max(...ys.map(Math.abs)));
  cross_(g, cx, 0, R); return [Math.min(...ys), Math.max(...ys), R];
}
function snapSide(g, c, x0, ylo, yhi) { g.PL(rect(x0, ylo, x0 + c.s, yhi), 'o', true); const e = clExt(yhi - ylo); g.L([x0 - e, 0], [x0 + c.s + e, 0], 'c'); }
const installedLen = c => Math.max(0.6 * c.d1, 5 * c.m, 6);
function snapInstalled(g, c, x0, th, dims) {
  const k = c.kind, d1 = c.d1, d2 = c.d2, m = c.m, s = c.s, r1 = d1 / 2, r2 = d2 / 2, Ls = installedLen(c), xa = x0 - Ls, xb = x0 + m + Ls, xs0 = x0 + (m - s) / 2;
  let rmax;
  if (k === 'c_shaft' || k === 'e_ring') {
    for (const sg of [1, -1]) g.PL([[xa, sg * r1], [x0, sg * r1], [x0, sg * r2], [x0 + m, sg * r2], [x0 + m, sg * r1], [xb, sg * r1]], 'o');
    g.PL(breakV(xa, -r1, r1), 't'); g.PL(breakV(xb, -r1, r1), 't');
    const hr = k === 'c_shaft' ? c.b : (c.d3 - d2) / 2;
    for (const sg of [1, -1]) { const lp = rect(xs0, sg * r2, xs0 + s, sg * (r2 + hr)); g.PL(lp, 'o', true); g.hatch(lp, 'SOLID'); }
    rmax = Math.max(r1, r2 + hr);
  } else {
    const Tt = Math.max(0.25 * d1, 2.2 * c.a, 4);
    for (const sg of [1, -1]) {
      const yo = sg * (r1 + Tt), prof = [[xa, sg * r1], [x0, sg * r1], [x0, sg * r2], [x0 + m, sg * r2], [x0 + m, sg * r1], [xb, sg * r1]];
      g.PL(prof, 'o'); g.L([xa, yo], [xb, yo], 'o');
      const bl = breakV(xa, sg * r1, yo), br = breakV(xb, sg * r1, yo); g.PL(bl, 't'); g.PL(br, 't');
      g.hatch(prof.concat(br.slice(1), bl.slice().reverse().slice(0, -1)), 'ANSI31', 0);
      const lp = rect(xs0, sg * (r2 - c.b), xs0 + s, sg * r2); g.PL(lp, 'o', true); g.hatch(lp, 'SOLID');
    }
    rmax = r1 + Tt;
  }
  const e = clExt(2 * rmax); g.L([xa - e, 0], [xb + e, 0], 'c');
  if (dims) { const off = Math.max(2.5 * th, 0.12 * d1), ytop = k !== 'c_bore' ? rmax : r1 + Math.max(0.25 * d1, 2.2 * c.a, 4); g.dim([x0, r2], [x0 + m, r2], [x0, ytop + off], 0, ''); g.dim([x0 + m / 2, -r2], [x0 + m / 2, r2], [x0 + m / 2, 0], 90, 'Ø'); }
  return rmax;
}
function keyGeo(g, sp, c, th) {
  const { b, h, L, ch, form } = c, x0 = -L / 2, x1 = L / 2, R = b / 2;
  const outline = inset => { const rr = R - inset, yb = b / 2 - inset; let pts = []; pts = pts.concat(form === 0 || form === 2 ? Geo.arcPts([x0 + R, 0], rr, 90, 270, 18) : [[x0 + inset, yb], [x0 + inset, -yb]]); pts = pts.concat(form === 0 ? Geo.arcPts([x1 - R, 0], rr, 270, 450, 18) : [[x1 - inset, -yb], [x1 - inset, yb]]); return pts; };
  g.PL(outline(0), 'o', true); if (ch > 1e-6) g.PL(outline(ch), 'o', true);
  const e = clExt(L); g.L([x0 - e, 0], [x1 + e, 0], 'c');
  for (const xc of (form === 0 || form === 2 ? [x0 + R] : []).concat(form === 0 ? [x1 - R] : [])) g.L([xc, -R - e * 0.5], [xc, R + e * 0.5], 'c');
  let xe = null;
  if ((sp.view || 0) === 0) { xe = x1 + Math.max(0.3 * b, 3 * th, 6); const pts = [[xe + ch, 0], [xe + b - ch, 0], [xe + b, ch], [xe + b, h - ch], [xe + b - ch, h], [xe + ch, h], [xe, h - ch], [xe, ch]].map(([x, y]) => [x, y - h / 2]); g.PL(pts, 'o', true); g.L([xe + b / 2, -h / 2 - e * 0.5], [xe + b / 2, h / 2 + e * 0.5], 'c'); }
  if (sp.dims) { const off = Math.max(2.5 * th, 0.25 * b); g.dim([x0, -b / 2], [x1, -b / 2], [0, -b / 2 - 1.6 * off], 0, ''); const xr = x0 + (form === 0 || form === 2 ? R : 0); g.dim([xr, b / 2], [xr, -b / 2], [x0 - off, 0], 90, ''); if (xe != null) g.dim([xe + b, -h / 2], [xe + b, h / 2], [xe + b + off, 0], 90, ''); }
}
function ppinGeo(g, sp, c, th) {
  const d = c.d, L = c.L, ch = c.c, r = d / 2;
  g.PL([[ch, r], [L - ch, r], [L, r - ch], [L, -(r - ch)], [L - ch, -r], [ch, -r], [0, -(r - ch)], [0, r - ch]], 'o', true);
  g.L([ch, -r], [ch, r]); g.L([L - ch, -r], [L - ch, r]);
  const e = clExt(L); g.L([-e, 0], [L + e, 0], 'c');
  if ((sp.view || 0) === 0) { const xe = L + Math.max(0.6 * d, 3 * th, 6) + r; g.C([xe, 0], r); g.C([xe, 0], r - ch); cross_(g, xe, 0, r); }
  if (sp.dims) { const off = Math.max(2.5 * th, 0.4 * d); g.dim([0, r], [L, r], [0, r + off], 0, ''); g.dim([L, -r], [L, r], [L + off, 0], 90, 'Ø'); }
}
function swasherGeo(g, sp, c, th) {
  const ri = c.d1 / 2, ro = ri + c.b, s = c.s, h = c.hmin, rm = (ri + ro) / 2, da = Math.max(0.12 * s, 0.05) / 2 / rm / D2R, e = 0.5 * (ro - ri) * Math.tan(12 * D2R) / rm / D2R;
  g.ARC([0, 0], ro, 90 + da - e, 90 - da - e); g.ARC([0, 0], ri, 90 + da + e, 90 - da + e);
  for (const side of [da, -da]) { const ai = (90 - side + e) * D2R, ao = (90 - side - e) * D2R; g.L([ri * Math.cos(ai), ri * Math.sin(ai)], [ro * Math.cos(ao), ro * Math.sin(ao)]); }
  cross_(g, 0, 0, ro);
  if ((sp.view || 0) === 0) {
    const X0 = ro + Math.max(0.3 * ro, 3 * th, 6), k = (h - s) / 360, n = 36, nb = [], nt = [], ft = [], fb = [];
    for (let i = 0; i <= n; i++) { const ph = 180 * i / n, y = ro * Math.cos(ph * D2R); nb.push([X0 + k * ph, y]); nt.push([X0 + k * ph + s, y]); ft.push([X0 + k * (360 - ph) + s, y]); fb.push([X0 + k * (360 - ph), y, k * (360 - ph) > k * ph + s + 1e-9]); }
    g.PL(nb); g.PL(nt); g.PL(ft); const vis = fb.filter(q => q[2]).map(q => [q[0], q[1]]); if (vis.length >= 2) g.PL(vis);
    g.L([X0, ro], [X0 + s, ro]); g.L([X0 + h - s, ro], [X0 + h, ro]);
    const ex = clExt(2 * ro); g.L([X0 - ex, 0], [X0 + h + ex, 0], 'c');
    if (sp.dims) g.dim([X0, ro], [X0 + h, ro], [X0, ro + Math.max(2.5 * th, 0.2 * ro)], 0, '');
  }
}
function pwasherGeo(g, sp, c, th) {
  const r1 = c.d1 / 2, r2 = c.d2 / 2, h = c.h; g.C([0, 0], r1); g.C([0, 0], r2); cross_(g, 0, 0, r2);
  if ((sp.view || 0) === 0) { const X = r2 + Math.max(0.3 * r2, 3 * th, 6); g.PL(rect(X, -r2, X + h, r2), 'o', true); for (const s of [1, -1]) g.L([X, s * r1], [X + h, s * r1], 'h'); const e = clExt(2 * r2); g.L([X - e, 0], [X + h + e, 0], 'c'); if (sp.dims) g.dim([X, r2], [X + h, r2], [X, r2 + Math.max(2.5 * th, 0.2 * r2)], 0, ''); }
  if (sp.dims) g.dim([-r2, 0], [r2, 0], [0, -r2 - Math.max(2.5 * th, 0.2 * r2)], 0, 'Ø');
}
function melemGeo(sp, c, th) {
  const g = new Geo(), k = c.kind, v = sp.view || 0;
  if (k === 'c_shaft' || k === 'c_bore' || k === 'e_ring') {
    if (v === 2) { snapInstalled(g, c, 0, th, sp.dims); return g; }
    const [ylo, yhi, R] = snapFront(g, c);
    if (sp.dims) { const off = Math.max(2.5 * th, 0.12 * R), r3 = c.d3 / 2; g.dim([-r3, 0], [r3, 0], [0, ylo - off], 0, 'Ø'); }
    const gap = Math.max(0.3 * R, 3 * th, 6);
    if (v === 0) { snapSide(g, c, R + gap, ylo, yhi); if (sp.dims) g.dim([R + gap, yhi], [R + gap + c.s, yhi], [R + gap, yhi + Math.max(2.5 * th, 0.12 * R)], 0, ''); }
    else if (v === 3) snapInstalled(g, c, R + gap + installedLen(c) + 2 * th, th, sp.dims);
    return g;
  }
  if (k === 'key') keyGeo(g, sp, c, th); else if (k === 'ppin') ppinGeo(g, sp, c, th); else if (k === 'pwasher') pwasherGeo(g, sp, c, th); else swasherGeo(g, sp, c, th);
  return g;
}
function melemInfo(sp, c) {
  const k = c.kind;
  if (k === 'c_shaft' || k === 'c_bore') return `${c.std} · d1 ${fmt(c.d1)} · 두께 s ${fmt(c.s)} · 자유 ${k === 'c_shaft' ? '안' : '바깥'}지름 d3 ${fmt(c.d3)}\n홈 지름 d2 ${fmt(c.d2)} · 홈 폭 m ${fmt(c.m)} · 가장자리 n ${fmt(c.n)} · 귀 a ${fmt(c.a)} · 구멍 d5 ${fmt(c.d5)}`;
  if (k === 'e_ring') return `${c.std} · 홈 지름 d2 ${fmt(c.d2)} (축 ${fmt(c.lo)} 초과 ~ ${fmt(c.hi)} 이하) · 두께 s ${fmt(c.s)} · 바깥 d3 ${fmt(c.d3)}\n홈 폭 m ${fmt(c.m)} · 입구 a ${fmt(c.a)}`;
  if (k === 'key') return `${c.std} · 키 ${c.b} × ${c.h} × ${fmt(c.L)} (${['A형 양 끝 둥근', 'B형 양 끝 네모', 'C형 한쪽 둥근'][c.form]}) · 축 지름 ${c.lo} 초과 ~ ${c.hi} 이하\n축 키홈 깊이 t1 ${fmt(c.t1)} · 구멍 키홈 깊이 t2 ${fmt(c.t2)} · 모따기 ${fmt(c.ch)}`;
  if (k === 'ppin') return `${c.std} · 평행 핀 Ø${fmt(c.d)} × ${fmt(c.L)} · 모따기 c ≈ ${fmt(c.c)}`;
  if (k === 'pwasher') return `${c.std} · ${c.name} 안지름 ${fmt(c.d1)} · 바깥지름 ${fmt(c.d2)} · 두께 ${fmt(c.h)}`;
  return `${c.std} · ${c.name} 안지름 ${fmt(c.d1)} · 바깥지름 ${fmt(c.d2)} · 폭 b ${fmt(c.b)} · 두께 s ${fmt(c.s)} · 자유 높이 ${fmt(c.hmin)}~${fmt(c.hmax)}`;
}

// ================================================================== 깊은 홈 볼 베어링 (KS B 2023, 60 · 62 · 63 계열)
const BCODES = ['00', '01', '02', '03'].concat(Array.from({ length: 17 }, (_, i) => String(i + 4).padStart(2, '0')));
const boreOf = c => ({ '00': 10, '01': 12, '02': 15, '03': 17 })[c] || parseInt(c, 10) * 5;
function rOf(D, B) { const t = Math.min(B, (D - 10) / 3); for (const [lim, r] of [[9, 0.3], [12, 0.6], [17, 1.0], [22, 1.1], [30, 1.5], [40, 2.0], [1e9, 2.1]]) if (t <= lim) return r; return 2.1; }
function bearingDims(series, code) { const i = BCODES.indexOf(code), [D, B] = { 0: T.S60, 2: T.S62, 3: T.S63 }[series.slice(-1)][i]; return { series, code, d: boreOf(code), D, B, r: rOf(D, B) }; }
const bearingName = (sp, c) => `${c.series}${c.code}${['', 'ZZ', '2RS'][sp.seal || 0]}`;
function chamferRect(x0, y0, x1, y1, c, corners) { const pts = []; c = Math.max(0, Math.min(c, 0.3 * (x1 - x0), 0.3 * (y1 - y0))); for (const [key, [x, y], [a1, b1], [a2, b2]] of [['ll', [x0, y0], [0, 1], [1, 0]], ['lr', [x1, y0], [-1, 0], [0, 1]], ['ur', [x1, y1], [0, -1], [-1, 0]], ['ul', [x0, y1], [1, 0], [0, -1]]]) { if (corners.includes(key) && c > 1e-9) pts.push([x + a1 * c, y + b1 * c], [x + a2 * c, y + b2 * c]); else pts.push([x, y]); } return pts; }
function groove(xm, yc, rg, yland, n, up) {
  n = n || 10; const h = yland - yc; if (Math.abs(h) >= rg) return []; const w = Math.sqrt(rg * rg - h * h), pts = [];
  let a1 = Math.atan2(h, w), a2 = Math.atan2(h, -w);
  if (!up) { a1 = Math.atan2(h, -w); a2 = Math.atan2(h, w); if (a2 < a1) a2 += 2 * Math.PI; }
  for (let i = 0; i <= n; i++) { const a = a1 + (a2 - a1) * i / n; pts.push([xm + rg * Math.cos(a), yc + rg * Math.sin(a)]); }
  return pts;
}
function bearingHalf(c, sp, s) {
  const d = c.d, D = c.D, r = c.r, B = c.B, f = pts => pts.map(([x, y]) => [x, s * y]);
  const Rp = (D + d) / 4, Dw = 0.32 * (D - d), ro = Rp + 0.30 * Dw, ri = Rp - 0.30 * Dw, rg = 0.53 * Dw, xm = B / 2;
  const ringO = [[0, D / 2 - r], [r, D / 2], [B - r, D / 2], [B, D / 2 - r], [B, ro]].concat(groove(xm, Rp, rg, ro, 10, true), [[0, ro]]);
  const ringI = [[0, d / 2 + r], [0, ri]].concat(groove(xm, Rp, rg, ri, 10, false), [[B, ri], [B, d / 2 + r], [B - r, d / 2], [r, d / 2]]);
  const lines = []; if (sp.seal) for (const x of [0.08 * B, 0.92 * B]) lines.push(f([[x, ri + 0.05 * Dw], [x, ro - 0.02 * Dw]]));
  return { rings: [f(ringO), f(ringI)], ball: [[xm, s * Rp], Dw / 2], lines, Rp };
}
function bearingGeo(sp, c, th) {
  const g = new Geo(), mode = sp.draw == null ? 1 : sp.draw, views = sp.views || 0, d = c.d, D = c.D, W = c.B, x0 = 0;
  if (views === 0) {
    const cx = -(D / 2 + Math.max(0.3 * D, 12)); g.C([cx, 0], D / 2); g.C([cx, 0], d / 2);
    if (mode === 1) { const Dw = 0.32 * (D - d), Rp = (D + d) / 4; g.C([cx, 0], Rp + 0.30 * Dw); g.C([cx, 0], Rp - 0.30 * Dw); g.C([cx, 0], Rp, 'c'); }
    const e = clExt(D); g.L([cx - D / 2 - e, 0], [cx + D / 2 + e, 0], 'c'); g.L([cx, -D / 2 - e], [cx, D / 2 + e], 'c');
  }
  for (const s of [1, -1]) {
    if (mode === 0) { const y0 = d / 2, y1 = D / 2; g.PL([[x0, s * y0], [x0 + W, s * y0], [x0 + W, s * y1], [x0, s * y1]], 'o', true); const xm = x0 + W / 2, ym = (y0 + y1) / 2, a = 0.32 * Math.min(W, y1 - y0); g.L([xm - a, s * ym], [xm + a, s * ym]); g.L([xm, s * (ym - a)], [xm, s * (ym + a)]); }
    else { const h = bearingHalf(c, sp, s); h.rings.forEach((poly, i) => { g.PL(poly, 'o', true); g.hatch(poly, 'ANSI31', i ? 90 : 0); }); g.C(h.ball[0], h.ball[1]); for (const ln of h.lines) g.L(ln[0], ln[1]); }
  }
  const e = clExt(D); g.L([x0 - e, 0], [x0 + W + e, 0], 'c');
  if (sp.dims) { const off = Math.max(0.15 * D, 4 * th); g.dim([x0, -D / 2], [x0 + W, -D / 2], [x0, -D / 2 - off], 0, ''); g.dim([x0 + W, -D / 2], [x0 + W, D / 2], [x0 + W + off * 1.6, 0], 90, 'Ø'); g.dim([x0 + W, -d / 2], [x0 + W, d / 2], [x0 + W + off * 0.8, 0], 90, 'Ø'); }
  return g;
}

// ================================================================== 평기어 (인벌류트, KS B ISO 54)
const inv = a => Math.tan(a) - a;
function keyForBore(d) { for (const [lo, hi, b, h, t1, t2] of T.KEYS) if (lo < d && d <= hi) return { b, h, t1, t2 }; return null; }
function gearCalc(sp) {
  const m = sp.m, z = Math.round(sp.z), x = sp.x || 0, an = (sp.alpha || 20) * D2R, at = an, d = z * m, db = d * Math.cos(at), ha = m * (1 + x), hf = m * (1.25 - x), da = d + 2 * ha, df = d - 2 * hf;
  const st = m * (Math.PI / 2 + 2 * x * Math.tan(an)), c = { m, z, x, an, at, d, db, ha, hf, da, df, h: ha + hf, st, p: Math.PI * m, warn: [] };
  const f = x / z, kk = z / Math.PI * (Math.sqrt(Math.max((1 + 2 * f) ** 2 - Math.cos(an) ** 2, 0)) / Math.cos(an) - inv(an) - 2 * f * Math.tan(an)) + 0.5, kw = Math.max(2, Math.round(kk));
  c.k = kw; c.W = m * Math.cos(an) * (Math.PI * (kw - 0.5) + z * inv(at)) + 2 * x * m * Math.sin(an);
  const zmin = 2 * (1 - x) / Math.sin(at) ** 2; c.zmin = zmin;
  if (z < zmin - 1e-9) c.warn.push(`언더컷: 잇수 ${z} < 한계 ${zmin.toFixed(1)} → 전위 x ≥ ${(1 - z * Math.sin(at) ** 2 / 2).toFixed(3)} 권장`);
  if (da > db) { const aa = Math.acos(Math.min(1, db / da)), sa = da * (st / d + inv(at) - inv(aa)); c.sa = sa; if (sa <= 0) c.warn.push('이끝이 뾰족해짐 (이끝 두께 0 이하) → 전위를 줄이세요'); else if (sa < 0.25 * m) c.warn.push(`이끝 두께 ${fmt(sa)} 가 얇음 (0.25 m 미만)`); }
  if (sp.bore > 0) { const key = sp.key ? keyForBore(sp.bore) : null; c.key = key; const top = sp.bore / 2 + (key ? key.t2 : 0); if (top >= df / 2 - 1e-9) c.warn.push(`축 구멍${key ? '(키홈 포함)' : ''}이 이뿌리원보다 큼`); if (sp.key && !key) c.warn.push(`축 지름 ${fmt(sp.bore)} 은 키 표(6~130)에 없음 → 키홈 생략`); }
  return c;
}
function involuteOutline(c, nFlank) {
  nFlank = nFlank || 12;
  const z = c.z, d = c.d, rb = c.db / 2, ra = c.da / 2, rf = c.df / 2, at = c.at, psi = c.st / d, th = rr => psi + inv(at) - inv(Math.acos(Math.min(1, rb / rr))), r0 = Math.max(rb, rf);
  let rtop = ra; if (th(ra) <= 0) { let lo = r0, hi = ra; for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; if (th(mid) > 0) lo = mid; else hi = mid; } rtop = lo; }
  const radii = []; for (let i = 0; i <= nFlank; i++) radii.push(r0 + (rtop - r0) * (i / nFlank) ** 1.5);
  const pts = [], step = 360 / z, tRoot = th(r0);
  for (let i = 0; i < z; i++) {
    const ca = (90 + i * step) * D2R;
    if (rf < rb - 1e-9) pts.push([rf * Math.cos(ca - tRoot), rf * Math.sin(ca - tRoot)]);
    for (const rr of radii) { const a = ca - th(rr); pts.push([rr * Math.cos(a), rr * Math.sin(a)]); }
    const ta = th(rtop); for (let j = 1; j < 3; j++) { const a = ca - ta + 2 * ta * j / 3; pts.push([rtop * Math.cos(a), rtop * Math.sin(a)]); }
    for (const rr of radii.slice().reverse()) { const a = ca + th(rr); pts.push([rr * Math.cos(a), rr * Math.sin(a)]); }
    if (rf < rb - 1e-9) pts.push([rf * Math.cos(ca + tRoot), rf * Math.sin(ca + tRoot)]);
    const a0 = ca + tRoot, a1 = (90 + (i + 1) * step) * D2R - tRoot; for (let j = 1; j < 4; j++) { const a = a0 + (a1 - a0) * j / 4; pts.push([rf * Math.cos(a), rf * Math.sin(a)]); }
  }
  return pts;
}
function boreFront(g, sp, c) {
  const bore = sp.bore || 0; if (bore <= 0) return; const rb = bore / 2, key = c.key;
  if (key) { const hw = key.b / 2; if (hw < rb) { const yk = Math.sqrt(rb * rb - hw * hw), phi = Math.asin(hw / rb) / D2R; g.ARC([0, 0], rb, 90 + phi, 90 - phi); const top = rb + key.t2; g.PL([[hw, yk], [hw, top], [-hw, top], [-hw, yk]]); return; } }
  g.C([0, 0], rb);
}
function gearGeo(sp, c, th) {
  const g = new Geo(), views = sp.views || 0, ra = c.da / 2, r = c.d / 2, rf = c.df / 2, ext = clExt(c.da);
  if (views === 0 || views === 1) {
    if ((sp.profile || 0) === 0) { g.PL(involuteOutline(c), 'o', true); g.C([0, 0], r, 'c'); } else { g.C([0, 0], ra); g.C([0, 0], r, 'c'); g.C([0, 0], rf, 't'); }
    boreFront(g, sp, c); g.L([-ra - ext, 0], [ra + ext, 0], 'c'); g.L([0, -ra - ext], [0, ra + ext], 'c');
  }
  if (views === 0 || views === 2) {
    const x0 = views === 0 ? ra + Math.max(0.35 * c.da, 15) : 0, b = sp.b || 10 * c.m, has = (sp.bore || 0) > 0, ytop = has ? sp.bore / 2 + (c.key ? c.key.t2 : 0) : 0, ybot = has ? sp.bore / 2 : 0, xr = x0 + b;
    for (const s of [1, -1]) { g.L([x0, s * ra], [xr, s * ra]); g.L([x0, s * rf], [xr, s * rf]); }
    if (has) { g.L([x0, ytop], [x0, ra]); g.L([x0, -ybot], [x0, -ra]); g.L([x0, ytop], [xr, ytop]); g.L([x0, -ybot], [xr, -ybot]); g.L([xr, ytop], [xr, ra]); g.L([xr, -ybot], [xr, -ra]); }
    else { g.L([x0, -ra], [x0, ra]); g.L([xr, -ra], [xr, ra]); }
    for (const [s, yIn] of [[1, ytop], [-1, ybot]]) g.hatch([[x0, yIn], [x0, rf], [xr, rf], [xr, yIn]].map(([x, y]) => [x, s * y]));
    for (const s of [1, -1]) g.L([x0 - ext, s * r], [xr + ext, s * r], 'c');
    g.L([x0 - ext, 0], [xr + ext, 0], 'c');
    if (sp.dims) { const off = Math.max(0.12 * c.da, 6); g.dim([x0, -ra], [x0, ra], [x0 - off, 0], 90, 'Ø'); g.dim([x0, ra], [xr, ra], [x0, ra + off], 0, ''); if (has) g.dim([xr, -ybot], [xr, ybot], [xr + off * 0.7, 0], 90, 'Ø'); }
  }
  return g;
}
function gearInfo(sp, c) {
  return `모듈 ${fmt(c.m)} · 잇수 ${c.z} · 압력각 ${fmt(c.an / D2R)}° · 전위 ${fmt(c.x)}\n피치원 Ø${fmt(c.d)} · 이끝원 Ø${fmt(c.da)} · 이뿌리원 Ø${fmt(c.df)} · 기초원 Ø${fmt(c.db)} · 전체 이 높이 ${fmt(c.h)}\n걸치기 이 두께 W = ${fmt(c.W, 3)} (걸치기 잇수 ${c.k})${c.key ? ` · 키홈 ${c.key.b} × t2 ${fmt(c.key.t2)}` : ''}${c.warn.length ? '\n⚠ ' + c.warn.join('\n⚠ ') : ''}`;
}

// ================================================================== 키홈 (KEYWAY) - 원을 고르고 방향
class KeywayTool extends HJ.Tool {
  constructor(app) { super(app); this.circ = null; this.hub = !!app.settings.kwHub; this.dims = app.settings.kwDims !== false; }
  wants() { return this.circ ? 'point' : 'ent'; }
  accepts(e) { return e.t === 'CIRCLE'; }
  prompt() {
    const o = [['S', '축 키홈'], ['H', '구멍 키홈'], ['D', this.dims ? '치수 넣음' : '치수 안 넣음']];
    if (!this.circ) return { t: `축 또는 구멍의 원 고르기 (${this.hub ? '구멍' : '축'} 키홈)`, opts: o, sel: this.hub ? 'H' : 'S' };
    const k = this.circ.k; return { t: `Ø${fmt(2 * this.circ.r)} → 키 ${k[0]}×${k[1]}, t1 ${k[2]}, t2 ${k[3]} · 키홈 방향 (점, Enter = 위)`, opts: o, sel: this.hub ? 'H' : 'S' };
  }
  option(k) { if (k === 'S' || k === 'H') { this.hub = k === 'H'; this.app.settings.kwHub = this.hub; } else if (k === 'D') { this.dims = !this.dims; this.app.settings.kwDims = this.dims; } this.app.saveSettings(); }
  pick(e) {
    if (!e || e.t !== 'CIRCLE') { this.app.toast('원(CIRCLE)을 골라 주세요'); return; }
    const d = 2 * e.r; let k = null; for (const [lo, hi, b, h, t1, t2] of T.KEYS) if (lo < d && d <= hi + 1e-9) k = [b, h, t1, t2];
    if (!k) { this.app.toast(`KS B 1311 표(지름 6~130 mm)에 없는 지름입니다: Ø${fmt(d)}`); return; }
    this.circ = { e, c: P(e.c.x, e.c.y), r: e.r, k };
  }
  geom(u) {
    const { c, r, k } = this.circ, [b, , t1, t2] = k, n = P(-u.y, u.x), w = b / 2; if (w >= r) return null;
    const s = Math.sqrt(r * r - w * w), bot = this.hub ? r + t2 : r - t1, Pt = (t, q) => P(c.x + u.x * t + n.x * q, c.y + u.y * t + n.y * q);
    const lines = [[Pt(s, w), Pt(bot, w)], [Pt(bot, w), Pt(bot, -w)], [Pt(bot, -w), Pt(s, -w)]], aSide = Math.atan2(u.y, u.x) / D2R, half = Math.atan2(w, s) / D2R;
    return { lines, a0: aSide + half, a1: aSide - half + 360, bot, Pt };
  }
  dirTo(p) { const v = sub(p, this.circ.c), L = Math.hypot(v.x, v.y); return L > 1e-9 ? P(v.x / L, v.y / L) : P(0, 1); }
  point(p) { if (this.circ) this.make(this.dirTo(p)); }
  end() { if (this.circ) this.make(P(0, 1)); else this.done(); }
  preview() { if (!this.circ || !this.cur) return []; const g = this.geom(this.dirTo(this.cur)); return g ? g.lines.map(([a, b]) => ent('LINE', { a, b })) : []; }
  make(u) {
    const g = this.geom(u); if (!g) { this.app.toast('원이 너무 작습니다'); return; }
    const e = this.circ.e, at = { layer: e.layer, color: e.color, lt: e.lt, lw: e.lw }, doc = this.doc, [b, kh, t1, t2] = this.circ.k, r = this.circ.r;
    doc.begin('키홈');
    doc.add(ent('ARC', Object.assign({ c: this.circ.c, r, a1: HJ.V.normD(g.a0), a2: HJ.V.normD(g.a1) }, at)));
    for (const [a, b2] of g.lines) doc.add(ent('LINE', Object.assign({ a, b: b2 }, at)));
    if (this.dims) {
      try {
        const th = this.app.settings.textH || 2.5, rot = Math.atan2(u.y, u.x) / D2R - 90;
        const p1 = g.Pt(g.bot, b / 2), p2 = g.Pt(g.bot, -b / 2), off = this.hub ? 2.5 * th : (r - g.bot) + 2.5 * th, loc = g.Pt(g.bot + off, 0);
        const d1 = HJ.Dim.linear(doc, p1, p2, loc, 'h'); d1.ang = HJ.V.normD(rot); d1.p10 = P(loc.x, loc.y); HJ.Dim.regen(doc, d1, true); doc.add(d1);
        const q1 = g.Pt(-r, 0), q2 = g.Pt(g.bot, 0), l2 = g.Pt(0, -(r + 3 * th)), d2 = HJ.Dim.linear(doc, q1, q2, l2, 'h'); d2.ang = HJ.V.normD(rot + 90); d2.p10 = P(l2.x, l2.y); HJ.Dim.regen(doc, d2, true); doc.add(d2);
      } catch (er) { console.warn(er); }
    }
    doc.remove(e); doc.commit(); this.app.redraw(true);
    this.app.toast(`${this.hub ? '구멍' : '축'} 키홈: 폭 ${b} (KS B 1311, 키 ${b}×${kh}), ${this.hub ? 'd+t2' : 'd-t1'} = ${fmt(this.hub ? 2 * r + t2 : 2 * r - t1)}`, 4000);
    this.done();
  }
}

// ================================================================== 창 (설정 · 미리 계산) → 놓기
function sheetForm(app, title, rows, calc, ok) {
  const html = rows.map(r => {
    if (r.sec) return `<div class="sec">${esc(r.sec)}</div>`;
    const id = 'mf_' + r.id;
    if (r.type === 'select') return `<div class="fld" data-row="${r.id}"><label for="${id}">${esc(r.label)}</label><select id="${id}">${r.opts.map(([l, v]) => `<option value="${esc(v)}"${String(v) === String(r.val) ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select></div>`;
    if (r.type === 'check') return `<label class="chk" data-row="${r.id}"><input type="checkbox" id="${id}"${r.val ? ' checked' : ''}> ${esc(r.label)}</label>`;
    return `<div class="fld" data-row="${r.id}"><label for="${id}">${esc(r.label)}</label><input id="${id}" inputmode="decimal" value="${esc(r.val == null ? '' : r.val)}"></div>`;
  }).join('') + `<label class="chk"><input type="checkbox" id="mf__blk"${app.settings.mechBlock !== false ? ' checked' : ''}> 블록 하나로 묶기 (한 번에 고르고 옮김)</label><pre id="mf__info" class="note" style="white-space:pre-wrap;font:13px/1.45 ui-monospace,Menlo,monospace;margin:10px 0 0"></pre>`;
  app.sheet(title, html, [['취소', ''], ['놓기', 'pri', () => { const v = read(); app.settings.mechBlock = document.getElementById('mf__blk').checked; app.saveSettings(); try { const r = calc(v); if (r.err) { app.toast(r.err); return false; } } catch (e) { app.toast(e.message); return false; } setTimeout(() => ok(v), 30); }]]);
  const read = () => { const o = {}; for (const r of rows) { if (!r.id) continue; const el = document.getElementById('mf_' + r.id); if (!el) continue; o[r.id] = r.type === 'check' ? el.checked : r.type === 'select' ? el.value : parseFloat(el.value); } return o; };
  const upd = (changed) => {
    const v = read(); let res;
    for (const r of rows) if (r.id && r.refresh && changed !== r.id) { const opts = r.refresh(v); if (opts) { const el = document.getElementById('mf_' + r.id); const cur = el.value; el.innerHTML = opts.map(([l, x]) => `<option value="${esc(x)}">${esc(l)}</option>`).join(''); el.value = opts.some(o => String(o[1]) === cur) ? cur : (r.pick ? r.pick(v, opts) : opts[0][1]); } }
    const v2 = read();
    for (const r of rows) if (r.id && r.show) { const el = document.querySelector(`[data-row="${r.id}"]`); if (el) el.style.display = r.show(v2) ? '' : 'none'; }
    for (const r of rows) if (r.id && r.auto && changed !== r.id) { const val = r.auto(v2, changed); if (val != null) document.getElementById('mf_' + r.id).value = val; }
    try { res = calc(read()); } catch (e) { res = { info: '⚠ ' + e.message }; }
    document.getElementById('mf__info').textContent = res.err ? '⚠ ' + res.err : (res.info || '');
  };
  for (const r of rows) if (r.id) { const el = document.getElementById('mf_' + r.id); if (el) el.addEventListener(r.type === 'select' || r.type === 'check' ? 'change' : 'input', () => upd(r.id)); }
  upd(null);
}
const S = app => (app.settings.mech = app.settings.mech || {});
const remember = (app, key, v) => { S(app)[key] = v; app.saveSettings(); };
const TH = app => app.settings.textH || 2.5;

function holeStart(app) {
  const st = S(app).hole || { kind: 0, size: 'M6', grade: 1, tapDepth: 12, drillDepth: 15, csAng: 90, thick: 10, dia: 5, view: 'plan', cl: true, note: true };
  const rows = [
    { id: 'kind', label: '구멍 종류', type: 'select', opts: HOLE_KINDS.map((n, i) => [n, i]), val: st.kind },
    { id: 'size', label: '호칭', type: 'select', opts: sizeKeys(T.METRIC).map(k => [k, k]), val: st.size, show: v => +v.kind !== 4 },
    { id: 'grade', label: '관통 구멍 등급', type: 'select', opts: [['1급 (정밀)', 0], ['2급 (보통)', 1], ['3급 (거침)', 2]], val: st.grade, show: v => +v.kind === 1 },
    { id: 'dia', label: '드릴 지름', type: 'num', val: st.dia, show: v => +v.kind === 4 },
    { id: 'tapDepth', label: '나사 깊이 (0 = 관통)', type: 'num', val: st.tapDepth, show: v => +v.kind === 0 },
    { id: 'drillDepth', label: '드릴 깊이 (0 = 관통)', type: 'num', val: st.drillDepth },
    { id: 'csAng', label: '접시 각도', type: 'select', opts: ['90', '82', '100', '120', '60'].map(a => [a + '°', a]), val: st.csAng, show: v => +v.kind === 3 },
    { id: 'view', label: '그리는 모양', type: 'select', opts: [['위에서 본 모양 (원) - 구멍 중심을 여러 번 누름', 'plan'], ['옆 단면 · 절단도 (실선) - 입구 가운데 → 재료 쪽 방향', 'cut'], ['옆 모양 · 측면도 (숨은선)', 'hidden']], val: st.view },
    { id: 'thick', label: '판 두께 (관통 구멍 옆 모양)', type: 'num', val: st.thick, show: v => v.view !== 'plan' },
    { id: 'cl', label: '중심선', type: 'check', val: st.cl },
    { id: 'note', label: '구멍 지시 (끝낸 뒤 지시선 위치를 누름)', type: 'check', val: st.note, show: v => v.view === 'plan' },
  ];
  const mk = v => { const s = Object.assign({}, v, { kind: +v.kind, grade: +v.grade, csAng: +v.csAng }); return holeSpec(s); };
  const calc = v => { const sp = mk(v); if (!(sp.hole > 0)) return { err: '구멍 지름을 넣어 주세요' }; if (sp.kind === 0 && sp.tap_depth > 0 && sp.drill_depth > 0 && sp.drill_depth < sp.tap_depth) return { err: '드릴 깊이가 나사 깊이보다 얕습니다' }; return { info: holeNote(sp, 1) + `\n구멍 Ø${fmt(sp.hole)}${sp.kind === 0 ? ` · 나사 바깥지름 ${fmt(sp.major)} (3/4 가는 원)` : ''}` }; };
  sheetForm(app, '구멍 마법사 (HOLE)', rows, calc, v => {
    remember(app, 'hole', v); const sp = mk(v), plan = sp.view === 'plan';
    const built = { g: plan ? holePlan(sp) : holeSection(sp), label: '구멍 ' + holeNote(sp, 1).split('\n')[0], block: `HOLE_${sp.size}_${sp.kind}_${sp.view}` };
    const centers = [];
    const t = new PlaceTool(app, () => built, {
      repeat: plan, noAngle: plan, hint: plan ? '구멍 중심' : '입구 가운데 → 재료 쪽',
      after: (tool, o) => centers.push(o), again: () => holeStart(app),
      onEnd: plan && v.note ? () => { if (centers.length) noteLeader(app, centers, sp); } : null,
    });
    t._cmd = 'HOLE'; t._name = '구멍'; app.escape(true); app.setToolObj(t);
  });
}
function noteLeader(app, centers, sp) {   // 구멍 지시: 첫 구멍 가장자리 → 누른 곳
  const R = Math.max(sp.hole, sp.kind === 0 ? sp.major : 0, sp.cb_d || 0, sp.cs_d || 0) / 2, c = centers[0], txt = holeNote(sp, centers.length);
  const t = new (class extends HJ.Tool {
    prompt() { return { t: '구멍 지시 글자 위치 (Enter = 넣지 않음)', inp: 'pt' }; }
    point(p) {
      const u = sub(p, c), L = Math.hypot(u.x, u.y) || 1, a = P(c.x + u.x / L * R, c.y + u.y / L * R), h = TH(app), right = p.x >= c.x, land = P(p.x + (right ? h * 1.5 : -h * 1.5), p.y), lay = app.autoLayer('leader');
      this.tx('구멍 지시', () => { this.add(ent('LEADER', { pts: [a, P(p.x, p.y), land], arrow: true }), lay); this.add(ent('MTEXT', { p: P(land.x + (right ? h * 0.3 : -h * 0.3), land.y), h, w: 0, attach: right ? 4 : 6, rot: 0, s: txt.replace(/\n/g, '\\P'), style: 'HJ_KOR' }), lay); });
      this.done();
    }
    preview() { if (!this.cur) return []; const u = sub(this.cur, c), L = Math.hypot(u.x, u.y) || 1; return [ent('LINE', { a: P(c.x + u.x / L * R, c.y + u.y / L * R), b: this.cur })]; }
  })(app);
  t._cmd = 'HOLE'; t._name = '구멍 지시'; app.setToolObj(t);
}
function boltStart(app, head) {
  const st = Object.assign({ part: 'bolt', head: 'hex', size: 'M10', l: 40, grip: 20, w_head: false, w_nut: true, thin: false, full: false, old_s: false, view: 'side', end: 'head', faces: 3, plate_mode: 0, cl: true }, S(app).bolt || {}, head ? { head } : {});
  const rows = [
    { id: 'part', label: '부품', type: 'select', opts: [['볼트', 'bolt'], ['너트', 'nut'], ['볼트 + 너트 체결', 'set']], val: st.part },
    { id: 'head', label: '볼트 머리', type: 'select', opts: HEADS.map(([k, n]) => [n, k]), val: st.head, show: v => v.part !== 'nut' },
    { id: 'size', label: '호칭', type: 'select', opts: headSizes(st.part === 'nut' ? 'hex' : st.head).map(k => [k, k]), val: st.size, refresh: v => headSizes(v.part === 'nut' ? 'hex' : v.head).map(k => [k, k]) },
    { id: 'l', label: '볼트 길이 l (머리 밑부터, 접시머리는 윗면부터)', type: 'select', opts: T.BOLT_LENGTHS.map(x => [String(x), x]), val: st.l, show: v => v.part !== 'nut' },
    { id: 'grip', label: '조임 두께 (판 두께 합)', type: 'num', val: st.grip, show: v => v.part === 'set' },
    { id: 'w_head', label: '머리 밑 와셔', type: 'check', val: st.w_head, show: v => v.part !== 'nut' },
    { id: 'w_nut', label: '너트 밑 와셔', type: 'check', val: st.w_nut, show: v => v.part !== 'bolt' },
    { id: 'thin', label: '낮은 너트', type: 'check', val: st.thin, show: v => v.part !== 'bolt' },
    { id: 'full', label: '온나사 (머리 밑까지 나사)', type: 'check', val: st.full, show: v => v.part !== 'nut' },
    { id: 'plate_mode', label: '체결 시 판 속 볼트', type: 'select', opts: [['보이게 (실선)', 0], ['숨은선', 1], ['그리지 않음', 2]], val: st.plate_mode, show: v => v.part === 'set' },
    { id: 'view', label: '모양', type: 'select', opts: [['옆 모양 (축 방향 = 방향 각도)', 'side'], ['끝에서 본 모양', 'end']], val: st.view },
    { id: 'end', label: '끝에서 볼 쪽', type: 'select', opts: [['머리 쪽', 'head'], ['나사 끝 · 너트 쪽', 'tip']], val: st.end, show: v => v.view === 'end' && v.part !== 'nut' },
    { id: 'faces', label: '육각 보이는 면', type: 'select', opts: [['모서리 쪽 3면 (폭 e)', 3], ['맞변 2면 (폭 s)', 2]], val: st.faces },
    { id: 'old_s', label: '옛 규격 맞변 (M10 17 · M12 19 · M14 22)', type: 'check', val: st.old_s, show: v => ['M10', 'M12', 'M14'].includes(v.size) && (v.part === 'nut' || v.head === 'hex') },
    { id: 'cl', label: '중심선', type: 'check', val: st.cl },
  ];
  const mk = v => Object.assign({}, v, { l: +v.l, faces: +v.faces, plate_mode: +v.plate_mode, grip: +v.grip || 0 });
  const calc = v => {
    const sp = mk(v), D = boltDimsSp(sp); let info = boltName(sp) + '\n';
    if (sp.part !== 'nut') { const [b, full] = boltThread(sp, D); info += `나사 지름 ${fmt(D.d)} · 피치 ${fmt(D.P)} · 골지름 ${fmt(D.d3, 2)} · 나사 길이 ${full ? '온나사' : fmt(b)}\n`; info += isRound(sp) ? `머리 지름 ${fmt(D.dk)} · 머리 높이 ${fmt(D.sk)}${D.ss ? ` · 육각 구멍 ${fmt(D.ss)}` : ''}` : `머리 맞변 ${fmt(D.s)} · 대각 ${fmt(D.e, 2)} · 머리 높이 ${fmt(D.k)}`; }
    if (sp.part !== 'bolt') info += `${sp.part === 'nut' ? '' : '\n'}너트 맞변 ${fmt(D.s)} · 높이 ${fmt(sp.thin ? D.m2 : D.m)}${sp.w_nut ? ` · 와셔 Ø${fmt(D.d1)}/Ø${fmt(D.d2)} × ${fmt(D.hw)}` : ''}`;
    if (sp.part === 'set') { const [need, L] = recommendLength(sp.size, sp.grip, sp.w_head, sp.w_nut, sp.thin); info += `\n필요 길이 ${fmt(need)} → 추천 표준 길이 ${L}${sp.l < need - 1e-9 ? '  ⚠ 지금 길이가 짧음' : ''}`; }
    return { info };
  };
  sheetForm(app, '볼트 · 너트 (KS B 1002 · 1003 · 1012)', rows, calc, v => {
    remember(app, 'bolt', v); const sp = mk(v);
    const built = { g: sp.view === 'side' ? boltSide(sp) : boltEnd(sp), label: boltName(sp), block: (sp.part === 'nut' ? `NUT_${sp.size}` : `${{ hex: 'BOLT', socket: 'SHCS', csk: 'CSKS', button: 'BHCS', pan_x: 'PANX', pan_s: 'PANS' }[headKind(sp)]}${sp.part === 'set' ? 'SET' : ''}_${sp.size}x${fmt(sp.l)}`) + (sp.view === 'end' ? '_END' : '') };
    const t = new PlaceTool(app, () => built, { hint: sp.view === 'side' ? (sp.part === 'set' ? '머리 쪽 조임면 가운데' : '머리 자리면 가운데') : '중심', again: () => boltStart(app) });
    t._cmd = 'BOLT'; t._name = '볼트'; app.escape(true); app.setToolObj(t);
  });
}
function melemStart(app, kind0) {
  const st = Object.assign({ kind: 'c_shaft', size: '20', l: '', form: 0, view: 0, dims: true }, S(app).melem || {}, kind0 ? { kind: kind0, size: melemDefault(kind0) } : {});
  const rows = [
    { id: 'kind', label: '종류', type: 'select', opts: MELEM_KINDS.map(([k, n]) => [n, k]), val: st.kind },
    { id: 'size', label: '호칭', type: 'select', opts: melemSizes(st.kind).map(([l, v]) => [l, v]), val: st.size, refresh: v => melemSizes(v.kind), pick: v => melemDefault(v.kind) },
    { id: 'form', label: '모양', type: 'select', opts: [['A형 (양 끝 둥근) / 보통 와셔 (ISO 7089)', 0], ['B형 (양 끝 네모) / 큰 와셔 (ISO 7093)', 1], ['C형 (한쪽 둥근)', 2]], val: st.form, show: v => v.kind === 'key' || v.kind === 'pwasher' },
    { id: 'l', label: '길이 (빈칸 = 추천)', type: 'num', val: st.l, show: v => needsLen(v.kind) },
    { id: 'view', label: '그릴 뷰', type: 'select', opts: (MELEM_VIEWS[st.kind] || []).map((n, i) => [n, i]), val: st.view, refresh: v => (MELEM_VIEWS[v.kind] || []).map((n, i) => [n, i]) },
    { id: 'dims', label: '치수 넣기', type: 'check', val: st.dims },
  ];
  const mk = v => Object.assign({}, v, { form: +v.form, view: +v.view, l: isFinite(v.l) && v.l > 0 ? v.l : 0 });
  const calc = v => { const sp = mk(v), c = melemCalc(sp); return { info: melemInfo(sp, c) + (c.warn.length ? '\n⚠ ' + c.warn.join('\n⚠ ') : '') }; };
  sheetForm(app, '기계요소 (멈춤링 · 키 · 핀 · 와셔)', rows, calc, v => {
    remember(app, 'melem', v); const sp = mk(v), c = melemCalc(sp);
    const name = MELEM_KINDS.find(k => k[0] === sp.kind)[1].replace(/ \(.*\)$/, '');
    const built = { g: melemGeo(sp, c, TH(app)), label: `${name} ${sp.size}`, block: `${sp.kind.toUpperCase()}_${sp.size}` };
    const t = new PlaceTool(app, () => built, { hint: sp.view === 2 ? '홈 왼쪽 면 축 위' : '중심', again: () => melemStart(app) });
    t._cmd = 'MELEM'; t._name = name; app.escape(true); app.setToolObj(t);
  });
}
function bearingStart(app) {
  const st = Object.assign({ series: '62', code: '04', seal: 0, draw: 1, views: 0, dims: true }, S(app).bearing || {});
  const rows = [
    { id: 'series', label: '계열 (깊은 홈 볼 베어링)', type: 'select', opts: [['60 계열 (특경)', '60'], ['62 계열 (경)', '62'], ['63 계열 (중)', '63']], val: st.series },
    { id: 'code', label: '안지름 번호', type: 'select', opts: BCODES.map(c => [`${c}  (안지름 ${boreOf(c)})`, c]), val: st.code },
    { id: 'seal', label: '실드', type: 'select', opts: [['개방형', 0], ['ZZ (양쪽 실드)', 1], ['2RS (양쪽 고무 실)', 2]], val: st.seal },
    { id: 'draw', label: '그리는 법', type: 'select', opts: [['상세 단면 (궤도륜 · 볼 · 해칭)', 1], ['간략도 (사각형 + 십자, KS B 0004)', 0]], val: st.draw },
    { id: 'views', label: '뷰', type: 'select', opts: [['정면도 + 단면', 0], ['단면만', 1]], val: st.views },
    { id: 'dims', label: '치수 넣기 (D · d · B)', type: 'check', val: st.dims },
  ];
  const mk = v => Object.assign({}, v, { seal: +v.seal, draw: +v.draw, views: +v.views });
  const calc = v => { const sp = mk(v), c = bearingDims(sp.series, sp.code); return { info: `${bearingName(sp, c)} (KS B 2023) · 안지름 d ${fmt(c.d)} · 바깥지름 D ${fmt(c.D)} · 폭 B ${fmt(c.B)} · 모따기 r ${fmt(c.r)}` }; };
  sheetForm(app, '베어링 (깊은 홈 볼 베어링)', rows, calc, v => {
    remember(app, 'bearing', v); const sp = mk(v), c = bearingDims(sp.series, sp.code), nm = bearingName(sp, c);
    const built = { g: bearingGeo(sp, c, TH(app)), label: '베어링 ' + nm, block: 'BRG_' + nm + (sp.draw ? '' : '_S') + (sp.views ? '_1' : '') };
    const t = new PlaceTool(app, () => built, { hint: '단면 왼쪽 면 축 위', again: () => bearingStart(app) });
    t._cmd = 'BEARING'; t._name = '베어링'; app.escape(true); app.setToolObj(t);
  });
}
function gearStart(app) {
  const st = Object.assign({ m: 2, z: 30, x: 0, alpha: 20, b: 20, bore: 20, key: true, profile: 0, views: 0, dims: true }, S(app).gear || {});
  const rows = [
    { id: 'm', label: '모듈 m', type: 'select', opts: T.MODULES_1.concat(T.MODULES_2).sort((a, b) => a - b).map(x => [`${x}${T.MODULES_2.includes(x) ? ' (2계열)' : ''}`, x]), val: st.m },
    { id: 'z', label: '잇수 z', type: 'num', val: st.z }, { id: 'x', label: '전위 계수 x', type: 'num', val: st.x },
    { id: 'alpha', label: '압력각', type: 'select', opts: [['20°', 20], ['14.5°', 14.5], ['25°', 25]], val: st.alpha },
    { id: 'b', label: '이 폭 b', type: 'num', val: st.b }, { id: 'bore', label: '축 구멍 지름 (0 = 없음)', type: 'num', val: st.bore },
    { id: 'key', label: '키홈 (KS B 1311)', type: 'check', val: st.key },
    { id: 'profile', label: '정면 이 모양', type: 'select', opts: [['인벌류트 이 모양', 0], ['약도 (이끝원 · 피치원 · 이뿌리원)', 1]], val: st.profile },
    { id: 'views', label: '뷰', type: 'select', opts: [['정면도 + 단면', 0], ['정면도만', 1], ['단면만', 2]], val: st.views },
    { id: 'dims', label: '치수 넣기', type: 'check', val: st.dims },
  ];
  const mk = v => Object.assign({}, v, { m: +v.m, z: Math.round(v.z), alpha: +v.alpha, profile: +v.profile, views: +v.views, x: v.x || 0, bore: v.bore || 0 });
  const calc = v => { const sp = mk(v); if (!(sp.z >= 6 && sp.z <= 400)) return { err: '잇수는 6 ~ 400' }; if (!(sp.m > 0)) return { err: '모듈을 고르세요' }; return { info: gearInfo(sp, gearCalc(sp)) }; };
  sheetForm(app, '평기어 (인벌류트)', rows, calc, v => {
    remember(app, 'gear', v); const sp = mk(v), c = gearCalc(sp);
    const built = { g: gearGeo(sp, c, TH(app)), label: `평기어 m${fmt(sp.m)} z${sp.z}`, block: `GEAR_M${fmt(sp.m)}_Z${sp.z}` };
    const t = new PlaceTool(app, () => built, { hint: '기어 중심', again: () => gearStart(app) });
    t._cmd = 'GEAR'; t._name = '평기어'; app.escape(true); app.setToolObj(t);
  });
}
function keywayStart(app) { const t = new KeywayTool(app); t._cmd = 'KEYWAY'; t._name = '키홈'; app.escape(true); app.setToolObj(t); }

HJ.Mech = {
  hole: holeStart, bolt: boltStart, melem: melemStart, bearing: bearingStart, gear: gearStart, keyway: keywayStart,
  // 시험 · 다른 모듈용
  Geo, toEnts, place, holeSpec, holePlan, holeSection, holeNote, boltSide, boltEnd, boltDimsSp, boltThread, recommendLength, melemCalc, melemGeo, bearingDims, bearingGeo, gearCalc, gearGeo, involuteOutline,
};
})();
