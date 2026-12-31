/* HJ-CAD Mobile - 치수: 만들기 · 다시 그리기(치수 블록) · 공차 12가지 · ISO 286 끼워맞춤 · 치수 값으로 형상 고치기
   Ver 1.00 (2026-12-31 최초 작성) 작성자: Lee Ho Jeong
   공차 설정은 데스크톱판 hjcad_dimedit 와 같은 형식 (XDATA HJCAD · "HJDIM" + JSON) 으로 저장 → PC 판에서도 그대로
   Ver 3.00 (2026-12-31 15:25) 세로좌표 치수 · 호 길이 치수 · 치수 꾸밈 (검사 치수 · 꺾인 치수선 · 치수 끊기, 데스크톱판 HJDECO 와 같음) */
(function () {
'use strict';
const HJ = window.HJ; const { P, add, sub, mul, dot, cross, len, dist, unit, perp, lerp, ang, polar, normA, normD } = HJ.V;
const D2R = HJ.D2R, R2D = HJ.R2D;

// ================================================================== ISO 286 (μm) - 데스크톱판과 같은 표
const SIZES = [3, 6, 10, 18, 30, 50, 80, 120, 180, 250, 315, 400, 500];
const IT = {
  5: [4, 5, 6, 8, 9, 11, 13, 15, 18, 20, 23, 25, 27], 6: [6, 8, 9, 11, 13, 16, 19, 22, 25, 29, 32, 36, 40],
  7: [10, 12, 15, 18, 21, 25, 30, 35, 40, 46, 52, 57, 63], 8: [14, 18, 22, 27, 33, 39, 46, 54, 63, 72, 81, 89, 97],
  9: [25, 30, 36, 43, 52, 62, 74, 87, 100, 115, 130, 140, 155], 10: [40, 48, 58, 70, 84, 100, 120, 140, 160, 185, 210, 230, 250],
  11: [60, 75, 90, 110, 130, 160, 190, 220, 250, 290, 320, 360, 400], 12: [100, 120, 150, 180, 210, 250, 300, 350, 400, 460, 520, 570, 630],
  13: [140, 180, 220, 270, 330, 390, 460, 540, 630, 720, 810, 890, 970],
};
const ES = {
  d: [-20, -30, -40, -50, -65, -80, -100, -120, -145, -170, -190, -210, -230], e: [-14, -20, -25, -32, -40, -50, -60, -72, -85, -100, -110, -125, -135],
  f: [-6, -10, -13, -16, -20, -25, -30, -36, -43, -50, -56, -62, -68], g: [-2, -4, -5, -6, -7, -9, -10, -12, -14, -15, -17, -18, -20], h: new Array(13).fill(0),
};
const EI = {
  k: [0, 1, 1, 1, 2, 2, 2, 3, 3, 4, 4, 4, 5], m: [2, 4, 6, 7, 8, 9, 11, 13, 15, 17, 20, 21, 23],
  n: [4, 8, 10, 12, 15, 17, 20, 23, 27, 31, 34, 37, 40], p: [6, 12, 15, 18, 22, 26, 32, 37, 43, 50, 56, 62, 68],
};
const HOLE_FITS = ['H6', 'H7', 'H8', 'H9', 'H10', 'H11', 'G6', 'G7', 'F7', 'F8', 'E8', 'E9', 'D9', 'D10', 'JS6', 'JS7', 'JS8'];
const SHAFT_FITS = ['h5', 'h6', 'h7', 'h8', 'h9', 'h11', 'g5', 'g6', 'f6', 'f7', 'f8', 'e7', 'e8', 'e9', 'd9', 'd10', 'js5', 'js6', 'js7', 'k5', 'k6', 'k7', 'm5', 'm6', 'm7', 'n5', 'n6', 'p6'];
function isoFit(size, cls) {
  const m = /^\s*([A-Za-z]{1,2})(\d{1,2})\s*$/.exec(cls || ''); if (!m || !(size > 0 && size <= 500)) return null;
  const let_ = m[1], grade = +m[2]; if (!IT[grade]) return null;
  const i = SIZES.findIndex(s => size <= s + 1e-9), it = IT[grade][i], hole = let_[0] === let_[0].toUpperCase(), low = let_.toLowerCase();
  if (low === 'js') return [it / 2000, -it / 2000];
  if (hole) { if (ES[low]) { const ei = -ES[low][i]; return [(ei + it) / 1000, ei / 1000]; } return null; }
  if (ES[low]) { const es = ES[low][i]; return [es / 1000, (es - it) / 1000]; }
  if (EI[low]) { let ei = EI[low][i]; if (low === 'k' && !(grade >= 4 && grade <= 7)) ei = 0; return [(ei + it) / 1000, ei / 1000]; }
  return null;
}
const METHODS = [
  ['none', '기본값 (공차 없음)'], ['basic', '기본 (이론적으로 정확한 치수 - 네모 틀)'], ['ref', '참조 (괄호)'],
  ['sym', '대칭 (±)'], ['dev', '편차 (+위 / −아래)'], ['lim_stack', '한계 - 스택 (최대 위 / 최소 아래)'], ['lim_lin', '한계 - 선형 (최대-최소 한 줄)'],
  ['max', '최대 (MAX)'], ['min', '최소 (MIN)'], ['fit', '맞춤 (기호만, 예 H7)'], ['fit_dev', '맞춤 + 편차 (예 H7 +0.018/0)'], ['fit_lim', '맞춤 + 한계'],
];
const DEFAULT_INFO = { method: 'none', up: 0, lo: 0, fit_kind: 'hole', hole: 'H7', shaft: 'h7', base: '<>', hide: false, dec: null, tdec: null, ovr: null, just: null, tad: null };

// ================================================================== 치수 스타일 (HJCAD 기본 · 도면 스타일 · 덮어쓰기)
const HJCAD = { dimtxt: 2.5, dimasz: 2.5, dimexe: 1.25, dimexo: 0.625, dimgap: 0.625, dimdli: 3.75, dimtad: 1, dimtih: 0, dimtoh: 0, dimdec: 3, dimadec: 1, dimzin: 8, dimtfac: 0.7, dimtolj: 1, dimtzin: 8, dimtdec: 3, dimscale: 1, dimlfac: 1, dimtp: 0, dimtm: 0, dimtol: 0, dimlim: 0 };
function style(doc, e) {
  const s = Object.assign({}, HJCAD);
  const ds = e.ds && doc.dimstyles.get(String(e.ds).toUpperCase());
  if (ds && String(e.ds).toUpperCase() !== 'HJCAD') for (const k in ds) if (typeof ds[k] === 'number') s[k] = ds[k];
  if (e.ovr) for (const k in e.ovr) if (typeof e.ovr[k] === 'number') s[k] = e.ovr[k];
  if (!s.dimscale) s.dimscale = doc.header.dimscale || 1;
  if (e.dsc) s.dimscale = e.dsc;
  return s;
}
HJ.dimStyle = style;

// ================================================================== 측정값
function linDir(e) { return e.dt === 0 ? P(Math.cos((e.ang || 0) * D2R), Math.sin((e.ang || 0) * D2R)) : unit(sub(e.p14, e.p13)); }
function angFrame(e) {   // 각도 치수: 꼭짓점 · 두 방향 · 호 위치
  let X, a, b, loc;
  if (e.dt === 5) { X = e.p15; a = e.p13; b = e.p14; loc = e.p10 || e.p16; }
  else {
    const I = HJ.interLL(e.p13, e.p14, e.p15, e.p10, true); if (!I.length) return null;
    X = I[0].p; loc = e.p16 || e.p11;
    const pick = (q1, q2) => { const d1 = sub(q1, X), d2 = sub(q2, X); return len(d1) > len(d2) ? q1 : q2; };
    a = pick(e.p13, e.p14); b = pick(e.p15, e.p10);
  }
  if (!X || !a || !b) return null;
  let d1 = unit(sub(a, X)), d2 = unit(sub(b, X));
  // 호 위치가 두 방향 사이에 오도록 방향 뒤집기 (네 사분면 중 하나)
  if (loc) {
    const la = ang(X, loc); let best = null;
    for (const s1 of [1, -1]) for (const s2 of [1, -1]) {
      const u1 = mul(d1, s1), u2 = mul(d2, s2); let A1 = Math.atan2(u1.y, u1.x), A2 = Math.atan2(u2.y, u2.x);
      if (normA(A2 - A1) > Math.PI) { const t = A1; A1 = A2; A2 = t; }
      if (HJ.angIn(la, A1, A2)) best = { A1, A2 };
    }
    if (best) return { X, a1: best.A1, a2: best.A2, R: dist(X, loc), ends: [a, b, e.p13, e.p14, e.p15, e.p10] };
  }
  let A1 = Math.atan2(d1.y, d1.x), A2 = Math.atan2(d2.y, d2.x); if (normA(A2 - A1) > Math.PI) { const t = A1; A1 = A2; A2 = t; }
  return { X, a1: A1, a2: A2, R: loc ? dist(X, loc) : Math.max(dist(X, a), dist(X, b)) * 0.8, ends: [a, b] };
}
function measure(e) {
  switch (e.dt) {
    case 0: case 1: { if (!e.p13 || !e.p14) return 0; const u = linDir(e); return Math.abs(dot(sub(e.p14, e.p13), u)); }
    case 2: case 5: { const f = angFrame(e); if (!f) return 0; const A = normA(f.a2 - f.a1) * R2D; return e.arcLen ? A * D2R * dist(e.p15, e.p13) : A; }   // Ver 3.00: 호 길이 치수 = 각 × 반지름
    case 3: return e.p15 && e.p10 ? dist(e.p15, e.p10) : 0;
    case 4: return e.p15 && e.p10 ? dist(e.p15, e.p10) : 0;
    case 6: return e.p13 && e.p10 ? Math.abs((e.f70 & 64) ? e.p13.x - e.p10.x : e.p13.y - e.p10.y) : 0;   // Ver 3.00: 세로좌표 치수
    default: return e.meas || 0;
  }
}
const isAng = e => (e.dt === 2 || e.dt === 5) && !e.arcLen;

// ================================================================== 숫자 · 글자
function fmtDim(v, dec, zin) { let s = (+v).toFixed(Math.max(0, dec)); if ((zin & 8) && s.includes('.')) s = s.replace(/0+$/, '').replace(/\.$/, ''); if (s === '-0') s = '0'; return s; }
function fmtTol(v, dec) { const s = fmtDim(v, dec, 8); return Math.abs(v) < 1e-12 ? '0' : (v > 0 ? '+' + s : s); }
function readInfo(e) {
  const info = Object.assign({}, DEFAULT_INFO);
  if (e.info) return Object.assign(info, e.info);
  const o = e.ovr || {};
  const tp = +o.dimtp || 0, tm = +o.dimtm || 0;
  if (o.dimlim) Object.assign(info, { method: 'lim_stack', up: tp, lo: -tm });
  else if (o.dimtol) Object.assign(info, { method: Math.abs(tp - tm) < 1e-12 ? 'sym' : 'dev', up: tp, lo: -tm });
  if (o.dimdec != null) info.dec = o.dimdec | 0; if (o.dimtdec != null) info.tdec = o.dimtdec | 0;
  const raw = e.txt || '<>'; info.base = raw.trim() ? fromDxf(raw) : '<>';
  if (raw === ' ') { info.hide = true; info.base = ''; }
  return info;
}
function fromDxf(t) { return String(t || '').replace(/\\P/g, '\n').replace(/%%[cC]/g, 'Ø').replace(/%%[dD]/g, '°').replace(/%%[pP]/g, '±'); }
function toDxf(t) { return String(t || '').replace(/\r/g, '').replace(/\n/g, '\\P').replace(/Ø/g, '%%c').replace(/°/g, '%%d').replace(/±/g, '%%p'); }
function fitValues(info, size) { if (info.fit_kind === 'both') return null; const cls = info.fit_kind === 'hole' ? info.hole : info.shaft; const v = isoFit(size, cls); return v ? [v[0], v[1], cls] : null; }
function fitLabel(info) { return info.fit_kind === 'both' ? (info.hole || 'H7') + '/' + (info.shaft || 'h7') : info.fit_kind === 'hole' ? (info.hole || 'H7') : (info.shaft || 'h7'); }
// 보이는 값 (측정 × 축척)
function nominal(doc, e) { const s = style(doc, e); return isAng(e) ? measure(e) : measure(e) * (s.dimlfac || 1); }

// 치수 블록에 넣을 글자 (MTEXT) + DIMENSION 코드 1 글자 + 덮어쓰기
function compose(doc, e) {
  const s = style(doc, e), info = readInfo(e), m = info.method || 'none';
  const dec = info.dec != null ? info.dec : (isAng(e) ? s.dimadec : s.dimdec), tdec = info.tdec != null ? info.tdec : (s.dimtdec ?? dec);
  const pre = e.dt === 3 ? '%%c' : e.dt === 4 ? 'R' : e.arcLen ? '⌒' : '';
  const nom = info.ovr != null ? +info.ovr : nominal(doc, e);
  const valStr = pre + fmtDim(nom, dec, s.dimzin ?? 8) + (isAng(e) ? '%%d' : '');
  let up = +info.up || 0, lo = +info.lo || 0;
  if (m === 'fit_dev' || m === 'fit_lim') { const fv = fitValues(info, nom); if (fv) { up = fv[0]; lo = fv[1]; } }
  const tf = s.dimtfac || 0.7;
  let v = valStr, code1v = info.ovr != null || e.arcLen ? valStr : '<>', tail = '';
  const ovr = { dimtol: 0, dimlim: 0 };
  if (m === 'ref') { v = '(' + v + ')'; code1v = '(' + code1v + ')'; }
  else if (m === 'sym') { tail = '{\\H' + tf + 'x;%%p' + fmtDim(Math.abs(up), tdec, 8) + '}'; Object.assign(ovr, { dimtol: 1, dimtp: Math.abs(up), dimtm: Math.abs(up) }); }
  else if (m === 'dev' || m === 'fit_dev') { tail = '{\\H' + tf + 'x;\\S' + fmtTol(up, tdec) + '^' + fmtTol(lo, tdec) + ';}'; Object.assign(ovr, { dimtol: 1, dimtp: up, dimtm: -lo }); }
  else if (m === 'lim_stack' || m === 'fit_lim') { v = '{\\H' + tf + 'x;\\S' + pre + fmtDim(nom + up, tdec, 8) + '^' + pre + fmtDim(nom + lo, tdec, 8) + ';}'; Object.assign(ovr, { dimlim: 1, dimtp: up, dimtm: -lo }); }
  else if (m === 'lim_lin') { v = pre + fmtDim(nom + up, tdec, 8) + '-' + fmtDim(nom + lo, tdec, 8); code1v = v; }
  else if (m === 'max') { v += ' MAX'; code1v += ' MAX'; }
  else if (m === 'min') { v += ' MIN'; code1v += ' MIN'; }
  if (m === 'fit' || m === 'fit_dev' || m === 'fit_lim') { const fl = fitLabel(info); if (m === 'fit_dev') { v += fl; code1v += fl; } else { tail += fl; code1v += fl; } }
  if (info.dec != null) ovr.dimdec = info.dec | 0; if (info.tdec != null) ovr.dimtdec = info.tdec | 0;
  let base = info.base == null ? '<>' : info.base;
  let mtext, code1;
  if (info.hide) { mtext = toDxf(base.replace('<>', '')) || ' '; code1 = mtext; }
  else {
    if (!base.includes('<>')) base = base.trim() ? base : '<>';
    const parts = base.split('<>');
    mtext = parts.map(toDxf).join(base.includes('<>') ? v + tail : '');
    if (!base.includes('<>')) mtext = toDxf(base);
    code1 = base.includes('<>') ? parts.map(toDxf).join(code1v) : toDxf(base);
    if (code1 === '<>') code1 = '';
  }
  return { mtext, code1, ovr, basic: m === 'basic', s, nom };
}

// ================================================================== 치수 블록 내용 만들기
function arrow(tip, dir, size, layer) {   // 채운 화살촉 (SOLID), dir = 화살이 가리키는 쪽
  const u = unit(dir), n = perp(u), b = sub(tip, mul(u, size)), w = size / 6;
  return { t: 'SOLID', layer: '0', color: 0, lt: 'BYBLOCK', lw: -2, q: [tip, add(b, mul(n, w)), sub(b, mul(n, w)), sub(b, mul(n, w))] };
}
const L_ = (a, b) => ({ t: 'LINE', layer: '0', color: 0, lt: 'BYBLOCK', lw: -2, a, b });
const PT = p => ({ t: 'POINT', layer: 'Defpoints', color: 0, lt: 'BYLAYER', lw: -1, p: P(p.x, p.y) });
function readable(a) { a = normA(a); if (a > Math.PI / 2 + 1e-9 && a <= Math.PI * 1.5 + 1e-9) a -= Math.PI; return a; }
function textEnt(str, mid, h, rot) { return { t: 'MTEXT', layer: '0', color: 0, lt: 'BYBLOCK', lw: -2, p: mid, h, w: 0, attach: 5, rot: normD(rot * R2D), s: str, style: 'HJ_KOR' }; }
function textWidth(str, h) { const L = HJ.layoutMText({ s: str, h, w: 0 }); return L.w; }

function build(doc, e) {
  const C = compose(doc, e), s = C.s, sc = s.dimscale || 1;
  const h = s.dimtxt * sc, asz = s.dimasz * sc, exo = s.dimexo * sc, exe = s.dimexe * sc, gap = s.dimgap * sc;
  const out = []; const tw = textWidth(C.mtext, h);
  const userLoc = (e.f70 & 128) && e.p11;
  const boxAround = (mid, rot) => { if (!C.basic) return; const u = P(Math.cos(rot), Math.sin(rot)), n = perp(u), hw = tw / 2 + gap, hh = h / 2 + gap; const c = [add(add(mid, mul(u, -hw)), mul(n, -hh)), add(add(mid, mul(u, hw)), mul(n, -hh)), add(add(mid, mul(u, hw)), mul(n, hh)), add(add(mid, mul(u, -hw)), mul(n, hh))]; for (let i = 0; i < 4; i++) out.push(L_(c[i], c[(i + 1) % 4])); };
  if (e.dt === 0 || e.dt === 1) {
    if (!e.p13 || !e.p14 || !e.p10) return null;
    const u = linDir(e), n = perp(u);
    const off = dot(sub(e.p10, e.p13), n);
    const d1 = add(e.p13, mul(n, off)), d2 = add(add(e.p13, mul(n, off)), mul(u, dot(sub(e.p14, e.p13), u)));
    e.p10 = d2;
    for (const [o, d] of [[e.p13, d1], [e.p14, d2]]) { const v = sub(d, o), L = len(v); if (L > exo + 1e-9) { const w = unit(v); out.push(L_(add(o, mul(w, exo)), add(d, mul(w, exe)))); } else if (L > 1e-9) { const w = unit(v); out.push(L_(d, add(d, mul(w, exe)))); } }
    const D = dist(d1, d2), dir = D > 1e-12 ? unit(sub(d2, d1)) : u;
    const inside = D >= asz * 2 + (tw + gap * 2) * 0 + asz * 0.5;
    if (inside) { out.push(L_(d1, d2)); out.push(arrow(d1, mul(dir, -1), asz)); out.push(arrow(d2, dir, asz)); }
    else { out.push(L_(sub(d1, mul(dir, asz * 2)), add(d2, mul(dir, asz * 2)))); out.push(arrow(d1, dir, asz)); out.push(arrow(d2, mul(dir, -1), asz)); }
    const rot = readable(Math.atan2(dir.y, dir.x)), tu = P(Math.cos(rot), Math.sin(rot)), up = perp(tu);
    let mid;
    if (userLoc) mid = e.p11;
    else { mid = lerp(d1, d2, 0.5); if (s.dimtad) mid = add(mid, mul(up, gap + h / 2)); if (!inside && D < tw) mid = add(mid, mul(dir, 0)); }
    e.p11 = mid;
    out.push(textEnt(C.mtext, mid, h, rot)); boxAround(mid, rot);
    out.push(PT(e.p13), PT(e.p14), PT(d2));
  } else if (e.dt === 4 || e.dt === 3) {
    if (!e.p15 || !e.p10) return null;
    const c = e.dt === 4 ? e.p10 : lerp(e.p10, e.p15, 0.5), r = dist(c, e.p15);
    let u = unit(sub(e.p15, c));
    let loc = userLoc ? e.p11 : null;
    if (loc && dist(loc, c) > 1e-9) { u = unit(sub(loc, c)); e.p15 = add(c, mul(u, r)); if (e.dt === 3) e.p10 = sub(c, mul(u, r)); }
    const outside = loc ? dist(loc, c) > r : (r < tw * 0.6 + asz * 2);
    const rot = readable(Math.atan2(u.y, u.x)), tu = P(Math.cos(rot), Math.sin(rot)), up = perp(tu);
    const flip = Math.cos(Math.atan2(u.y, u.x) - rot) < 0 ? -1 : 1;   // 글자 방향이 반지름 방향과 반대인가
    if (outside) {
      const dl = loc ? Math.max(dist(loc, c) - r, asz * 1.5) : asz * 2;
      const tStart = add(e.p15, mul(u, dl)), tEnd = add(tStart, mul(u, tw + gap * 2));
      out.push(L_(e.dt === 3 ? e.p10 : e.p15, tEnd));
      out.push(arrow(e.p15, mul(u, -1), asz)); if (e.dt === 3) out.push(arrow(e.p10, u, asz));
      const mid = add(lerp(tStart, tEnd, 0.5), mul(up, gap + h / 2));
      e.p11 = userLoc ? e.p11 : mid; out.push(textEnt(C.mtext, mid, h, rot)); boxAround(mid, rot); void flip;
    } else {
      const a0 = e.dt === 3 ? e.p10 : c;
      out.push(L_(a0, e.p15)); out.push(arrow(e.p15, u, asz)); if (e.dt === 3) out.push(arrow(e.p10, mul(u, -1), asz));
      const mid = loc ? add(c, mul(u, dot(sub(loc, c), u))) : (e.dt === 3 ? c : lerp(c, e.p15, 0.5));
      const m2 = add(mid, mul(up, gap + h / 2)); e.p11 = userLoc ? e.p11 : m2; out.push(textEnt(C.mtext, m2, h, rot)); boxAround(m2, rot);
    }
    out.push(PT(e.p15), PT(e.p10));
  } else if (e.dt === 6) {   // Ver 3.00: 세로좌표 치수 - 형체 점에서 지시선 끝까지 (가운데에서 꺾임), 끝에 값
    if (!e.p13 || !e.p14) return null;
    const xT = !!(e.f70 & 64), f = e.p13, q = e.p14;
    const along = xT ? P(0, Math.sign(q.y - f.y) || 1) : P(Math.sign(q.x - f.x) || 1, 0);
    const Lm = xT ? Math.abs(q.y - f.y) : Math.abs(q.x - f.x), off = xT ? q.x - f.x : q.y - f.y;
    const s0 = add(f, mul(along, exo));
    if (Math.abs(off) > 1e-9 && Lm > asz * 3) {
      const m1 = add(f, mul(along, Lm * 0.5 - asz)), m2 = add(add(f, mul(along, Lm * 0.5 + asz)), xT ? P(off, 0) : P(0, off));
      out.push(L_(s0, m1), L_(m1, m2), L_(m2, q));
    } else out.push(L_(s0, xT ? P(f.x, q.y) : P(q.x, f.y)));
    const rot = xT ? Math.PI / 2 : 0, mid = add(q, mul(along, gap + tw / 2));
    e.p11 = userLoc ? e.p11 : mid; out.push(textEnt(C.mtext, e.p11, h, readable(Math.atan2(along.y, along.x) + (xT ? 0 : 0)))); boxAround(e.p11, rot);
    out.push(PT(e.p13), PT(e.p10 || P(0, 0)));
  } else if (isAng(e) || e.arcLen) {
    const f = angFrame(e); if (!f) return null;
    const { X, R } = f, a1 = f.a1, a2 = f.a2;
    const sw = normA(a2 - a1);
    out.push({ t: 'ARC', layer: '0', color: 0, lt: 'BYBLOCK', lw: -2, c: X, r: R, a1: normD(a1 * R2D), a2: normD(a2 * R2D) });
    const p1 = polar(X, R, a1), p2 = polar(X, R, a2);
    out.push(arrow(p1, mul(perp(P(Math.cos(a1), Math.sin(a1))), -1), asz));   // 호 시작: 시계 방향 접선
    out.push(arrow(p2, perp(P(Math.cos(a2), Math.sin(a2))), asz));           // 호 끝: 반시계 방향 접선
    // 치수 보조선 (호가 선 끝보다 멀리 있을 때)
    for (const [A, pt] of [[a1, p1], [a2, p2]]) {
      const dirA = P(Math.cos(A), Math.sin(A)); let far = 0;
      for (const q of f.ends) if (q) { const d = dot(sub(q, X), dirA); if (d > far && Math.abs(cross(sub(q, X), dirA)) < 1e-6 * (1 + len(sub(q, X)))) far = d; }
      if (R > far + exo) out.push(L_(add(X, mul(dirA, far + exo)), add(pt, mul(dirA, exe))));
    }
    const am = a1 + sw / 2, tdir = am + Math.PI / 2, rot = readable(tdir);
    const mid = userLoc ? e.p11 : polar(X, R + gap + h / 2, am);
    e.p11 = mid; out.push(textEnt(C.mtext, mid, h, rot)); boxAround(mid, rot);
    out.push(PT(X));
  } else return null;
  if (e.deco) { try { applyDeco(doc, e, out, { h, gap, tw }); } catch (er) { console.warn('치수 꾸밈', er); } }   // Ver 3.00: 검사 치수 · 꺾기 · 끊기 (데스크톱판 HJDECO 와 같음)
  e.meas = isAng(e) ? measure(e) * D2R : e.arcLen ? (angFrame(e) ? normA(angFrame(e).a2 - angFrame(e).a1) : 0) : measure(e);
  e.txt = C.code1;
  return out;
}

// ================================================================== Ver 3.00: 치수 꾸밈 (데스크톱판 hjcad_dimdeco 와 같은 모양 · 같은 XDATA 'HJDECO')
function applyDeco(doc, e, out, z) {
  const d = e.deco, mt = out.find(x => x.t === 'MTEXT'); const h = mt ? mt.h : z.h, g = Math.max(Math.abs(z.gap), 0.2 * h);
  const LN = (a, b) => L_(a, b);
  if (d.jog && (e.dt === 0 || e.dt === 1) && e.p13 && e.p14 && e.p10) {
    const u = linDir(e), dp = e.p10, proj = q => add(dp, mul(u, dot(sub(q, dp), u))), e1 = proj(e.p13), e2 = proj(e.p14);
    const t = +d.jog.t || 0.25, c = lerp(e1, e2, t), dd = 0.75 * h, n = perp(u), sg = dot(sub(e2, e1), u) >= 0 ? 1 : -1, uu = mul(u, sg);
    for (let i = 0; i < out.length; i++) { const x = out[i]; if (x.t !== 'LINE') continue; const L = dist(x.a, x.b); if (L < 1e-9) continue; const lu = unit(sub(x.b, x.a)); if (Math.abs(cross(lu, u)) > 1e-6) continue;
      if (Math.abs(dot(sub(c, x.a), perp(lu))) > 1e-6 * Math.max(1, L)) continue; const sc = dot(sub(c, x.a), lu); if (sc > dd && sc < L - dd) { out.splice(i, 1, LN(x.a, add(x.a, mul(lu, sc - dd))), LN(add(x.a, mul(lu, sc + dd)), x.b)); break; } }
    const Q = (a, b) => add(add(c, mul(uu, a)), mul(n, b));
    out.push({ t: 'LWPOLYLINE', layer: '0', color: 0, lt: 'BYBLOCK', lw: -2, closed: false, v: [Q(-dd, 0), Q(-dd / 3, dd), Q(dd / 3, -dd), Q(dd, 0)].map(q => ({ x: q.x, y: q.y, b: 0 })) });
  }
  if (d.breaks && d.breaks.with && d.breaks.with.length) {
    const gap = +d.breaks.gap || 3, pcs = [];
    for (const r of d.breaks.with) { const o = typeof r === 'number' ? doc.byId(r) : doc.ents.find(x => x.h === r); if (o && o !== e && HJ.entPieces) pcs.push(...HJ.entPieces(doc, o)); }
    if (pcs.length) for (let i = out.length - 1; i >= 0; i--) {
      const x = out[i]; if (x.t !== 'LINE') continue; const L = dist(x.a, x.b); if (L < gap * 0.5) continue; const u = unit(sub(x.b, x.a)), seg = { k: 'L', a: x.a, b: x.b }, ss = [];
      for (const q of pcs) for (const pt of HJ.interPieces(seg, q, false, false)) { const sv = dot(sub(pt, x.a), u); if (sv > 1e-6 && sv < L - 1e-6) ss.push(sv); }
      if (!ss.length) continue; ss.sort((a, b) => a - b); const cuts = [];
      for (const sv of ss) { const a0 = sv - gap / 2, a1 = sv + gap / 2; if (cuts.length && a0 <= cuts[cuts.length - 1][1]) cuts[cuts.length - 1][1] = Math.max(cuts[cuts.length - 1][1], a1); else cuts.push([a0, a1]); }
      const rep = []; let xx = 0; const Pt = sv => add(x.a, mul(u, sv));
      for (const [c0, c1] of cuts) { if (c0 > xx + 1e-9) rep.push(LN(Pt(xx), Pt(Math.min(c0, L)))); xx = Math.max(xx, c1); }
      if (xx < L - 1e-9) rep.push(LN(Pt(xx), x.b)); out.splice(i, 1, ...rep);
    }
  }
  if (d.insp && mt) {
    const rot = (mt.rot || 0) * D2R, cs = Math.cos(rot), sn = Math.sin(rot), w = textWidth(mt.s, h), ix = mt.p.x, iy = mt.p.y;
    const x0 = -w / 2, y0 = -h / 2, y1 = h / 2, label = String(d.insp.label || ''), rate = String(d.insp.rate || '');
    const wl = label ? textWidth(label, h) : 0, wr = rate ? textWidth(rate, h) : 0, va = x0 - g, vb = x0 + w + g;
    const xa = label ? va - (wl + 2 * g) : va, xb = rate ? vb + (wr + 2 * g) : vb, bot = y0 - g, top = y1 + g, ym = (bot + top) / 2, r = (top - bot) / 2;
    const T = (x, y) => P(ix + x * cs - y * sn, iy + x * sn + y * cs), shape = +d.insp.shape || 0;
    const pl = (pts, bl) => out.push({ t: 'LWPOLYLINE', layer: '0', color: 0, lt: 'BYBLOCK', lw: -2, closed: true, v: pts.map((q, i) => ({ x: q.x, y: q.y, b: bl ? bl[i] : 0 })) });
    if (shape === 0) pl([T(xa, top), T(xa, bot), T(xb, bot), T(xb, top)], [1, 0, 1, 0]);
    else if (shape === 1) pl([T(xa, top), T(xa - r, ym), T(xa, bot), T(xb, bot), T(xb + r, ym), T(xb, top)]);
    if (shape === 0 || shape === 1) { if (label) out.push(LN(T(va, bot), T(va, top))); if (rate) out.push(LN(T(vb, bot), T(vb, top))); }
    for (const [str, xc] of [[label, (xa + va) / 2], [rate, (vb + xb) / 2]]) if (str) { const q = T(xc, ym); out.push({ t: 'TEXT', layer: '0', color: 0, lt: 'BYBLOCK', lw: -2, p: q, p2: q, h, rot: normD(rot * R2D), s: str, style: 'HJ_KOR', wf: 1, ha: 1, va: 2 }); }
  }
}

function regen(doc, e, noUndo) {
  const ents = build(doc, e); if (!ents) return false;
  if (!e.blk || !doc.blocks.has(e.blk) || !String(e.blk).startsWith('*D')) e.blk = doc.uniqueBlockName('*D');
  if (!noUndo) doc.saveBlock(e.blk);
  let b = doc.blocks.get(e.blk);
  if (!b) { b = { name: e.blk, base: P(0, 0), flags: 1, ents: [] }; doc.blocks.set(e.blk, b); }
  b.ents = ents; HJ.blockChanged(b);
  e.gen = true; e.ds = e.ds && doc.dimstyles.has(String(e.ds).toUpperCase()) ? e.ds : 'HJCAD';
  e.info = Object.assign({}, DEFAULT_INFO, readInfo(e));
  HJ.touch(e);
  return true;
}

// DXF 쓰기용: ACAD DSTYLE 덮어쓰기 · HJCAD
function overrides(e, doc) {
  const C = compose(doc, e), o = C.ovr; const t = [[1000, 'DSTYLE'], [1002, '{']];
  const put = (name, code, val, kind) => { t.push([1070, code]); t.push([kind, val]); void name; };
  put('dimtol', 71, o.dimtol | 0, 1070); put('dimlim', 72, o.dimlim | 0, 1070);
  if (o.dimtp != null) put('dimtp', 47, +o.dimtp, 1040); if (o.dimtm != null) put('dimtm', 48, +o.dimtm, 1040);
  if (o.dimdec != null) put('dimdec', 271, o.dimdec | 0, 1070); if (o.dimtdec != null) put('dimtdec', 272, o.dimtdec | 0, 1070);
  if (o.dimtol || o.dimlim) { put('dimtfac', 146, C.s.dimtfac || 0.7, 1040); put('dimtolj', 283, 1, 1070); put('dimtzin', 284, 8, 1070); }
  t.push([1002, '}']);
  return t.length > 4 ? t : null;
}
function infoXdata(info) {
  const o = {}; for (const k in DEFAULT_INFO) o[k] = info[k] !== undefined ? info[k] : DEFAULT_INFO[k];
  if (info.arcLen) o.arcLen = true;   // Ver 3.00: 호 길이 치수
  const s = JSON.stringify(o); const out = [[1000, 'HJDIM']]; for (let i = 0; i < s.length; i += 200) out.push([1000, s.substr(i, 200)]); return out;
}

// ================================================================== 새 치수
function newDim(doc, props) {
  const e = Object.assign({ t: 'DIMENSION', layer: doc.autoLayer ? doc.autoLayer('dim') : '치수', color: 256, lt: 'BYLAYER', lw: -1, lts: 1, ds: 'HJCAD', f70: 0, info: Object.assign({}, DEFAULT_INFO) }, props);
  doc.ensureLayer(e.layer);
  return e;
}
// mode: 'auto' | 'h' | 'v' | 'aligned'
function linear(doc, p1, p2, loc, mode) {
  let dt = 0, a = 0;
  if (mode === 'aligned') dt = 1;
  else {
    let m = mode;
    if (m === 'auto' || !m) { const dx = Math.abs(p2.x - p1.x), dy = Math.abs(p2.y - p1.y), mx = Math.min(p1.x, p2.x), Mx = Math.max(p1.x, p2.x), my = Math.min(p1.y, p2.y), My = Math.max(p1.y, p2.y);
      const inX = loc.x > mx && loc.x < Mx, inY = loc.y > my && loc.y < My;
      m = inX && !inY ? 'h' : inY && !inX ? 'v' : (dx >= dy ? 'h' : 'v'); }
    a = m === 'v' ? 90 : 0;
  }
  const e = newDim(doc, { dt, ang: a, p13: P(p1.x, p1.y), p14: P(p2.x, p2.y), p10: P(loc.x, loc.y) });
  regen(doc, e, true); return e;
}
function radial(doc, circ, pick, loc, dia) {
  const c = circ.c, r = circ.r, u = unit(sub(loc || pick, c));
  const e = newDim(doc, dia ? { dt: 3, p15: add(c, mul(u, r)), p10: sub(c, mul(u, r)) } : { dt: 4, p10: P(c.x, c.y), p15: add(c, mul(u, r)) });
  if (loc) { e.p11 = P(loc.x, loc.y); e.f70 = 128; }
  regen(doc, e, true); return e;
}
function angular(doc, l1, l2, loc) {
  const e = newDim(doc, { dt: 2, p13: P(l1.a.x, l1.a.y), p14: P(l1.b.x, l1.b.y), p15: P(l2.a.x, l2.a.y), p10: P(l2.b.x, l2.b.y), p16: P(loc.x, loc.y), info: Object.assign({}, DEFAULT_INFO, { dec: 0 }) });
  regen(doc, e, true); return e;
}

// Ver 3.00: 세로좌표 치수 (xType = X 값을 잼) · 호 길이 치수 (3점 각도 치수 + 호 길이 값)
function ordinate(doc, origin, feat, lead, xType) {
  const e = newDim(doc, { dt: 6, p10: P(origin.x, origin.y), p13: P(feat.x, feat.y), p14: P(lead.x, lead.y), f70: xType ? 64 : 0 });
  regen(doc, e, true); return e;
}
function arcLength(doc, arc, loc) {
  const a1 = arc.a1 * D2R, a2 = arc.a2 * D2R;
  const e = newDim(doc, { dt: 5, p15: P(arc.c.x, arc.c.y), p13: polar(arc.c, arc.r, a1), p14: polar(arc.c, arc.r, a2), p10: P(loc.x, loc.y), p16: P(loc.x, loc.y), arcLen: true });
  e.info.arcLen = true;
  regen(doc, e, true); return e;
}

// ================================================================== 치수 값으로 형상 고치기 (끝점의 변만 움직임 - 데스크톱판 기본 방식)
function geomPoints(e) {   // 객체의 움직일 수 있는 점 (참조 반환)
  switch (e.t) {
    case 'LINE': return [e.a, e.b];
    case 'LWPOLYLINE': return e.v;
    case 'POINT': return [e.p];
    case 'SOLID': return e.q;
    default: return [];
  }
}
function setValue(doc, dim, newVal) {
  const s = style(doc, dim), lf = isAng(dim) ? 1 : (s.dimlfac || 1);
  const cur = measure(dim), target = newVal / lf, tol = Math.max(1e-6, cur * 1e-6, 1e-4);
  const delta = target - cur; if (Math.abs(delta) < 1e-12) return 'same';
  if (dim.dt === 3 || dim.dt === 4) {
    const c = dim.dt === 4 ? dim.p10 : lerp(dim.p10, dim.p15, 0.5), r0 = dim.dt === 4 ? cur : cur / 2, r1 = dim.dt === 4 ? target : target / 2;
    const tgt = doc.ents.filter(x => (x.t === 'CIRCLE' || x.t === 'ARC') && dist(x.c, c) < tol * 10 && Math.abs(x.r - r0) < tol * 10);
    if (!tgt.length) return 'nogeom';
    for (const x of tgt) { doc.modify(x); x.r = r1; }
    doc.modify(dim); const u = unit(sub(dim.p15, c)); dim.p15 = add(c, mul(u, r1)); if (dim.dt === 3) dim.p10 = sub(c, mul(u, r1));
    if (dim.info) dim.info.ovr = null;
    regen(doc, dim);
    // 같은 원에 붙은 다른 치수
    for (const d of doc.ents) if (d !== dim && d.t === 'DIMENSION' && (d.dt === 3 || d.dt === 4)) { const cc = d.dt === 4 ? d.p10 : lerp(d.p10, d.p15, 0.5); if (dist(cc, c) < tol * 10 && Math.abs((d.dt === 4 ? measure(d) : measure(d) / 2) - r0) < tol * 10) { doc.modify(d); const u2 = unit(sub(d.p15, cc)); d.p15 = add(cc, mul(u2, r1)); if (d.dt === 3) d.p10 = sub(cc, mul(u2, r1)); regen(doc, d); } }
    return 'ok';
  }
  if (dim.dt !== 0 && dim.dt !== 1) return 'unsupported';
  const u = linDir(dim);
  // 움직일 끝: 수평 · 수직은 오른쪽 · 위, 정렬은 두 번째 점
  let q = dim.p14, f = dim.p13;
  if (dim.dt === 0) { const pq = dot(dim.p14, u), pf = dot(dim.p13, u); if (pq < pf) { q = dim.p13; f = dim.p14; } }
  const sgn = Math.sign(dot(sub(q, f), u)) || 1, mv = mul(u, delta * sgn);
  // 움직일 점 모음: q 와 같은 점 + q 에서 치수 방향과 거의 직각으로 이어진 변
  const allPts = [];
  for (const x of doc.ents) { if (x === dim) continue; for (const p of geomPoints(x)) allPts.push({ x, p }); }
  const same = (a, b) => dist(a, b) < tol * 10;
  const moving = [P(q.x, q.y)];
  const addM = p => { if (!moving.some(m => same(m, p))) { moving.push(P(p.x, p.y)); return true; } return false; };
  let grew = true, guard = 0;
  while (grew && guard++ < 50) {
    grew = false;
    for (const x of doc.ents) {
      if (x.t === 'LINE') {
        const ia = moving.some(m => same(m, x.a)), ib = moving.some(m => same(m, x.b));
        if (ia !== ib) { const d = unit(sub(x.b, x.a)); if (Math.abs(dot(d, u)) < 0.02) { if (addM(ia ? x.b : x.a)) grew = true; } }
      } else if (x.t === 'LWPOLYLINE') {
        const v = x.v, n = v.length;
        for (let i = 0; i < (x.closed ? n : n - 1); i++) {
          const a = v[i], b = v[(i + 1) % n]; const ia = moving.some(m => same(m, a)), ib = moving.some(m => same(m, b));
          if (ia !== ib && !a.b) { const d = unit(sub(b, a)); if (Math.abs(dot(d, u)) < 0.02) { if (addM(ia ? b : a)) grew = true; } }
          if (ia !== ib && a.b) { if (addM(ia ? b : a)) grew = true; }   // 호 조각(모깎기)은 통째로
        }
      } else if (x.t === 'ARC') {
        const p1 = polar(x.c, x.r, x.a1 * D2R), p2 = polar(x.c, x.r, x.a2 * D2R);
        const i1 = moving.some(m => same(m, p1)), i2 = moving.some(m => same(m, p2));
        if (i1 !== i2 && x.r < Math.abs(cur) * 0.5) { if (addM(i1 ? p2 : p1)) grew = true; }
      }
    }
  }
  // 옮기기
  const isM = p => moving.some(m => same(m, p));
  const moved = new Set();
  for (const x of doc.ents) {
    if (x === dim) continue;
    if (x.t === 'LINE' || x.t === 'LWPOLYLINE' || x.t === 'SOLID' || x.t === 'POINT') {
      const pts = geomPoints(x); if (!pts.some(isM)) continue;
      doc.modify(x); for (const p of pts) if (isM(p)) { p.x += mv.x; p.y += mv.y; } moved.add(x);
    } else if (x.t === 'ARC') {
      const p1 = polar(x.c, x.r, x.a1 * D2R), p2 = polar(x.c, x.r, x.a2 * D2R);
      if (isM(p1) && isM(p2)) { doc.modify(x); x.c = add(x.c, mv); moved.add(x); }
      else if (isM(p1) || isM(p2)) { doc.modify(x); x.c = add(x.c, mv); moved.add(x); }
    } else if (x.t === 'CIRCLE') { if (isM(x.c)) { doc.modify(x); x.c = add(x.c, mv); moved.add(x); } }
    else if (x.t === 'DIMENSION') {
      let ch = false; for (const k of ['p10', 'p13', 'p14', 'p15', 'p16']) if (x[k] && isM(x[k])) ch = true;
      if (ch) { doc.modify(x); for (const k of ['p13', 'p14', 'p15', 'p16']) if (x[k] && isM(x[k])) x[k] = add(x[k], mv); if (x.dt === 4 || x.dt === 3 || x.dt === 2) { if (x.p10 && isM(x.p10)) x.p10 = add(x.p10, mv); } if (x.info) x.info.ovr = null; regen(doc, x); }
    }
    if (x.t === 'CIRCLE' || x.t === 'ARC') HJ.touch(x);
  }
  doc.modify(dim);
  if (q === dim.p14) dim.p14 = add(dim.p14, mv); else dim.p13 = add(dim.p13, mv);
  if (dim.dt === 1) dim.p10 = add(dim.p10, mv);
  if (dim.info) dim.info.ovr = null;
  regen(doc, dim);
  return moved.size ? 'ok' : 'nogeom';
}

HJ.Dim = { ordinate, arcLength, newDim, build, regen, measure, nominal, compose, readInfo, overrides, infoXdata, linear, radial, angular, setValue, isoFit, METHODS, HOLE_FITS, SHAFT_FITS, DEFAULT_INFO, style, fmtDim, isAng, fromDxf, toDxf, fitValues, fitLabel };
})();
