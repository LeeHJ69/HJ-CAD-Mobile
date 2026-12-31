/* HJ-CAD Mobile - PDF 도면화 (CAD 에서 만든 PDF → 레이어별 도면)
   Ver 1.00 (2026-12-31 최초 작성) 작성자: Lee Ho Jeong
   데스크톱판 hjcad_pdfin · hjcad_interpret 의 방식을 가볍게 옮김:
   선 굵기 · 점선 무늬 · 색 · 채운 면(화살촉) · 곡선(→ 원 · 호로 맞춤) · 글자 → 외형선 · 가는선 · 중심선 · 숨은선 · 가상선 · 치수 · 문자 · 해칭 · 도곽,
   끊긴 1점쇄선 · 파선 조각 잇기, 치수 값 ÷ 잰 길이 = 도면 축척 자동 파악 */
(function () {
'use strict';
const HJ = window.HJ; const { P, add, sub, mul, dot, cross, len, dist, unit, ang, normA, normD } = HJ.V;
const R2D = HJ.R2D, D2R = HJ.D2R, M = HJ.M, PT = 25.4 / 72;
let lib = null;
async function loadLib() {
  if (lib) return lib;
  // 홈 화면 앱: 함께 넣은 파일 (오프라인) · claude.ai 미리보기: 공개 CDN
  const cdn = HJ.isArtifact ? 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/' : 'vendor/pdfjs/';
  if (!window.pdfjsLib) await new Promise((res, rej) => { const s = document.createElement('script'); s.src = cdn + 'pdf.min.js'; s.onload = res; s.onerror = () => rej(new Error('PDF 읽기 구성 요소를 불러오지 못했습니다')); document.head.appendChild(s); });
  lib = window.pdfjsLib; lib.GlobalWorkerOptions.workerSrc = HJ.isArtifact ? cdn + 'pdf.worker.min.js' : new URL(cdn + 'pdf.worker.min.js', document.baseURI).href;
  return lib;
}
const NICE = [0.01, 0.02, 0.025, 0.04, 0.05, 0.1, 0.2, 0.25, 0.4, 0.5, 1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10, 12.5, 15, 20, 25, 30, 40, 50, 75, 100, 200, 250, 500, 1000];
const niceScale = (k, rel) => { let best = null; for (const n of NICE) { const d = Math.abs(n - k) / n; if (d <= (rel || 0.02) && (!best || d < best.d)) best = { n, d }; } return best ? best.n : null; };
const scaleLabel = f => f >= 1 ? `1:${HJ.fmt(f, 3)}` : `${HJ.fmt(1 / f, 3)}:1`;

// ------------------------------------------------------------------ 쪽 읽기 → 선 · 곡선 · 칠 · 글자 (mm, 용지 기준)
async function readPage(pdf, no) {
  const page = await pdf.getPage(no), OPS = lib.OPS;
  const vp = page.getViewport({ scale: 1 });
  const [x0, y0] = [page.view[0], page.view[1]];
  const base = M.mul(M.S(PT, PT), M.T(-x0, -y0));   // pt → mm, 쪽 왼쪽 아래 = 원점
  const ol = await page.getOperatorList();
  const segs = [], fills = [], imgs = { n: 0 };
  let gs = { ctm: base, lw: 1, dash: [], sc: [0, 0, 0], fc: [0, 0, 0] }; const stack = [];
  let cur = [];   // 현재 경로: 하위 경로 목록 [{pts:[{p, c?: [c1,c2]}], closed}]
  const col = a => { if (!a) return [0, 0, 0]; if (typeof a[0] === 'string') { const h = a[0].replace('#', ''); return [parseInt(h.substr(0, 2), 16), parseInt(h.substr(2, 2), 16), parseInt(h.substr(4, 2), 16)]; } if (a.length === 1) return [a[0] * 255, a[0] * 255, a[0] * 255]; return [a[0], a[1], a[2]].map(v => v <= 1 && a.every(x => x <= 1) ? v * 255 : v); };
  const scaleOf = m => Math.sqrt(Math.abs(M.det(m)));
  for (let i = 0; i < ol.fnArray.length; i++) {
    const fn = ol.fnArray[i], args = ol.argsArray[i];
    switch (fn) {
      case OPS.save: stack.push(Object.assign({}, gs, { dash: gs.dash.slice() })); break;
      case OPS.restore: if (stack.length) gs = stack.pop(); break;
      case OPS.transform: gs.ctm = M.mul(gs.ctm, args); break;
      case OPS.paintFormXObjectBegin: stack.push(Object.assign({}, gs)); if (args && args[0]) gs.ctm = M.mul(gs.ctm, args[0]); break;
      case OPS.paintFormXObjectEnd: if (stack.length) gs = stack.pop(); break;
      case OPS.setLineWidth: gs.lw = args[0]; break;
      case OPS.setDash: gs.dash = (args[0] || []).slice(); break;
      case OPS.setStrokeRGBColor: case OPS.setStrokeGray: case OPS.setStrokeCMYKColor: gs.sc = col(args); break;
      case OPS.setFillRGBColor: case OPS.setFillGray: case OPS.setFillCMYKColor: gs.fc = col(args); break;
      case OPS.paintImageXObject: case OPS.paintInlineImageXObject: case OPS.paintImageMaskXObject: imgs.n++; break;
      case OPS.constructPath: {
        const ops = args[0], co = args[1]; let k = 0, sp = null;
        const T = (x, y) => M.ap(gs.ctm, P(x, y));
        for (const op of ops) {
          if (op === OPS.moveTo) { sp = { pts: [{ p: T(co[k], co[k + 1]) }], closed: false }; cur.push(sp); k += 2; }
          else if (op === OPS.lineTo) { if (!sp) { sp = { pts: [], closed: false }; cur.push(sp); } sp.pts.push({ p: T(co[k], co[k + 1]) }); k += 2; }
          else if (op === OPS.curveTo) { sp.pts.push({ p: T(co[k + 4], co[k + 5]), c: [T(co[k], co[k + 1]), T(co[k + 2], co[k + 3])] }); k += 6; }
          else if (op === OPS.curveTo2) { const last = sp.pts[sp.pts.length - 1].p; sp.pts.push({ p: T(co[k + 2], co[k + 3]), c: [last, T(co[k], co[k + 1])] }); k += 4; }
          else if (op === OPS.curveTo3) { const e = T(co[k + 2], co[k + 3]); sp.pts.push({ p: e, c: [T(co[k], co[k + 1]), e] }); k += 4; }
          else if (op === OPS.closePath) { if (sp) sp.closed = true; }
          else if (op === OPS.rectangle) { const x = co[k], y = co[k + 1], w = co[k + 2], h = co[k + 3]; sp = { pts: [{ p: T(x, y) }, { p: T(x + w, y) }, { p: T(x + w, y + h) }, { p: T(x, y + h) }], closed: true, rect: true }; cur.push(sp); sp = null; k += 4; }
        }
        break;
      }
      case OPS.stroke: case OPS.closeStroke: case OPS.fillStroke: case OPS.eoFillStroke: case OPS.closeFillStroke: case OPS.closeEOFillStroke: case OPS.fill: case OPS.eoFill: {
        const stroke = fn !== OPS.fill && fn !== OPS.eoFill, fill = fn === OPS.fill || fn === OPS.eoFill || fn === OPS.fillStroke || fn === OPS.eoFillStroke || fn === OPS.closeFillStroke || fn === OPS.closeEOFillStroke;
        const sc = scaleOf(gs.ctm), lw = Math.max(0.01, gs.lw * sc), dash = gs.dash.map(d => d * sc);
        if (fn === OPS.closeStroke || fn === OPS.closeFillStroke || fn === OPS.closeEOFillStroke) cur.forEach(s => s.closed = true);
        if (stroke) for (const s of cur) segs.push({ pts: s.pts, closed: s.closed, rect: s.rect, w: lw, dash, color: gs.sc.slice() });
        if (fill) fills.push({ paths: cur.map(s => s.pts.map(q => q.p)), raw: cur, color: gs.fc.slice() });
        cur = [];
        break;
      }
      case OPS.endPath: cur = []; break;
      default: break;
    }
  }
  // 글자
  const tc = await page.getTextContent();
  const texts = [];
  for (const it of tc.items) {
    if (!it.str || !it.str.trim()) continue;
    const m = M.mul(base, it.transform), size = Math.hypot(m[2], m[3]);
    if (size < 0.05) continue;
    texts.push({ s: it.str, p: P(m[4], m[5]), h: size * 0.72, rot: Math.atan2(m[1], m[0]) * R2D, w: (it.width || 0) * PT });
  }
  return { W: vp.width * PT, H: vp.height * PT, segs, fills, texts, imgs: imgs.n };
}

// ------------------------------------------------------------------ 곡선 → 원 · 호 맞춤
function bez(p0, c1, c2, p3, n) { const out = []; for (let i = 1; i <= n; i++) { const t = i / n, u = 1 - t; out.push(P(u * u * u * p0.x + 3 * u * u * t * c1.x + 3 * u * t * t * c2.x + t * t * t * p3.x, u * u * u * p0.y + 3 * u * u * t * c1.y + 3 * u * t * t * c2.y + t * t * t * p3.y)); } return out; }
function fitCircle(pts) {
  const n = pts.length; if (n < 3) return null;
  let mx = 0, my = 0; for (const p of pts) { mx += p.x; my += p.y; } mx /= n; my /= n;
  let suu = 0, svv = 0, suv = 0, suuu = 0, svvv = 0, suvv = 0, svuu = 0;
  for (const p of pts) { const u = p.x - mx, v = p.y - my; suu += u * u; svv += v * v; suv += u * v; suuu += u * u * u; svvv += v * v * v; suvv += u * v * v; svuu += v * u * u; }
  const det = suu * svv - suv * suv; if (Math.abs(det) < 1e-12) return null;
  const a = 0.5 * (suuu + suvv), b = 0.5 * (svvv + svuu);
  const uc = (a * svv - b * suv) / det, vc = (b * suu - a * suv) / det;
  const c = P(uc + mx, vc + my), r = Math.sqrt(uc * uc + vc * vc + (suu + svv) / n);
  let err = 0; for (const p of pts) err = Math.max(err, Math.abs(dist(p, c) - r));
  return { c, r, err };
}
// 하위 경로 → 조각 ([{k:'L',a,b}] · [{k:'C'...}] · 폴리선)
function subpathToGeom(sp) {
  const out = [], pts = sp.pts; if (pts.length < 2) return out;
  // 짧은 직선 여러 개로 그린 원 · 호 (곡선 없이 꺾은선으로 내보낸 PDF)
  if (pts.length >= 9 && !pts.some(q => q.c)) {
    const ps = pts.map(q => q.p), f = fitCircle(ps);
    if (f && f.r > 0.2 && f.err < Math.max(0.02, f.r * 0.008)) {
      let turn = 0, ok = true; for (let i = 1; i + 1 < ps.length; i++) { const c1 = cross(sub(ps[i], ps[i - 1]), sub(ps[i + 1], ps[i])); if (turn && Math.sign(c1) !== Math.sign(turn) && Math.abs(c1) > 1e-9) { ok = false; break; } if (Math.abs(c1) > 1e-9) turn = c1; if (dist(ps[i], ps[i - 1]) > f.r * 0.8) { ok = false; break; } }
      if (ok) {
        const closed = sp.closed || dist(ps[0], ps[ps.length - 1]) < Math.max(0.02, f.r * 0.02);
        if (closed) return [{ k: 'C', c: f.c, r: f.r }];
        let a1 = ang(f.c, ps[0]), a2 = ang(f.c, ps[ps.length - 1]); if (turn < 0) { const t = a1; a1 = a2; a2 = t; }
        return [{ k: 'A', c: f.c, r: f.r, a1: normD(a1 * R2D), a2: normD(a2 * R2D) }];
      }
    }
  }
  let i = 1, prev = pts[0].p;
  while (i < pts.length) {
    if (!pts[i].c) { if (dist(prev, pts[i].p) > 1e-6) out.push({ k: 'L', a: prev, b: pts[i].p }); prev = pts[i].p; i++; continue; }
    // 이어진 베지어 묶음
    const run = [prev]; const st = prev; let j = i;
    while (j < pts.length && pts[j].c) { run.push(...bez(prev, pts[j].c[0], pts[j].c[1], pts[j].p, 8)); prev = pts[j].p; j++; }
    const f = fitCircle(run);
    if (f && f.r > 0.05 && f.err < Math.max(0.015, f.r * 0.006)) {
      const closedRun = dist(st, prev) < Math.max(0.02, f.r * 0.01);
      if (closedRun) out.push({ k: 'C', c: f.c, r: f.r });
      else {
        let a1 = ang(f.c, st), a2 = ang(f.c, prev); const mid = run[Math.floor(run.length / 2)], am = ang(f.c, mid);
        if (!HJ.angIn(am, a1, a2)) { const t = a1; a1 = a2; a2 = t; }
        out.push({ k: 'A', c: f.c, r: f.r, a1: normD(a1 * R2D), a2: normD(a2 * R2D), p1: st, p2: prev });
      }
    } else out.push({ k: 'P', pts: run });
    i = j;
  }
  if (sp.closed && pts.length > 2 && dist(prev, pts[0].p) > 1e-6) out.push({ k: 'L', a: prev, b: pts[0].p });
  return out;
}

// ------------------------------------------------------------------ 해석
function dashKind(d) {   // 점선 무늬 → 선 종류
  const v = d.filter(x => x > 0.01); if (v.length < 2) return null;
  const on = v.filter((x, i) => i % 2 === 0), mx = Math.max(...on), short = on.filter(x => x < mx * 0.4).length;
  if (short === 0) return 'hidden'; if (short === 1) return 'center'; return 'phantom';
}
function interpret(pg, opt) {
  const ents = [], rep = { lines: 0, circles: 0, arcs: 0, texts: 0, merged: 0, arrows: 0, dims: 0 };
  const L = { out: '외형선', thin: '가는선', center: '중심선', hidden: '숨은선', phantom: '가상선', dim: '치수', text: '문자', hatch: '해칭', frame: '도곽' };
  const ent = (t, o, layer) => { const e = Object.assign({ t, color: 256, lt: 'BYLAYER', lw: -1, lts: 1, layer }, o); ents.push(e); return e; };
  // 1) 칠: 종이 바탕 · 흰 가림막 빼기 → 화살촉 · 해칭
  const pageA = pg.W * pg.H, arrows = [], glyphs = [];
  for (const f of pg.fills) {
    const white = f.color.every(c => c > 245);
    f.raw.forEach((sp, si) => {
      const path = f.paths[si]; if (!path || path.length < 3) return;
      const area = Math.abs(HJ.area({ t: 'LWPOLYLINE', v: path.map(p => ({ x: p.x, y: p.y, b: 0 })) }));
      if (area > pageA * 0.5 || white) return;
      const bb = HJ.bboxPts(path), big = Math.max(bb[2] - bb[0], bb[3] - bb[1]);
      const curved = sp.pts.some(q => q.c);
      // 화살촉: 곧은 변 3 ~ 4개의 가늘고 긴 삼각형
      const vs = []; for (const p of path) if (!vs.length || dist(vs[vs.length - 1], p) > 1e-4) vs.push(p); if (vs.length > 3 && dist(vs[0], vs[vs.length - 1]) < 1e-4) vs.pop();
      if (!curved && big < 7 && (vs.length === 3 || vs.length === 4) && area > 0.01) {
        const c = P(vs.reduce((t, p) => t + p.x, 0) / vs.length, vs.reduce((t, p) => t + p.y, 0) / vs.length);
        let ti = 0; vs.forEach((p, i) => { if (dist(p, c) > dist(vs[ti], c)) ti = i; });
        const tip = vs[ti], rest = vs.filter((_, i) => i !== ti), base = rest.length === 2 ? P((rest[0].x + rest[1].x) / 2, (rest[0].y + rest[1].y) / 2) : c;
        const L_ = dist(tip, base), Wd = rest.length >= 2 ? dist(rest[0], rest[rest.length - 1]) : 0;
        if (L_ > 0.3 && Wd < L_ * 0.8) {
          arrows.push({ tip, c, size: L_, dir: unit(sub(tip, base)) });
          const q = vs.slice(0, 4); while (q.length < 4) q.push(q[q.length - 1]);
          ent('SOLID', { q: [q[0], q[1], q[3], q[2]] }, opt.layers ? L.dim : '0'); rep.arrows++; return;
        }
      }
      const glyph = big < 8 && (curved || vs.length > 6);
      if (glyph) { glyphs.push(bb); ent('HATCH', { solid: true, pat: 'SOLID', loops: [path.map(p => ({ x: p.x, y: p.y, b: 0 }))], plines: [] }, opt.layers ? L.text : '0'); rep.glyphs = (rep.glyphs || 0) + 1; return; }
      ent('HATCH', { solid: true, pat: 'SOLID', loops: [path.map(p => ({ x: p.x, y: p.y, b: 0 }))], plines: [] }, opt.layers ? L.hatch : '0');
    });
  }
  // 2) 선 모으기
  const raw = [];
  for (const s of pg.segs) for (const g of subpathToGeom(s)) raw.push(Object.assign(g, { w: s.w, dash: s.dash, color: s.color }));
  // 3) 끊긴 점선 조각 잇기 (같은 직선 위의 짧은 선들)
  let lines = raw.filter(g => g.k === 'L' && dist(g.a, g.b) > 1e-4);
  const others = raw.filter(g => g.k !== 'L');
  if (opt.merge) {
    const SH = 40, isShort = g => dist(g.a, g.b) < SH && !(g.dash && g.dash.length);
    const short = lines.filter(isShort), keep = lines.filter(g => !isShort(g));
    const groups = new Map();
    for (const g of short) {
      let u = unit(sub(g.b, g.a)); if (u.x < -1e-9 || (Math.abs(u.x) < 1e-9 && u.y < 0)) u = mul(u, -1);
      const a = Math.round(Math.atan2(u.y, u.x) * R2D * 4) / 4, n = P(-Math.sin(a * D2R), Math.cos(a * D2R)), off = Math.round(dot(g.a, n) * 20) / 20;
      const key = a + '|' + off + '|' + Math.round(g.w * 100);
      if (!groups.has(key)) groups.set(key, { a, u: P(Math.cos(a * D2R), Math.sin(a * D2R)), items: [] });
      groups.get(key).items.push(g);
    }
    for (const gr of groups.values()) {
      const it = gr.items.map(g => { const t1 = dot(g.a, gr.u), t2 = dot(g.b, gr.u); return { g, s: Math.min(t1, t2), e: Math.max(t1, t2) }; }).sort((x, y) => x.s - y.s);
      let run = [it[0]];
      const flush = () => {
        let ok = run.length >= 3;
        if (ok) {   // 간격이 고른가 (점선 무늬)
          const gaps = []; for (let k = 1; k < run.length; k++) gaps.push(run[k].s - run[k - 1].e);
          const gmin = Math.min(...gaps), gmax = Math.max(...gaps); ok = gmax < 8 && gmax <= Math.max(0.15, gmin) * 2.6;
        }
        if (ok) {
          const ls = run.map(r => r.e - r.s);
          const mx = Math.max(...ls), sh = ls.filter(x => x < mx * 0.4).length, longs = ls.length - sh;
          let kind = 'hidden'; if (sh && longs) kind = sh >= longs * 1.6 ? 'phantom' : 'center';
          const g0 = run[0].g, p0 = run[0], pN = run[run.length - 1];
          const n = P(-gr.u.y, gr.u.x), off = dot(g0.a, n);
          const A = add(mul(gr.u, p0.s), mul(n, off)), B = add(mul(gr.u, pN.e), mul(n, off));
          keep.push({ k: 'L', a: A, b: B, w: g0.w, dash: [], kind, color: g0.color }); rep.merged += run.length;
        } else keep.push(...run.map(r => r.g));
        run = [];
      };
      for (let k = 1; k < it.length; k++) { const gap = it[k].s - run[run.length - 1].e; if (gap > -0.01 && gap < 8) run.push(it[k]); else { flush(); run = [it[k]]; } }
      flush();
    }
    lines = keep;
  }
  // 4) 굵기 기준
  const ws = lines.concat(others).filter(g => !g.kind).map(g => g.w).sort((a, b) => a - b);
  let thick = 0.3;
  if (ws.length) {
    const lo = ws[Math.floor(ws.length * 0.05)], hi = ws[Math.floor(ws.length * 0.95)];
    if (hi / Math.max(lo, 1e-6) < 1.35) thick = lo * 0.9;   // 굵기가 모두 같으면 = 모두 외형선
    else { // 두 무리로 나눔
      let c1 = lo, c2 = hi; for (let it = 0; it < 12; it++) { const a1 = [], a2 = []; for (const w of ws) (Math.abs(w - c1) <= Math.abs(w - c2) ? a1 : a2).push(w); if (a1.length) c1 = a1.reduce((x, y) => x + y) / a1.length; if (a2.length) c2 = a2.reduce((x, y) => x + y) / a2.length; }
      thick = (c1 + c2) / 2;
    }
  }
  // 도곽: 쪽의 70 % 이상을 감싸는 사각형
  const frameRects = pg.segs.filter(s => s.rect || (s.closed && s.pts.length === 4)).filter(s => { const bb = HJ.bboxPts(s.pts.map(q => q.p)); return (bb[2] - bb[0]) > pg.W * 0.7 && (bb[3] - bb[1]) > pg.H * 0.7; });
  let frameBB = frameRects.length ? HJ.bboxPts(frameRects[0].pts.map(q => q.p)) : null;
  if (!frameBB) {   // 따로 그린 네 변으로 된 도곽
    const hs = lines.filter(g => Math.abs(g.a.y - g.b.y) < 0.2 && Math.abs(g.a.x - g.b.x) > pg.W * 0.6), vs = lines.filter(g => Math.abs(g.a.x - g.b.x) < 0.2 && Math.abs(g.a.y - g.b.y) > pg.H * 0.6);
    if (hs.length >= 2 && vs.length >= 2) { const ys = hs.map(g => g.a.y), xs = vs.map(g => g.a.x); frameBB = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; }
  }
  const onFrame = g => frameBB && g.k === 'L' && [g.a, g.b].every(p => Math.min(Math.abs(p.x - frameBB[0]), Math.abs(p.x - frameBB[2])) < 0.3 || Math.min(Math.abs(p.y - frameBB[1]), Math.abs(p.y - frameBB[3])) < 0.3) && (Math.abs(g.a.x - g.b.x) < 0.3 || Math.abs(g.a.y - g.b.y) < 0.3);
  const layerOf = g => {
    if (!opt.layers) return '0';
    const k = g.kind || dashKind(g.dash || []); if (k) return L[k];
    if (onFrame(g)) return L.frame;
    return g.w >= thick ? L.out : L.thin;
  };
  const colorOf = g => opt.keepColor && g.color && !(g.color[0] < 30 && g.color[1] < 30 && g.color[2] < 30) ? { tc: ((g.color[0] & 255) << 16) | ((g.color[1] & 255) << 8) | (g.color[2] & 255) } : {};
  // 5) 치수선: 화살촉 끝에 닿은 가는 선
  const tipTol = 0.35;
  const isDimLine = g => {
    if (g.k !== 'L' || (g.w >= thick && thick > 0.05 && ws.length && ws[0] < thick)) return false;
    const u = unit(sub(g.b, g.a)), Lg = dist(g.a, g.b);
    return arrows.some(a => {
      const tol = tipTol + a.size * 0.2;
      if (dist(a.tip, g.a) < tol || dist(a.tip, g.b) < tol) return Math.abs(dot(u, a.dir)) > 0.9;
      const t = dot(sub(a.tip, g.a), u); return t > 0 && t < Lg && Math.abs(cross(sub(a.tip, g.a), u)) < 0.25 && Math.abs(dot(u, a.dir)) > 0.95;
    });
  };
  const dimLines = [];
  for (const g of lines) {
    let lay = layerOf(g);
    if (opt.layers && (lay === L.thin || lay === L.out) && isDimLine(g)) { lay = L.dim; dimLines.push(g); }
    ent('LINE', Object.assign({ a: g.a, b: g.b }, colorOf(g)), lay); rep.lines++;
  }
  // 치수 보조선: 치수선 끝에서 직각으로 나간 가는 선
  if (opt.layers) for (const e of ents) if (e.t === 'LINE' && (e.layer === L.thin || (e.layer === L.out && dist(e.a, e.b) < 40))) {
    const u = unit(sub(e.b, e.a));
    for (const d of dimLines) { const v = unit(sub(d.b, d.a)); if (Math.abs(dot(u, v)) > 0.05) continue; const near = [d.a, d.b].some(p => { const t = dot(sub(p, e.a), u); const off = Math.abs(cross(sub(p, e.a), u)); return off < 0.3 && t > -0.5 && t < dist(e.a, e.b) + 2.5; }); if (near) { e.layer = L.dim; break; } }
  }
  for (const g of others) {
    const lay = layerOf(g), c = colorOf(g);
    if (g.k === 'C') { ent('CIRCLE', Object.assign({ c: g.c, r: g.r }, c), lay); rep.circles++; }
    else if (g.k === 'A') { ent('ARC', Object.assign({ c: g.c, r: g.r, a1: g.a1, a2: g.a2 }, c), lay); rep.arcs++; }
    else if (g.k === 'P' && g.pts.length >= 2) ent('LWPOLYLINE', Object.assign({ v: g.pts.map(p => ({ x: p.x, y: p.y, b: 0 })), closed: false }, c), lay);
  }
  // 6) 글자: 이웃한 조각 합치기 → 치수 글자 / 일반 글자
  const T = pg.texts.slice().sort((a, b) => (Math.round(b.p.y * 2) - Math.round(a.p.y * 2)) || a.p.x - b.p.x), merged = [];
  for (const t of T) {
    const m = merged.find(x => Math.abs(x.rot - t.rot) < 1 && Math.abs(x.h - t.h) < x.h * 0.15 && Math.abs(cross(unit(P(Math.cos(x.rot * D2R), Math.sin(x.rot * D2R))), sub(t.p, x.p))) < x.h * 0.3 && dot(sub(t.p, x.end), P(Math.cos(x.rot * D2R), Math.sin(x.rot * D2R))) > -x.h * 0.4 && dot(sub(t.p, x.end), P(Math.cos(x.rot * D2R), Math.sin(x.rot * D2R))) < x.h * 0.9);
    const dir = P(Math.cos(t.rot * D2R), Math.sin(t.rot * D2R));
    if (m) { const gap = dot(sub(t.p, m.end), dir); m.s += (gap > m.h * 0.25 ? ' ' : '') + t.s; m.end = add(t.p, mul(dir, t.w || HJ.textW(t.s, t.h))); }
    else merged.push(Object.assign({}, t, { end: add(t.p, mul(dir, t.w || HJ.textW(t.s, t.h))) }));
  }
  const dimTexts = [];
  for (const t of merged) {
    let lay = opt.layers ? L.text : '0';
    const val = parseDimText(t.s);
    if (val && opt.layers) {
      const mid = lerpP(t.p, t.end, 0.5), dir = P(Math.cos(t.rot * D2R), Math.sin(t.rot * D2R));
      const d = dimLines.find(g => { const u = unit(sub(g.b, g.a)); if (Math.abs(cross(u, dir)) > 0.05) return false; const t2 = dot(sub(mid, g.a), u); return t2 > -2 && t2 < dist(g.a, g.b) + 2 && Math.abs(cross(sub(mid, g.a), u)) < t.h * 2.2; });
      if (d) { lay = L.dim; dimTexts.push({ v: val, L: dist(d.a, d.b), dia: /[ØΦφ⌀]|%%c/i.test(t.s) }); rep.dims++; }
    }
    ent('TEXT', { p: t.p, h: t.h, rot: t.rot, s: t.s, style: 'HJ_KOR', wf: 1, ha: 0, va: 0 }, lay); rep.texts++;
  }
  // 7) 축척: 'SCALE 1:2' 글자 → 치수 값 ÷ 잰 길이
  let scale = null, how = '';
  for (const t of merged) { const m = /(?:SCALE|축척|S\s*=)\s*[:：]?\s*(\d+(?:\.\d+)?)\s*[:：/]\s*(\d+(?:\.\d+)?)/i.exec(t.s); if (m) { const a = +m[1], b = +m[2]; if (a > 0 && b > 0) { scale = b / a; how = `축척 글자 '${t.s.trim()}'`; break; } } }
  const votes = new Map();
  for (const d of dimTexts) { if (d.L < 0.5) continue; const k = niceScale(d.v / d.L, 0.025); if (k) votes.set(k, (votes.get(k) || 0) + 1); }
  let bestK = null, bestN = 0; for (const [k, n] of votes) if (n > bestN) { bestK = k; bestN = n; }
  if (bestK && (!scale || bestN >= 3)) { if (scale && Math.abs(scale - bestK) / bestK > 0.02) how += ` (치수 ${bestN}개는 ${scaleLabel(bestK)} 로 맞음 - 치수를 따름)`; scale = bestK; how = how || `치수 ${bestN}개 (값 ÷ 잰 길이)`; }
  rep.scale = scale; rep.scaleHow = how; rep.dimVotes = bestN;
  return { ents, rep, W: pg.W, H: pg.H };
}
const lerpP = (a, b, t) => P(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t);
function parseDimText(s) {
  const t = String(s).replace(/%%[cC]/g, 'Ø').replace(/\s+/g, '');
  const m = /^(?:\d+-|[ØΦφ⌀]|M)?(\d+(?:[.,]\d+)?)(?:[±+\-].*|[A-Za-z]\d+.*|°)?$/.exec(t);
  if (!m || /^R/i.test(t)) return null;
  const v = parseFloat(m[1].replace(',', '.')); return v > 0 ? v : null;
}

// ------------------------------------------------------------------ 창 · 실행
async function start(app, file) {
  if (!file) return;
  app.busy(true, 'PDF 여는 중…');
  let pdf;
  try { await loadLib(); pdf = await lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false }).promise; }
  catch (e) { app.busy(false); app.toast('PDF 를 열지 못했습니다: ' + e.message, 5000); return; }
  app.busy(false);
  const n = pdf.numPages;
  app.sheet('PDF 도면화 - ' + file.name, `
    <p class="note">CAD 에서 만든 PDF 의 선 · 원 · 글자를 그대로 읽어 도면으로 만듭니다. 스캔한 PDF(그림만 있는 것)는 읽을 수 없습니다.</p>
    <div class="row2"><div class="fld"><label for="pi_pg">쪽 (모두 ${n}쪽)</label><input id="pi_pg" inputmode="numeric" value="1"></div>
    <div class="fld"><label for="pi_mode">크기</label><select id="pi_mode"><option value="auto">실제 크기 (축척 자동 파악)</option><option value="paper">용지 크기 그대로 (1:1 mm)</option><option value="custom">축척 직접 (예 1:2 → 2)</option></select></div></div>
    <div class="fld" id="pi_cf" style="display:none"><label for="pi_k">배율 (도면 1 mm = 실제 몇 mm)</label><input id="pi_k" inputmode="decimal" value="1"></div>
    <label class="mi"><input type="checkbox" id="pi_lay" checked> 레이어 자동 분류 (외형선 · 가는선 · 중심선 · 숨은선 · 가상선 · 치수 · 문자 · 해칭 · 도곽)</label>
    <label class="mi"><input type="checkbox" id="pi_mg" checked> 끊어진 1점쇄선 · 파선 조각을 한 선으로 잇기</label>
    <label class="mi"><input type="checkbox" id="pi_hv" checked> 거의 수평 · 수직인 선을 똑바로 (0.3° 이내)</label>
    <label class="mi"><input type="checkbox" id="pi_col"> 원래 색 유지</label>`,
  [['취소', ''], ['도면으로 만들기', 'pri', () => {
    const o = { page: Math.max(1, Math.min(n, parseInt($('pi_pg').value, 10) || 1)), mode: $('pi_mode').value, k: parseFloat($('pi_k').value) || 1, layers: $('pi_lay').checked, merge: $('pi_mg').checked, hv: $('pi_hv').checked, keepColor: $('pi_col').checked };
    setTimeout(() => run(app, pdf, file.name, o), 30);
  }]]);
  const $ = id => document.getElementById(id);
  $('pi_mode').onchange = () => { $('pi_cf').style.display = $('pi_mode').value === 'custom' ? '' : 'none'; };
}
async function run(app, pdf, name, o) {
  app.busy(true, `${o.page}쪽 읽는 중…`);
  try {
    const pg = await readPage(pdf, o.page);
    if (!pg.segs.length && !pg.texts.length) { app.busy(false); app.toast(pg.imgs ? '그림(스캔)만 있는 PDF 라 선을 읽을 수 없습니다' : '이 쪽에서 선 · 글자를 찾지 못했습니다', 5000); return; }
    app.busy(true, '도면 해석 중…');
    await new Promise(r => setTimeout(r, 20));
    const res = interpret(pg, o);
    let f = 1; if (o.mode === 'custom') f = o.k; else if (o.mode === 'auto' && res.rep.scale) f = res.rep.scale;
    const doc = new HJ.Doc(name.replace(/\.pdf$/i, '') + (pdf.numPages > 1 ? ` p${o.page}` : ''));
    doc.addStdLayers(); doc.clayer = '외형선';
    const m = M.S(f, f);
    for (const e of res.ents) {
      if (f !== 1) HJ.xformEnt(e, m, null);
      if (o.hv && e.t === 'LINE') { const d = sub(e.b, e.a), a = Math.abs(Math.atan2(d.y, d.x) * R2D) % 180; if (a < 0.3 || a > 179.7) e.b.y = e.a.y = (e.a.y + e.b.y) / 2; else if (Math.abs(a - 90) < 0.3) e.b.x = e.a.x = (e.a.x + e.b.x) / 2; }
      doc.add(e);
    }
    doc.undoStack = []; doc.dirty = true;
    app.busy(false); app.addDoc(doc);
    const r = res.rep;
    app.info('PDF 도면화 결과', `선 ${r.lines} · 원 ${r.circles} · 호 ${r.arcs} · 글자 ${r.texts}\n화살촉 ${r.arrows} · 치수로 본 글자 ${r.dims}` + (r.merged ? `\n점선 조각 ${r.merged}개를 이어 붙임` : '') +
      `\n\n적용한 배율: ${HJ.fmt(f, 4)} (${o.mode === 'paper' ? '용지 크기' : o.mode === 'custom' ? '직접 넣음' : r.scale ? '도면 축척 ' + scaleLabel(r.scale) + ' - ' + r.scaleHow : '축척을 찾지 못해 용지 크기'})` +
      `\n\n치수는 글자 · 선으로 들어옵니다. 필요하면 [치수] 도구로 다시 넣어 주세요.`);
  } catch (e) { console.error(e); app.busy(false); app.toast('PDF 도면화 실패: ' + e.message, 5000); }
}
HJ.PdfIn = { start, readPage, interpret, loadLib, parseDimText };
})();
