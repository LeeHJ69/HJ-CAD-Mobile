/* HJ-CAD Mobile - 3D: 회전체(REVOLVE) · 돌출(EXTRUDE) → 미리보기 · STL · STEP 저장
   Ver 1.00 (2026-12-31 최초 작성) 작성자: Lee Ho Jeong
   Ver 2.00 (2026-12-31 10:55) Y 방향 면 · 구멍 여러 개인 면의 삼각 분할 고침 (STL · 부피), 미리보기가 새 모양마다 크기를 다시 잼
   STEP 은 평면 조각으로 이루어진 솔리드 (FACETED_BREP, AP214) - CAD 에서 솔리드로 열림 */
(function () {
'use strict';
const HJ = window.HJ; const { P, add, sub, mul, dot, cross, len, dist, unit, ang } = HJ.V;
const D2R = HJ.D2R, TAU = Math.PI * 2;

// ------------------------------------------------------------------ 3D 벡터
const v3 = (x, y, z) => [x, y, z], vs = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], vc = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const vn = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, vd = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

// 윤곽(bulge 포함) → 점 목록 (호는 잘게)
function loopToPts(v, closed) {
  const out = []; const n = v.length, m = closed ? n : n - 1;
  for (let i = 0; i < m; i++) {
    const a = v[i], b = v[(i + 1) % n]; out.push(P(a.x, a.y));
    if (a.b) { const A = HJ.bulgeArc(a, b, a.b); if (A) { const sw = (A.ccw ? 1 : -1) * (HJ.V.normA(A.e - A.s) || TAU), s0 = A.ccw ? A.s : A.e, N = Math.max(4, Math.ceil(Math.abs(sw) / (TAU / 48))); for (let k = 1; k < N; k++) out.push(HJ.V.polar(A.c, A.r, s0 + sw * k / N)); } }
  }
  if (!closed) out.push(P(v[n - 1].x, v[n - 1].y));
  return out;
}

// ------------------------------------------------------------------ 회전체: 윤곽을 축 둘레로
function revolve(profiles, axis, deg, seg) {
  const a0 = axis.a, u = unit(sub(axis.b, axis.a)), nrm = P(-u.y, u.x);
  const faces = []; const N = Math.max(8, seg || 72), sweep = Math.min(360, Math.max(1, deg || 360)) * D2R, full = Math.abs(sweep - TAU) < 1e-9;
  const steps = full ? N : Math.max(2, Math.ceil(N * sweep / TAU));
  // 축 좌표: z = 축 방향, r = 축에서 거리 (한쪽만 씀)
  const toRZ = p => { const d = sub(p, a0); return { z: dot(d, u), r: Math.abs(dot(d, nrm)) }; };
  const P3 = (q, t) => [q.r * Math.cos(t), q.r * Math.sin(t), q.z];
  for (const pr of profiles) {
    let pts = loopToPts(pr.v, pr.closed).map(toRZ);
    if (!pr.closed) {   // 열린 윤곽은 끝을 축까지 닫음
      const f = pts[0], l = pts[pts.length - 1];
      if (l.r > 1e-6) pts.push({ z: l.z, r: 0 }); if (f.r > 1e-6) pts.unshift({ z: f.z, r: 0 });
      if (Math.abs(pts[0].z - pts[pts.length - 1].z) > 1e-9 || pts[0].r > 1e-9) pts.push(pts[0]);
    } else pts.push(pts[0]);
    for (let i = 0; i + 1 < pts.length; i++) {
      const q1 = pts[i], q2 = pts[i + 1]; if (Math.abs(q1.r - q2.r) < 1e-12 && Math.abs(q1.z - q2.z) < 1e-12) continue;
      if (q1.r < 1e-9 && q2.r < 1e-9) continue;   // 축 위 선분
      for (let k = 0; k < steps; k++) {
        const t1 = sweep * k / steps, t2 = sweep * (k + 1) / steps;
        const A = P3(q1, t1), B = P3(q2, t1), C = P3(q2, t2), D = P3(q1, t2);
        if (q1.r < 1e-9) faces.push({ o: [A, B, C] }); else if (q2.r < 1e-9) faces.push({ o: [A, B, D] }); else faces.push({ o: [A, B, C, D] });
      }
    }
    if (!full) {   // 덜 돌린 회전체: 양쪽 끝면
      const ring = pts.slice(0, -1);
      faces.push({ o: ring.map(q => P3(q, 0)).reverse() }); faces.push({ o: ring.map(q => P3(q, sweep)) });
    }
  }
  return orient({ faces });
}
// ------------------------------------------------------------------ 돌출: 닫힌 윤곽 (바깥 + 구멍)
function extrude(loops, h) {
  const polys = loops.map(l => loopToPts(l.v, true));
  polys.forEach(p => { if (p.length > 1 && dist(p[0], p[p.length - 1]) < 1e-9) p.pop(); });
  const areaOf = p => { let s = 0; for (let i = 0; i < p.length; i++) s += cross(p[i], p[(i + 1) % p.length]); return s / 2; };
  polys.sort((a, b) => Math.abs(areaOf(b)) - Math.abs(areaOf(a)));
  const faces = [];
  // 바깥 고리마다 그 안의 구멍 묶기
  const used = new Set();
  for (let i = 0; i < polys.length; i++) {
    if (used.has(i)) continue; used.add(i);
    let outer = polys[i]; if (areaOf(outer) < 0) outer = outer.slice().reverse();
    const holes = [];
    for (let j = i + 1; j < polys.length; j++) { if (used.has(j)) continue; if (HJ.inPoly(polys[j][0], outer)) { let h2 = polys[j]; if (areaOf(h2) > 0) h2 = h2.slice().reverse(); holes.push(h2); used.add(j); } }
    const z0 = 0, z1 = h;
    faces.push({ o: outer.map(p => [p.x, p.y, z0]).reverse(), holes: holes.map(hl => hl.map(p => [p.x, p.y, z0]).reverse()) });
    faces.push({ o: outer.map(p => [p.x, p.y, z1]), holes: holes.map(hl => hl.map(p => [p.x, p.y, z1])) });
    for (const ring of [outer].concat(holes)) for (let k = 0; k < ring.length; k++) { const a = ring[k], b = ring[(k + 1) % ring.length]; faces.push({ o: [[a.x, a.y, z0], [b.x, b.y, z0], [b.x, b.y, z1], [a.x, a.y, z1]] }); }
  }
  return { faces };
}
// 면 방향을 바깥으로 (회전체: 부피 부호로 전체 뒤집기)
function orient(mesh) {
  let vol = 0; for (const f of mesh.faces) for (const t of tris(f)) vol += vd(t[0], vc(t[1], t[2]));
  if (vol < 0) for (const f of mesh.faces) { f.o.reverse(); if (f.holes) f.holes.forEach(h => h.reverse()); }
  return mesh;
}

// ------------------------------------------------------------------ 삼각형 나누기 (구멍 있는 다각형: 귀 자르기 + 구멍 잇기)
function tris(f) {
  if (!f.holes || !f.holes.length) { if (f.o.length === 3) return [f.o]; if (f.o.length === 4) return [[f.o[0], f.o[1], f.o[2]], [f.o[0], f.o[2], f.o[3]]]; }
  // 면 평면으로 투영
  const n = normalOf(f.o), ax = Math.abs(n[0]) > Math.abs(n[1]) ? (Math.abs(n[0]) > Math.abs(n[2]) ? 0 : 2) : (Math.abs(n[1]) > Math.abs(n[2]) ? 1 : 2);
  const i1 = ax === 0 ? 1 : 0, i2 = ax === 2 ? 1 : 2, flip = ax === 1 ? n[ax] > 0 : n[ax] < 0;   // Ver 2.00: Y 면은 (X, Z) 순서가 반대 방향
  const to2 = q => P(flip ? q[i2] : q[i1], flip ? q[i1] : q[i2]);
  let ring = f.o.map((q, i) => ({ p: to2(q), q, i }));
  // 구멍 잇기 (Ver 2.00 다시 씀): 가장 오른쪽 구멍부터, 구멍의 가장 오른쪽 점에서 +x 로 쏜 선이 처음 닿는 바깥 변으로
  const holes = (f.holes || []).map(h => h.map(q => ({ p: to2(q), q }))).filter(H => H.length >= 3);
  holes.forEach(H => { H.mx = Math.max(...H.map(x => x.p.x)); });
  holes.sort((a, b) => b.mx - a.mx);
  for (const H of holes) {
    let hi = 0; H.forEach((x, k) => { if (x.p.x > H[hi].p.x || (x.p.x === H[hi].p.x && x.p.y < H[hi].p.y)) hi = k; });
    const M = H[hi].p; let bx = Infinity, bi = -1;
    for (let k = 0; k < ring.length; k++) {
      const A = ring[k].p, B = ring[(k + 1) % ring.length].p;
      if ((A.y > M.y) === (B.y > M.y) && !(A.y === M.y && B.y === M.y)) { if (A.y === M.y && A.x >= M.x && A.x < bx) { bx = A.x; bi = k; } continue; }
      if (A.y === B.y) continue;
      const x = A.x + (M.y - A.y) * (B.x - A.x) / (B.y - A.y); if (x >= M.x - 1e-12 && x < bx) { bx = x; bi = A.x > B.x ? k : (k + 1) % ring.length; }
    }
    if (bi < 0) { let bd = Infinity; ring.forEach((x, k) => { const d = dist(x.p, M); if (d < bd) { bd = d; bi = k; } }); }
    else {   // 삼각형 (M, I, P) 안의 오목 꼭짓점이 있으면 각도가 가장 작은 것
      const I = P(bx, M.y), Pp = ring[bi].p; let best = bi, ba = Infinity;
      if (!(Pp.x === I.x && Pp.y === I.y)) for (let k = 0; k < ring.length; k++) {
        const q = ring[k].p; if (k === bi) continue;
        const a0 = ring[(k - 1 + ring.length) % ring.length].p, c0 = ring[(k + 1) % ring.length].p;
        if (cross(sub(q, a0), sub(c0, q)) > 0) continue;   // 볼록은 건너뜀
        if (inTri(q, M, I, Pp) || inTri(q, M, Pp, I)) { const an = Math.abs(Math.atan2(q.y - M.y, q.x - M.x)); if (an < ba || (an === ba && dist(q, M) < dist(ring[best].p, M))) { ba = an; best = k; } }
      }
      bi = best;
    }
    // 같은 자리 점이 여럿이면 (앞서 이은 다리) M 쪽이 안쪽 각에 드는 것
    { const V = ring[bi].p, cands = []; ring.forEach((x, k) => { if (x.p.x === V.x && x.p.y === V.y) cands.push(k); });
      if (cands.length > 1) { const dA = Math.atan2(M.y - V.y, M.x - V.x); for (const k of cands) { const A = ring[(k - 1 + ring.length) % ring.length].p, C = ring[(k + 1) % ring.length].p; const a0 = Math.atan2(C.y - V.y, C.x - V.x), lim = HJ.V.normA(Math.atan2(A.y - V.y, A.x - V.x) - a0) || TAU, an = HJ.V.normA(dA - a0); if (an > 1e-12 && an < lim - 1e-12) { bi = k; break; } } } }
    const hs = H.slice(hi).concat(H.slice(0, hi + 1));
    ring = ring.slice(0, bi + 1).concat(hs, [ring[bi]], ring.slice(bi + 1));
  }
  const out = []; let pts = ring.slice(), guard = 0;
  while (pts.length > 3 && guard++ < 20000) {
    let cut = false;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[(i - 1 + pts.length) % pts.length], b = pts[i], c = pts[(i + 1) % pts.length];
      if (cross(sub(b.p, a.p), sub(c.p, b.p)) <= 1e-14) continue;
      let ok = true;
      for (const q of pts) { if (q === a || q === b || q === c || (q.p.x === a.p.x && q.p.y === a.p.y) || (q.p.x === b.p.x && q.p.y === b.p.y) || (q.p.x === c.p.x && q.p.y === c.p.y)) continue; if (inTri(q.p, a.p, b.p, c.p)) { ok = false; break; } }
      if (!ok) continue;
      out.push([a.q, b.q, c.q]); pts.splice(i, 1); cut = true; break;
    }
    if (!cut) {   // 남은 것이 일직선 점뿐이면 그 점을 뺌 (Ver 2.00)
      let k = pts.findIndex((b, i) => { const a = pts[(i - 1 + pts.length) % pts.length], c = pts[(i + 1) % pts.length]; return Math.abs(cross(sub(b.p, a.p), sub(c.p, b.p))) <= 1e-12 * (1 + dist(a.p, c.p) ** 2); });
      pts.splice(k < 0 ? 0 : k, 1);
    }
  }
  if (pts.length === 3) out.push(pts.map(x => x.q));
  return out;
}
function visible(ring, a, b) { for (let k = 0; k < ring.length; k++) { const p = ring[k].p, q = ring[(k + 1) % ring.length].p; const x = HJ.interLL(a, b, p, q, false); if (x.length && x[0].t > 1e-9 && x[0].t < 1 - 1e-9) return false; } return true; }
function inTri(p, a, b, c) { const d1 = cross(sub(b, a), sub(p, a)), d2 = cross(sub(c, b), sub(p, b)), d3 = cross(sub(a, c), sub(p, c)); return d1 >= -1e-12 && d2 >= -1e-12 && d3 >= -1e-12; }
function normalOf(o) { let n = [0, 0, 0]; for (let i = 0; i < o.length; i++) { const a = o[i], b = o[(i + 1) % o.length]; n[0] += (a[1] - b[1]) * (a[2] + b[2]); n[1] += (a[2] - b[2]) * (a[0] + b[0]); n[2] += (a[0] - b[0]) * (a[1] + b[1]); } return vn(n); }

