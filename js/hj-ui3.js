/* HJ-CAD Mobile - 3차판 바탕: 명령 등록 · 도구 막대 배치(데스크톱판과 같은 순서) · 작성 방법 목록(▾) · 입력 창 · 클립보드
   Ver 3.00 (2026-12-31 15:25 최초 작성) 작성자: Lee Ho Jeong
   · HJ.cmd(...)  : 점 · 객체를 받는 도구 명령 (HJ.COMMANDS 에 넣음)
   · HJ.act(...)  : 바로 실행하는 명령 (창 열기 · 켜고 끄기 · 계산)
   · HJ.TB        : 도구 막대 분류와 단추 순서 (데스크톱판 hjcad_toolbars.LAYOUT 기준, '|' = 구분)
   · HJ.GROUPS    : 단추를 길게 누르면 나오는 작성 방법 목록 (데스크톱판 hjcad_commands.GROUPS 와 같음) */
(function () {
'use strict';
const HJ = window.HJ; const { P, add, sub, mul, dot, cross, len, dist, unit, perp, lerp, ang, polar, normA, normD } = HJ.V;
const esc = HJ.esc;

// ------------------------------------------------------------------ 명령 등록
HJ.ACT = HJ.ACT || {};
HJ.cmd = (id, cat, name, icon, aliases, make) => {
  const i = HJ.COMMANDS.findIndex(c => c[0] === id), row = [id, cat, name, icon || id.toLowerCase(), aliases || [], make];
  if (i >= 0) HJ.COMMANDS[i] = row; else HJ.COMMANDS.push(row);
};
HJ.act = (id, cat, name, icon, aliases, run, opt) => { HJ.ACT[id] = Object.assign({ id, cat, n: name, ic: icon || id.toLowerCase(), al: aliases || [], run }, opt || {}); };
HJ.findAct = up => HJ.ACT[up] || Object.values(HJ.ACT).find(a => a.al.includes(up));
HJ.cmdName = id => { const c = HJ.COMMANDS.find(x => x[0] === id); if (c) return c[2]; const a = HJ.ACT[id]; if (a) return a.n; return (HJ.DESK_T && HJ.DESK_T[id]) || id; };

// ------------------------------------------------------------------ 도구 막대 (분류 · 단추 순서)
HJ.TB = [
  ['file', '파일', ['NEW', 'OPEN', 'SAVE', 'PLOT', '|', 'UNDO', 'REDO', '|', 'SHEET', 'SAVEAS', 'PDFIN', '|', 'CUTCLIP', 'COPYCLIP', 'PASTECLIP', 'COPYBASE', 'PASTEORIG', 'OOPS', '|',
    'SELECTALL', 'DESELECT', 'QSELECT', 'SELECTSIMILAR', 'FIND', '|', 'WBLOCK', 'PURGE', 'AUDIT', '|', 'NEXTDOC', 'PREVDOC', 'CLOSEALL', 'CLOSEOTHERS']],
  ['draw', '그리기', ['LINE', 'PLINE', 'CIRCLE', 'ARC', 'RECTANG', 'ELLIPSE', 'HATCH', '|', 'POLYGON', 'XLINE', 'RAY', 'TANLINE', 'SPLINE', 'REVCLOUD', 'DONUT', 'POINT', 'DIVIDE', 'MEASURE', '|',
    'TEXT', 'MTEXT', 'ARCTEXT', 'LEADER', '|', 'INSERT', 'BLOCK', 'BLOCKIFY', 'IMAGEATTACH']],
  ['modify', '수정', ['ERASE', 'MOVE', 'COPY', 'ROTATE', 'MIRROR', 'SCALE', 'TRIM', 'EXTEND', 'OFFSET', 'FILLET', 'CHAMFER', 'ARRAY', 'EXPLODE', '|',
    'STRETCH', 'ALIGN', 'LENGTHEN', 'BREAK', 'JOIN', 'PEDIT', 'PLVERTEX', 'MOFFSET', '|', 'MATCHPROP', 'DRAWORDER', '|', 'OVERKILL', 'REGULARIZE']],
  ['dim', '치수', ['DIM', 'DIMALIGNED', 'DIMANGULAR', 'DIMRADIUS', 'DIMDIAMETER', 'DIMCONTINUE', 'DIMBASELINE', '|', 'TOLERANCE', 'DATUM', 'ROUGHNESS', 'SURFSYM', 'CENTERLINE', 'CENTERMARK', '|',
    'DIMEDIT', 'DIMDIA', 'DIMDIAOFF', '|', 'DIMARC', 'DIMORDINATE', 'QDIM', '|', 'DIMINSPECT', 'DIMJOGLINE', 'DIMJOGGED', 'DIMBREAK', 'DIMSPACE', '|', 'DWGSCALE', 'DIMLFAC', 'DIMSCALE', 'DIMSTYLE', 'ISODIM']],
  ['annot', '주석', ['TEXT', 'MTEXT', 'ARCTEXT', 'TEXTEDIT', 'FIND', '|', 'LEADER', 'MLEADER', 'TABLE', 'BALLOON', '|', 'DIMUPDATE', 'DIMTEDIT', 'SCALETEXT', 'JUSTIFYTEXT', '|', 'SHEET', 'ATTEDIT', 'STYLE']],
  ['util', '편의', ['TLEN', 'ASUM', 'TNUM', 'BCOUNT', 'TSUM', '|', 'TCOPY', 'TADD', 'TALIGN', 'TENCLOSE', 'TXT2MTXT', '|', 'COORDLABEL', 'XYEXPORT', '|', 'BREAKALL', 'BURST', 'LAYMRG']],
  ['layer', '레이어', ['LAYER', 'LAYMCUR', 'LAYOFF', 'LAYISO', 'LAYUNISO', 'LAYON', '|', 'LAYFRZ', 'LAYTHW', 'LAYLCK', 'LAYULK', '|', 'LAYSTD', 'AUTOLAYER', '|', 'LAYERSTATE', 'LAYEXPORT', 'LAYIMPORT', 'LAYMRG', '|',
    'COLOR', 'LINETYPE', 'LWEIGHT', 'LTSCALE', 'PTYPE']],
  ['mech', '기계', ['HOLE', 'ORING', 'BOLT', 'BALLOON', 'BOM', '|', 'HOLEDRAW', 'HOLEMARK', 'THREADMARK', '|', 'GEAR', 'SPRING', 'BEARING', 'MELEM', 'KEYWAY', '|',
    'SOCKETBOLT', 'CSKBOLT', 'BUTTONBOLT', 'CROSSSCREW', 'SLOTSCREW', '|', 'PULLEY', 'CHAIN', 'SHAFTCPL', '|', 'ALUPROFILE', 'LINGUIDE', 'BALLSCREW', 'CAM', '|', 'PIPEFIT', 'SYMBOL', 'LADDER', '|',
    'BREAKLINE', 'SECTIONMARK', 'HALFSEC', 'DETAIL', 'SECTIONVIEW', 'STEPSECTION', 'AUXVIEW', '|', 'MASS']],
  ['param', '구속', ['AUTOCONSTRAIN', 'GCCOINCIDENT', 'GCPARALLEL', 'GCPERPENDICULAR', 'GCHORIZONTAL', 'GCVERTICAL', 'DCLINEAR', '|', 'GCCOLLINEAR', 'GCCONCENTRIC', 'GCFIX', 'GCTANGENT', 'GCSYMMETRIC', 'GCEQUAL', '|',
    'DCALIGNED', 'DCRADIUS', 'DCDIAMETER', 'DCANGULAR', '|', 'PARAMETERS', 'DELCONSTRAINT', 'CONSTRAINTBAR']],
  ['3d', '3D', ['AUTO3D', 'AUTO3DV', 'ISODRAW', '|', 'ISODIM', 'ISOREDRAW', '|', 'REVOLVE', 'EXTRUDE', '3VIEW', 'STEPVIEW', '|', 'A3DSET']],
  ['query', '조회', ['DIST', 'AREA', 'LIST', 'ID', '|', 'DISTOBJ', 'ANGLE2', 'DISTSUM', '|', 'QUICKCALC', 'DWGCOMPARE', 'MASS']],
  ['view', '보기', ['ZOOMEXT', 'ZOOM', 'ZOOMPREV', 'ZOOMIN', 'ZOOMOUT', 'REGEN', '|', 'BG', 'LWT', 'GRID', 'VIEWRES', 'SCREENSET', '|', 'OSNAP', 'GRIPSET']],
  ['lisp', 'LISP', ['LISP', 'APPLOAD']],
];

// ------------------------------------------------------------------ 작성 방법 목록 (단추를 길게 누름 · ▾)
HJ.GROUPS = {
  circle: ['원', [['CIRCLE', '중심점, 반지름'], ['CIRCLED', '중심점, 지름'], ['CIRCLE2P', '2점'], ['CIRCLE3P', '3점'], ['CIRCLETTR', '접선, 접선, 반지름'], ['CIRCLETTT', '접선, 접선, 접선']]],
  arc: ['호', [['ARC', '3점'], ['ARCSCE', '시작점, 중심점, 끝점'], ['ARCSCA', '시작점, 중심점, 각도'], ['ARCSCL', '시작점, 중심점, 길이'], ['ARCSEA', '시작점, 끝점, 각도'], ['ARCSED', '시작점, 끝점, 방향'],
    ['ARCSER', '시작점, 끝점, 반지름'], ['ARCCSE', '중심점, 시작점, 끝점'], ['ARCCSA', '중심점, 시작점, 각도'], ['ARCCSL', '중심점, 시작점, 길이'], ['ARCCONT', '연속']]],
  ellipse: ['타원', [['ELLIPSEC', '중심점'], ['ELLIPSE', '축, 끝점'], ['ELLIPSEARC', '타원형 호']]],
  spline: ['스플라인', [['SPLINE', '맞춤점'], ['SPLINECV', '조정점'], ['SPLINEPL', '폴리선 → 스플라인']]],
  point: ['점', [['POINT', '다중 점'], ['DIVIDE', '등분할'], ['MEASURE', '길이분할'], ['PTYPE', '점 스타일']]],
  text: ['문자', [['MTEXT', '여러 줄 문자'], ['TEXT', '단일 행 문자'], ['ARCTEXT', '호를 따라 문자']]],
  hatch: ['해치', [['HATCH', '해치'], ['GRADIENT', '그라데이션'], ['HATCHEDIT', '해치 편집']]],
  rect: ['사각형 · 다각형', [['RECTANG', '직사각형'], ['POLYGON', '다각형 (폴리곤)']]],
  dimrad: ['반지름 · 지름', [['DIMRADIUS', '반지름'], ['DIMDIAMETER', '지름'], ['DIMJOGGED', '꺾인 반지름']]],
  dimcont: ['연속 · 기준선', [['DIMCONTINUE', '연속 치수'], ['DIMBASELINE', '기준선 치수'], ['QDIM', '빠른 치수']]],
};
HJ.GROUP_HEAD = { CIRCLE: 'circle', ARC: 'arc', ELLIPSE: 'ellipse', SPLINE: 'spline', POINT: 'point', MTEXT: 'text', TEXT: 'text', HATCH: 'hatch', RECTANG: 'rect', POLYGON: 'rect',
  DIMRADIUS: 'dimrad', DIMDIAMETER: 'dimrad', DIMCONTINUE: 'dimcont', DIMBASELINE: 'dimcont' };

// ------------------------------------------------------------------ 입력 창 (숫자 · 글자 · 고르기 · 켜기)
// fields: [키, 이름, 기본값, 'n'|'t'|'s'|'c'|'ta', 고르기 목록 [[값, 이름]]]
const UI = HJ.UI = {};
UI.form = (app, title, fields, cb, opt) => {
  const $ = id => document.getElementById(id);
  const row = ([k, l, v, t, o]) => {
    t = t || 'n';
    if (t === 'h') return `<p class="note">${l}</p>`;
    if (t === 'c') return `<label class="mi"><input type="checkbox" id="f_${k}" ${v ? 'checked' : ''}> ${esc(l)}</label>`;
    if (t === 's') return `<div class="fld"><label for="f_${k}">${esc(l)}</label><select id="f_${k}">${(o || []).map(([a, b]) => `<option value="${esc(a)}" ${String(a) === String(v) ? 'selected' : ''}>${esc(b)}</option>`).join('')}</select></div>`;
    if (t === 'ta') return `<div class="fld"><label for="f_${k}">${esc(l)}</label><textarea id="f_${k}" rows="4">${esc(v)}</textarea></div>`;
    return `<div class="fld"><label for="f_${k}">${esc(l)}</label><input id="f_${k}" ${t === 'n' ? 'inputmode="decimal"' : ''} value="${esc(v)}" autocomplete="off"></div>`;
  };
  app.sheet(title, (opt && opt.head ? `<p class="note">${opt.head}</p>` : '') + fields.map(row).join(''), [['취소', ''], [opt && opt.ok || '확인', 'pri', () => {
    const o = {};
    for (const [k, , , t] of fields) {
      const el = $('f_' + k); if (!el) continue;
      o[k] = (t || 'n') === 'n' ? parseFloat(String(el.value).replace(',', '.')) : t === 'c' ? el.checked : el.value;
    }
    return cb(o);
  }]]);
  if (opt && opt.after) opt.after();
};
// 목록에서 고르기 (단추 목록)
UI.choose = (app, title, items, cb, note) => {
  app.sheet(title, (note ? `<p class="note">${note}</p>` : '') + `<div class="mlist">${items.map(([k, n, sub], i) => `<button class="mi" data-i="${i}"><span>${esc(n)}</span>${sub ? `<small>${esc(sub)}</small>` : ''}</button>`).join('')}</div>`, [['닫기', '']]);
  document.getElementById('shBody').onclick = e => { const b = e.target.closest('button[data-i]'); if (!b) return; const it = items[+b.dataset.i]; app.closeSheet(); cb(it[0], it); };
};
UI.num = s => { const v = parseFloat(String(s).replace(',', '.')); return isFinite(v) ? v : null; };

// ------------------------------------------------------------------ 클립보드 (도면 사이 · 앱을 다시 켜도 남음)
HJ.Clip = {
  set(doc, ents, base) {
    const blocks = {};
    const need = e => { if (e.t === 'INSERT' && e.name && doc.blocks.has(e.name) && !blocks[e.name]) { const b = doc.blocks.get(e.name); blocks[e.name] = HJ.cloneBlock(b); b.ents.forEach(need); } };
    ents.forEach(need);
    const data = { base: base ? P(base.x, base.y) : null, ents: ents.map(e => { const c = HJ.clone(e); delete c.h; c.id = 0; return c; }), blocks, layers: [...new Set(ents.map(e => e.layer))].map(n => doc.layers.get(String(n || '0').toUpperCase())).filter(Boolean).map(l => HJ.clone(l)) };
    if (!data.base) { let bb = null; for (const e of ents) { const b = HJ.entBBox(doc, e); if (HJ.bboxValid(b)) bb = bb ? HJ.bboxUnion(bb, b) : b; } data.base = bb ? P(bb[0], bb[1]) : P(0, 0); }
    this.data = data; try { localStorage.setItem('hjcad.clip', JSON.stringify(data)); } catch (e) { /* 크면 기억만 */ }
    return data;
  },
  get() { if (this.data) return this.data; try { const s = localStorage.getItem('hjcad.clip'); if (s) this.data = JSON.parse(s); } catch (e) { /* 무시 */ } return this.data || null; },
  paste(doc, at, origin) {   // at: 넣을 곳 (기준점이 오는 곳), origin: 원래 자리
    const d = this.get(); if (!d) return [];
    for (const l of d.layers || []) if (!doc.layers.has(l.name.toUpperCase())) doc.addLayer(l.name, l);
    for (const [n, b] of Object.entries(d.blocks || {})) if (!doc.blocks.has(n)) doc.blocks.set(n, HJ.cloneBlock(b));
    const m = origin ? null : HJ.M.T(at.x - d.base.x, at.y - d.base.y), out = [];
    for (const e0 of d.ents) {
      const c = HJ.clone(e0); c.id = 0; if (c.t === 'DIMENSION') c.blk = null;
      if (m) HJ.xformEnt(c, m, doc);
      doc.add(c); if (c.t === 'DIMENSION') HJ.Dim.regen(doc, c, true); out.push(c);
    }
    return out;
  },
};

// ------------------------------------------------------------------ 자주 쓰는 계산
const G = HJ.G3 = {};
G.lineOf = e => e && e.t === 'LINE' ? e : null;
G.circOf = e => e && (e.t === 'CIRCLE' || e.t === 'ARC') ? e : null;
// 객체를 화면에 있는 다른 객체로 자를 때 쓰는 경계 조각들
G.others = (app, skip) => { const doc = app.doc, vb = app.ren.viewBox(); return doc.ents.filter(o => o !== skip && app.isVisible(o) && o.t !== 'TEXT' && o.t !== 'MTEXT' && o.t !== 'DIMENSION' && bbHit(HJ.entBBox(doc, o), vb)).map(o => HJ.entPieces(doc, o)); };
function bbHit(b, vb) { return HJ.bboxValid(b) && !(b[2] < vb[0] || b[0] > vb[2] || b[3] < vb[1] || b[1] > vb[3]); }
G.bbHit = bbHit;
// 객체의 길이 위치 → 점, 점 → 길이 (선 · 호 · 원 · 폴리선 · 타원 · 스플라인)
G.walk = e => {   // [{q, L0, L1}]
  const pcs = HJ.pieces(e), out = []; let s = 0;
  for (const q of pcs) { const L = HJ.pieceLen(q); out.push({ q, L0: s, L1: s + L }); s += L; }
  return { segs: out, total: s };
};
G.pointAtLen = (w, L) => {
  for (const s of w.segs) if (L <= s.L1 + 1e-9) { const t = s.L1 - s.L0 > 1e-12 ? (L - s.L0) / (s.L1 - s.L0) : 0; return { p: HJ.pieceAt(s.q, Math.max(0, Math.min(1, t))), q: s.q, t }; }
  const s = w.segs[w.segs.length - 1]; return s ? { p: HJ.pieceAt(s.q, 1), q: s.q, t: 1 } : null;
};
G.lenAtPoint = (w, p) => { let best = null; for (const s of w.segs) { const n = HJ.nearestOnPiece(s.q, p), d = dist(n.p, p); if (!best || d < best.d) best = { d, L: s.L0 + n.t * (s.L1 - s.L0) }; } return best ? best.L : 0; };
G.tangentAt = (q, t) => { if (q.k === 'L') return unit(sub(q.b, q.a)); const sw = HJ.arcSweep(q), a = q.s + sw * t; const r = P(Math.cos(a), Math.sin(a)); return q.rev ? mul(perp(r), -1) : perp(r); };
G.ent = (t, o) => Object.assign({ t, color: 256, lt: 'BYLAYER', lw: -1, lts: 1 }, o);
G.props = e => ({ layer: e.layer, color: e.color, lt: e.lt, lw: e.lw, lts: e.lts });
})();
