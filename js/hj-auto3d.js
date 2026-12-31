/* HJ-CAD Mobile - 2D 투상도 → 3D 자동 변환 (AUTO3D / A3D)
   Ver 2.00 (2026-12-31 최초 작성) 작성자: Lee Ho Jeong
   데스크톱판 hjcad_auto3d 의 판단 순서를 따름
   ① 선 분류      : 외형선 / 숨은선 / 중심선 / 해칭 - 레이어 이름 · 선종류로 판단
   ② 투상도 찾기  : 서로 닿은 외형선 · 숨은선 덩어리 = 뷰 (도곽 · 표제란 · 치수 · 문자 제외, 선 하나짜리 덩어리 제외, 테두리 사각형 제외)
   ③ 판단 순서
      · 뷰가 하나이고 긴 중심선 기준 대칭(또는 반쪽)          → 회전체
      · 끝면도(원) + 중심선이 있는 옆 뷰                        → 회전체
      · 정면도 + 평면도/측면도가 줄 맞춰 놓임                   → 3면도 복원 (제3각법 / 제1각법 - 도면 글자로 판단, 기본 제3각법)
          - 한 뷰만 모양이 있고 나머지가 네모                   → 그 뷰를 정확히 돌출 (구멍 · 카운터보어 · 막힌 구멍)
          - 그 밖                                                → 세 뷰 외곽의 교차 (곡면은 계단 모양으로 근사)
      · 그 밖에 뷰가 하나                                        → 돌출 (두께는 창에서 조정)
   ④ 회전체 단면: 해칭이 있으면 해칭된 곳만, 숨은선이 있으면 숨은선으로 둘러싼 안쪽(구멍)을 뺌, 둘 다 없으면 외곽 안쪽 전체
   ⑤ 구멍: 뷰 안의 따로 떨어진 닫힌 고리 → 다른 뷰의 숨은선(구멍 옆 벽)으로 깊이를 읽음, 숨은선이 없으면 관통 */