// ------------------------------------------------------------------ 저장: STL · STEP
function toSTL(mesh, name) {
  const T = []; for (const f of mesh.faces) T.push(...tris(f));
  const buf = new ArrayBuffer(84 + T.length * 50), dv = new DataView(buf);
  const head = ('HJ-CAD Mobile ' + name).slice(0, 79); for (let i = 0; i < head.length; i++) dv.setUint8(i, head.charCodeAt(i) & 127);
  dv.setUint32(80, T.length, true); let o = 84;
  for (const t of T) { const n = vn(vc(vs(t[1], t[0]), vs(t[2], t[0]))); for (const v of [n, t[0], t[1], t[2]]) { dv.setFloat32(o, v[0], true); dv.setFloat32(o + 4, v[1], true); dv.setFloat32(o + 8, v[2], true); o += 12; } dv.setUint16(o, 0, true); o += 2; }
  return new Blob([buf], { type: 'model/stl' });
}
function toSTEP(mesh, name) {
  const L = []; let id = 0; const add_ = s => { id++; L.push(`#${id}=${s};`); return id; };
  const f = v => { const s = (+v).toPrecision(12); return /[.eE]/.test(s) ? s.replace(/e/, 'E') : s + '.'; };
  const ptMap = new Map(); const pt = q => { q = q.map(v => Math.round(v * 1e7) / 1e7 + 0); const k = q.map(v => v.toFixed(7)).join(','); if (ptMap.has(k)) return ptMap.get(k); const n = add_(`CARTESIAN_POINT('',(${f(q[0])},${f(q[1])},${f(q[2])}))`); ptMap.set(k, n); return n; };
  const c1 = add_("APPLICATION_CONTEXT('automotive design')"); add_(`APPLICATION_PROTOCOL_DEFINITION('international standard','automotive_design',2000,#${c1})`);
  const pc = add_(`PRODUCT_CONTEXT('',#${c1},'mechanical')`), pr = add_(`PRODUCT('${safe(name)}','${safe(name)}','',(#${pc}))`);
  const pdf = add_(`PRODUCT_DEFINITION_FORMATION('','',#${pr})`), pdc = add_(`PRODUCT_DEFINITION_CONTEXT('part definition',#${c1},'design')`);
  const pd = add_(`PRODUCT_DEFINITION('design','',#${pdf},#${pdc})`), pds = add_(`PRODUCT_DEFINITION_SHAPE('','',#${pd})`);
  add_(`PRODUCT_RELATED_PRODUCT_CATEGORY('part','',(#${pr}))`);
  const u1 = add_('(LENGTH_UNIT()NAMED_UNIT(*)SI_UNIT(.MILLI.,.METRE.))'), u2 = add_('(NAMED_UNIT(*)PLANE_ANGLE_UNIT()SI_UNIT($,.RADIAN.))'), u3 = add_('(NAMED_UNIT(*)SI_UNIT($,.STERADIAN.)SOLID_ANGLE_UNIT())');
  const unc = add_(`UNCERTAINTY_MEASURE_WITH_UNIT(LENGTH_MEASURE(1.E-06),#${u1},'distance_accuracy_value','')`);
  const ctx = add_(`(GEOMETRIC_REPRESENTATION_CONTEXT(3)GLOBAL_UNCERTAINTY_ASSIGNED_CONTEXT((#${unc}))GLOBAL_UNIT_ASSIGNED_CONTEXT((#${u1},#${u2},#${u3}))REPRESENTATION_CONTEXT('',''))`);
  const faces = [];
  for (const fc of mesh.faces) {
    const n = normalOf(fc.o), o = fc.o[0];
    let ref = Math.abs(n[0]) < 0.9 ? vn(vc(n, [1, 0, 0])) : vn(vc(n, [0, 1, 0]));
    const po = pt(o), dn = add_(`DIRECTION('',(${f(n[0])},${f(n[1])},${f(n[2])}))`), dr = add_(`DIRECTION('',(${f(ref[0])},${f(ref[1])},${f(ref[2])}))`);
    const ax = add_(`AXIS2_PLACEMENT_3D('',#${po},#${dn},#${dr})`), pl = add_(`PLANE('',#${ax})`);
    const bounds = [];
    const outer = add_(`POLY_LOOP('',(${fc.o.map(q => '#' + pt(q)).join(',')}))`); bounds.push(add_(`FACE_OUTER_BOUND('',#${outer},.T.)`));
    for (const h of (fc.holes || [])) { const lp = add_(`POLY_LOOP('',(${h.map(q => '#' + pt(q)).join(',')}))`); bounds.push(add_(`FACE_BOUND('',#${lp},.T.)`)); }
    faces.push(add_(`FACE_SURFACE('',(${bounds.map(b => '#' + b).join(',')}),#${pl},.T.)`));
  }
  const sh = add_(`CLOSED_SHELL('',(${faces.map(x => '#' + x).join(',')}))`), br = add_(`FACETED_BREP('${safe(name)}',#${sh})`);
  const org = pt([0, 0, 0]), z = add_("DIRECTION('',(0.,0.,1.))"), x = add_("DIRECTION('',(1.,0.,0.))"), a2 = add_(`AXIS2_PLACEMENT_3D('',#${org},#${z},#${x})`);
  const rep = add_(`FACETED_BREP_SHAPE_REPRESENTATION('',(#${br},#${a2}),#${ctx})`);
  add_(`SHAPE_DEFINITION_REPRESENTATION(#${pds},#${rep})`);
  const now = new Date(), ts = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}T${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:00`;
  const head = `ISO-10303-21;\nHEADER;\nFILE_DESCRIPTION(('HJ-CAD Mobile 3D'),'2;1');\nFILE_NAME('${safe(name)}.step','${ts}',('Lee Ho Jeong'),(''),'HJ-CAD Mobile ${HJ.VERSION || ''}','HJ-CAD Mobile','');\nFILE_SCHEMA(('AUTOMOTIVE_DESIGN { 1 0 10303 214 1 1 1 1 }'));\nENDSEC;\nDATA;\n`;
  return new Blob([head + L.join('\n') + '\nENDSEC;\nEND-ISO-10303-21;\n'], { type: 'application/step' });
}
const safe = s => String(s || 'part').replace(/[^\x20-\x7e]/g, '_').replace(/'/g, '');

// ------------------------------------------------------------------ 미리보기 (그림판 2D 로 그리는 간단한 3D)
function viewer(app, mesh, title, name, redo) {
  const html = `<canvas id="v3" style="width:100%;height:min(58vh,520px);background:#0b0e12;border-radius:12px;touch-action:none;display:block"></canvas><p class="note" id="v3i"></p>${redo ? redo.html : ''}`;
  app.sheet(title, html, [['STL 저장', '', () => { app.saveFile(name + '.stl', toSTL(mesh, name), 'model/stl'); return false; }], ['STEP 저장', 'pri', () => { app.saveFile(name + '.step', toSTEP(mesh, name), 'application/step'); return false; }], ['닫기', '']]);
  const cv = document.getElementById('v3'), ctx = cv.getContext('2d');
  let yaw = -0.7, pitch = 0.55, zoom = 1, tris_ = []; const ptr = new Map(); let g0 = null;
  const build = () => { tris_ = []; for (const f of mesh.faces) tris_.push({ poly: [f.o].concat(f.holes || []), n: normalOf(f.o) }); };
  let ctr = [0, 0, 0], R = 1;
  const meas = () => {   // 크기 · 부피 (모양이 바뀔 때마다 다시)
    const bb = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
    for (const f of mesh.faces) for (const q of f.o) for (let i = 0; i < 3; i++) { bb[i] = Math.min(bb[i], q[i]); bb[i + 3] = Math.max(bb[i + 3], q[i]); }
    ctr = [(bb[0] + bb[3]) / 2, (bb[1] + bb[4]) / 2, (bb[2] + bb[5]) / 2]; R = Math.max(1e-6, Math.hypot(bb[3] - bb[0], bb[4] - bb[1], bb[5] - bb[2]) / 2);
    let vol = 0; for (const f of mesh.faces) for (const t of tris(f)) vol += vd(t[0], vc(t[1], t[2])) / 6;
    document.getElementById('v3i').textContent = `크기 ${HJ.fmt(bb[3] - bb[0], 3)} × ${HJ.fmt(bb[4] - bb[1], 3)} × ${HJ.fmt(bb[5] - bb[2], 3)} mm · 부피 ${HJ.fmt(Math.abs(vol), 3)} mm³ · 면 ${mesh.faces.length}개 · 한 손가락: 돌리기, 두 손가락: 확대`;
  };
  build(); meas();
  const draw = () => {
    const dpr = Math.min(3, devicePixelRatio || 1), W = cv.clientWidth, H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.fillStyle = '#0b0e12'; ctx.fillRect(0, 0, W, H);
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), k = Math.min(W, H) / 2.3 / R * zoom;
    const rot = q => { const x = q[0] - ctr[0], y = q[1] - ctr[1], z = q[2] - ctr[2]; const x1 = x * cy - y * sy, y1 = x * sy + y * cy; return [x1, y1 * cp - z * sp, y1 * sp + z * cp]; };
    const L = vn([-0.4, -0.6, 0.7]), items = [];
    for (const t of tris_) {
      const n = rot([t.n[0] + ctr[0], t.n[1] + ctr[1], t.n[2] + ctr[2]]); if (n[1] > 0.02) continue;
      const rp = t.poly.map(r => r.map(rot)); let depth = 0, c = 0; for (const q of rp[0]) { depth += q[1]; c++; }
      items.push({ rp, d: depth / c, s: Math.max(0, vd(n, [L[0], -L[2], L[1]]) * -1 + 0.15) });
    }
    items.sort((a, b) => b.d - a.d);
    for (const it of items) {
      const sh = Math.min(1, 0.28 + 0.72 * Math.max(0, it.s)); ctx.beginPath();
      for (const r of it.rp) { r.forEach((q, i) => { const X = W / 2 + q[0] * k, Y = H / 2 - q[2] * k; i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); }); ctx.closePath(); }
      const c = Math.round(80 + 140 * sh), b = Math.round(110 + 130 * sh);
      ctx.fillStyle = `rgb(${Math.round(40 + 60 * sh)},${c},${b})`; ctx.fill('evenodd'); ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 0.6; ctx.stroke();
    }
  };
  cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); ptr.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (ptr.size === 2) { const [a, b] = [...ptr.values()]; g0 = { d: Math.hypot(a.x - b.x, a.y - b.y), z: zoom }; } };
  cv.onpointermove = e => { const p = ptr.get(e.pointerId); if (!p) return; if (ptr.size >= 2 && g0) { p.x = e.clientX; p.y = e.clientY; const [a, b] = [...ptr.values()]; zoom = Math.max(0.2, Math.min(20, g0.z * Math.hypot(a.x - b.x, a.y - b.y) / g0.d)); draw(); return; } yaw += (e.clientX - p.x) * 0.01; pitch = Math.max(-1.55, Math.min(1.55, pitch + (e.clientY - p.y) * 0.01)); p.x = e.clientX; p.y = e.clientY; draw(); };
  cv.onpointerup = cv.onpointercancel = e => { ptr.delete(e.pointerId); if (ptr.size < 2) g0 = null; };
  cv.onwheel = e => { e.preventDefault(); zoom = Math.max(0.2, Math.min(20, zoom * Math.exp(-e.deltaY * 0.002))); draw(); };
  requestAnimationFrame(draw);
  if (redo) redo.bind(m2 => { mesh = m2; build(); meas(); draw(); });
}

// ------------------------------------------------------------------ 명령
class SolidTool extends HJ.Tool {
  constructor(app, kind) { super(app); this.kind = kind; this.profile = null; }
  wants() { return this.profile ? 'ent' : 'sel'; }
  prompt() { return this.profile ? { t: '회전축이 될 선 고르기 (중심선)' } : { t: this.kind === 'rev' ? '회전할 단면 윤곽 고르기 (선 · 호 · 폴리선) → [완료]' : '돌출할 닫힌 윤곽 고르기 → [완료]' }; }
  selected(ents) {
    const doc = this.doc;
    let prof = ents.filter(e => ['LINE', 'ARC', 'LWPOLYLINE', 'CIRCLE', 'ELLIPSE', 'SPLINE'].includes(e.t));
    if (!prof.length) { this.app.toast('선 · 호 · 폴리선을 골라 주세요'); return; }
    if (this.kind === 'ext') {
      const loops = HJ.chainEntities(prof.filter(e => !(e.t === 'LWPOLYLINE' && e.closed) && e.t !== 'ELLIPSE'), 1e-4).filter(l => l.closed);
      for (const e of prof) if (e.t === 'LWPOLYLINE' && e.closed) loops.push({ closed: true, v: e.v });
      for (const e of prof) if (e.t === 'ELLIPSE') { const pts = HJ.ellipsePts(e, 64); pts.pop(); loops.push({ closed: true, v: pts.map(q => ({ x: q.x, y: q.y, b: 0 })) }); }
      if (!loops.length) { this.app.toast('닫힌 윤곽이 없습니다 (끝점이 서로 이어져야 합니다)'); return; }
      this.done(); this.app.clearSel();
      const name = (doc.name || 'part') + '_돌출';
      let h = this.app.settings.extH || 10;
      const make = () => extrude(loops, h);
      viewer(this.app, make(), '돌출 3D', name.replace(/[^\w가-힣-]/g, '_'), { html: `<div class="fld"><label for="exH">돌출 높이 (mm)</label><input id="exH" inputmode="decimal" value="${h}"></div>`, bind: up => { document.getElementById('exH').onchange = e => { const v = parseFloat(e.target.value); if (v > 0) { h = v; this.app.settings.extH = v; up(make()); } }; } });
      return;
    }
    // 회전체: 중심선 레이어의 선이 있으면 그것을 축으로
    const axis = prof.find(e => e.t === 'LINE' && (/중심|CENTER/i.test(e.layer) || /CENTER|DASHDOT/i.test(e.lt || '')));
    if (axis) { this.profile = prof.filter(e => e !== axis); this.finish(axis); return; }
    this.profile = prof; this.app.refreshPrompt();
  }
  accepts(e) { return e.t === 'LINE'; }
  pick(e) { if (!e || e.t !== 'LINE') { this.app.toast('회전축이 될 선(LINE)을 골라 주세요'); return; } this.profile = this.profile.filter(x => x !== e); this.finish(e); }
  finish(axis) {
    const loops = HJ.chainEntities(this.profile, 1e-4);
    if (!loops.length) { this.app.toast('윤곽이 없습니다'); this.done(); return; }
    this.done(); this.app.clearSel();
    let deg = 360;
    const make = () => revolve(loops, axis, deg, 96);
    const name = ((this.doc.name || 'part') + '_회전체').replace(/[^\w가-힣-]/g, '_');
    viewer(this.app, make(), '회전체 3D', name, { html: `<div class="fld"><label for="rvA">회전 각도 (°)</label><select id="rvA"><option>360</option><option>270</option><option>180</option><option>90</option></select></div>`, bind: up => { document.getElementById('rvA').onchange = e => { deg = parseFloat(e.target.value) || 360; up(make()); }; } });
  }
}
HJ.Solid = {
  start(app, kind) { if (!app.doc) return; const t = new SolidTool(app, kind); t._cmd = kind === 'rev' ? 'REVOLVE' : 'EXTRUDE'; t._name = kind === 'rev' ? '회전체' : '돌출'; app.escape(true); app.setToolObj(t); },
  revolve, extrude, toSTL, toSTEP, tris, orient, viewer, loopToPts,
};
})();
