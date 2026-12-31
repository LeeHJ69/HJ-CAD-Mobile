/* HJ-CAD Mobile - 화면 그리기: 블록 · 치수 펼치기, 문자(TEXT · MTEXT 서식 · 공차 쌓기), 선종류 · 선 굵기, 해치
   Ver 1.00 (2026-12-31 최초 작성) 작성자: Lee Ho Jeong
   Ver 3.00 (2026-12-31 15:25) 점 스타일 ($PDMODE · $PDSIZE) 그리기 */
(function () {
'use strict';
const HJ = window.HJ; const { P, add, sub, mul, dist, polar, normA } = HJ.V; const M = HJ.M, D2R = HJ.D2R, TAU = Math.PI * 2;
const FONT = '"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR","Segoe UI",sans-serif';
HJ.FONT = FONT;
const CAP = 0.72;   // 글꼴 크기 대비 대문자 높이 (CAD 문자 높이 = 대문자 높이)

// ================================================================== 문자
const mcv = document.createElement('canvas').getContext('2d');
const wcache = new Map();
function textW(s, h, wf, bold) {   // 모형 단위 폭
  if (!s) return 0;
  const k = (bold ? 'b' : '') + s;
  let w = wcache.get(k);
  if (w == null) { mcv.font = (bold ? 'bold ' : '') + '100px ' + FONT; w = mcv.measureText(s).width / 100; if (wcache.size > 20000) wcache.clear(); wcache.set(k, w); }
  return w * h / CAP * (wf || 1);
}
HJ.textW = textW;
function specialCodes(s) {
  return String(s ?? '').replace(/%%([cCdDpP%uUoOkK]|\d{3})/g, (m, c) => {
    switch (c.toLowerCase()) { case 'c': return 'Ø'; case 'd': return '°'; case 'p': return '±'; case '%': return '%'; case 'u': case 'o': case 'k': return ''; default: return String.fromCharCode(parseInt(c, 10)); }
  });
}
HJ.specialCodes = specialCodes;

// MTEXT 서식 → 줄 · 조각
function parseMText(raw, h0) {
  const lines = [[]]; const st = [{ h: h0, color: null, b: false, i: false, u: false }];
  let cur = st[0], buf = '';
  const flush = () => { if (buf) { lines[lines.length - 1].push({ s: buf, h: cur.h, color: cur.color, b: cur.b, i: cur.i, u: cur.u }); buf = ''; } };
  const s = specialCodes(raw || '');
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch === '{') { flush(); st.push(Object.assign({}, cur)); cur = st[st.length - 1]; continue; }
    if (ch === '}') { flush(); if (st.length > 1) st.pop(); cur = st[st.length - 1]; continue; }
    if (ch !== '\\') { buf += ch; continue; }
    const c = s[i + 1]; if (c == null) break;
    if (c === 'P') { flush(); lines.push([]); i++; continue; }
    if (c === 'N' || c === 'X') { flush(); lines.push([]); i++; continue; }
    if (c === '~') { buf += '\u00a0'; i++; continue; }
    if (c === '\\' || c === '{' || c === '}') { buf += c; i++; continue; }
    if ('LlOoKk'.includes(c)) { flush(); cur.u = c === 'L'; i++; continue; }
    const semi = s.indexOf(';', i + 2);
    const arg = semi >= 0 ? s.substring(i + 2, semi) : '';
    if (c === 'S' && semi >= 0) {
      flush();
      const m = /^(.*?)([\^/#])(.*)$/.exec(arg) || [null, arg, '^', ''];
      lines[lines.length - 1].push({ stack: true, top: m[1].replace(/\\~/g, ' '), bot: m[3].replace(/\\~/g, ' '), kind: m[2], h: cur.h, color: cur.color });
      i = semi; continue;
    }
    if ('HCcfFQWTApa'.includes(c) && semi >= 0) {
      flush();
      if (c === 'H') { const m = /^([\d.]+)(x?)$/i.exec(arg.trim()); if (m) cur.h = m[2] ? cur.h * parseFloat(m[1]) : parseFloat(m[1]); }
      else if (c === 'C') { const n = parseInt(arg, 10); cur.color = (n > 0 && n < 256) ? n : null; }
      else if (c === 'c') { const n = parseInt(arg, 10); cur.color = isFinite(n) ? 'rgb' + n : null; }
      else if (c === 'f' || c === 'F') { cur.b = /\|b1/.test(arg); cur.i = /\|i1/.test(arg); }
      i = semi; continue;
    }
    buf += c; i++;
  }
  flush();
  return lines;
}
HJ.parseMText = parseMText;

// 쌓은 글자(공차 · 분수) 높이: 이미 작게(\\H0.7x) 했으면 그대로, 아니면 70 %
const stackH = (r, h0) => r.h < h0 * 0.95 ? r.h : r.h * 0.7;
// MTEXT 배치 (줄바꿈 폭 포함) → {lines:[{runs, w}], w, h, lh}
function layoutMText(e) {
  if (e._lay && e._lay.key === e.s + '|' + e.h + '|' + e.w) return e._lay;
  const h0 = e.h || 2.5, lines0 = parseMText(e.s, h0), W = e.w > 0 ? e.w : 0;
  const lh = h0 * 5 / 3 * (e.ls || 1);
  const out = [];
  const runW = r => r.stack ? Math.max(textW(r.top, stackH(r, h0)), textW(r.bot, stackH(r, h0))) + r.h * 0.1 : textW(r.s, r.h, 1, r.b);
  for (const runs of lines0) {
    if (!W) { out.push({ runs, w: runs.reduce((s, r) => s + runW(r), 0) }); continue; }
    // 줄바꿈: 띄어쓰기 · 한글 사이에서
    let line = [], lw = 0;
    const push = () => { out.push({ runs: line, w: lw }); line = []; lw = 0; };
    for (const r of runs) {
      if (r.stack) { const rw = runW(r); if (lw + rw > W * 1.001 && line.length) push(); line.push(r); lw += rw; continue; }
      const toks = r.s.match(/[\u1100-\u11ff\u3130-\u318f\uac00-\ud7af\u4e00-\u9fff]|\s+|[^\s\u1100-\u11ff\u3130-\u318f\uac00-\ud7af\u4e00-\u9fff]+/g) || [];
      let piece = '';
      for (const tk of toks) {
        const tw = textW(piece + tk, r.h, 1, r.b);
        if (lw + tw > W * 1.001 && (piece || line.length) && !/^\s+$/.test(tk)) {
          if (piece) { line.push(Object.assign({}, r, { s: piece })); lw += textW(piece, r.h, 1, r.b); }
          push(); piece = tk.replace(/^\s+/, '');
        } else piece += tk;
      }
      if (piece) { line.push(Object.assign({}, r, { s: piece })); lw += textW(piece, r.h, 1, r.b); }
    }
    push();
  }
  const w = Math.max(0, ...out.map(l => l.w)), h = h0 + lh * (out.length - 1);
  e._lay = { key: e.s + '|' + e.h + '|' + e.w, lines: out, w: Math.max(w, 0), h, lh, h0 };
  return e._lay;
}
HJ.layoutMText = layoutMText;

// 한 줄 문자 (TEXT · ATTRIB) 배치 → 기준점(글자 시작 · 기준선), 회전, 폭 배율
function textPlace(e) {
  const s = specialCodes(e.s), h = e.h || 2.5;
  let wf = e.wf || 1, rot = (e.rot || 0) * D2R;
  const tw = textW(s, h, wf);
  let base = e.p, ha = e.ha || 0, va = e.va || 0, hh = h;
  if ((ha === 3 || ha === 5) && e.p2 && dist(e.p, e.p2) > 1e-9) {   // 맞춤 · 채움
    rot = Math.atan2(e.p2.y - e.p.y, e.p2.x - e.p.x); const L = dist(e.p, e.p2);
    if (ha === 3) { hh = h * L / (tw || 1); wf = wf; } else { wf = wf * L / (tw || 1); }
    return { s, h: hh, wf: ha === 3 ? (e.wf || 1) * (L / (textW(s, hh, e.wf || 1) || 1)) : wf, rot, o: e.p, dx: 0, dy: 0, w: L };
  }
  const anchor = (ha || va) && e.p2 ? e.p2 : e.p;
  let dx = 0, dy = 0;
  if (ha === 1) dx = -tw / 2; else if (ha === 2) dx = -tw; else if (ha === 4) { dx = -tw / 2; dy = -h / 2; }
  if (ha !== 4) { if (va === 1) dy = h * 0.22; else if (va === 2) dy = -h / 2; else if (va === 3) dy = -h; }
  void base;
  return { s, h: hh, wf, rot, o: anchor, dx, dy, w: tw };
}
HJ.textPlace = textPlace;

// 문자 둘레 상자 (모형 좌표 네 점)
HJ.textBox = function (e) {
  if (e.t === 'MTEXT') {
    const L = layoutMText(e), o = mtextOrigin(e, L), r = (e.rot || 0) * D2R;
    const c = Math.cos(r), s = Math.sin(r), pt = (x, y) => P(o.x + x * c - y * s, o.y + x * s + y * c);
    return [pt(0, 0), pt(L.w, 0), pt(L.w, -L.h), pt(0, -L.h)];
  }
  const t = textPlace(e); const c = Math.cos(t.rot), s = Math.sin(t.rot);
  const pt = (x, y) => P(t.o.x + x * c - y * s, t.o.y + x * s + y * c);
  const x0 = t.dx, y0 = t.dy - t.h * 0.22, x1 = t.dx + t.w, y1 = t.dy + t.h;
  return [pt(x0, y0), pt(x1, y0), pt(x1, y1), pt(x0, y1)];
};
// MTEXT 왼쪽 위 기준점 (회전 전 좌표계에서 첫 줄 대문자 위)
function mtextOrigin(e, L) {
  const a = e.attach || 1, col = (a - 1) % 3, row = Math.floor((a - 1) / 3);
  const W = e.w > 0 && col !== 0 ? Math.max(L.w, 0) : L.w;
  const dx = col === 0 ? 0 : col === 1 ? -W / 2 : -W;
  const dy = row === 0 ? 0 : row === 1 ? L.h / 2 : L.h;
  const r = (e.rot || 0) * D2R, c = Math.cos(r), s = Math.sin(r);
  return P(e.p.x + dx * c - dy * s, e.p.y + dx * s + dy * c);
}
HJ.mtextOrigin = mtextOrigin;

// ================================================================== 표시 목록 (블록 · 치수 펼치기)
// 항목: {e, layer, color, tc, lt, lw, lts}  - e 는 세계 좌표로 바뀐 사본
function resolveCommon(e, parent) {
  const r = { layer: e.layer || '0', color: e.color ?? 256, tc: e.tc ?? null, lt: e.lt || 'BYLAYER', lw: e.lw ?? -1, lts: e.lts || 1 };
  if (parent) {
    if (r.layer === '0') r.layer = parent.layer;
    if (r.color === 0) { r.color = parent.color; r.tc = parent.tc; }
    if (String(r.lt).toUpperCase() === 'BYBLOCK') r.lt = parent.lt;
    if (r.lw === -2) r.lw = parent.lw;
    r.lts *= parent.lts || 1;
  }
  return r;
}
function insertMatrix(ins, blk) {
  const b = blk.base || P(0, 0);
  return M.mul(M.T(ins.p.x, ins.p.y), M.mul(M.R((ins.rot || 0) * D2R), M.mul(M.S(ins.sx || 1, ins.sy || 1), M.T(-b.x, -b.y))));
}
HJ.insertMatrix = insertMatrix;
function expand(doc, e, m, parent, out, depth) {
  if (e.inv) return;
  const rc = resolveCommon(e, parent);
  if (e.t === 'INSERT' || e.t === 'DIMENSION') {
    let blk = doc.blocks.get(e.t === 'INSERT' ? e.name : e.blk);
    if (e.t === 'DIMENSION' && (!blk || !blk.ents.length) && HJ.Dim && !e._noGen) {   // 블록 없는 치수 = 직접 그림
      if (HJ.Dim.regen(doc, e, true)) blk = doc.blocks.get(e.blk); else e._noGen = true;
    }
    if (blk && depth < 10) {
      let mm = e.t === 'INSERT' ? insertMatrix(e, blk) : M.I();   // 치수 블록은 세계 좌표로 그려져 있음
      if (m) mm = M.mul(m, mm);
      const cols = e.cols || 1, rows = e.rows || 1;
      for (let ci = 0; ci < cols; ci++) for (let ri = 0; ri < rows; ri++) {
        let m2 = mm;
        if (cols > 1 || rows > 1) { const r = (e.rot || 0) * D2R; const off = P(ci * (e.cs || 0) * Math.cos(r) - ri * (e.rs || 0) * Math.sin(r), ci * (e.cs || 0) * Math.sin(r) + ri * (e.rs || 0) * Math.cos(r)); m2 = M.mul(M.T(off.x, off.y), mm); }
        for (const x of blk.ents) { if (x.t === 'ATTDEF' && !((x.aflags || 0) & 2)) continue; expand(doc, x, m2, rc, out, depth + 1); }   // 속성 정의는 상수 속성만 보임
      }
    }
    if (e.t === 'INSERT' && e.att) for (const a of e.att) { if (a.aflags & 1) continue; expand(doc, a, m, rc, out, depth + 1); }
    return;
  }
  if (e.t === 'TOLERANCE') { for (const x of toleranceParts(e)) expand(doc, x, m, rc, out, depth + 1); return; }
  let x = e;
  if (m) { x = HJ.clone(e); HJ.xformEnt(x, m, null); }
  out.push({ e: x, layer: rc.layer, color: rc.color, tc: rc.tc, lt: rc.lt, lw: rc.lw, lts: rc.lts, src: e });
}
// 기하 공차 틀 (TOLERANCE) → 선 · 글자. GDT 글꼴 문자 → 기호
const GDT = { a: '∠', b: '⊥', c: '⏥', d: '⌓', e: '○', f: '∥', g: '⌭', h: '↗', i: '⌯', j: '⌖', k: '⌒', l: 'Ⓛ', m: 'Ⓜ', n: 'Ø', p: 'Ⓟ', r: '◎', s: 'Ⓢ', t: '⌰', u: '⏤' };
HJ.GDT = GDT;
function toleranceParts(e) {
  const h = e.h || 2.5, pad = h * 0.45, rowH = h * 2, out = [];
  const r = (e.rot || 0) * D2R, c = Math.cos(r), s = Math.sin(r), pt = (x, y) => P(e.p.x + x * c - y * s, e.p.y + x * s + y * c);
  const L = (a, b) => out.push({ t: 'LINE', layer: '0', color: 0, lt: 'BYBLOCK', lw: -2, a, b });
  const rows = String(e.s || '').split(/\^J|\\P/);
  rows.forEach((row, ri) => {
    const cells = row.split(/%%v/i); let x = 0; const y0 = -ri * rowH;
    const xs = [0];
    cells.forEach(cell => {
      const t = specialCodes(cell.replace(/\{\\F[Gg][Dd][Tt];([a-zA-Z])\}/g, (m, ch) => GDT[ch.toLowerCase()] || ch).replace(/\\[A-Za-z][^;]*;/g, '').replace(/[{}]/g, ''));
      if (!t && cell === '') return;
      const w = Math.max(rowH, textW(t, h) + pad * 2);
      if (t) out.push({ t: 'TEXT', layer: '0', color: 0, lt: 'BYBLOCK', lw: -2, p: pt(x + pad, y0 - rowH / 2 - h / 2), h, rot: (e.rot || 0), s: t, wf: 1, ha: 0, va: 0, style: 'HJ_KOR' });
      x += w; xs.push(x);
    });
    if (x > 0) { L(pt(0, y0), pt(x, y0)); L(pt(0, y0 - rowH), pt(x, y0 - rowH)); for (const xx of xs) L(pt(xx, y0), pt(xx, y0 - rowH)); }
  });
  return out;
}
function items(doc, e) {
  if (e._c && e._c.rev === blockRev(doc, e)) return e._c.items;
  const out = []; expand(doc, e, null, null, out, 0);
  e._c = { rev: blockRev(doc, e), items: out, bb: null };
  return out;
}
function blockRev(doc, e) { if (e.t !== 'INSERT' && e.t !== 'DIMENSION') return 0; const b = doc.blocks.get(e.t === 'INSERT' ? e.name : e.blk); return b ? (b._v || 0) : -1; }
HJ.items = items;
HJ.blockChanged = b => { b._v = (b._v || 0) + 1; };

function itemBBox(it) {
  const e = it.e;
  if (e.t === 'TEXT' || e.t === 'MTEXT' || e.t === 'ATTRIB' || e.t === 'ATTDEF') return HJ.bboxPts(HJ.textBox(e));
  if (e.t === 'XLINE' || e.t === 'RAY') return HJ.bboxPts([e.p]);
  let bb = [Infinity, Infinity, -Infinity, -Infinity];
  for (const q of HJ.pieces(e)) bb = HJ.bboxPiece(q, bb);
  return bb;
}
HJ.entBBox = function (doc, e) {
  const its = items(doc, e);
  if (e._c.bb) return e._c.bb;
  let bb = [Infinity, Infinity, -Infinity, -Infinity];
  for (const it of its) { const b = itemBBox(it); if (HJ.bboxValid(b)) bb = HJ.bboxUnion(bb, b); }
  e._c.bb = bb; return bb;
};
// 선택 · 스냅용 조각 (세계 좌표, 펼친 것)
HJ.entPieces = function (doc, e) {
  const its = items(doc, e);
  if (e._c.pc) return e._c.pc;
  const out = []; for (const it of its) out.push(...HJ.pieces(it.e));
  e._c.pc = out; return out;
};

// ================================================================== 그리기
class Renderer {
  constructor(canvas) { this.cv = canvas; this.ctx = canvas.getContext('2d'); this.dark = true; this.lwDisplay = false; this.dpr = 1; }
  setView(v, w, h, dpr) { this.v = v; this.W = w; this.H = h; this.dpr = dpr; }
  // 모형 → 화면 (CSS px)
  sx(x) { return (x - this.v.cx) * this.v.k + this.W / 2; }
  sy(y) { return this.H / 2 - (y - this.v.cy) * this.v.k; }
  colorOf(it, doc) {
    let c = it.color, tc = it.tc;
    const L = doc.layer(it.layer);
    if (c === 256 || c == null) { c = L.color; tc = tc ?? L.tc; }
    if (tc != null) return HJ.rgbHex(tc);
    if (c === 7 || c === 0 || c == null) return this.dark ? '#ffffff' : '#000000';
    if (!this.dark && c === 2) return '#b59a00';
    return HJ.ACI[c] || '#ffffff';
  }
  dashOf(it, doc) {
    let lt = it.lt; if (!lt || lt.toUpperCase() === 'BYLAYER') lt = doc.layer(it.layer).lt;
    if (!lt || lt.toUpperCase() === 'CONTINUOUS' || lt.toUpperCase() === 'BYBLOCK') return null;
    const def = doc.ltypes.get(lt.toUpperCase()) || HJ.STD_LTYPES[lt.toUpperCase()];
    if (!def || !def.pat || !def.pat.length) return null;
    const k = this.v.k * (doc.header.ltscale || 1) * (it.lts || 1);
    const tot = def.pat.reduce((s, v) => s + Math.abs(v), 0) * k;
    if (tot < 4) return null;
    const d = []; for (const v of def.pat) d.push(v === 0 ? 0.8 : Math.max(0.8, Math.abs(v) * k));
    if (d.length % 2) d.push(0);
    if (def.pat[0] < 0) { d.push(d.shift()); }
    return d;
  }
  widthOf(it, doc) {
    if (!this.lwDisplay) return 1;
    let lw = it.lw; if (lw == null || lw === -1) lw = doc.layer(it.layer).lw; if (lw == null || lw < 0) lw = 25;
    return Math.max(1, lw * 0.04);
  }
  visible(it, doc, parentLayer) {
    const L = doc.layer(it.layer); if (!L.on || L.frozen) return false;
    if (parentLayer && parentLayer !== it.layer) { const PL = doc.layer(parentLayer); if (!PL.on && false) return false; if (PL.frozen) return false; }
    return true;
  }
  // 도면 전체
  draw(doc, opt = {}) {
    const ctx = this.ctx, dpr = this.dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = this.dark ? '#000000' : '#ffffff'; ctx.fillRect(0, 0, this.W, this.H);
    if (opt.grid) this.drawGrid(opt.grid);
    const vb = this.viewBox();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const e of doc.ents) {
      const bb = HJ.entBBox(doc, e);
      if (!HJ.bboxValid(bb) || bb[2] < vb[0] || bb[0] > vb[2] || bb[3] < vb[1] || bb[1] > vb[3]) {
        if (e.t !== 'XLINE' && e.t !== 'RAY') continue;
      }
      const L = doc.layer(e.layer); if (!L.on && e.t !== 'INSERT') continue; if (L.frozen || (!L.on && e.t === 'INSERT')) continue;
      for (const it of items(doc, e)) {
        if (it.layer !== e.layer) { const L2 = doc.layer(it.layer); if (!L2.on || L2.frozen) continue; }
        this.drawItem(it, doc);
      }
    }
    this.drawUcs();
  }
  viewBox() { const k = this.v.k; return [this.v.cx - this.W / 2 / k, this.v.cy - this.H / 2 / k, this.v.cx + this.W / 2 / k, this.v.cy + this.H / 2 / k]; }
  path(e) {   // 현재 경로에 객체 더하기 (선 · 호 · 폴리선 · 타원 · 스플라인)
    const ctx = this.ctx, X = x => this.sx(x), Y = y => this.sy(y), k = this.v.k;
    switch (e.t) {
      case 'LINE': ctx.moveTo(X(e.a.x), Y(e.a.y)); ctx.lineTo(X(e.b.x), Y(e.b.y)); return true;
      case 'XLINE': case 'RAY': { const d = HJ.V.unit(e.d), L = (this.W + this.H) / k * 4, a = e.t === 'RAY' ? e.p : sub(e.p, mul(d, L)), b = add(e.p, mul(d, L)); ctx.moveTo(X(a.x), Y(a.y)); ctx.lineTo(X(b.x), Y(b.y)); return true; }
      case 'CIRCLE': ctx.moveTo(X(e.c.x + e.r), Y(e.c.y)); ctx.arc(X(e.c.x), Y(e.c.y), Math.max(0.3, e.r * k), 0, TAU, true); return true;
      case 'ARC': { const a1 = e.a1 * D2R, a2 = e.a2 * D2R, p = polar(e.c, e.r, a1); ctx.moveTo(X(p.x), Y(p.y)); ctx.arc(X(e.c.x), Y(e.c.y), Math.max(0.3, e.r * k), -a1, -a2, true); return true; }
      case 'LWPOLYLINE': {
        const v = e.v; if (v.length < 2) return false;
        ctx.moveTo(X(v[0].x), Y(v[0].y));
        const n = e.closed ? v.length : v.length - 1;
        for (let i = 0; i < n; i++) {
          const a = v[i], b = v[(i + 1) % v.length];
          if (a.b) { const A = HJ.bulgeArc(a, b, a.b); if (A) { if (A.ccw) ctx.arc(X(A.c.x), Y(A.c.y), A.r * k, -A.s, -A.e, true); else ctx.arc(X(A.c.x), Y(A.c.y), A.r * k, -A.e, -A.s, false); continue; } }
          ctx.lineTo(X(b.x), Y(b.y));
        }
        if (e.closed) ctx.closePath();
        return true;
      }
      case 'ELLIPSE': case 'SPLINE': case 'LEADER': {
        const pts = e.t === 'ELLIPSE' ? HJ.ellipsePts(e) : e.t === 'SPLINE' ? HJ.splinePts(e) : e.pts;
        if (pts.length < 2) return false; ctx.moveTo(X(pts[0].x), Y(pts[0].y)); for (let i = 1; i < pts.length; i++) ctx.lineTo(X(pts[i].x), Y(pts[i].y));
        if (e.t === 'SPLINE' && e.closed) ctx.closePath();
        return true;
      }
      case 'POINT': {   // Ver 3.00: 점 스타일 ($PDMODE · $PDSIZE)
        const x = X(e.p.x), y = Y(e.p.y), hd = HJ._doc && HJ._doc.header || {}, md = hd.pdmode | 0;
        if (!md) { ctx.moveTo(x - 2, y); ctx.lineTo(x + 2, y); ctx.moveTo(x, y - 2); ctx.lineTo(x, y + 2); return true; }
        const ps = hd.pdsize || 0, s = (ps > 0 ? ps * this.v.k : ps < 0 ? -ps / 100 * Math.min(this.W || 800, this.H || 600) : 0.05 * Math.min(this.W || 800, this.H || 600)) / 2, b = md & 31;
        if (b === 2) { ctx.moveTo(x - s, y); ctx.lineTo(x + s, y); ctx.moveTo(x, y - s); ctx.lineTo(x, y + s); }
        else if (b === 3) { ctx.moveTo(x - s, y - s); ctx.lineTo(x + s, y + s); ctx.moveTo(x + s, y - s); ctx.lineTo(x - s, y + s); }
        else if (b === 4) { ctx.moveTo(x, y); ctx.lineTo(x, y - s); }
        else if (b === 0) { ctx.moveTo(x - 1, y); ctx.lineTo(x + 1, y); }
        if (md & 32) { ctx.moveTo(x + s * 0.7, y); ctx.arc(x, y, s * 0.7, 0, Math.PI * 2); }
        if (md & 64) ctx.rect(x - s * 0.7, y - s * 0.7, s * 1.4, s * 1.4);
        return true;
      }
      case '3DFACE': { const q = e.q; ctx.moveTo(X(q[0].x), Y(q[0].y)); for (let i = 1; i < 4; i++) ctx.lineTo(X(q[i].x), Y(q[i].y)); ctx.closePath(); return true; }
      default: return false;
    }
  }
  drawItem(it, doc, over) {
    const ctx = this.ctx, e = it.e;
    const col = over && over.color || this.colorOf(it, doc);
    if (e.t === 'TEXT' || e.t === 'ATTRIB' || e.t === 'ATTDEF') { this.drawText(e, col); return; }
    if (e.t === 'MTEXT') { this.drawMText(e, col, doc); return; }
    if (e.t === 'SOLID') { const q = e.q; ctx.beginPath(); ctx.moveTo(this.sx(q[0].x), this.sy(q[0].y)); ctx.lineTo(this.sx(q[1].x), this.sy(q[1].y)); ctx.lineTo(this.sx(q[3].x), this.sy(q[3].y)); ctx.lineTo(this.sx(q[2].x), this.sy(q[2].y)); ctx.closePath(); ctx.fillStyle = col; ctx.fill(); if (over) { ctx.strokeStyle = col; ctx.lineWidth = over.w || 1; ctx.stroke(); } return; }
    if (e.t === 'HATCH') { this.drawHatch(e, col, over); return; }
    ctx.beginPath();
    if (!this.path(e)) return;
    ctx.strokeStyle = col; ctx.lineWidth = over && over.w || this.widthOf(it, doc);
    const d = over && over.dash || (over ? null : this.dashOf(it, doc));
    ctx.setLineDash(d || []); ctx.stroke(); if (d) ctx.setLineDash([]);
    if (e.t === 'LEADER' && e.arrow !== false && e.pts.length > 1) this.arrowHead(e.pts[1], e.pts[0], (doc.header.dimscale || 1) * 2.5, col);
    if (e.t === 'LWPOLYLINE' && e.cw && e.cw * this.v.k > 1.5) { ctx.beginPath(); this.path(e); ctx.lineWidth = e.cw * this.v.k; ctx.stroke(); }
  }
  arrowHead(from, tip, size, col) {
    const u = HJ.V.unit(sub(tip, from)), n = HJ.V.perp(u), b = sub(tip, mul(u, size)), w = size / 6;
    const p1 = add(b, mul(n, w)), p2 = sub(b, mul(n, w)), ctx = this.ctx;
    ctx.beginPath(); ctx.moveTo(this.sx(tip.x), this.sy(tip.y)); ctx.lineTo(this.sx(p1.x), this.sy(p1.y)); ctx.lineTo(this.sx(p2.x), this.sy(p2.y)); ctx.closePath(); ctx.fillStyle = col; ctx.fill();
  }
  drawText(e, col) {
    const t = textPlace(e), px = t.h * this.v.k / CAP;
    if (!t.s) return;
    if (px < 1.2) { if (px * t.s.length > 2) { const b = HJ.textBox(e); const ctx = this.ctx; ctx.beginPath(); ctx.moveTo(this.sx(b[0].x), this.sy(b[0].y)); ctx.lineTo(this.sx(b[1].x), this.sy(b[1].y)); ctx.strokeStyle = col; ctx.globalAlpha = 0.5; ctx.lineWidth = 1; ctx.stroke(); ctx.globalAlpha = 1; } return; }
    const ctx = this.ctx; ctx.save();
    ctx.translate(this.sx(t.o.x), this.sy(t.o.y)); ctx.rotate(-t.rot);
    if (e.ob) ctx.transform(1, 0, -Math.tan(e.ob * D2R), 1, 0, 0);
    ctx.scale(t.wf, 1);
    ctx.font = px.toFixed(2) + 'px ' + FONT; ctx.fillStyle = col; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
    ctx.fillText(t.s, t.dx * this.v.k / t.wf, -t.dy * this.v.k);
    ctx.restore();
  }
  drawMText(e, col, doc) {
    const L = layoutMText(e), k = this.v.k; if (L.h0 * k / CAP < 1.2) { return; }
    const o = mtextOrigin(e, L), ctx = this.ctx; ctx.save();
    ctx.translate(this.sx(o.x), this.sy(o.y)); ctx.rotate(-(e.rot || 0) * D2R);
    const a = e.attach || 1, colA = (a - 1) % 3;
    let y = L.h0;
    for (const ln of L.lines) {
      let x = colA === 0 ? 0 : colA === 1 ? (L.w - ln.w) / 2 : (L.w - ln.w);
      for (const r of ln.runs) {
        const c = r.color == null ? col : (typeof r.color === 'string' ? '#' + (parseInt(r.color.slice(3), 10) & 0xffffff).toString(16).padStart(6, '0') : (r.color === 7 ? col : HJ.ACI[r.color]));
        ctx.fillStyle = c;
        if (r.stack) {   // 공차(^) · 분수(/) 쌓기 - 본 글자 가운데 기준 위 · 아래
          const hs = stackH(r, L.h0), w = Math.max(textW(r.top, hs), textW(r.bot, hs)), cy = y - L.h0 / 2;
          const gap = r.kind === '^' ? hs * 0.12 : hs * 0.22, x0 = x + r.h * 0.05;
          ctx.font = (hs * k / CAP).toFixed(2) + 'px ' + FONT; ctx.textBaseline = 'alphabetic';
          const cx = s2 => r.kind === '/' ? (w - textW(s2, hs)) / 2 : 0;
          ctx.fillText(r.top, (x0 + cx(r.top)) * k, (cy - gap) * k);
          ctx.fillText(r.bot, (x0 + cx(r.bot)) * k, (cy + gap + hs) * k);
          if (r.kind === '/') ctx.fillRect(x0 * k, cy * k, w * k, Math.max(0.5, hs * 0.06 * k));
          x += w + r.h * 0.1; continue;
        }
        ctx.font = (r.b ? 'bold ' : '') + (r.h * k / CAP).toFixed(2) + 'px ' + FONT; ctx.textBaseline = 'alphabetic';
        ctx.fillText(r.s, x * k, y * k);
        const rw = textW(r.s, r.h, 1, r.b);
        if (r.u) ctx.fillRect(x * k, (y + r.h * 0.2) * k, rw * k, Math.max(0.6, r.h * 0.06 * k));
        x += rw;
      }
      y += L.lh;
    }
    ctx.restore();
    void doc;
  }
  hatchPath(e) {
    const ctx = this.ctx; ctx.beginPath();
    for (const lp of e.loops) this.path({ t: 'LWPOLYLINE', v: lp, closed: true });
  }
  drawHatch(e, col, over) {
    const ctx = this.ctx;
    if (over) { this.hatchPath(e); ctx.strokeStyle = col; ctx.lineWidth = over.w || 1; ctx.setLineDash(over.dash || []); ctx.stroke(); ctx.setLineDash([]); return; }
    this.hatchPath(e);
    if (e.solid) { ctx.fillStyle = col; ctx.fill('evenodd'); return; }
    const pls = (e.plines && e.plines.length) ? e.plines : HJ.hatchPatternLines(e.pat, e.ang || 0, e.sc || 1);
    let bb = [Infinity, Infinity, -Infinity, -Infinity]; for (const lp of e.loops) bb = HJ.bboxPts(lp, bb);
    const vb = this.viewBox(); bb = [Math.max(bb[0], vb[0]), Math.max(bb[1], vb[1]), Math.min(bb[2], vb[2]), Math.min(bb[3], vb[3])];
    if (bb[2] <= bb[0] || bb[3] <= bb[1]) return;
    ctx.save(); ctx.clip('evenodd');
    ctx.strokeStyle = col; ctx.lineWidth = 1; ctx.beginPath();
    const k = this.v.k; let count = 0;
    for (const pl of pls) {
      const a = pl.ang * D2R, u = P(Math.cos(a), Math.sin(a)), n = HJ.V.perp(u);
      const sp = HJ.V.dot(P(pl.dx, pl.dy), n); if (Math.abs(sp) < 1e-9) continue;
      if (Math.abs(sp) * k < 2.2) { ctx.restore(); this.hatchPath(e); ctx.globalAlpha = 0.25; ctx.fillStyle = col; ctx.fill('evenodd'); ctx.globalAlpha = 1; return; }
      const shift = HJ.V.dot(P(pl.dx, pl.dy), u);
      const corners = [P(bb[0], bb[1]), P(bb[2], bb[1]), P(bb[2], bb[3]), P(bb[0], bb[3])];
      const o = P(pl.x, pl.y);
      const ds = corners.map(c => HJ.V.dot(sub(c, o), n) / sp), ts = corners.map(c => HJ.V.dot(sub(c, o), u));
      const i0 = Math.floor(Math.min(...ds)) - 1, i1 = Math.ceil(Math.max(...ds)) + 1;
      const t0 = Math.min(...ts) - 1, t1 = Math.max(...ts) + 1;
      const dash = pl.dash && pl.dash.length ? pl.dash : null, dl = dash ? dash.reduce((s, v) => s + Math.abs(v), 0) : 0;
      for (let i = i0; i <= i1; i++) {
        if (++count > 6000) break;
        const base = add(o, add(mul(n, sp * i), mul(u, shift * i)));
        const tb = HJ.V.dot(sub(base, o), u);   // 이 줄의 기준점이 u 방향으로 얼마나 가 있는지
        if (!dash || dl * k < 3) { const a1 = add(base, mul(u, t0 - tb)), b1 = add(base, mul(u, t1 - tb)); ctx.moveTo(this.sx(a1.x), this.sy(a1.y)); ctx.lineTo(this.sx(b1.x), this.sy(b1.y)); continue; }
        let t = tb + Math.floor((t0 - tb) / dl) * dl;
        while (t < t1) { for (const d of dash) { const L = Math.abs(d); if (d >= 0) { const p1 = add(base, mul(u, t - tb)), p2 = add(base, mul(u, t - tb + Math.max(L, 0.3 / k))); ctx.moveTo(this.sx(p1.x), this.sy(p1.y)); ctx.lineTo(this.sx(p2.x), this.sy(p2.y)); } t += L; } if (dl <= 0) break; }
      }
    }
    ctx.stroke(); ctx.restore();
  }
  drawGrid(step) {
    const k = this.v.k; let s = step; while (s * k < 12) s *= 5; const vb = this.viewBox(), ctx = this.ctx;
    ctx.fillStyle = this.dark ? '#2a3038' : '#d6dbe0';
    for (let x = Math.floor(vb[0] / s) * s; x <= vb[2]; x += s) for (let y = Math.floor(vb[1] / s) * s; y <= vb[3]; y += s) ctx.fillRect(this.sx(x) - 0.75, this.sy(y) - 0.75, 1.5, 1.5);
  }
  drawUcs() {
    const ctx = this.ctx, x = 18, y = this.H - 18, c = this.dark ? '#7d8794' : '#6b7480';
    ctx.strokeStyle = c; ctx.fillStyle = c; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 26, y); ctx.moveTo(x, y); ctx.lineTo(x, y - 26); ctx.stroke();
    ctx.font = '10px ' + FONT; ctx.fillText('X', x + 29, y + 3); ctx.fillText('Y', x - 3, y - 30);
  }
  // 겹쳐 그리기 (선택 강조 · 미리보기)
  drawOver(doc, ents, style) {
    for (const e of ents) for (const it of items(doc, e)) this.drawItem(it, doc, style);
  }
}
HJ.Renderer = Renderer;
})();