(function () {
'use strict';
const HJ = window.HJ; const { P, add, sub, mul, dot, cross, dist, unit, perp, lerp, ang, polar, normA } = HJ.V;
const TAU = Math.PI * 2;

// ================================================================== ① 선 분류
const SKIP_LAYERS = /^(치수|문자|지시선|도곽|표제란|DEFPOINTS|가상선|절단선|파단선|해칭)$/i;
function kindOf(doc, e) {
  const L = doc.layer(e.layer), name = (L && L.name) || e.layer || '';
  if (SKIP_LAYERS.test(name)) return null;
  let lt = String(e.lt || 'BYLAYER').toUpperCase(); if (lt === 'BYLAYER' || lt === 'BYBLOCK') lt = String((L && L.lt) || '').toUpperCase();
  if (/중심|CENTER/i.test(name) || /^(CENTER|DASHDOT|PHANTOM|ACAD_ISO0[4-9]|ACAD_ISO1[0-5])/.test(lt)) return 'cen';
  if (/숨은|HIDDEN/i.test(name) || /^(HIDDEN|DASHED|ACAD_ISO0[23])/.test(lt)) return 'hid';
  if (/치수|DIM|TEXT|문자|HATCH/i.test(name)) return null;
  return 'out';
}
// 객체 → 조각 {a, b, bulge, kind} (원은 반원 두 개)
function segsOf(e, kind) {
  const out = [];
  if (e.t === 'CIRCLE') { const a = P(e.c.x + e.r, e.c.y), b = P(e.c.x - e.r, e.c.y); out.push({ a, b, bulge: 1, kind }, { a: b, b: a, bulge: 1, kind }); return out; }
  if (e.t === 'ELLIPSE' || e.t === 'SPLINE') { const pts = e.t === 'ELLIPSE' ? HJ.ellipsePts(e, 48) : HJ.splinePts(e); for (let i = 0; i + 1 < pts.length; i++) if (dist(pts[i], pts[i + 1]) > 1e-9) out.push({ a: pts[i], b: pts[i + 1], bulge: 0, kind }); return out; }
  for (const q of HJ.pieces(e)) {
    if (q.k === 'L') { if (dist(q.a, q.b) > 1e-9) out.push({ a: P(q.a.x, q.a.y), b: P(q.b.x, q.b.y), bulge: 0, kind }); continue; }
    const sw = HJ.arcSweep(q) * (q.rev ? -1 : 1), s0 = q.rev ? q.e : q.s;
    const a = polar(q.c, q.r, s0), b = polar(q.c, q.r, s0 + sw);
    if (Math.abs(sw) > Math.PI * 1.5) { const m = polar(q.c, q.r, s0 + sw / 2); out.push({ a, b: m, bulge: Math.tan(sw / 8), kind }, { a: m, b, bulge: Math.tan(sw / 8), kind }); }
    else out.push({ a, b, bulge: Math.tan(sw / 4), kind });
  }
  return out;
}
const segPiece = s => { if (!s.bulge) return { k: 'L', a: s.a, b: s.b }; const A = HJ.bulgeArc(s.a, s.b, s.bulge); return A ? { k: 'A', c: A.c, r: A.r, s: A.s, e: A.e, rev: !A.ccw } : { k: 'L', a: s.a, b: s.b }; };
const segBB = s => HJ.bboxPiece(segPiece(s));
const thOf = s => 4 * Math.atan(s.bulge || 0);
function ptAt(s, t) { if (!s.bulge) return lerp(s.a, s.b, t); const A = HJ.bulgeArc(s.a, s.b, s.bulge); return polar(A.c, A.r, ang(A.c, s.a) + thOf(s) * t); }
function tOn(s, q, x) { if (q.k === 'L') return HJ.nearestOnPiece(q, x).t; const th = thOf(s), a0 = ang(q.c, s.a), a = ang(q.c, x); return th > 0 ? normA(a - a0) / th : normA(a0 - a) / -th; }
function subSeg(s, t0, t1) { return { a: ptAt(s, t0), b: ptAt(s, t1), bulge: s.bulge ? Math.tan(thOf(s) * (t1 - t0) / 4) : 0, kind: s.kind }; }
// 고리 점 목록 (호는 각도에 맞춰 잘게) - 시작점 포함, 끝점(=시작점) 뺌
function ptsOf(v, nFull) {
  const out = [], n = v.length, N0 = nFull || 48;
  for (let i = 0; i < n; i++) {
    const a = v[i], b = v[(i + 1) % n]; out.push(P(a.x, a.y));
    if (a.b) { const A = HJ.bulgeArc(a, b, a.b); if (A) { const th = 4 * Math.atan(a.b), N = Math.max(2, Math.ceil(Math.abs(th) / TAU * N0)), a0 = ang(A.c, a); for (let k = 1; k < N; k++) out.push(polar(A.c, A.r, a0 + th * k / N)); } }
  }
  return out;
}
// 곧은 변 사이 일직선 꼭짓점 빼기 (다른 선이 닿아 생긴 점)
function simplify(v, tol) {
  let out = v.slice(), ch = true;
  while (ch && out.length > 3) {
    ch = false;
    for (let i = 0; i < out.length; i++) {
      const n = out.length, a = out[(i - 1 + n) % n], b = out[i], c = out[(i + 1) % n];
      if (a.b || b.b) continue;
      const d = HJ.V.sub(c, a), L = Math.hypot(d.x, d.y); if (L < 1e-12) continue;
      if (Math.abs(cross(d, HJ.V.sub(b, a))) / L < tol && dot(HJ.V.sub(b, a), d) > 0 && dot(HJ.V.sub(c, b), d) > 0) { out.splice(i, 1); ch = true; break; }
    }
  }
  return out;
}
function revLoop(v) { const n = v.length, out = []; for (let k = 0; k < n; k++) { const i = (n - k) % n, pv = (i - 1 + n) % n; out.push({ x: v[i].x, y: v[i].y, b: -(v[pv].b || 0) }); } return out; }
function areaPts(p) { let a = 0; for (let i = 0; i < p.length; i++) a += cross(p[i], p[(i + 1) % p.length]); return a / 2; }
function signedArea(v) {
  let a = 0;
  for (let i = 0; i < v.length; i++) {
    const p = v[i], q = v[(i + 1) % v.length]; a += cross(p, q) / 2;
    if (p.b) { const th = Math.abs(4 * Math.atan(p.b)), c = dist(p, q); if (c > 1e-12) { const r = c / 2 / Math.sin(th / 2); a += Math.sign(p.b) * r * r * (th - Math.sin(th)) / 2; } }
  }
  return a;
}

// ================================================================== 평면 그래프: 교차점에서 나누기 → 면 모두 찾기
function splitSegs(segs, tol) {
  const pcs = segs.map(segPiece), bbs = pcs.map(q => HJ.bboxPiece(q)), cuts = segs.map(() => [0, 1]);
  for (let i = 0; i < segs.length; i++) for (let j = i + 1; j < segs.length; j++) {
    const A = bbs[i], B = bbs[j]; if (A[2] < B[0] - tol || B[2] < A[0] - tol || A[3] < B[1] - tol || B[3] < A[1] - tol) continue;
    const xs = HJ.interPieces(pcs[i], pcs[j], false, false);
    // 끝점이 다른 선 위에 놓인 경우 (T 자 만남 - 교차 계산이 놓칠 수 있음)
    for (const [k, o] of [[i, j], [j, i]]) for (const e of [segs[k].a, segs[k].b]) { const n = HJ.nearestOnPiece(pcs[o], e); if (dist(n.p, e) < tol) xs.push(e); }
    for (const x of xs) {
      const ti = tOn(segs[i], pcs[i], x), tj = tOn(segs[j], pcs[j], x);
      if (ti > 1e-7 && ti < 1 - 1e-7 && dist(ptAt(segs[i], ti), x) < tol * 10) cuts[i].push(ti);
      if (tj > 1e-7 && tj < 1 - 1e-7 && dist(ptAt(segs[j], tj), x) < tol * 10) cuts[j].push(tj);
    }
  }
  const out = [];
  segs.forEach((s, i) => {
    const ts = [...new Set(cuts[i].map(t => +t.toFixed(9)))].sort((a, b) => a - b);
    for (let k = 0; k + 1 < ts.length; k++) { const p = subSeg(s, ts[k], ts[k + 1]); if (dist(p.a, p.b) > tol) out.push(p); }
  });
  return out;
}
function planar(segs, tol) {
  const key = q => Math.round(q.x / tol) + ',' + Math.round(q.y / tol);
  const V = new Map(), H = [];
  const vid = q => { const k = key(q); if (!V.has(k)) V.set(k, { p: P(q.x, q.y), out: [] }); return V.get(k); };
  for (const s of segs) {
    const va = vid(s.a), vb = vid(s.b); if (va === vb) continue;
    const dup = va.out.find(h => h.to === vb && Math.abs(h.b - (s.bulge || 0)) < 1e-4);
    if (dup) { if (s.kind === 'out') dup.kind = dup.tw.kind = 'out'; continue; }   // 겹친 선: 실선이 이김
    const h1 = { from: va, to: vb, b: s.bulge || 0, kind: s.kind }, h2 = { from: vb, to: va, b: -(s.bulge || 0), kind: s.kind }; h1.tw = h2; h2.tw = h1;
    va.out.push(h1); vb.out.push(h2); H.push(h1, h2);
  }
  let ch = true; while (ch) { ch = false; for (const v of V.values()) if (v.out.length === 1) { const h = v.out[0]; v.out = []; h.to.out = h.to.out.filter(x => x !== h.tw); h.dead = h.tw.dead = true; ch = true; } }
  const tan = (h, atEnd) => { if (!h.b) return unit(sub(h.to.p, h.from.p)); const A = HJ.bulgeArc(h.from.p, h.to.p, h.b); const r = unit(sub(atEnd ? h.to.p : h.from.p, A.c)); return A.ccw ? perp(r) : mul(perp(r), -1); };
  const next = h => {
    const bk = mul(tan(h, true), -1), ab = Math.atan2(bk.y, bk.x); let nx = null, nd = Infinity;
    for (const o of h.to.out) { if (o.dead) continue; const t = tan(o, false); let d = normA(ab - Math.atan2(t.y, t.x)); if (o === h.tw) d = TAU; else if (d < 1e-9) d = TAU - 1e-9; if (d < nd) { nd = d; nx = o; } }
    return nx;
  };
  const faces = [];
  for (const h0 of H) {
    if (h0.dead || h0.face) continue;
    const f = { hs: [] }; let h = h0, g = 0;
    do { h.face = f; f.hs.push(h); h = next(h); } while (h && h !== h0 && ++g < 100000);
    if (!h) continue;
    f.v = f.hs.map(x => ({ x: x.from.p.x, y: x.from.p.y, b: x.b }));
    f.area = signedArea(f.v); faces.push(f);
    // 면 안의 한 점: 가장 긴 변 가운데에서 왼쪽으로 조금
    const lh = f.hs.reduce((a, b) => (dist(a.from.p, a.to.p) > dist(b.from.p, b.to.p) ? a : b));
    const m = ptAt({ a: lh.from.p, b: lh.to.p, bulge: lh.b }, 0.5), t = (() => { if (!lh.b) return unit(sub(lh.to.p, lh.from.p)); const A = HJ.bulgeArc(lh.from.p, lh.to.p, lh.b); const r = unit(sub(m, A.c)); return A.ccw ? perp(r) : mul(perp(r), -1); })();
    f.inner = add(m, mul(perp(t), Math.max(tol * 20, Math.sqrt(Math.abs(f.area)) * 0.01)));
  }
  return { faces, H };
}
// 재료 면들의 경계 → 고리 (재료가 왼쪽)
function boundaryLoops(faces, isMat) {
  const mat = new Set(faces.filter(isMat)), B = [];
  for (const f of mat) for (const h of f.hs) if (!mat.has(h.tw.face)) B.push(h);
  const from = new Map(); for (const h of B) { if (!from.has(h.from)) from.set(h.from, []); from.get(h.from).push(h); }
  const used = new Set(), loops = [];
  for (const h0 of B) {
    if (used.has(h0)) continue; const lp = []; let h = h0, g = 0;
    while (h && !used.has(h) && g++ < 100000) { used.add(h); lp.push({ x: h.from.p.x, y: h.from.p.y, b: h.b }); const c = (from.get(h.to) || []).filter(x => !used.has(x)); h = c.find(x => x.face === h.face) || c[0]; }
    if (lp.length >= 2) loops.push(lp);
  }
  return loops;
}

// ================================================================== ② 투상도 찾기
function findViews(doc, ents) {
  const items = [], cens = [], hatches = [], texts = [];
  for (const e of ents) {
    if (e.t === 'TEXT' || e.t === 'MTEXT' || e.t === 'ATTRIB') { texts.push(String(e.s || e.v || '')); continue; }
    if (e.t === 'HATCH') { const L = doc.layer(e.layer); if (!/(도곽|표제란)/.test(L.name)) hatches.push(e); continue; }
    if (!['LINE', 'ARC', 'CIRCLE', 'LWPOLYLINE', 'ELLIPSE', 'SPLINE'].includes(e.t)) continue;
    const k = kindOf(doc, e); if (!k) continue;
    if (k === 'cen') { cens.push(e); continue; }
    const ss = segsOf(e, k); if (!ss.length) continue;
    let bb = [Infinity, Infinity, -Infinity, -Infinity]; for (const s of ss) bb = HJ.bboxUnion(bb, segBB(s));
    items.push({ e, k, ss, bb });
  }
  if (!items.length) return { views: [], cens, hatches, texts, size: 1, gap: 1e-3 };
  let all = [Infinity, Infinity, -Infinity, -Infinity]; for (const it of items) all = HJ.bboxUnion(all, it.bb);
  const size = Math.max(all[2] - all[0], all[3] - all[1], 1e-6), gap = size * 0.003;
  // 닿은 것끼리 묶기 (끝점 · 교차)
  const par = items.map((_, i) => i), find = i => { while (par[i] !== i) i = par[i] = par[par[i]]; return i; };
  const pcs = items.map(it => it.ss.map(segPiece)), ends = items.map(it => it.ss.flatMap(s => [s.a, s.b]));
  for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {
    const A = items[i].bb, B = items[j].bb; if (A[2] < B[0] - gap || B[2] < A[0] - gap || A[3] < B[1] - gap || B[3] < A[1] - gap) continue;
    if (find(i) === find(j)) continue;
    let touch = ends[i].some(p => pcs[j].some(q => dist(HJ.nearestOnPiece(q, p).p, p) < gap)) || ends[j].some(p => pcs[i].some(q => dist(HJ.nearestOnPiece(q, p).p, p) < gap));
    if (!touch) touch = pcs[i].some(q1 => pcs[j].some(q2 => HJ.interPieces(q1, q2, false, false).length));
    if (touch) par[find(i)] = find(j);
  }
  const groups = new Map(); items.forEach((it, i) => { const r = find(i); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(it); });
  let views = [...groups.values()].map(g => { let bb = [Infinity, Infinity, -Infinity, -Infinity]; for (const it of g) bb = HJ.bboxUnion(bb, it.bb); return { items: g, bb }; });
  views = views.filter(v => !(v.items.length === 1 && v.items[0].e.t === 'LINE'));   // 선 하나짜리 덩어리 (남은 치수보조선 등)
  const inside = (a, b) => a.bb[0] >= b.bb[0] - gap && a.bb[2] <= b.bb[2] + gap && a.bb[1] >= b.bb[1] - gap && a.bb[3] <= b.bb[3] + gap;
  // 도면 테두리 (외형선 레이어에 직접 그린 것): 다른 덩어리를 모두 품고, 그 안에 선으로 된 뷰가 둘 이상, 용지 비율, 선 대부분이 자기 테두리 위
  views = views.filter(v => {
    const ins = views.filter(o => o !== v && inside(o, v)); if (ins.length < views.length - 1) return true;
    if (ins.filter(o => o.items.length >= 3 && o.items.some(it => it.e.t === 'LINE' || it.e.t === 'LWPOLYLINE')).length < 2) return true;
    const ar = (v.bb[2] - v.bb[0]) / Math.max(1e-9, v.bb[3] - v.bb[1]), r = Math.max(ar, 1 / ar); if (r < 1.3 || r > 1.6) return true;
    let on = 0, tot = 0; const t = gap * 2;
    for (const it of v.items) for (const s of it.ss) { const L = dist(s.a, s.b); tot += L; const m = lerp(s.a, s.b, 0.5); if (!s.bulge && (Math.abs(m.x - v.bb[0]) < t || Math.abs(m.x - v.bb[2]) < t || Math.abs(m.y - v.bb[1]) < t || Math.abs(m.y - v.bb[3]) < t)) on += L; }
    return on < tot * 0.5;
  });
  views.sort((a, b) => (b.bb[2] - b.bb[0]) * (b.bb[3] - b.bb[1]) - (a.bb[2] - a.bb[0]) * (a.bb[3] - a.bb[1]));
  const merged = [];
  for (const v of views) { const host = merged.find(m => inside(v, m)); if (host) { host.items.push(...v.items); } else merged.push(v); }
  let mx = 0; for (const v of merged) mx = Math.max(mx, v.bb[2] - v.bb[0], v.bb[3] - v.bb[1]);
  views = merged.filter(v => Math.max(v.bb[2] - v.bb[0], v.bb[3] - v.bb[1]) > mx * 0.05);
  for (const v of views) {
    v.w = v.bb[2] - v.bb[0]; v.h = v.bb[3] - v.bb[1];
    v.cen = cens.filter(c => { const b = HJ.entBBox(doc, c); return b[2] >= v.bb[0] - gap && b[0] <= v.bb[2] + gap && b[3] >= v.bb[1] - gap && b[1] <= v.bb[3] + gap; });
    v.hat = hatches.filter(hh => { let b = [Infinity, Infinity, -Infinity, -Infinity]; for (const lp of hh.loops || []) b = HJ.bboxPts(lp, b); return b[0] >= v.bb[0] - gap && b[2] <= v.bb[2] + gap && b[1] >= v.bb[1] - gap && b[3] <= v.bb[3] + gap; });
    v.segs = v.items.flatMap(it => it.ss);
  }
  return { views, cens, hatches, texts, size, gap };
}

// ================================================================== 뷰의 재료 영역 (외곽 + 따로 떨어진 닫힌 고리)
function viewRegion(view, tol) {
  if (view._rg) return view._rg;
  const G = planar(splitSegs(view.segs.filter(s => s.kind !== 'cen'), tol), tol);
  const outerFaces = G.faces.filter(f => f.area < -tol * tol).sort((a, b) => a.area - b.area);
  if (!outerFaces.length) return null;
  const main = outerFaces[0], outer = simplify(revLoop(main.v), tol * 10), outerPts = ptsOf(outer);
  const holes = [];
  for (const f of outerFaces.slice(1)) {
    const v = simplify(revLoop(f.v), tol * 10), pts = ptsOf(v); if (!HJ.inPoly(pts[0], outerPts)) continue;
    const hidden = f.hs.every(h => h.kind === 'hid');
    holes.push({ v, pts, hidden, bb: HJ.bboxPts(pts) });
  }
  const isRect = outer.length === 4 && outer.every(p => !p.b) && outer.every((p, i) => { const q = outer[(i + 1) % 4]; return Math.abs(p.x - q.x) < tol || Math.abs(p.y - q.y) < tol; });
  const curved = outer.some(p => p.b) || holes.length > 0;
  const circ = (() => { if (!outer.every(p => p.b)) return null; const cs = outer.map((p, i) => HJ.bulgeArc(p, outer[(i + 1) % outer.length], p.b)); if (cs.some(c => !c)) return null; const c0 = cs[0]; return cs.every(c => dist(c.c, c0.c) < tol * 50 && Math.abs(c.r - c0.r) < tol * 50) ? { c: c0.c, r: c0.r } : null; })();
  return (view._rg = { outer, outerPts, holes, isRect, curved, circ, faces: G.faces, inside: p => HJ.inPoly(p, outerPts) });
}

// ================================================================== ③ 회전체
function axisOf(view) {   // 뷰를 가로지르는 가장 긴 중심선 (직선)
  let best = null;
  for (const c of view.cen) {
    let a, b;
    if (c.t === 'LINE') { a = c.a; b = c.b; } else if (c.t === 'LWPOLYLINE' && c.v.length === 2 && !c.v[0].b) { a = c.v[0]; b = c.v[1]; } else continue;
    const u = unit(sub(b, a)), ext = Math.abs(u.x) * view.w + Math.abs(u.y) * view.h, L = dist(a, b);
    if (L < ext * 0.6) continue;
    if (!best || L > best.L) best = { a: P(a.x, a.y), b: P(b.x, b.y), L, u };
  }
  return best;
}
function symmetryScore(view, ax) {
  const n = perp(ax.u), pts = view.segs.filter(s => s.kind === 'out').flatMap(s => [s.a, s.b]); if (!pts.length) return { score: 0, half: false, side: 1 };
  const tol = Math.max(view.w, view.h) * 0.01;
  const side = pts.map(p => dot(sub(p, ax.a), n));
  const up = side.filter(s => s > tol).length, dn = side.filter(s => s < -tol).length;
  if (!up || !dn) return { score: 1, half: true, side: up ? 1 : -1 };
  let hit = 0;
  for (const p of pts) { const d = dot(sub(p, ax.a), n), q = sub(p, mul(n, 2 * d)); if (pts.some(r => dist(r, q) < tol)) hit++; }
  // 바깥 윤곽 높이로도 (나사산처럼 위 · 아래가 반 피치 어긋난 경우)
  const ts = pts.map(p => dot(sub(p, ax.a), ax.u)), t0 = Math.min(...ts), t1 = Math.max(...ts); let ok = 0;
  for (let k = 1; k < 20; k++) { const t = t0 + (t1 - t0) * k / 20; let mu = 0, md = 0; pts.forEach((p, i) => { if (Math.abs(ts[i] - t) < (t1 - t0) / 20) { mu = Math.max(mu, side[i]); md = Math.max(md, -side[i]); } }); if (Math.abs(mu - md) < tol * 3) ok++; }
  return { score: Math.max(hit / pts.length, ok / 19), half: false, side: up >= dn ? 1 : -1 };
}
function revolveFromView(view, ax, opt) {
  const n = perp(ax.u), sym = symmetryScore(view, ax), sgn = sym.side || 1;
  const tol = Math.max(view.w, view.h) * 2e-6 + 1e-7;
  const ts = view.segs.flatMap(s => [s.a, s.b]).map(p => dot(sub(p, ax.a), ax.u));
  const t0 = Math.min(...ts), t1 = Math.max(...ts), A0 = add(ax.a, mul(ax.u, t0)), A1 = add(ax.a, mul(ax.u, t1));
  let sp = splitSegs(view.segs.filter(s => s.kind !== 'cen').concat([{ a: A0, b: A1, bulge: 0, kind: 'axis' }]), tol);
  sp = sp.filter(s => dot(sub(ptAt(s, 0.5), ax.a), n) * sgn > -tol * 10);
  const G = planar(sp, tol);
  const bounded = G.faces.filter(f => f.area > tol * tol);
  const hatchLoops = view.hat.flatMap(h => (h.loops || []).map(lp => HJ.loopPts(lp)));
  const anyHid = view.segs.some(s => s.kind === 'hid');
  const mode = hatchLoops.length ? '해칭된 단면' : anyHid ? '외곽 안쪽 − 숨은선 안쪽(구멍)' : '외곽 안쪽 전체';
  const isMat = f => {
    if (!(f.area > tol * tol)) return false;
    if (hatchLoops.length) return hatchLoops.some(pl => HJ.inPoly(f.inner, pl));
    if (anyHid && f.hs.some(h => h.kind === 'hid') && f.hs.every(h => h.kind === 'hid' || h.kind === 'axis' || (h.tw.face && h.tw.face.area < 0))) return false;   // 숨은선 + 축 + 바깥 테두리로만 둘러싼 칸 = 구멍
    return true;
  };
  const loops = boundaryLoops(bounded, isMat);
  if (!loops.length) return null;
  const mesh = HJ.Solid.revolve(loops.map(v => ({ v, closed: true })), { a: A0, b: A1 }, opt.deg || 360, opt.seg || 96);
  return { mesh, how: `회전체 - 중심선을 축으로 (${sym.half ? '반쪽 그림' : '대칭 ' + Math.round(sym.score * 100) + '%'}, 단면: ${mode})` };
}

// ================================================================== ⑤ 3면도: 뷰 역할 · 좌표
// 3D 좌표: X = 도면 가로, Z = 정면도 세로, Y = 깊이(정면 쪽에서 0, 안쪽으로 +)
function roles(views) {
  if (views.length < 2) return null;
  const ov = (a0, a1, b0, b1) => Math.max(0, Math.min(a1, b1) - Math.max(a0, b0)) / Math.max(1e-9, Math.min(a1 - a0, b1 - b0));
  const V = views.slice(0, 5); let best = null;
  for (const F of V) {
    const vs = V.filter(v => v !== F && ov(F.bb[0], F.bb[2], v.bb[0], v.bb[2]) > 0.8 && Math.abs((v.bb[0] + v.bb[2]) / 2 - (F.bb[0] + F.bb[2]) / 2) < F.w * 0.15 + 1e-9 && (v.bb[1] > F.bb[3] || v.bb[3] < F.bb[1]));
    const hs = V.filter(v => v !== F && ov(F.bb[1], F.bb[3], v.bb[1], v.bb[3]) > 0.8 && Math.abs((v.bb[1] + v.bb[3]) / 2 - (F.bb[1] + F.bb[3]) / 2) < F.h * 0.15 + 1e-9 && (v.bb[0] > F.bb[2] || v.bb[2] < F.bb[0]));
    const near = (a, b) => Math.min(Math.abs(a.bb[1] - b.bb[3]), Math.abs(a.bb[3] - b.bb[1]), Math.abs(a.bb[0] - b.bb[2]), Math.abs(a.bb[2] - b.bb[0]));
    vs.sort((a, b) => near(a, F) - near(b, F)); hs.sort((a, b) => near(a, F) - near(b, F));
    const T = vs[0] || null, S = hs[0] || null, sc = (T ? 1 : 0) + (S ? 1 : 0) + (F === V[0] ? 0.1 : 0);
    if ((T || S) && (!best || sc > best.sc)) best = { F, T, S, sc, tPos: T && (T.bb[1] > F.bb[3] ? 'above' : 'below'), sPos: S && (S.bb[0] > F.bb[2] ? 'right' : 'left') };
  }
  return best;
}
// 뷰마다 도면 점 ↔ 3D 두 좌표
function frames(R, proj) {
  const F = R.F, T = R.T, S = R.S, z0 = F.bb[1];
  const fr = [{ v: F, role: 'F', axes: ['X', 'Z'], dir: 'Y', map: p => ({ X: p.x, Z: p.y - z0 }), un: (o) => P(o.X, o.Z + z0) }];
  if (T) {
    // 제3각법: 정면 쪽 = 정면도에 가까운 변, 제1각법: 먼 변
    const plus = (R.tPos === 'above') === (proj !== 'first');   // 아래 변에서 깊이 +
    const e = plus ? T.bb[1] : T.bb[3];
    fr.push({ v: T, role: 'T', axes: ['X', 'Y'], dir: 'Z', map: p => ({ X: p.x, Y: plus ? p.y - e : e - p.y }), un: o => P(o.X, plus ? e + o.Y : e - o.Y) });
  }
  if (S) {
    const plus = (R.sPos === 'right') === (proj !== 'first');   // 왼쪽 변에서 깊이 +
    const e = plus ? S.bb[0] : S.bb[2];
    fr.push({ v: S, role: 'S', axes: ['Y', 'Z'], dir: 'X', map: p => ({ Y: plus ? p.x - e : e - p.x, Z: p.y - z0 }), un: o => P(plus ? e + o.Y : e - o.Y, o.Z + z0) });
  }
  return fr;
}
// 구멍 깊이: 구멍 방향(dir)이 보이는 다른 뷰에서, 구멍 옆 벽 자리의 숨은선(dir 방향 직선)이 차지하는 범위
function holeRange(fr, frs, hole, ext, tol) {
  const D = fr.dir, ms = hole.pts.map(fr.map);
  const rng = {}; for (const a of fr.axes) { const vs = ms.map(m => m[a]); rng[a] = [Math.min(...vs), Math.max(...vs)]; }
  let lo = Infinity, hi = -Infinity, seen = false;
  for (const g of frs) {
    if (g === fr || !g.axes.includes(D)) continue;
    const Q = g.axes.find(a => a !== D); if (!rng[Q]) continue;
    for (const s of g.v.segs) {
      if (s.kind !== 'hid' || s.bulge) continue;
      const a = g.map(s.a), b = g.map(s.b); if (Math.abs(a[Q] - b[Q]) > tol * 20) continue;   // dir 방향 직선만
      seen = true;
      if (Math.min(Math.abs(a[Q] - rng[Q][0]), Math.abs(a[Q] - rng[Q][1])) > Math.max(tol * 200, (rng[Q][1] - rng[Q][0]) * 0.03)) continue;
      lo = Math.min(lo, a[D], b[D]); hi = Math.max(hi, a[D], b[D]);
    }
  }
  const full = ext[D];
  if (!(hi > lo) || hi - lo > (full[1] - full[0]) * 0.97) return { lo: full[0] - 1, hi: full[1] + 1, thru: true, guessed: !(hi > lo) && !seen };
  // 막힌 구멍: 가까운 바깥 면까지 늘림 (숨은선은 바닥에서 끝나므로)
  if (lo - full[0] < full[1] - hi) lo = full[0] - 1; else hi = full[1] + 1;
  return { lo, hi, thru: false };
}

// --- (가) 한 뷰만 모양 → 그 뷰를 정확히 돌출 (구멍은 깊이별로 층을 나눠 정확히)
function profileExtrude(fr, frs, ext, tol, opt) {
  const rg = viewRegion(fr.v, tol), D = fr.dir, [U, W] = fr.axes;
  const to2 = p => { const m = fr.map(p); return P(m[U], m[W]); };
  let outer = ptsOf(rg.outer, opt.nCirc).map(to2); if (areaPts(outer) < 0) outer.reverse();
  const holes = rg.holes.map(h => { let pts = ptsOf(h.v, opt.nCirc).map(to2); if (areaPts(pts) < 0) pts.reverse(); const r = holeRange(fr, frs, h, ext, tol); return { pts, lo: Math.max(ext[D][0], r.lo), hi: Math.min(ext[D][1], r.hi), thru: r.thru, guessed: r.guessed }; });
  // 구멍 포함 관계 (부모 = 바로 바깥 구멍)
  holes.forEach(h => { h.area = areaPts(h.pts); h.par = null; });
  holes.forEach(h => { let best = null; for (const o of holes) if (o !== h && o.area > h.area && HJ.inPoly(h.pts[0], o.pts) && (!best || o.area < best.area)) best = o; h.par = best; });
  const d0 = ext[D][0], d1 = ext[D][1];
  const lv = [...new Set([d0, d1, ...holes.flatMap(h => [h.lo, h.hi])].map(v => +v.toFixed(7)))].sort((a, b) => a - b);
  const act = (h, a, b) => h.lo <= a + 1e-9 && h.hi >= b - 1e-9;   // 층 [a,b] 에 구멍이 있음
  const P3 = (p, d) => { const o = {}; o[U] = p.x; o[W] = p.y; o[D] = d; return [o.X, o.Y, o.Z]; };
  const faces = [];
  const ring = (pts, d, up) => { const r = pts.map(p => P3(p, d)); return up ? r : r.reverse(); };
  const wall = (pts, a, b, out) => {
    const ls = lv.filter(v => v >= a - 1e-9 && v <= b + 1e-9);
    for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; for (let k = 0; k + 1 < ls.length; k++) { const f = [P3(p, ls[k]), P3(q, ls[k]), P3(q, ls[k + 1]), P3(p, ls[k + 1])]; faces.push({ o: out ? f : f.reverse() }); } }
  };
  wall(outer, d0, d1, true);
  for (const h of holes) wall(h.pts, h.lo, h.hi, false);
  // 층 사이 면
  for (let k = 0; k < lv.length; k++) {
    const d = lv[k], below = k > 0 ? [lv[k - 1], d] : null, above = k + 1 < lv.length ? [d, lv[k + 1]] : null;
    const inB = h => below && act(h, below[0], below[1]), inA = h => above && act(h, above[0], above[1]);
    const voidAt = (h, side) => { for (let o = h; o; o = o.par) if (side(o)) return true; return false; };   // 자기나 바깥 구멍이 비어 있음
    const topMost = (list) => list.filter(h => !list.some(o => o !== h && (function anc(x) { for (let p = x.par; p; p = p.par) if (p === o) return true; return false; })(h)));
    // 맨 아래 · 맨 위 끝면
    if (k === 0 || k === lv.length - 1) {
      const side = k === 0 ? inA : inB, hs = topMost(holes.filter(side));
      faces.push({ o: ring(outer, d, k !== 0), holes: hs.map(h => ring(h.pts, d, k === 0)) });
      continue;
    }
    // 위쪽만 빈 구멍 (아래가 재료) → 위를 보는 바닥면, 아래쪽만 빈 구멍 → 아래를 보는 면
    for (const h of holes) {
      const a = inA(h), b = inB(h); if (a === b) continue;
      if (h.par && (voidAt(h.par, inA) || voidAt(h.par, inB))) { if (voidAt(h.par, a ? inB : inA)) continue; }
      const other = a ? inB : inA, kids = topMost(holes.filter(o => o.par && (function anc(x) { for (let p = x.par; p; p = p.par) if (p === h) return true; return false; })(o) && other(o)));
      faces.push({ o: ring(h.pts, d, a), holes: kids.map(c => ring(c.pts, d, !a)) });
    }
  }
  const mesh = HJ.Solid.orient({ faces });
  const nThru = holes.filter(h => h.thru).length, nBlind = holes.length - nThru, nGuess = holes.filter(h => h.guessed).length;
  const names = { F: '정면도', T: '평면도', S: '측면도' };
  return { mesh, how: `${names[fr.role]} 윤곽을 ${HJ.fmt(d1 - d0, 3)} 돌출${holes.length ? ` · 구멍 ${holes.length}개 (관통 ${nThru}, 막힘/카운터보어 ${nBlind}${nGuess ? `, 숨은선 없어 관통으로 본 것 ${nGuess}` : ''})` : ''}` };
}

// --- (나) 세 뷰 외곽의 교차 (칸 나누기) - 곡면은 계단 모양
function gridCarve(frs, ext, tol, opt) {
  const byRole = r => frs.find(f => f.role === r);
  const F = byRole('F'), T = byRole('T'), S = byRole('S');
  const regs = frs.map(f => ({ f, rg: viewRegion(f.v, tol) }));
  if (regs.some(r => !r.rg)) return { err: '뷰의 외곽을 닫힌 모양으로 읽지 못했습니다' };
  const N = opt.nCirc || 24;
  const brk = { X: [ext.X[0], ext.X[1]], Y: [ext.Y[0], ext.Y[1]], Z: [ext.Z[0], ext.Z[1]] };
  const pockets = [];
  for (const { f, rg } of regs) {
    for (const p of ptsOf(rg.outer, N)) { const m = f.map(p); for (const a of f.axes) brk[a].push(m[a]); }
    for (const h of rg.holes) {
      const r = holeRange(f, frs, h, ext, tol), pts = ptsOf(h.v, N);
      for (const p of pts) { const m = f.map(p); for (const a of f.axes) brk[a].push(m[a]); }
      brk[f.dir].push(Math.max(ext[f.dir][0], r.lo), Math.min(ext[f.dir][1], r.hi));
      pockets.push({ f, pts, lo: r.lo, hi: r.hi });
    }
  }
  const clean = (arr, lo, hi) => { const s = arr.filter(v => v >= lo - tol && v <= hi + tol).sort((a, b) => a - b); const o = []; for (const v of s) if (!o.length || v - o[o.length - 1] > tol * 100) o.push(v); return o; };
  const xs = clean(brk.X, ext.X[0], ext.X[1]), ys = clean(brk.Y, ext.Y[0], ext.Y[1]), zs = clean(brk.Z, ext.Z[0], ext.Z[1]);
  const nx = xs.length - 1, ny = ys.length - 1, nz = zs.length - 1;
  if (nx * ny * nz > 2.5e6) return { err: `곡선이 많아 칸이 너무 많습니다 (${nx}×${ny}×${nz}) - '곡선 나눔'을 줄이거나 회전체 · 돌출로 바꿔 보세요`, retry: true };
  const C = { X: i => (xs[i] + xs[i + 1]) / 2, Y: j => (ys[j] + ys[j + 1]) / 2, Z: k => (zs[k] + zs[k + 1]) / 2 };
  const n = { X: nx, Y: ny, Z: nz };
  // 뷰마다 2D 칸 판정 표
  const mask = (f, test) => { const [A, B] = f.axes, m = new Uint8Array(n[A] * n[B]); for (let a = 0; a < n[A]; a++) for (let b = 0; b < n[B]; b++) { const o = {}; o[A] = C[A](a); o[B] = C[B](b); m[a * n[B] + b] = test(f.un(o)) ? 1 : 0; } return m; };
  const vm = regs.map(({ f, rg }) => ({ f, m: mask(f, p => rg.inside(p)) }));
  const pm = pockets.map(pk => ({ pk, m: mask(pk.f, p => HJ.inPoly(p, pk.pts)) }));
  const D3 = (i, j, k) => ({ X: i, Y: j, Z: k });
  const IN = (i, j, k) => {
    if (i < 0 || j < 0 || k < 0 || i >= nx || j >= ny || k >= nz) return false;
    const id = D3(i, j, k);
    for (const { f, m } of vm) { const [A, B] = f.axes; if (!m[id[A] * n[B] + id[B]]) return false; }
    for (const { pk, m } of pm) { const [A, B] = pk.f.axes, d = C[pk.f.dir](id[pk.f.dir]); if (d > pk.lo && d < pk.hi && m[id[A] * n[B] + id[B]]) return false; }
    return true;
  };
  // 한 번에 칸 판정 (빠르게)
  const cell = new Uint8Array(nx * ny * nz); let any = 0;
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) for (let k = 0; k < nz; k++) if (IN(i, j, k)) { cell[(i * ny + j) * nz + k] = 1; any++; }
  if (!any) return { err: '세 뷰가 겹치는 부분이 없습니다 (투상법이나 뷰 배치를 확인해 주세요)' };
  const at = (i, j, k) => i >= 0 && j >= 0 && k >= 0 && i < nx && j < ny && k < nz && cell[(i * ny + j) * nz + k] === 1;
  const faces = [], G = [xs, ys, zs];
  const emit = (axis, idx, a0, a1, b0, b1, sgn) => {
    const ia = axis === 0 ? 1 : 0, ib = axis === 2 ? 1 : 2, pa = G[ia], pb = G[ib];
    const pt = (u, v) => { const q = [0, 0, 0]; q[axis] = G[axis][idx]; q[ia] = u; q[ib] = v; return q; };
    const r = [];
    for (let i = a0; i < a1; i++) r.push(pt(pa[i], pb[b0]));
    for (let j = b0; j < b1; j++) r.push(pt(pa[a1], pb[j]));
    for (let i = a1; i > a0; i--) r.push(pt(pa[i], pb[b1]));
    for (let j = b1; j > b0; j--) r.push(pt(pa[a0], pb[j]));
    const ccw = axis === 1 ? sgn < 0 : sgn > 0;   // (ia, ib) 순서가 Y 면에서는 -Y
    faces.push({ o: ccw ? r : r.reverse() });
  };
  const sweep = (axis, nI, nA, nB, inside) => {
    for (let i = 0; i <= nI; i++) {
      const g = new Int8Array(nA * nB);
      for (let a = 0; a < nA; a++) for (let b = 0; b < nB; b++) { const l = inside(i - 1, a, b), r = inside(i, a, b); g[a * nB + b] = l && !r ? 1 : r && !l ? -1 : 0; }
      for (let a = 0; a < nA; a++) for (let b = 0; b < nB; b++) {
        const s = g[a * nB + b]; if (!s) continue;
        let b1 = b; while (b1 + 1 < nB && g[a * nB + b1 + 1] === s) b1++;
        let a1 = a; grow: while (a1 + 1 < nA) { for (let q = b; q <= b1; q++) if (g[(a1 + 1) * nB + q] !== s) break grow; a1++; }
        for (let p = a; p <= a1; p++) for (let q = b; q <= b1; q++) g[p * nB + q] = 0;
        emit(axis, i, a, a1 + 1, b, b1 + 1, s);
      }
    }
  };
  sweep(0, nx, ny, nz, (i, j, k) => at(i, j, k));
  sweep(1, ny, nx, nz, (j, i, k) => at(i, j, k));
  sweep(2, nz, nx, ny, (k, i, j) => at(i, j, k));
  const curved = regs.some(r => r.rg.outer.some(p => p.b) || r.rg.holes.some(h => h.v.some(p => p.b)));
  return { mesh: { faces }, how: `세 뷰 외곽의 교차 (칸 ${nx}×${ny}×${nz}${pockets.length ? `, 구멍 ${pockets.length}개` : ''})${curved ? ' · 곡면은 계단 모양으로 근사' : ''}` };
}
function threeView(R, proj, tol, opt) {
  const frs = frames(R, proj);
  const regs = frs.map(f => viewRegion(f.v, tol)); if (regs.some(r => !r)) return { err: '뷰의 외곽을 닫힌 모양으로 읽지 못했습니다 (끝점이 이어져야 합니다)' };
  // 각 축의 범위
  const ext = { X: [Infinity, -Infinity], Y: [Infinity, -Infinity], Z: [Infinity, -Infinity] };
  frs.forEach((f, i) => { for (const p of regs[i].outerPts) { const m = f.map(p); for (const a of f.axes) { ext[a][0] = Math.min(ext[a][0], m[a]); ext[a][1] = Math.max(ext[a][1], m[a]); } } });
  if (!isFinite(ext.Y[0])) return { err: '깊이를 알 수 없습니다' };
  const names = { F: '정면도', T: '평면도', S: '측면도' };
  const pj = proj === 'first' ? '제1각법' : '제3각법', used = frs.map(f => names[f.role]).join(' + ');
  const size = { X: ext.X[1] - ext.X[0], Y: ext.Y[1] - ext.Y[0], Z: ext.Z[1] - ext.Z[0] };
  const warn = (() => { const w = []; for (const a of ['X', 'Y', 'Z']) { const ls = frs.filter(f => f.axes.includes(a)).map((f, i) => { const rg = regs[frs.indexOf(f)]; const vs = rg.outerPts.map(p => f.map(p)[a]); return Math.max(...vs) - Math.min(...vs); }); if (ls.length > 1 && Math.abs(ls[0] - ls[1]) > Math.max(ls[0], ls[1]) * 0.03) w.push(a); } return w.length ? ` · ⚠ 뷰 크기가 맞지 않는 방향: ${w.join(', ')}` : ''; })();
  // (가) 한 뷰만 모양이 있고 나머지는 네모 → 정확한 돌출
  if (opt.method !== 'grid') {
    const cand = frs.filter((f, i) => frs.every((g, j) => j === i || regs[j].isRect));
    if (cand.length) {
      cand.sort((a, b) => { const ra = regs[frs.indexOf(a)], rb = regs[frs.indexOf(b)]; return (rb.holes.length + (rb.isRect ? 0 : 5)) - (ra.holes.length + (ra.isRect ? 0 : 5)); });
      const f = cand[0], others = frs.filter(g => g !== f).reduce((s, g) => s + regs[frs.indexOf(g)].holes.length, 0);
      const r = profileExtrude(f, frs, ext, tol, opt);
      r.how = `3면도 (${pj}, ${used}) - ${r.how}${others ? ` · 다른 뷰의 구멍 ${others}개는 빠짐 ('3면도 교차'로 바꾸면 포함)` : ''}${warn}`;
      r.size = size; return r;
    }
  }
  const r = gridCarve(frs, ext, tol, opt);
  if (r.mesh) { r.how = `3면도 (${pj}, ${used}) - ${r.how}${warn}`; r.size = size; }
  return r;
}

