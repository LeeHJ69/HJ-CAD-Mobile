/* HJ-CAD Mobile - DXF 읽기 · 쓰기 (DWG 는 LibreDWG 로 DXF 로 바꿔 읽음)
   Ver 1.00 (2026-12-31 최초 작성) 작성자: Lee Ho Jeong
   Ver 2.00 (2026-12-31 10:55) 파라메트릭 구속 읽기 · 쓰기 (루트 사전 HJCAD_PARAM XRECORD - 데스크톱판과 같음), ENTITIES 뒤 OBJECTS 구역도 읽음
   · 읽기: R12 ~ R2018 ASCII DXF, 문자 인코딩 (R2007 이후 UTF-8 / 이전은 $DWGCODEPAGE, \U+ \M+ 코드), 블록 · 속성 · 치수 블록 · 해치 · OCS(뒤집힌 호)
   · 쓰기: R2018 (AC1032) - 데스크톱판과 같은 ezdxf 골격, 레이어 · 선종류 · 블록 · 치수 블록 · XDATA(HJCAD/HJDIM) 유지
   Ver 3.00 (2026-12-31 15:25) 치수 꾸밈 XDATA HJDECO · 호 길이 치수 표시 · 점 스타일 $PDMODE · $PDSIZE 읽기 · 쓰기 */