// ================================================================== 자동 판단
function detectProj(texts) {
  const u = texts.join(' ').toUpperCase();
  if (/1ST ANGLE|FIRST ANGLE|제1각법|제 1 각법|1각법/.test(u)) return 'first';
  return 'third';
}
function analyze(doc, ents, opt) {
  const FV = findViews(doc, ents), tol = Math.max(1e-6, FV.size * 2e-6);
  if (!FV.views.length) return { err: '3D 로 만들 외형선을 찾지 못했습니다 (외형선 · 숨은선 레이어의 선 · 호 · 원)' };
  const proj = opt.proj === 'auto' || !opt.proj ? detectProj(FV.texts) : opt.proj;
  const res = { views: FV.views.length, proj };
  const want = opt.method || 'auto';
  const R = roles(FV.views);
  const revOf = v => { const ax = axisOf(v); if (!ax) return null; const sym = symmetryScore(v, ax); return sym.half || sym.score > 0.6 ? { v, ax, sym } : null; };
  let out = null;
  // 회전체 판단
  const tryRev = force => {
    if (FV.views.length === 1 || force) { for (const v of FV.views) { const r = revOf(v); if (r) return revolveFromView(v, r.ax, opt); } return null; }
    // 끝면도(원) + 같은 축의 옆 뷰
    for (const v of FV.views) {
      const r = revOf(v); if (!r) continue;
      const n = perp(r.ax.u);
      const endV = FV.views.find(o => { if (o === v) return false; const rg = viewRegion(o, tol); if (!rg || !rg.circ) return false; const off = Math.abs(dot(sub(rg.circ.c, r.ax.a), n)); return off < Math.max(v.w, v.h) * 0.02; });
      if (endV) { const out2 = revolveFromView(v, r.ax, opt); if (out2) out2.how += ' · 끝면도(원) 확인'; return out2; }
    }
    if (!R) { const big = FV.views[0], r = revOf(big); if (r) return revolveFromView(big, r.ax, opt); }
    return null;
  };
  if (want === 'rev' || want === 'auto') out = tryRev(want === 'rev');
  if (!out && want === 'rev') out = { err: '회전축(긴 중심선)이 있는 뷰를 찾지 못했습니다 - 중심선 레이어에 축 선을 그려 주세요' };
  if (!out && (want === 'auto' || want === '3v' || want === 'grid')) {
    if (R) out = threeView(R, proj, tol, Object.assign({}, opt, { method: want === 'grid' ? 'grid' : 'auto' }));
    else if (want !== 'auto') out = { err: '줄 맞춰 놓인 투상도(정면도 + 평면도 · 측면도)를 찾지 못했습니다' };
  }
  if (!out && (want === 'ext' || want === 'auto')) {
    const v = FV.views[0], rg = viewRegion(v, tol);
    if (!rg) out = { err: '닫힌 외곽을 찾지 못했습니다 (끝점이 서로 이어져야 합니다)' };
    else {
      const h = opt.h > 0 ? opt.h : Math.max(1, Math.round(Math.min(v.w, v.h) * 0.2));
      const fr = { v, role: 'F', axes: ['X', 'Y'], dir: 'Z', map: p => ({ X: p.x, Y: p.y }), un: o => P(o.X, o.Y) };
      const ext = { X: [v.bb[0], v.bb[2]], Y: [v.bb[1], v.bb[3]], Z: [0, h] };
      out = profileExtrude(fr, [fr], ext, tol, opt); out.how = `돌출 - ${out.how.replace(/^정면도 /, '')} (높이는 아래 칸에서 바꿈)`;
    }
  }
  return Object.assign(res, out || { err: '3D 로 바꾸지 못했습니다' });
}