(function () {
'use strict';
const HJ = window.HJ; const { P } = HJ.V; const D2R = HJ.D2R, R2D = HJ.R2D;

// ================================================================== 문자 인코딩
const CP = { ANSI_949: 'euc-kr', ANSI_932: 'shift_jis', ANSI_936: 'gbk', ANSI_950: 'big5', ANSI_1252: 'windows-1252', ANSI_1251: 'windows-1251', ANSI_1250: 'windows-1250', ANSI_874: 'windows-874', ANSI_1253: 'windows-1253', ANSI_1254: 'windows-1254', ANSI_1255: 'windows-1255', ANSI_1256: 'windows-1256', ANSI_1257: 'windows-1257', ANSI_1258: 'windows-1258' };
function decodeBytes(buf) {
  const u8 = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  const head = new TextDecoder('latin1').decode(u8.subarray(0, Math.min(u8.length, 200000)));
  if (head.startsWith('AutoCAD Binary DXF')) throw new Error('이진(Binary) DXF 는 아직 열 수 없습니다. ASCII DXF 또는 DWG 로 저장해 주세요.');
  const ver = (/\$ACADVER\s*\r?\n\s*1\s*\r?\n\s*(AC\d+)/.exec(head) || [])[1] || 'AC1009';
  const cpg = ((/\$DWGCODEPAGE\s*\r?\n\s*3\s*\r?\n\s*(\S+)/.exec(head) || [])[1] || '').toUpperCase();
  let enc = 'utf-8';
  if (ver < 'AC1021') {
    enc = CP[cpg] || 'utf-8';
    if (enc === 'windows-1252') {   // 한글이 들어 있으면 UTF-8 인지 확인
      try { return { text: new TextDecoder('utf-8', { fatal: true }).decode(u8), ver, cpg }; } catch (e) { /* 그대로 */ }
    }
  }
  try { return { text: new TextDecoder(enc, { fatal: enc === 'utf-8' }).decode(u8), ver, cpg }; }
  catch (e) { return { text: new TextDecoder('euc-kr').decode(u8), ver, cpg }; }
}
// \U+XXXX, \M+NXXXX (MIF) 코드 → 글자
function unicodeEsc(s, cpg) {
  if (!s || s.indexOf('\\') < 0) return s;
  s = s.replace(/\\U\+([0-9A-Fa-f]{4})/g, (m, h) => String.fromCharCode(parseInt(h, 16)));
  s = s.replace(/\\M\+([1-5])([0-9A-Fa-f]{4})/g, (m, n, h) => {
    const enc = { 1: 'shift_jis', 2: 'big5', 3: 'euc-kr', 4: 'euc-kr', 5: 'gbk' }[n] || CP[cpg] || 'euc-kr';
    try { const v = parseInt(h, 16); return new TextDecoder(enc).decode(new Uint8Array([v >> 8, v & 255])); } catch (e) { return m; }
  });
  return s;
}

// ================================================================== 태그 읽기
function tags(text) {
  const L = text.split(/\r?\n/); const out = [];
  for (let i = 0; i + 1 < L.length; i += 2) {
    const c = parseInt(L[i], 10); if (isNaN(c)) { i--; continue; }
    out.push([c, L[i + 1]]);
  }
  return out;
}
const num = v => { const x = parseFloat(v); return isFinite(x) ? x : 0; };
const int = v => parseInt(v, 10) || 0;

// ================================================================== 읽기
function parse(input, name) {
  const dec = typeof input === 'string' ? { text: input, ver: (/\$ACADVER\s*\r?\n\s*1\s*\r?\n\s*(AC\d+)/.exec(input) || [])[1] || 'AC1032', cpg: '' } : decodeBytes(input);
  const T = tags(dec.text), cpg = dec.cpg;
  const doc = new HJ.Doc(name || '도면');
  doc.layers.clear(); doc.addLayer('0', { color: 7, lt: 'Continuous', lw: -3 });
  doc.srcVer = dec.ver;
  const fix = s => unicodeEsc(s, cpg);
  let i = 0;
  const brOwner = new Map();   // 블록 레코드 핸들 → 이름
  let paperBR = null;
  const nextSection = () => { while (i < T.length && !(T[i][0] === 0 && T[i][1].trim() === 'SECTION')) i++; i++; return i < T.length ? T[i][1].trim() : null; };
  while (i < T.length) {
    const sec = nextSection(); if (!sec) break; i++;
    if (sec === 'HEADER') {
      let v = null;
      while (i < T.length && !(T[i][0] === 0 && T[i][1].trim() === 'ENDSEC')) {
        const [c, val] = T[i];
        if (c === 9) v = val.trim();
        else if (v === '$LTSCALE' && c === 40) doc.header.ltscale = num(val) || 1;
        else if (v === '$CELTSCALE' && c === 40) doc.header.celtscale = num(val) || 1;
        else if (v === '$DIMSCALE' && c === 40) doc.header.dimscale = num(val) || 1;
        else if (v === '$INSUNITS' && c === 70) doc.header.insunits = int(val);
        else if (v === '$PDMODE' && c === 70) doc.header.pdmode = int(val);   // Ver 3.00
        else if (v === '$PDSIZE' && c === 40) doc.header.pdsize = num(val);
        else if (v === '$CLAYER' && c === 8) doc.clayer = fix(val.trim());
        else if (v === '$MIRRTEXT' && c === 70) doc.header.mirrtext = int(val);
        else if (v === '$DIMSTYLE' && c === 2) doc.header.dimstyle = val.trim();
        else if (v === '$TEXTSTYLE' && c === 7) doc.header.textstyle = val.trim();
        i++;
      }
    } else if (sec === 'TABLES') {
      while (i < T.length && !(T[i][0] === 0 && T[i][1].trim() === 'ENDSEC')) {
        if (T[i][0] === 0 && ['LAYER', 'LTYPE', 'STYLE', 'DIMSTYLE', 'BLOCK_RECORD'].includes(T[i][1].trim()) && !(T[i + 1] && T[i + 1][0] === 2 && T[i - 1] && T[i - 1][1].trim() === 'TABLE')) {
          const kind = T[i][1].trim(); const g = []; i++;
          while (i < T.length && T[i][0] !== 0) { g.push(T[i]); i++; }
          readTable(doc, kind, g, fix, brOwner);
          continue;
        }
        i++;
      }
      for (const [h, n] of brOwner) if (n.toUpperCase() === '*PAPER_SPACE') paperBR = h;
    } else if (sec === 'BLOCKS') {
      while (i < T.length && !(T[i][0] === 0 && T[i][1].trim() === 'ENDSEC')) {
        if (T[i][0] === 0 && T[i][1].trim() === 'BLOCK') {
          const g = []; i++;
          while (i < T.length && T[i][0] !== 0) { g.push(T[i]); i++; }
          const b = { name: '', base: P(0, 0), flags: 0, ents: [] };
          for (const [c, v] of g) { if (c === 2) b.name = fix(v.trim()); else if (c === 70) b.flags = int(v); else if (c === 10) b.base.x = num(v); else if (c === 20) b.base.y = num(v); else if (c === 4) b.desc = fix(v); }
          const r = readEntities(T, i, doc, fix, 'ENDBLK');
          i = r.i; b.ents = r.ents;
          const up = b.name.toUpperCase();
          if (up !== '*MODEL_SPACE' && up !== '*PAPER_SPACE' && !up.startsWith('*PAPER_SPACE')) doc.blocks.set(b.name, b);
          continue;
        }
        i++;
      }
    } else if (sec === 'ENTITIES') {
      const r = readEntities(T, i, doc, fix, 'ENDSEC', paperBR);
      i = r.i - 1; doc.ents = r.ents;   // Ver 2.00: ENDSEC 바로 뒤에서 멈춤 → 다음 구역(OBJECTS)도 읽음
    } else if (sec === 'OBJECTS') {   // Ver 2.00: 파라메트릭 구속 (데스크톱판과 같은 HJCAD_PARAM 사전 XRECORD - 코드 1 조각을 이어 붙인 JSON)
      const st = i; while (i < T.length && !(T[i][0] === 0 && T[i][1].trim() === 'ENDSEC')) i++;
      try {
        let ph = null;
        for (let k = st; k < i - 1; k++) if (T[k][0] === 3 && T[k][1].trim() === 'HJCAD_PARAM' && T[k + 1][0] === 350) { ph = T[k + 1][1].trim(); break; }
        if (ph) for (let k = st; k < i - 1; k++) if (T[k][0] === 0 && T[k][1].trim() === 'XRECORD' && T[k + 1][0] === 5 && T[k + 1][1].trim() === ph) {
          let js = ''; for (let q = k + 2; q < i && T[q][0] !== 0; q++) if (T[q][0] === 1) js += T[q][1];
          doc._pconsRaw = JSON.parse(js || '{}'); break;
        }
      } catch (er) { console.warn('구속 읽기', er); }
    } else {
      while (i < T.length && !(T[i][0] === 0 && T[i][1].trim() === 'ENDSEC')) i++;
    }
    i++;
  }
  for (const e of doc.ents) { if (!e.id) e.id = doc.newId(); doc.ensureLayer(e.layer); }
  if (doc._pconsRaw) {   // 핸들 → 객체 번호
    const hm = new Map(); for (const e of doc.ents) if (e._hd) hm.set(String(e._hd).toUpperCase(), e.id);
    const raw = doc._pconsRaw; delete doc._pconsRaw;
    const cons = (raw.cons || []).map(c => Object.assign({}, c, { refs: (c.refs || []).map(r => Object.assign({}, r, { h: hm.get(String(r.h).toUpperCase()) })) })).filter(c => c.refs.every(r => r.h != null));
    doc.pcons = { cons, params: raw.params || {}, seq: raw.seq || cons.length + 1, bar: true };
  }
  for (const b of doc.blocks.values()) for (const e of b.ents) { if (!e.id) e.id = doc.newId(); }
  if (!doc.layers.has((doc.clayer || '0').toUpperCase())) doc.clayer = '0';
  doc.dirty = false;
  return doc;
}

function readTable(doc, kind, g, fix, brOwner) {
  const get = c => { const t = g.find(x => x[0] === c); return t ? t[1] : undefined; };
  if (kind === 'LAYER') {
    const name = fix((get(2) || '').trim()); if (!name) return;
    const col = int(get(62) ?? 7), fl = int(get(70) ?? 0), pl = get(290);
    doc.layers.set(name.toUpperCase(), { name, color: Math.abs(col) || 7, tc: get(420) != null ? int(get(420)) : null, lt: (get(6) || 'Continuous').trim(), lw: get(370) != null ? int(get(370)) : -3, on: col >= 0, frozen: !!(fl & 1), locked: !!(fl & 4), plot: pl == null ? true : int(pl) !== 0, desc: '' });
    const std = HJ.STD_LAYERS.find(s => s[0] === name); if (std) doc.layer(name).desc = std[4];
  } else if (kind === 'LTYPE') {
    const name = (get(2) || '').trim(); if (!name || ['BYBLOCK', 'BYLAYER', 'CONTINUOUS'].includes(name.toUpperCase())) return;
    const pat = g.filter(x => x[0] === 49).map(x => num(x[1]));
    doc.ltypes.set(name.toUpperCase(), { name, desc: fix(get(3) || ''), pat });
  } else if (kind === 'STYLE') {
    const name = (get(2) || '').trim(); if (!name) return;
    doc.styles.set(name.toUpperCase(), { name, font: get(3) || '', big: get(4) || '', wf: num(get(41) ?? 1) || 1, h: num(get(40) ?? 0), flags: int(get(70) ?? 0) });
  } else if (kind === 'DIMSTYLE') {
    const name = (get(2) || '').trim(); if (!name) return;
    const ds = { name };
    for (const [c, v] of g) if (DIMVAR[c]) ds[DIMVAR[c]] = c === 3 || c === 4 || c === 5 || c === 6 || c === 7 || c === 340 ? v : num(v);
    doc.dimstyles.set(name.toUpperCase(), ds);
  } else if (kind === 'BLOCK_RECORD') {
    const h = (get(5) || '').trim(), n = fix((get(2) || '').trim()); if (h) brOwner.set(h, n);
  }
}
const DIMVAR = { 40: 'dimscale', 41: 'dimasz', 42: 'dimexo', 43: 'dimdli', 44: 'dimexe', 47: 'dimtp', 48: 'dimtm', 140: 'dimtxt', 141: 'dimcen', 144: 'dimlfac', 146: 'dimtfac', 147: 'dimgap', 71: 'dimtol', 72: 'dimlim', 73: 'dimtih', 74: 'dimtoh', 77: 'dimtad', 78: 'dimzin', 271: 'dimdec', 272: 'dimtdec', 275: 'dimaunit', 179: 'dimadec', 176: 'dimclrd', 177: 'dimclre', 178: 'dimclrt', 3: 'dimpost', 280: 'dimjust', 283: 'dimtolj', 284: 'dimtzin', 340: 'dimtxsty', 5: 'dimblk', 6: 'dimblk1', 7: 'dimblk2', 173: 'dimsah' };

// 객체 묶음 읽기 (끝 표시까지)
function readEntities(T, i, doc, fix, endTag, paperBR) {
  const ents = [];
  let pendingPoly = null, pendingIns = null;
  while (i < T.length) {
    if (T[i][0] !== 0) { i++; continue; }
    const type = T[i][1].trim();
    if (type === endTag) {
      i++;
      if (endTag === 'ENDBLK') while (i < T.length && T[i][0] !== 0) i++;   // ENDBLK 의 태그 건너뜀
      break;
    }
    if (type === 'ENDSEC') break;
    const g = []; i++;
    while (i < T.length && T[i][0] !== 0) { g.push(T[i]); i++; }
    if (type === 'VERTEX' && pendingPoly) { pendingPoly.verts.push(g); continue; }
    if (type === 'ATTRIB' && pendingIns) { const a = makeEnt('ATTRIB', g, fix); if (a) pendingIns.att.push(a); continue; }
    if (type === 'SEQEND') {
      if (pendingPoly) { const e = polyFromVerts(pendingPoly); if (e) ents.push(e); pendingPoly = null; }
      pendingIns = null; continue;
    }
    if (pendingPoly) { const e = polyFromVerts(pendingPoly); if (e) ents.push(e); pendingPoly = null; }
    if (paperBR) { const o = g.find(t => t[0] === 330); const ps = g.find(t => t[0] === 67); if ((ps && int(ps[1]) === 1) || (o && o[1].trim() === paperBR)) { doc.skipped['배치(종이) 공간'] = (doc.skipped['배치(종이) 공간'] || 0) + 1; continue; } }
    if (type === 'POLYLINE') { pendingPoly = { head: makeCommon(g, fix), g, verts: [] }; continue; }
    const e = makeEnt(type, g, fix, doc);
    if (!e) { doc.skipped[type] = (doc.skipped[type] || 0) + 1; continue; }
    if (e.t === '_MULTI') { ents.push(...e.list); continue; }
    if (e.t === 'INSERT' && e._att) { pendingIns = e; delete e._att; }
    ents.push(e);
  }
  if (pendingPoly) { const e = polyFromVerts(pendingPoly); if (e) ents.push(e); }
  return { i, ents };
}

function makeCommon(g, fix) {
  const e = { layer: '0', color: 256, lt: 'BYLAYER', lw: -1, lts: 1 };
  let xd = null, app = null;
  for (const [c, v] of g) {
    if (c >= 1000) {
      if (c === 1001) { app = v.trim(); xd = xd || {}; xd[app] = []; }
      else if (app) xd[app].push([c, c === 1000 || c === 1002 || c === 1003 || c === 1004 || c === 1005 ? fix(v) : (c >= 1010 && c <= 1059 ? num(v) : int(v))]);
      continue;
    }
    switch (c) {
      case 5: e.h = e._hd = v.trim(); break;
      case 8: e.layer = fix(v.trim()) || '0'; break;
      case 6: e.lt = v.trim(); break;
      case 62: e.color = int(v); break;
      case 420: e.tc = int(v); break;
      case 370: e.lw = int(v); break;
      case 48: e.lts = num(v) || 1; break;
      case 60: e.inv = int(v) === 1; break;
    }
  }
  if (e.color < 0) { e.color = Math.abs(e.color); }
  if (xd) e.xd = xd;
  return e;
}
const getP = (g, cx, cy) => { let x = null, y = 0; for (const [c, v] of g) { if (c === cx && x === null) x = num(v); else if (c === cy) { y = num(v); if (x !== null) break; } } return x === null ? null : P(x, y); };
const getV = (g, c, d) => { const t = g.find(x => x[0] === c); return t ? t[1] : d; };
const ocsNeg = g => { const z = g.find(t => t[0] === 230); return z && num(z[1]) < -0.5; };

function polyFromVerts(pp) {
  const g = pp.g, fl = int(getV(g, 70, 0));
  if (fl & (16 | 64)) return null;   // 메시 · 다면 메시
  const e = Object.assign(pp.head, { t: 'LWPOLYLINE', closed: !!(fl & 1), v: [] });
  const neg = ocsNeg(g) && !(fl & 8);
  for (const vg of pp.verts) {
    const vf = int(getV(vg, 70, 0)); if (vf & 16) continue;   // 스플라인 틀 점
    const p = getP(vg, 10, 20) || P(0, 0);
    e.v.push({ x: neg ? -p.x : p.x, y: p.y, b: (neg ? -1 : 1) * num(getV(vg, 42, 0)) });
  }
  return e.v.length >= 2 ? e : null;
}

function makeEnt(type, g, fix, doc) {
  const e = makeCommon(g, fix), neg = ocsNeg(g);
  const fx = p => p && neg ? P(-p.x, p.y) : p;
  switch (type) {
    case 'LINE': e.t = 'LINE'; e.a = getP(g, 10, 20) || P(0, 0); e.b = getP(g, 11, 21) || P(0, 0); return e;
    case 'POINT': e.t = 'POINT'; e.p = getP(g, 10, 20) || P(0, 0); return e;
    case 'XLINE': case 'RAY': e.t = type; e.p = getP(g, 10, 20); e.d = getP(g, 11, 21) || P(1, 0); return e;
    case 'CIRCLE': e.t = 'CIRCLE'; e.c = fx(getP(g, 10, 20)); e.r = num(getV(g, 40, 1)); return e.c ? e : null;
    case 'ARC': {
      e.t = 'ARC'; e.c = fx(getP(g, 10, 20)); e.r = num(getV(g, 40, 1));
      let a1 = num(getV(g, 50, 0)), a2 = num(getV(g, 51, 360));
      if (neg) { const t = a1; a1 = 180 - a2; a2 = 180 - t; }
      e.a1 = HJ.V.normD(a1); e.a2 = HJ.V.normD(a2); return e.c ? e : null;
    }
    case 'ELLIPSE': {
      e.t = 'ELLIPSE'; e.c = getP(g, 10, 20); e.mj = getP(g, 11, 21) || P(1, 0); e.ratio = num(getV(g, 40, 1)) || 1;
      e.t1 = num(getV(g, 41, 0)); e.t2 = num(getV(g, 42, Math.PI * 2));
      if (neg) { const a = e.t1; e.t1 = -e.t2; e.t2 = -a; }
      return e.c ? e : null;
    }
    case 'LWPOLYLINE': {
      e.t = 'LWPOLYLINE'; e.closed = !!(int(getV(g, 70, 0)) & 1); e.v = []; const cw = getV(g, 43); if (cw != null && num(cw)) e.cw = num(cw);
      let cur = null;
      for (const [c, v] of g) {
        if (c === 10) { cur = { x: num(v), y: 0, b: 0 }; e.v.push(cur); }
        else if (c === 20 && cur) cur.y = num(v);
        else if (c === 42 && cur) cur.b = num(v);
      }
      if (neg) e.v.forEach(q => { q.x = -q.x; q.b = -q.b; });
      return e.v.length >= 2 ? e : null;
    }
    case 'SPLINE': {
      e.t = 'SPLINE'; const fl = int(getV(g, 70, 0)); e.closed = !!(fl & 1); e.deg = int(getV(g, 71, 3)) || 3;
      e.kn = g.filter(t => t[0] === 40).map(t => num(t[1])); e.w = g.filter(t => t[0] === 41).map(t => num(t[1]));
      e.cp = []; e.fp = []; let cur = null, curF = null;
      for (const [c, v] of g) {
        if (c === 10) { cur = P(num(v), 0); e.cp.push(cur); } else if (c === 20 && cur) cur.y = num(v);
        else if (c === 11) { curF = P(num(v), 0); e.fp.push(curF); } else if (c === 21 && curF) curF.y = num(v);
      }
      return (e.cp.length >= 2 || e.fp.length >= 2) ? e : null;
    }
    case 'TEXT': case 'ATTRIB': case 'ATTDEF': {
      e.t = type; e.p = fx(getP(g, 10, 20)) || P(0, 0); e.p2 = fx(getP(g, 11, 21)); e.h = num(getV(g, 40, 2.5)) || 2.5;
      e.s = fix(getV(g, 1, '')); e.rot = num(getV(g, 50, 0)); if (neg) e.rot = 180 - e.rot;
      e.wf = num(getV(g, 41, 1)) || 1; e.ob = num(getV(g, 51, 0)); e.style = (getV(g, 7, '') || '').trim();
      e.ha = int(getV(g, 72, 0));
      e.va = type === 'TEXT' ? int(getV(g, 73, 0)) : int(getV(g, 74, 0));
      e.mir = int(getV(g, 71, 0));
      if (type !== 'TEXT') { e.tag = fix((getV(g, 2, '') || '').trim()); e.aflags = int(getV(g, 70, 0)); if (type === 'ATTDEF') e.prompt = fix(getV(g, 3, '')); }
      if ((e.ha === 0 && e.va === 0) || !e.p2) e.p2 = (e.ha === 0 && e.va === 0) ? null : e.p2 || e.p;
      // 여러 줄 속성(MTEXT 속성)은 내용만
      return e;
    }
    case 'MTEXT': {
      e.t = 'MTEXT'; e.p = getP(g, 10, 20) || P(0, 0); e.h = num(getV(g, 40, 2.5)) || 2.5; e.w = num(getV(g, 41, 0));
      e.attach = int(getV(g, 71, 1)) || 1; e.style = (getV(g, 7, '') || '').trim(); e.ls = num(getV(g, 44, 1)) || 1;
      let s = ''; for (const [c, v] of g) if (c === 3) s += v; s += getV(g, 1, ''); e.s = fix(s);
      const d = getP(g, 11, 21); e.rot = d && (Math.abs(d.x) + Math.abs(d.y) > 1e-12) ? Math.atan2(d.y, d.x) * R2D : num(getV(g, 50, 0));
      return e;
    }
    case 'SOLID': case 'TRACE': case '3DFACE': {
      e.t = type === '3DFACE' ? '3DFACE' : 'SOLID';
      const p1 = getP(g, 10, 20) || P(0, 0), p2 = getP(g, 11, 21) || p1, p3 = getP(g, 12, 22) || p2, p4 = getP(g, 13, 23) || p3;
      e.q = (type === '3DFACE' ? [p1, p2, p3, p4] : [p1, p2, p3, p4].map(fx)); return e;
    }
    case 'INSERT': case 'ACAD_TABLE': {
      e.t = 'INSERT'; e.name = fix((getV(g, 2, '') || '').trim()); e.p = fx(getP(g, 10, 20)) || P(0, 0);
      e.sx = num(getV(g, 41, 1)) || 1; e.sy = num(getV(g, 42, 1)) || 1; e.rot = num(getV(g, 50, 0));
      if (neg) { e.rot = -e.rot; e.sx = -e.sx; }
      if (type === 'ACAD_TABLE') { const d = getP(g, 11, 21); if (d) e.rot = Math.atan2(d.y, d.x) * R2D; e.table = true; e.explodeOnSave = true; }
      const nc = int(getV(g, 70, 1)), nr = int(getV(g, 71, 1)); if (nc > 1 || nr > 1) { e.cols = nc; e.rows = nr; e.cs = num(getV(g, 44, 0)); e.rs = num(getV(g, 45, 0)); }
      e.att = []; if (int(getV(g, 66, 0)) === 1) e._att = true;
      return e;
    }
    case 'DIMENSION': {
      e.t = 'DIMENSION'; e.blk = fix((getV(g, 2, '') || '').trim()); e.ds = (getV(g, 3, '') || '').trim();
      const raw70 = int(getV(g, 70, 0)); e.dt = raw70 & 7; e.f70 = raw70;
      for (const k of [10, 11, 12, 13, 14, 15, 16]) { const p = getP(g, k, k + 10); if (p) e['p' + k] = p; }
      e.txt = fix(getV(g, 1, '')); e.meas = getV(g, 42) != null ? num(getV(g, 42)) : null; e.ang = num(getV(g, 50, 0)); e.trot = getV(g, 53) != null ? num(getV(g, 53)) : null;
      e.att71 = int(getV(g, 71, 5));
      e.ovr = dstyleOverrides(e.xd);
      try { if (e.xd && e.xd.HJCAD) { const t = e.xd.HJCAD.filter(x => x[0] === 1000).map(x => x[1]); if (t[0] === 'HJDIM') { e.info = JSON.parse(t.slice(1).join('')); if (e.info && e.info.arcLen) e.arcLen = true; } } } catch (er) { /* 무시 */ }
      try { if (e.xd && e.xd.HJDECO) { const t = e.xd.HJDECO.filter(x => x[0] === 1000).map(x => x[1]); if (t[0] === 'HJDECO') e.deco = JSON.parse(t.slice(1).join('')); } } catch (er) { /* 무시 */ }   // Ver 3.00: 치수 꾸밈
      return e;
    }
    case 'LEADER': {
      e.t = 'LEADER'; e.pts = []; let cur = null;
      for (const [c, v] of g) { if (c === 10) { cur = P(num(v), 0); e.pts.push(cur); } else if (c === 20 && cur) cur.y = num(v); }
      e.arrow = int(getV(g, 71, 1)) === 1; e.ds = (getV(g, 3, '') || '').trim();
      return e.pts.length >= 2 ? e : null;
    }
    case 'HATCH': return readHatch(e, g, neg);
    case 'ARC_DIMENSION': {   // 호 길이 치수: 치수 블록을 그대로 보여 줌 (저장할 때는 선 · 글자로 풀어서)
      const blk = fix((getV(g, 2, '') || '').trim()); if (!blk) return null;
      return Object.assign(e, { t: 'INSERT', name: blk, p: P(0, 0), sx: 1, sy: 1, rot: 0, att: [], explodeOnSave: true, arcDim: true });
    }
    case 'TOLERANCE': {   // 기하 공차 틀
      e.t = 'TOLERANCE'; e.p = getP(g, 10, 20) || P(0, 0); const d = getP(g, 11, 21) || P(1, 0); e.rot = Math.atan2(d.y, d.x) * R2D;
      e.s = fix(getV(g, 1, '')); e.ds = (getV(g, 3, '') || '').trim();
      const ds = doc && doc.dimstyles.get(e.ds.toUpperCase()); e.h = ((ds && ds.dimtxt) || 2.5) * ((ds && ds.dimscale) || doc.header.dimscale || 1);
      return e;
    }
    case 'MULTILEADER': case 'MLEADER': return readMLeader(e, g, fix, doc);
    default: return null;
  }
}

// 다중 지시선 → 지시선(LEADER) + 여러 줄 문자 (간단히 읽음)
function readMLeader(e, g, fix, doc) {
  let txt = '', tloc = null, th = 0, sec = 'ctx', cur = null, last = null;
  const leaders = [], lines = [];
  for (let k = 0; k < g.length; k++) {
    const [c, v] = g[k], vv = String(v).trim();
    if (c === 302 && vv === 'LEADER{') { sec = 'leader'; last = { pts: [], land: null, dog: null, dl: 0 }; leaders.push(last); continue; }
    if (c === 304 && vv === 'LEADER_LINE{') { sec = 'line'; cur = []; lines.push({ L: last, pts: cur }); continue; }
    if (c === 305 || (c === 303 && vv === '}')) { sec = sec === 'line' ? 'leader' : 'ctx'; continue; }
    if (sec === 'ctx') {
      if (c === 304 && vv !== 'LEADER_LINE{') txt = fix(v);
      else if (c === 12) tloc = P(num(v), 0); else if (c === 22 && tloc) tloc.y = num(v);
      else if (c === 41 && !th) th = num(v);
    } else if (sec === 'leader') {
      if (c === 10) last.land = P(num(v), 0); else if (c === 20 && last.land) last.land.y = num(v);
      else if (c === 11) last.dog = P(num(v), 0); else if (c === 21 && last.dog) last.dog.y = num(v);
      else if (c === 40) last.dl = num(v);
    } else if (sec === 'line') {
      if (c === 10) cur.push(P(num(v), 0)); else if (c === 20 && cur.length) cur[cur.length - 1].y = num(v);
    }
  }
  const out = [];
  for (const ln of lines) {
    const pts = ln.pts.slice(); const L = ln.L;
    if (L && L.land) { pts.push(L.land); if (L.dog && L.dl) pts.push(P(L.land.x + L.dog.x * L.dl, L.land.y + L.dog.y * L.dl)); }
    if (pts.length >= 2) out.push(Object.assign({}, e, { t: 'LEADER', pts, arrow: true, xd: null }));
  }
  if (txt && tloc) out.push(Object.assign({}, e, { t: 'MTEXT', p: tloc, h: th || 2.5, w: 0, attach: 1, rot: 0, s: txt, style: 'HJ_KOR', xd: null }));
  if (!out.length) return null;
  if (doc) doc.skipped['다중 지시선 → 지시선 · 문자로 바꿈'] = (doc.skipped['다중 지시선 → 지시선 · 문자로 바꿈'] || 0) + 1;
  return out.length === 1 ? out[0] : { t: '_MULTI', list: out };
}

function dstyleOverrides(xd) {
  if (!xd || !xd.ACAD) return null;
  const t = xd.ACAD; const k = t.findIndex(x => x[0] === 1000 && String(x[1]).toUpperCase() === 'DSTYLE'); if (k < 0) return null;
  const o = {};
  for (let j = k + 1; j + 1 < t.length; j++) {
    if (t[j][0] === 1002 && t[j][1] === '}') break;
    if (t[j][0] === 1070) { const name = DIMVAR[t[j][1]]; const val = t[j + 1]; if (name && val) { o[name] = val[1]; j++; } }
  }
  return o;
}

// 해치 (순서대로 읽어야 함)
function readHatch(e, g, neg) {
  e.t = 'HATCH'; e.loops = []; e.plines = [];
  let k = 0; const N = g.length;
  const at = c => (k < N && g[k][0] === c);
  const take = () => g[k++][1];
  const sk = c => { while (k < N && g[k][0] !== c) k++; };
  sk(2); if (k < N) e.pat = take().trim().toUpperCase();
  sk(70); e.solid = k < N ? int(take()) === 1 : false;
  sk(91); const nLoops = k < N ? int(take()) : 0;
  for (let L = 0; L < nLoops && k < N; L++) {
    sk(92); if (k >= N) break; const typ = int(take());
    const loop = [];
    if (typ & 2) {
      let hasB = 0; if (at(72)) hasB = int(take()); if (at(73)) take(); let nv = 0; if (at(93)) nv = int(take());
      for (let v = 0; v < nv && k < N; v++) {
        const p = { x: 0, y: 0, b: 0 }; if (at(10)) p.x = num(take()); if (at(20)) p.y = num(take()); if (at(42)) p.b = num(take()); else if (hasB && at(42)) p.b = num(take());
        loop.push(p);
      }
    } else {
      let ne = 0; if (at(93)) ne = int(take());
      for (let q = 0; q < ne && k < N; q++) {
        sk(72); if (k >= N) break; const et = int(take());
        if (et === 1) { const a = P(0, 0), b = P(0, 0); if (at(10)) a.x = num(take()); if (at(20)) a.y = num(take()); if (at(11)) b.x = num(take()); if (at(21)) b.y = num(take()); pushPt(loop, a, 0); pushPt(loop, b, 0, true); }
        else if (et === 2) {
          const c = P(0, 0); if (at(10)) c.x = num(take()); if (at(20)) c.y = num(take()); const r = at(40) ? num(take()) : 1; let a1 = at(50) ? num(take()) : 0, a2 = at(51) ? num(take()) : 360; const ccw = at(73) ? int(take()) : 1;
          if (!ccw) { a1 = -a1; a2 = -a2; }
          const s = a1 * D2R; let sw = (a2 - a1) * D2R; if (ccw) { sw = HJ.V.normA(sw) || Math.PI * 2; } else { sw = -(HJ.V.normA(-sw) || Math.PI * 2); }
          const p1 = HJ.V.polar(c, r, s), p2 = HJ.V.polar(c, r, s + sw);
          if (Math.abs(Math.abs(sw) - Math.PI * 2) < 1e-6) { const pm = HJ.V.polar(c, r, s + sw / 2); pushPt(loop, p1, Math.tan(sw / 8)); pushPt(loop, pm, Math.tan(sw / 8)); pushPt(loop, p2, 0, true); }
          else { pushPt(loop, p1, Math.tan(sw / 4)); pushPt(loop, p2, 0, true); }
        } else if (et === 3) {
          const c = P(0, 0), mj = P(0, 0); if (at(10)) c.x = num(take()); if (at(20)) c.y = num(take()); if (at(11)) mj.x = num(take()); if (at(21)) mj.y = num(take());
          const ratio = at(40) ? num(take()) : 1; let a1 = at(50) ? num(take()) : 0, a2 = at(51) ? num(take()) : 360; const ccw = at(73) ? int(take()) : 1;
          const el = { c, mj, ratio, t1: a1 * D2R, t2: a2 * D2R };
          if (!ccw) { el.t1 = -a2 * D2R; el.t2 = -a1 * D2R; }
          let pts = HJ.ellipsePts(el, 24); if (!ccw) pts = pts.reverse();
          pts.forEach((p, ix) => pushPt(loop, p, 0, ix === pts.length - 1));
        } else if (et === 4) {
          const sp = { deg: 3, kn: [], cp: [], w: [], fp: [] };
          if (at(94)) sp.deg = int(take()); if (at(73)) take(); if (at(74)) take(); let nk = at(95) ? int(take()) : 0; let nc = at(96) ? int(take()) : 0;
          for (let z = 0; z < nk && at(40); z++) sp.kn.push(num(take()));
          for (let z = 0; z < nc; z++) { const p = P(0, 0); if (at(10)) p.x = num(take()); if (at(20)) p.y = num(take()); if (at(42)) sp.w.push(num(take())); sp.cp.push(p); }
          if (at(97)) { const nf = int(take()); for (let z = 0; z < nf; z++) { const p = P(0, 0); if (at(11)) p.x = num(take()); if (at(21)) p.y = num(take()); sp.fp.push(p); } }
          while (at(12) || at(22) || at(13) || at(23)) take();
          const pts = HJ.splinePts(sp); pts.forEach((p, ix) => pushPt(loop, p, 0, ix === pts.length - 1));
        }
      }
      // 끝점 중복 정리
      if (loop.length > 1 && HJ.V.dist(loop[0], loop[loop.length - 1]) < 1e-7) loop.pop();
    }
    if (at(97)) { const ns = int(take()); for (let z = 0; z < ns && at(330); z++) take(); }
    if (neg) loop.forEach(q => { q.x = -q.x; q.b = -q.b; });
    if (loop.length >= 2) e.loops.push(loop);
  }
  if (at(75)) e.hstyle = int(take()); if (at(76)) e.ptype = int(take());
  if (!e.solid) {
    if (at(52)) e.ang = num(take()); if (at(41)) e.sc = num(take()); if (at(73)) take(); if (at(77)) e.dbl = int(take());
    if (at(78)) {
      const nl = int(take());
      for (let z = 0; z < nl; z++) {
        const pl = { ang: 0, x: 0, y: 0, dx: 0, dy: 0, dash: [] };
        if (at(53)) pl.ang = num(take()); if (at(43)) pl.x = num(take()); if (at(44)) pl.y = num(take()); if (at(45)) pl.dx = num(take()); if (at(46)) pl.dy = num(take());
        const nd = at(79) ? int(take()) : 0; for (let w = 0; w < nd && at(49); w++) pl.dash.push(num(take()));
        e.plines.push(pl);
      }
    }
  }
  if (g.some(t => t[0] === 450 && int(t[1]) === 1)) e.solid = true;   // 그라데이션 = 칠
  e.ang = e.ang || 0; e.sc = e.sc || 1;
  return e.loops.length ? e : null;
}
function pushPt(loop, p, b, last) {
  const L = loop[loop.length - 1];
  if (L && HJ.V.dist(L, p) < 1e-9) { if (!last) L.b = b; return; }
  loop.push({ x: p.x, y: p.y, b: last ? 0 : b });
}

// ================================================================== 쓰기
function fnum(v) {
  if (!isFinite(v)) return '0.0';
  if (Math.abs(v) < 1e-12) return '0.0';
  let s = (+v).toPrecision(15); if (s.includes('e')) s = (+s).toString();
  if (s.includes('.') && !s.includes('e')) s = s.replace(/0+$/, '').replace(/\.$/, '.0');
  else if (!s.includes('.') && !s.includes('e')) s += '.0';
  return s;
}
const clean = s => String(s ?? '').replace(/\r?\n/g, '\\P');

class W {
  constructor(seed) { this.out = []; this.h = parseInt(seed, 16); }
  handle() { return (this.h++).toString(16).toUpperCase(); }
  t(c, v) { this.out.push(String(c).padStart(3, ' '), typeof v === 'number' ? (Number.isInteger(v) && [5, 70, 71, 72, 73, 74, 75, 76, 77, 78, 79, 90, 91, 92, 93, 94, 95, 96, 97, 98, 280, 281, 290, 370, 62, 420, 66, 1070, 1071].includes(c) ? String(v) : fnum(v)) : String(v)); }
  i(c, v) { this.out.push(String(c).padStart(3, ' '), String(Math.round(v))); }
  pt(c, p) { this.t(c, fnum(p.x)); this.t(c + 10, fnum(p.y)); this.t(c + 20, '0.0'); }
  p2(c, p) { this.t(c, fnum(p.x)); this.t(c + 10, fnum(p.y)); }
  text() { return this.out.join('\n') + '\n'; }
}

function write(doc) {
  const S = HJ.SKEL_INFO, skel = HJ.SKELETON;
  const w = new W('A00');   // 골격의 핸들(90 근처)보다 큰 값에서 시작
  const MS = S.MS;
  const has = (list, n) => list.some(x => x.toUpperCase() === String(n).toUpperCase());

  // ---- 쓰기 전 정리: 치수 블록이 없으면 만듦
  for (const e of doc.ents) if (e.t === 'DIMENSION' && (!e.blk || !doc.blocks.has(e.blk)) && HJ.Dim) HJ.Dim.regen(doc, e, true);

  // ---- 쓰는 데 필요한 이름 모으기
  const usedLt = new Set(), usedStyle = new Set(), usedApp = new Set(['ACAD', 'HJCAD', 'HJDECO']);
  const scan = e => {
    if (e.lt && !['BYLAYER', 'BYBLOCK', 'CONTINUOUS'].includes(e.lt.toUpperCase())) usedLt.add(e.lt.toUpperCase());
    if (typeof e.style === 'string' && e.style) usedStyle.add(e.style.toUpperCase());
    if (e.xd) for (const a in e.xd) usedApp.add(a);
    if (e.att) e.att.forEach(scan);
  };
  doc.ents.forEach(scan); for (const b of doc.blocks.values()) b.ents.forEach(scan);
  for (const L of doc.layers.values()) if (L.lt && !['CONTINUOUS'].includes(L.lt.toUpperCase())) usedLt.add(L.lt.toUpperCase());

  // ---- LTYPE
  let nLt = S.NAMES.LTYPE.length;
  const ltOut = [];
  for (const k of usedLt) {
    if (has(S.NAMES.LTYPE, k)) continue;
    const lt = doc.ltypes.get(k) || HJ.STD_LTYPES[k]; if (!lt) continue;
    const x = new W('0'); x.out = ltOut;
    x.t(0, 'LTYPE'); x.t(5, w.handle()); x.t(330, S.LTYPE_TABLE); x.t(100, 'AcDbSymbolTableRecord'); x.t(100, 'AcDbLinetypeTableRecord');
    x.t(2, lt.name || k); x.t(70, 0); x.t(3, clean(lt.desc || '')); x.t(72, 65); x.t(73, lt.pat.length); x.t(40, fnum(lt.pat.reduce((s, v) => s + Math.abs(v), 0)));
    for (const d of lt.pat) { x.t(49, fnum(d)); x.t(74, 0); }
    nLt++;
  }
  const ltNames = S.NAMES.LTYPE.concat([...usedLt]);
  const ltOk = n => !n || has(ltNames, n) || ['BYLAYER', 'BYBLOCK', 'CONTINUOUS'].includes(String(n).toUpperCase());

  // ---- LAYER
  const layOut = []; let nLay = 0;
  const lw = new W('0'); lw.out = layOut;
  for (const L of doc.layers.values()) {
    lw.t(0, 'LAYER'); lw.t(5, w.handle()); lw.t(330, S.LAYER_TABLE); lw.t(100, 'AcDbSymbolTableRecord'); lw.t(100, 'AcDbLayerTableRecord');
    lw.t(2, clean(L.name)); lw.t(70, (L.frozen ? 1 : 0) | (L.locked ? 4 : 0)); lw.t(62, (L.on ? 1 : -1) * (L.color || 7));
    if (L.tc != null) lw.t(420, L.tc);
    lw.t(6, ltOk(L.lt) ? (L.lt.toUpperCase() === 'CONTINUOUS' ? 'Continuous' : L.lt) : 'Continuous');
    if (!L.plot || L.name.toUpperCase() === 'DEFPOINTS') lw.t(290, 0);
    lw.t(370, L.lw ?? -3); lw.t(390, S.PLOTSTYLE); lw.t(347, S.MATERIAL);
    nLay++;
  }

  // ---- STYLE
  const stOut = [], sw_ = new W('0'); sw_.out = stOut; let nSt = S.NAMES.STYLE.length;
  for (const k of usedStyle) {
    if (has(S.NAMES.STYLE, k)) continue;
    const st = doc.styles.get(k) || { name: k, font: 'malgun.ttf', wf: 1, h: 0 };
    sw_.t(0, 'STYLE'); sw_.t(5, w.handle()); sw_.t(330, S.STYLE_TABLE); sw_.t(100, 'AcDbSymbolTableRecord'); sw_.t(100, 'AcDbTextStyleTableRecord');
    sw_.t(2, clean(st.name)); sw_.t(70, 0); sw_.t(40, fnum(st.h || 0)); sw_.t(41, fnum(st.wf || 1)); sw_.t(50, '0.0'); sw_.t(71, 0); sw_.t(42, '2.5');
    sw_.t(3, clean(st.font || 'malgun.ttf')); sw_.t(4, clean(st.big || ''));
    nSt++;
  }
  const styleName = n => n || 'HJ_KOR';

  // ---- APPID
  const apOut = [], aw = new W('0'); aw.out = apOut; let nAp = S.NAMES.APPID.length;
  for (const a of usedApp) {
    if (has(S.NAMES.APPID, a)) continue;
    aw.t(0, 'APPID'); aw.t(5, w.handle()); aw.t(330, S.APPID_TABLE); aw.t(100, 'AcDbSymbolTableRecord'); aw.t(100, 'AcDbRegAppTableRecord'); aw.t(2, clean(a)); aw.t(70, 0);
    nAp++;
  }

  // ---- 블록 (골격에 있는 이름은 골격 것을 씀)
  const brOut = [], bw = new W('0'); bw.out = brOut; let nBr = S.NAMES.BLOCK_RECORD.length;
  const blkOut = [], kw = new W('0'); kw.out = blkOut;
  const dimStyleOk = n => n && has(S.NAMES.DIMSTYLE, n);
  const ctx = { w, MS, styleName, ltOk, dimStyleOk, doc };
  for (const b of doc.blocks.values()) {
    if (has(S.NAMES.BLOCK_RECORD, b.name)) continue;
    const brh = w.handle();
    bw.t(0, 'BLOCK_RECORD'); bw.t(5, brh); bw.t(330, S.BLOCK_RECORD_TABLE); bw.t(100, 'AcDbSymbolTableRecord'); bw.t(100, 'AcDbBlockTableRecord');
    bw.t(2, clean(b.name)); bw.t(340, '0'); bw.t(70, 0); bw.t(280, 1); bw.t(281, 0);
    nBr++;
    const hasAtt = b.ents.some(x => x.t === 'ATTDEF');
    kw.t(0, 'BLOCK'); kw.t(5, w.handle()); kw.t(330, brh); kw.t(100, 'AcDbEntity'); kw.t(8, '0'); kw.t(100, 'AcDbBlockBegin');
    kw.t(2, clean(b.name)); kw.t(70, (b.name.startsWith('*') ? 1 : 0) | (hasAtt ? 2 : 0)); kw.pt(10, b.base || P(0, 0)); kw.t(3, clean(b.name)); kw.t(1, '');
    for (const e of b.ents) writeEnt(kw, e, brh, ctx);
    kw.t(0, 'ENDBLK'); kw.t(5, w.handle()); kw.t(330, brh); kw.t(100, 'AcDbEntity'); kw.t(8, '0'); kw.t(100, 'AcDbBlockEnd');
  }

  // ---- 객체
  const entOut = [], ew = new W('0'); ew.out = entOut;
  ctx.hmap = new Map();
  for (const e of doc.ents) { ctx.cur = e; writeEnt(ew, e, MS, ctx); }
  ctx.cur = null;

  // ---- 범위
  let bb = [Infinity, Infinity, -Infinity, -Infinity];
  for (const e of doc.ents) { const b = HJ.entBBox ? HJ.entBBox(doc, e) : null; if (b && HJ.bboxValid(b)) bb = HJ.bboxUnion(bb, b); }
  if (!HJ.bboxValid(bb)) bb = [0, 0, 420, 297];

  // Ver 2.00: 파라메트릭 구속 → 루트 사전의 HJCAD_PARAM XRECORD (코드 1, 240 글자씩 - 데스크톱판 Store.save 와 같음)
  let pcObj = null;
  if (doc.pcons && doc.pcons.cons && (doc.pcons.cons.length || Object.keys(doc.pcons.params || {}).length)) {
    const cons = doc.pcons.cons.filter(c => c.refs.every(r => ctx.hmap.has(r.h))).map(c => Object.assign({}, c, { refs: c.refs.map(r => Object.assign({}, r, { h: ctx.hmap.get(r.h) })) }));
    const js = JSON.stringify({ cons, params: doc.pcons.params || {}, seq: doc.pcons.seq || cons.length + 1 });
    const xh = w.handle(), xw = new W('0'), xo = []; xw.out = xo;
    xw.t(0, 'XRECORD'); xw.t(5, xh); xw.t(330, 'A'); xw.t(100, 'AcDbXrecord'); xw.t(280, 1);
    for (let k = 0; k < Math.max(1, js.length); k += 240) xw.t(1, js.slice(k, k + 240));
    pcObj = { h: xh, text: xo.join('\n') };
  }
  const lay = doc.layer(doc.clayer) ? doc.clayer : '0';
  const rep = {
    '@@HANDSEED@@': w.h.toString(16).toUpperCase(), '@@CLAYER@@': clean(lay), '@@LTSCALE@@': fnum(doc.header.ltscale || 1), '@@CELTSCALE@@': fnum(doc.header.celtscale || 1),
    '@@DIMSCALE@@': fnum(doc.header.dimscale || 1), '@@EXTMINX@@': fnum(bb[0]), '@@EXTMINY@@': fnum(bb[1]), '@@EXTMAXX@@': fnum(bb[2]), '@@EXTMAXY@@': fnum(bb[3]),
    '@@NLTYPE@@': String(nLt), '@@NLAYER@@': String(nLay), '@@NSTYLE@@': String(nSt), '@@NAPPID@@': String(nAp), '@@NBLOCK_RECORD@@': String(nBr),
    '@@LTYPES@@': ltOut.join('\n'), '@@LAYERS@@': layOut.join('\n'), '@@STYLES@@': stOut.join('\n'), '@@APPIDS@@': apOut.join('\n'),
    '@@BLOCKRECS@@': brOut.join('\n'), '@@BLOCKS@@': blkOut.join('\n'), '@@ENTITIES@@': entOut.join('\n'),
  };
  // 자리표시 줄 바꾸기 (내용이 없으면 줄째 뺌 - 빈 값 줄 '  1\n' 은 그대로 둠)
  let txt = skel.replace(/@@[A-Z_]+@@(\n?)/g, (m, nl) => { const k = m.trim(); const v = rep[k]; if (v == null) return m; return v === '' ? '' : v + nl; });
  // Ver 3.00: 점 스타일 ($PDMODE · $PDSIZE)
  if (doc.header.pdmode) txt = txt.replace('  9\n$PDMODE\n 70\n0\n', `  9\n$PDMODE\n 70\n${doc.header.pdmode | 0}\n`);
  if (doc.header.pdsize) txt = txt.replace('  9\n$PDSIZE\n 40\n0.0\n', `  9\n$PDSIZE\n 40\n${fnum(doc.header.pdsize)}\n`);
  if (pcObj) {
    const ent0 = '  3\nEZDXF_META\n350\n2D\n', iE = txt.indexOf(ent0), iEnd = txt.lastIndexOf('  0\nENDSEC\n  0\nEOF');
    if (iE > 0 && iEnd > iE) { txt = txt.slice(0, iE + ent0.length) + `  3\nHJCAD_PARAM\n350\n${pcObj.h}\n` + txt.slice(iE + ent0.length, iEnd) + pcObj.text + '\n' + txt.slice(iEnd); }
  }
  return txt.endsWith('\n') ? txt : txt + '\n';
}

function head(w, e, type, owner, sub, ctx) {
  w.t(0, type); const h = w.handle !== undefined ? ctx.w.handle() : ''; w.t(5, h); w.t(330, owner); w.t(100, 'AcDbEntity');
  if (ctx.cur === e && e.id != null && ctx.hmap && !ctx.hmap.has(e.id)) ctx.hmap.set(e.id, h);
  w.t(8, clean(e.layer || '0'));
  if (e.lt && e.lt.toUpperCase() !== 'BYLAYER' && ctx.ltOk(e.lt)) w.t(6, e.lt.toUpperCase() === 'CONTINUOUS' ? 'Continuous' : e.lt);
  if (e.color != null && e.color !== 256) w.t(62, e.color);
  if (e.tc != null) w.t(420, e.tc);
  if (e.lw != null && e.lw !== -1) w.t(370, e.lw);
  if (e.lts && Math.abs(e.lts - 1) > 1e-12) w.t(48, fnum(e.lts));
  if (e.inv) w.t(60, 1);
  if (sub) w.t(100, sub);
  return h;
}
function xdata(w, e) {
  if (!e.xd) return;
  for (const app in e.xd) {
    w.t(1001, app);
    for (const [c, v] of e.xd[app]) w.t(c, (c >= 1010 && c <= 1059) ? fnum(v) : (typeof v === 'number' ? String(v) : clean(v)));
  }
}

function writeEnt(w, e, owner, ctx) {
  switch (e.t) {
    case 'LINE': head(w, e, 'LINE', owner, 'AcDbLine', ctx); w.pt(10, e.a); w.pt(11, e.b); break;
    case 'POINT': head(w, e, 'POINT', owner, 'AcDbPoint', ctx); w.pt(10, e.p); break;
    case 'XLINE': case 'RAY': head(w, e, e.t, owner, e.t === 'XLINE' ? 'AcDbXline' : 'AcDbRay', ctx); w.pt(10, e.p); w.pt(11, HJ.V.unit(e.d)); break;
    case 'CIRCLE': head(w, e, 'CIRCLE', owner, 'AcDbCircle', ctx); w.pt(10, e.c); w.t(40, fnum(e.r)); break;
    case 'ARC': head(w, e, 'ARC', owner, 'AcDbCircle', ctx); w.pt(10, e.c); w.t(40, fnum(e.r)); w.t(100, 'AcDbArc'); w.t(50, fnum(e.a1)); w.t(51, fnum(e.a2)); break;
    case 'ELLIPSE': head(w, e, 'ELLIPSE', owner, 'AcDbEllipse', ctx); w.pt(10, e.c); w.pt(11, e.mj); w.t(40, fnum(Math.min(1, e.ratio))); w.t(41, fnum(e.t1 ?? 0)); w.t(42, fnum(e.t2 ?? Math.PI * 2)); break;
    case 'LWPOLYLINE': {
      head(w, e, 'LWPOLYLINE', owner, 'AcDbPolyline', ctx); w.t(90, e.v.length); w.t(70, e.closed ? 1 : 0);
      if (e.cw) w.t(43, fnum(e.cw));
      for (const v of e.v) { w.p2(10, v); if (v.b) w.t(42, fnum(v.b)); }
      break;
    }
    case 'SPLINE': {
      head(w, e, 'SPLINE', owner, 'AcDbSpline', ctx);
      const rat = e.w && e.w.length && e.w.some(x => Math.abs(x - 1) > 1e-12);
      const cps = e.cp || [], kn = e.kn || [], fp = e.fp || [];
      w.t(70, (e.closed ? 1 : 0) | (rat ? 4 : 0) | 8); w.t(71, e.deg || 3); w.t(72, kn.length); w.t(73, cps.length); w.t(74, cps.length ? 0 : fp.length);
      for (const k of kn) w.t(40, fnum(k));
      if (rat) for (const x of e.w) w.t(41, fnum(x));
      for (const p of cps) w.pt(10, p);
      if (!cps.length) for (const p of fp) w.pt(11, p);
      break;
    }
    case 'TEXT': case 'ATTRIB': case 'ATTDEF': {
      head(w, e, e.t, owner, 'AcDbText', ctx);
      w.pt(10, e.p); w.t(40, fnum(e.h)); w.t(1, clean(e.s)); if (e.rot) w.t(50, fnum(e.rot)); if (e.wf && Math.abs(e.wf - 1) > 1e-9) w.t(41, fnum(e.wf)); if (e.ob) w.t(51, fnum(e.ob));
      w.t(7, clean(ctx.styleName(e.style))); if (e.mir) w.t(71, e.mir);
      if (e.ha) w.t(72, e.ha);
      if ((e.ha || e.va) && e.p2) w.pt(11, e.p2);
      if (e.t === 'TEXT') { w.t(100, 'AcDbText'); if (e.va) w.t(73, e.va); }
      else if (e.t === 'ATTRIB') { w.t(100, 'AcDbAttribute'); w.t(280, 0); w.t(2, clean(e.tag || 'TAG')); w.t(70, e.aflags || 0); if (e.va) w.t(74, e.va); w.t(280, 0); }
      else { w.t(100, 'AcDbAttributeDefinition'); w.t(280, 0); w.t(3, clean(e.prompt || '')); w.t(2, clean(e.tag || 'TAG')); w.t(70, e.aflags || 0); if (e.va) w.t(74, e.va); w.t(280, 0); }
      break;
    }
    case 'MTEXT': {
      head(w, e, 'MTEXT', owner, 'AcDbMText', ctx);
      w.pt(10, e.p); w.t(40, fnum(e.h)); w.t(41, fnum(e.w || 0)); w.t(71, e.attach || 1); w.t(72, 5);
      const s = clean(e.s); for (let k = 0; k + 250 < s.length; k += 250) w.t(3, s.substr(k, 250));
      w.t(1, s.length > 250 ? s.substr(Math.floor((s.length - 1) / 250) * 250) : s);
      w.t(7, clean(ctx.styleName(e.style)));
      if (e.rot) { const r = e.rot * D2R; w.pt(11, P(Math.cos(r), Math.sin(r))); }
      if (e.ls && Math.abs(e.ls - 1) > 1e-9) { w.t(73, 1); w.t(44, fnum(e.ls)); }
      break;
    }
    case 'SOLID': head(w, e, 'SOLID', owner, 'AcDbTrace', ctx); w.pt(10, e.q[0]); w.pt(11, e.q[1]); w.pt(12, e.q[2]); w.pt(13, e.q[3] || e.q[2]); break;
    case '3DFACE': head(w, e, '3DFACE', owner, 'AcDbFace', ctx); w.pt(10, e.q[0]); w.pt(11, e.q[1]); w.pt(12, e.q[2]); w.pt(13, e.q[3] || e.q[2]); break;
    case 'LEADER': {
      head(w, e, 'LEADER', owner, 'AcDbLeader', ctx); w.t(3, ctx.dimStyleOk(e.ds) ? e.ds : 'HJCAD'); w.t(71, e.arrow === false ? 0 : 1); w.t(72, 0); w.t(73, 3); w.t(74, 1); w.t(75, 0); w.t(40, '0.0'); w.t(41, '0.0');
      w.t(76, e.pts.length); for (const p of e.pts) w.pt(10, p);
      break;
    }
    case 'TOLERANCE': { head(w, e, 'TOLERANCE', owner, 'AcDbFcf', ctx); w.t(3, ctx.dimStyleOk(e.ds) ? e.ds : 'HJCAD'); w.pt(10, e.p); w.t(1, clean(e.s)); const r = (e.rot || 0) * D2R; w.pt(11, P(Math.cos(r), Math.sin(r))); break; }
    case 'INSERT': {
      if (e.explodeOnSave && HJ.explode) { for (const x of HJ.explode(ctx.doc, e) || []) writeEnt(w, x, owner, ctx); return; }
      if (e.name && !ctx.doc.blocks.has(e.name) && !['_ARCHTICK', '_CLOSEDFILLED', '_CLOSEDBLANK'].includes(e.name.toUpperCase())) return;
      const att = e.att && e.att.length;
      const h = head(w, e, 'INSERT', owner, 'AcDbBlockReference', ctx);
      if (att) w.t(66, 1);
      w.t(2, clean(e.name)); w.pt(10, e.p);
      if (Math.abs(e.sx - 1) > 1e-12) w.t(41, fnum(e.sx)); if (Math.abs(e.sy - 1) > 1e-12) w.t(42, fnum(e.sy)); w.t(43, fnum(1)); if (e.rot) w.t(50, fnum(e.rot));
      if (e.cols > 1 || e.rows > 1) { w.t(70, e.cols || 1); w.t(71, e.rows || 1); w.t(44, fnum(e.cs || 0)); w.t(45, fnum(e.rs || 0)); }
      xdata(w, e);
      if (att) {
        for (const a of e.att) writeEnt(w, Object.assign({}, a, { t: 'ATTRIB' }), h, ctx);
        w.t(0, 'SEQEND'); w.t(5, ctx.w.handle()); w.t(330, h); w.t(100, 'AcDbEntity'); w.t(8, clean(e.layer || '0'));
      }
      return;
    }
    case 'DIMENSION': {
      if (!e.blk || !ctx.doc.blocks.has(e.blk)) return;
      head(w, e, 'DIMENSION', owner, 'AcDbDimension', ctx);
      w.t(280, 0); w.t(2, clean(e.blk)); w.t(3, ctx.dimStyleOk(e.ds) ? e.ds : 'HJCAD');
      const dt = e.dt;
      w.pt(10, e.p10 || P(0, 0)); w.pt(11, e.p11 || e.p10 || P(0, 0));
      w.t(70, dt | 32 | (e.f70 & 64 ? 64 : 0) | (e.f70 & 128 ? 128 : 0)); w.t(71, e.att71 || 5);
      w.t(1, clean(e.txt ?? ''));
      if (e.meas != null) w.t(42, fnum(e.meas));
      if (e.trot != null) w.t(53, fnum(e.trot));
      if (dt === 0 || dt === 1) { w.t(100, 'AcDbAlignedDimension'); w.pt(13, e.p13 || P(0, 0)); w.pt(14, e.p14 || P(0, 0)); if (dt === 0) { w.t(50, fnum(e.ang || 0)); w.t(100, 'AcDbRotatedDimension'); } }
      else if (dt === 2) { w.t(100, 'AcDb2LineAngularDimension'); w.pt(13, e.p13); w.pt(14, e.p14); w.pt(15, e.p15); w.pt(16, e.p16 || e.p11); }
      else if (dt === 5) { w.t(100, 'AcDb3PointAngularDimension'); w.pt(13, e.p13); w.pt(14, e.p14); w.pt(15, e.p15); }
      else if (dt === 3) { w.t(100, 'AcDbDiametricDimension'); w.pt(15, e.p15); w.t(40, '0.0'); }
      else if (dt === 4) { w.t(100, 'AcDbRadialDimension'); w.pt(15, e.p15); w.t(40, '0.0'); }
      else if (dt === 6) { w.t(100, 'AcDbOrdinateDimension'); w.pt(13, e.p13 || P(0, 0)); w.pt(14, e.p14 || P(0, 0)); }
      // XDATA: 치수 스타일 덮어쓰기(공차) + HJCAD
      const xd = Object.assign({}, e.xd || {});
      if (HJ.Dim && e.info) { const o = HJ.Dim.overrides(e, ctx.doc); if (o) xd.ACAD = o; else delete xd.ACAD; xd.HJCAD = HJ.Dim.infoXdata(e.info); }
      delete xd.HJDECO; if (e.deco && Object.keys(e.deco).length) { const dc = JSON.parse(JSON.stringify(e.deco)); if (dc.breaks && dc.breaks.with) dc.breaks.with = dc.breaks.with.map(r => typeof r === 'number' ? (ctx.hmap.get(r) || (ctx.doc.byId(r) || {}).h) : r).filter(Boolean); const js = JSON.stringify(dc), tags = [[1000, 'HJDECO']]; for (let i = 0; i < js.length; i += 240) tags.push([1000, js.slice(i, i + 240)]); xd.HJDECO = tags; }
      xdata(w, { xd: Object.keys(xd).length ? xd : null });
      return;
    }
    case 'HATCH': {
      head(w, e, 'HATCH', owner, 'AcDbHatch', ctx);
      w.pt(10, P(0, 0)); w.t(210, '0.0'); w.t(220, '0.0'); w.t(230, '1.0');
      const solid = !!e.solid, pat = solid ? 'SOLID' : (e.pat || 'ANSI31');
      w.t(2, pat); w.t(70, solid ? 1 : 0); w.t(71, 0); w.t(91, e.loops.length);
      for (const lp of e.loops) {
        const hasB = lp.some(v => v.b);
        w.t(92, 3); w.t(72, hasB ? 1 : 0); w.t(73, 1); w.t(93, lp.length);
        for (const v of lp) { w.p2(10, v); if (hasB) w.t(42, fnum(v.b || 0)); }
        w.t(97, 0);
      }
      w.t(75, e.hstyle || 0); w.t(76, 1);
      if (!solid) {
        w.t(52, fnum(e.ang || 0)); w.t(41, fnum(e.sc || 1)); w.t(77, e.dbl ? 1 : 0);
        const pl = (e.plines && e.plines.length) ? e.plines : HJ.hatchPatternLines(pat, e.ang || 0, e.sc || 1);
        w.t(78, pl.length);
        for (const l of pl) { w.t(53, fnum(l.ang)); w.t(43, fnum(l.x)); w.t(44, fnum(l.y)); w.t(45, fnum(l.dx)); w.t(46, fnum(l.dy)); w.t(79, l.dash.length); for (const d of l.dash) w.t(49, fnum(d)); }
      }
      w.t(98, 0);
      break;
    }
    default: return;
  }
  xdata(w, e);
}

// ================================================================== 해치 무늬 (표준 정의, mm 기준 ezdxf 와 같은 값)
const PATTERNS = {
  ANSI31: [[45, 0, 0, 0, 3.175, []]],
  ANSI32: [[45, 0, 0, 0, 9.525, []], [45, 4.49013, 0, 0, 9.525, []]],
  ANSI37: [[45, 0, 0, 0, 3.175, []], [135, 0, 0, 0, 3.175, []]],
  ANSI38: [[45, 0, 0, 0, 3.175, []], [135, 0, 0, 6.35, 3.175, [7.9375, -4.7625]]],
  NET: [[0, 0, 0, 0, 3.175, []], [90, 0, 0, 0, 3.175, []]],
  LINE: [[0, 0, 0, 0, 3.175, []]],
  DOTS: [[0, 0, 0, 0.79375, 1.5875, [0, -1.5875]]],
};
HJ.PATTERNS = PATTERNS;
HJ.hatchPatternLines = function (name, angle, scale) {
  const def = PATTERNS[(name || 'ANSI31').toUpperCase()] || PATTERNS.ANSI31;
  const R = angle * D2R, c = Math.cos(R), s = Math.sin(R);
  const rot = (x, y) => P(x * c - y * s, x * s + y * c);
  return def.map(([a, x, y, dx, dy, dash]) => {
    const b = rot(x * scale, y * scale);
    const ar = a * D2R, ca = Math.cos(ar), sa = Math.sin(ar);
    const o = rot((dx * ca - dy * sa) * scale, (dx * sa + dy * ca) * scale);
    return { ang: HJ.V.normD(a + angle), x: b.x, y: b.y, dx: o.x, dy: o.y, dash: dash.map(d => d * scale) };
  });
};

HJ.DXF = { parse, write, decodeBytes, tags };

// ================================================================== DWG → DXF (LibreDWG WebAssembly)
let LIB = null;
HJ.loadDwgLib = async function (progress) {
  if (LIB) return LIB;
  if (HJ.isArtifact) throw new Error('DWG 열기는 홈 화면 앱(PWA)에서 됩니다. 이 미리보기 화면에서는 DXF · PDF 만 열 수 있습니다');
  progress && progress('DWG 변환기 불러오는 중…');
  const base = new URL('vendor/libredwg/', document.baseURI).href;
  const mod = await import(base + 'dist/libredwg-web.js');
  LIB = await mod.LibreDwg.create(base + 'wasm');
  LIB._mod = mod;
  return LIB;
};
HJ.dwgToDxf = async function (buf, progress) {
  const lib = await HJ.loadDwgLib(progress);
  progress && progress('DWG 읽는 중…');
  const out = lib.dwg_write_dxf(buf);
  if (!out) throw new Error('DWG 를 읽지 못했습니다 (지원하지 않는 형식이거나 손상된 파일).');
  return out;   // Uint8Array (DXF 내용)
};
})();