// ================================================================== 창
function start(app) {
  const doc = app.doc; if (!doc) return;
  const src = app.sel.size ? [...app.sel].map(id => doc.byId(id)).filter(Boolean) : doc.ents.filter(e => app.isVisible(e));
  const ents = [];
  for (const e of src) {
    if (e.t === 'INSERT' || e.t === 'DIMENSION') { if (e.t === 'INSERT' && /^HJ_SHEET/i.test(e.name)) { for (const a of e.att || []) ents.push(a); continue; } if (e.t === 'DIMENSION') continue; for (const it of HJ.items(doc, e)) ents.push(Object.assign(HJ.clone(it.e), { layer: it.layer, lt: it.lt })); }
    else ents.push(e);
  }
  const opt = { method: 'auto', proj: 'auto', deg: 360, h: 0, nCirc: 48 };
  const base = (doc.name || 'part').replace(/\.[^.]+$/, '').replace(/[^\w가-힣-]/g, '_');
  const run = () => { try { return analyze(doc, ents, opt); } catch (e) { console.error(e); return { err: '오류: ' + e.message }; } };
  app.busy(true, '투상도 찾는 중…');
  setTimeout(() => {
    const r = run(); app.busy(false);
    if (!r.mesh) { app.toast(r.err || '3D 로 바꾸지 못했습니다', 5000); return; }
    const info = rr => `${rr.how || ''} · 찾은 뷰 ${rr.views}개${app.sel.size ? ' (고른 범위)' : ' (도면 전체)'}`;
    const html = `<div class="row2"><div class="fld"><label for="a3m">방식</label><select id="a3m"><option value="auto">자동</option><option value="rev">회전체</option><option value="3v">3면도 복원</option><option value="grid">3면도 교차 (계단 근사)</option><option value="ext">돌출 (뷰 하나)</option></select></div>
      <div class="fld"><label for="a3p">투상법</label><select id="a3p"><option value="auto">자동 (${r.proj === 'first' ? '제1각법' : '제3각법'})</option><option value="third">제3각법</option><option value="first">제1각법</option></select></div></div>
      <div class="row2"><div class="fld"><label for="a3h">돌출 높이 (뷰 하나일 때)</label><input id="a3h" inputmode="decimal" placeholder="자동"></div><div class="fld"><label for="a3d">회전 각도 (회전체)</label><select id="a3d"><option>360</option><option>270</option><option>180</option></select></div></div>
      <div class="fld"><label for="a3n">곡선 나눔 (원 한 바퀴)</label><select id="a3n"><option>24</option><option selected>48</option><option>96</option></select></div>
      <p class="note" id="a3how"></p>`;
    HJ.Solid.viewer(app, r.mesh, '투상도 → 3D 자동 변환', base + '_3D', {
      html, bind: up => {
        const $ = id => document.getElementById(id);
        $('a3how').textContent = info(r);
        const re = () => {
          opt.method = $('a3m').value; opt.proj = $('a3p').value; opt.h = parseFloat($('a3h').value) || 0; opt.deg = parseFloat($('a3d').value) || 360; opt.nCirc = parseInt($('a3n').value) || 48;
          app.busy(true, '다시 만드는 중…');
          setTimeout(() => { const r2 = run(); app.busy(false); if (r2.mesh) { up(r2.mesh); $('a3how').textContent = info(r2); } else $('a3how').textContent = '⚠ ' + (r2.err || '만들지 못함'); }, 20);
        };
        for (const id of ['a3m', 'a3p', 'a3h', 'a3d', 'a3n']) $(id).onchange = re;
      },
    });
  }, 30);
}
HJ.Auto3D = { start, analyze, findViews, planar, splitSegs, boundaryLoops, viewRegion, roles, detectProj };
})();
