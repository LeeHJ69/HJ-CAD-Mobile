/* HJ-CAD Mobile - 3차판 파일 · 레이어 · 특성 · 조회 · 보기 명령 (데스크톱판 HJ-CAD 와 같은 명령)
   Ver 3.00 (2026-12-31 15:25 최초 작성) 작성자: Lee Ho Jeong
   파일: 선택 객체를 새 도면으로 저장 · 소거 · 도면 검사 · 다음 · 이전 도면 · 모두 닫기 · 다른 도면 닫기
   레이어: 현재로 · 끄기 · 분리 · 분리 해제 · 모두 켜기 · 동결 · 동결 해제 · 잠금 · 잠금 해제 · 자동 레이어 · 상태 관리 · 내보내기 · 불러오기
   특성: 색 · 선종류 · 선가중치 · 선종류 축척
   조회: 객체 정보 · 점~객체 거리 · 두 선 사이 각도 · 구간 거리 누적 · 빠른 계산기 · 도면 비교 · 질량 · 부피
   보기: 창 확대 · 이전 화면 · 다시 그리기 · 선 해상도 · 화면 설정 · 객체 스냅 · 그립 설정 */
(function () {
'use strict';
const HJ = window.HJ; const { P, add, sub, mul, dot, cross, len, dist, unit, perp, lerp, ang, polar, normA, normD } = HJ.V;
const D2R = HJ.D2R, R2D = HJ.R2D, TAU = Math.PI * 2, M = HJ.M;
const G = HJ.G3, ent = G.ent, NUM = HJ.UI.num, esc = HJ.esc, form = HJ.UI.form;
const Tool = HJ.Tool, SelTool = HJ.Tools.SelTool;
const C = HJ.cmd, A = HJ.act;
const layerOf = (doc, e) => doc.layer(e.layer);

// ================================================================== 현재 특성 (색 · 선종류 · 선가중치) - 새로 그리는 객체에 붙음
const add0 = Tool.prototype.add;
Tool.prototype.add = function (e, layer) {
  const c = this.app && this.app.settings && this.app.settings.curProp;
  if (c && e.t !== 'DIMENSION') { if (c.color != null && c.color !== 256 && (e.color == null || e.color === 256)) e.color = c.color; if (c.lt && c.lt !== 'BYLAYER' && (!e.lt || e.lt === 'BYLAYER')) e.lt = c.lt; if (c.lw != null && c.lw !== -1 && (e.lw == null || e.lw === -1)) e.lw = c.lw; }
  return add0.call(this, e, layer);
};
const selOf = app => [...app.sel].map(id => app.doc.byId(id)).filter(Boolean);
const LW = [[-1, '도면층별 (BYLAYER)'], [0, '0.00'], [13, '0.13'], [18, '0.18'], [25, '0.25'], [35, '0.35'], [50, '0.50'], [70, '0.70'], [100, '1.00']];
function propCmd(app, key) {
  const s = app.settings.curProp || {}, sel = selOf(app), doc = app.doc;
  const lts = [['BYLAYER', '도면층별 (BYLAYER)']].concat([...doc.ltypes.values()].map(l => [l.name, l.name + (l.desc ? ' ' + String(l.desc).slice(0, 24) : '')])).concat([['CONTINUOUS', 'Continuous']]);
  const f = key === 'color' ? [['v', '색 번호 (256 = 도면층별, 1 빨강 · 2 노랑 · 3 초록 · 4 하늘 · 5 파랑 · 6 자홍 · 7 흰/검 · 8 회색)', sel.length ? sel[0].color : (s.color ?? 256)]]
    : key === 'lt' ? [['v', '선종류', sel.length ? sel[0].lt : (s.lt || 'BYLAYER'), 's', lts]] : [['v', '선가중치 (mm)', sel.length ? sel[0].lw : (s.lw ?? -1), 's', LW]];
  form(app, (key === 'color' ? '색' : key === 'lt' ? '선종류' : '선가중치') + (sel.length ? ` - 고른 객체 ${sel.length}개` : ' - 새로 그릴 객체'), f, v => {
    let val = v.v; if (key === 'color') { val = parseInt(val, 10); if (!(val >= 0 && val <= 256)) return; } if (key === 'lw') val = parseInt(val, 10);
    if (sel.length) { doc.begin('특성 바꾸기'); for (const e of sel) { doc.modify(e); e[key] = val; } doc.commit(); app.redraw(true); }
    else { app.settings.curProp = Object.assign({}, s, { [key]: val }); app.saveSettings(); app.toast('새로 그리는 객체에 씁니다'); }
  });
}
A('COLOR', 'layer', '색', 'color', ['COL'], app => propCmd(app, 'color'));
A('LINETYPE', 'layer', '선종류', 'linetype', ['LT'], app => propCmd(app, 'lt'));
A('LWEIGHT', 'layer', '선가중치', 'lweight', ['LW'], app => propCmd(app, 'lw'));
A('LTSCALE', 'layer', '선종류 축척', 'ltscale', ['LTS'], app => app.ask('선종류 축척 (전체)', String(app.doc.header.ltscale || 1), v => { const s = NUM(v); if (s > 0) { app.doc.header.ltscale = s; app.doc.dirty = true; app.doc.ents.forEach(HJ.touch); app.redraw(true); } }));

// ================================================================== 레이어 도구
class LayPick extends Tool {   // 객체를 눌러 그 레이어에 무엇을 함 (계속)
  constructor(app, name, fn, once) { super(app); this.nm = name; this.fn = fn; this.once = once; }
  wants() { return 'ent'; }
  prompt() { return { t: `${this.nm} - 객체 누르기${this.once ? '' : ' (계속)'}` }; }
  pick(e) { if (!e) return; const L = layerOf(this.doc, e); const msg = this.fn(this.app, L, e); this.app.renderLayers(); this.app.redraw(true); if (msg) this.app.toast(msg); if (this.once) this.done(); }
}
const L1 = (id, n, ic, al, fn, once) => C(id, 'layer', n, ic, al, a => new LayPick(a, n, fn, once));
L1('LAYMCUR', '객체의 레이어를 현재로', 'laymcur', [], (app, L) => { app.doc.clayer = L.name; return `현재 레이어: ${L.name}`; }, true);
L1('LAYOFF', '객체의 레이어 끄기', 'layoff', [], (app, L) => { if (L.name === app.doc.clayer) return '현재 레이어는 끌 수 없습니다'; L.on = false; app.doc.dirty = true; return `'${L.name}' 끔`; });
L1('LAYFRZ', '객체의 레이어 동결', 'layfrz', [], (app, L) => { if (L.name === app.doc.clayer) return '현재 레이어는 동결할 수 없습니다'; L.frozen = true; app.doc.dirty = true; return `'${L.name}' 동결`; });
L1('LAYLCK', '객체의 레이어 잠금', 'laylck', [], (app, L) => { L.locked = true; app.doc.dirty = true; app.sel.clear(); return `'${L.name}' 잠금`; });
L1('LAYULK', '객체의 레이어 잠금 해제', 'layulk', [], (app, L) => { L.locked = false; app.doc.dirty = true; return `'${L.name}' 잠금 해제`; });
class LayIsoTool extends SelTool {
  selected(ents) {
    const doc = this.doc, keep = new Set(ents.map(e => layerOf(doc, e).name.toUpperCase()));
    doc.header.layIso = [...doc.layers.values()].map(l => [l.name, l.on]);
    for (const l of doc.layers.values()) l.on = keep.has(l.name.toUpperCase());
    if (!keep.has(String(doc.clayer).toUpperCase())) doc.clayer = ents[0].layer;
    doc.dirty = true; this.app.clearSel(); this.app.renderLayers(); this.app.redraw(true); this.app.toast(`레이어 ${keep.size}개만 보입니다 · [레이어 분리 해제] 로 되돌림`); this.done();
  }
}
C('LAYISO', 'layer', '레이어 분리', 'layiso', [], a => new LayIsoTool(a));
A('LAYUNISO', 'layer', '레이어 분리 해제', 'layuniso', [], app => { const s = app.doc.header.layIso; if (!s) { app.toast('분리한 적이 없습니다'); return; } for (const [n, on] of s) { const l = app.doc.layers.get(n.toUpperCase()); if (l) l.on = on; } delete app.doc.header.layIso; app.doc.dirty = true; app.renderLayers(); });
A('LAYON', 'layer', '모든 레이어 켜기', 'layon', [], app => { for (const l of app.doc.layers.values()) l.on = true; app.doc.dirty = true; app.renderLayers(); });
A('LAYTHW', 'layer', '모든 레이어 동결 해제', 'laythw', [], app => { for (const l of app.doc.layers.values()) l.frozen = false; app.doc.dirty = true; app.renderLayers(); });
A('AUTOLAYER', 'layer', '자동 레이어', 'autolayer', [], app => {
  const m = HJ.AUTO_LAYER, s = app.settings, names = [...app.doc.layers.values()].map(l => l.name).concat(HJ.STD_LAYERS.map(x => x[0]));
  const opts = [...new Set(names)].map(n => [n, n]);
  form(app, '객체별 자동 레이어', [['on', '자동 레이어 켜기 (치수 · 문자 · 지시선 · 해칭 · 중심선을 정해진 레이어에)', s.autoLayer, 'c'], ['dim', '치수', m.dim, 's', opts], ['text', '문자', m.text, 's', opts], ['leader', '지시선 · 기호', m.leader, 's', opts], ['hatch', '해칭', m.hatch, 's', opts], ['center', '중심선', m.center, 's', opts]], v => {
    s.autoLayer = v.on; for (const k of ['dim', 'text', 'leader', 'hatch', 'center']) m[k] = v[k]; s.autoMap = Object.assign({}, m); app.saveSettings();
  });
});
function layerStates(app) {
  const doc = app.doc, st = doc.header.layerStates || (doc.header.layerStates = {}), names = Object.keys(st);
  const snap = () => [...doc.layers.values()].map(l => ({ n: l.name, on: l.on, fr: l.frozen, lk: l.locked, c: l.color, lt: l.lt, lw: l.lw }));
  app.sheet('레이어 상태 관리자', `<div class="fld"><label>새 상태 이름</label><input id="lsN" value="상태 ${names.length + 1}"></div><div class="mlist">${names.map((n, i) => `<div class="mi"><span class="grow">${esc(n)} <small>${st[n].length}개 레이어</small></span><button class="btn" data-r="${i}">되살리기</button><button class="btn" data-d="${i}">지우기</button></div>`).join('') || '<p class="note">저장한 상태가 없습니다</p>'}</div>`,
    [['닫기', ''], ['지금 상태 저장', 'pri', () => { const n = document.getElementById('lsN').value.trim(); if (!n) return false; st[n] = snap(); doc.dirty = true; app.toast(`'${n}' 저장`); }]]);
  document.getElementById('shBody').onclick = e => {
    const r = e.target.closest('[data-r]'), d = e.target.closest('[data-d]');
    if (r) { const s = st[names[+r.dataset.r]]; for (const x of s) { const l = doc.layers.get(x.n.toUpperCase()); if (l) Object.assign(l, { on: x.on, frozen: x.fr, locked: x.lk, color: x.c, lt: x.lt, lw: x.lw }); } doc.dirty = true; doc.ents.forEach(HJ.touch); app.closeSheet(); app.renderLayers(); app.redraw(true); app.toast('레이어 상태를 되살렸습니다'); }
    if (d) { delete st[names[+d.dataset.d]]; doc.dirty = true; app.closeSheet(); layerStates(app); }
  };
}
A('LAYERSTATE', 'layer', '레이어 상태', 'laystate', ['LAS'], layerStates);
A('LAYEXPORT', 'layer', '레이어 내보내기', 'layexport', [], async app => {
  const data = JSON.stringify({ hjcadLayers: 1, layers: [...app.doc.layers.values()].map(l => ({ name: l.name, color: l.color, tc: l.tc, lt: l.lt, lw: l.lw, on: l.on, frozen: l.frozen, locked: l.locked, plot: l.plot, desc: l.desc })) }, null, 1);
  await app.saveFile((app.doc.name || '도면') + '_레이어.json', data, 'application/json');
});
A('LAYIMPORT', 'layer', '레이어 불러오기', 'layimport', [], app => app.pickFiles(async files => {
  const f = files[0]; if (!f) return; let layers = [];
  try {
    if (/\.json$/i.test(f.name)) layers = JSON.parse(await f.text()).layers || [];
    else { const d = HJ.DXF.parse(await f.arrayBuffer(), 't'); layers = [...d.layers.values()]; }
  } catch (e) { app.toast('읽지 못했습니다: ' + e.message); return; }
  let n = 0; for (const l of layers) { if (!l || !l.name) continue; const cur = app.doc.layers.get(l.name.toUpperCase()); if (cur) Object.assign(cur, { color: l.color, lt: l.lt, lw: l.lw, desc: l.desc || cur.desc }); else app.doc.addLayer(l.name, l); n++; }
  app.doc.dirty = true; app.doc.ents.forEach(HJ.touch); app.renderLayers(); app.redraw(true); app.toast(`레이어 ${n}개를 불러왔습니다`);
}, '.json,.dxf,application/json'));

// ================================================================== 파일
class WBlockTool extends SelTool {
  prompt() { return { t: '새 도면의 기준점 (0,0 이 될 곳)', inp: 'pt' }; }
  async point(p) {
    const src = this.doc, sel = this.sel, d = new HJ.Doc((src.name || '도면') + '_부분');
    for (const l of src.layers.values()) d.layers.set(l.name.toUpperCase(), HJ.clone(l));
    d.header = Object.assign({}, src.header); d.dimstyles = new Map([...src.dimstyles].map(([k, v]) => [k, HJ.clone(v)])); d.ltypes = new Map([...src.ltypes].map(([k, v]) => [k, HJ.clone(v)])); d.styles = new Map([...src.styles].map(([k, v]) => [k, HJ.clone(v)]));
    const need = e => { if ((e.t === 'INSERT' || e.t === 'DIMENSION') && (e.name || e.blk)) { const n = e.name || e.blk; if (src.blocks.has(n) && !d.blocks.has(n)) { const b = src.blocks.get(n); d.blocks.set(n, HJ.cloneBlock(b)); b.ents.forEach(need); } } };
    sel.forEach(need);
    const m = M.T(-p.x, -p.y);
    for (const e of sel) { const c = HJ.clone(e); c.id = 0; delete c.h; if (c.t === 'DIMENSION') c.blk = null; HJ.xformEnt(c, m, d); d.add(c); if (c.t === 'DIMENSION') HJ.Dim.regen(d, c, true); }
    this.done(); this.app.clearSel();
    try { const txt = HJ.DXF.write(d); await this.app.saveFile(d.name + '.dxf', txt, 'application/dxf'); } catch (e) { this.app.toast('저장 실패: ' + e.message); }
  }
}
C('WBLOCK', 'file', '선택 객체를 새 도면으로', 'wblock', ['W'], a => new WBlockTool(a));
function purge(app) {
  const doc = app.doc, used = new Set(), usedLt = new Set(), usedB = new Set();
  const scan = e => { used.add(String(e.layer || '0').toUpperCase()); if (e.lt) usedLt.add(String(e.lt).toUpperCase()); if (e.t === 'INSERT' && e.name && !usedB.has(e.name)) { usedB.add(e.name); const b = doc.blocks.get(e.name); if (b) b.ents.forEach(scan); } if (e.t === 'DIMENSION' && e.blk) usedB.add(e.blk); if (e.att) e.att.forEach(scan); };
  doc.ents.forEach(scan);
  for (const b of doc.blocks.values()) if (String(b.name).startsWith('*') && usedB.has(b.name)) b.ents.forEach(scan);
  for (const l of doc.layers.values()) if (l.lt) usedLt.add(String(l.lt).toUpperCase());
  const keepL = ['0', 'DEFPOINTS', String(doc.clayer).toUpperCase()];
  const delL = [...doc.layers.keys()].filter(k => !used.has(k) && !keepL.includes(k));
  const delB = [...doc.blocks.keys()].filter(n => !usedB.has(n) && !/^\*(MODEL|PAPER)_SPACE/i.test(n));
  const delLt = [...doc.ltypes.keys()].filter(k => !usedLt.has(k) && !['BYLAYER', 'BYBLOCK', 'CONTINUOUS'].includes(k) && !HJ.STD_LTYPES[k.toLowerCase()] && !HJ.STD_LTYPES[k]);
  if (!delL.length && !delB.length && !delLt.length) { app.toast('지울 항목이 없습니다'); return; }
  form(app, '소거 (쓰지 않는 항목)', [['l', `쓰지 않는 레이어 ${delL.length}개`, delL.length > 0, 'c'], ['b', `쓰지 않는 블록 ${delB.length}개`, delB.length > 0, 'c'], ['t', `쓰지 않는 선종류 ${delLt.length}개`, delLt.length > 0, 'c'], ['x', esc([...delL.map(k => doc.layers.get(k).name), ...delB].slice(0, 30).join(', ')), '', 'h']], v => {
    const bL = v.l ? delL.map(k => [k, doc.layers.get(k)]) : [], bB = v.b ? delB.map(n => [n, doc.blocks.get(n)]) : [], bT = v.t ? delLt.map(k => [k, doc.ltypes.get(k)]) : [];
    for (const [k] of bL) doc.layers.delete(k); for (const [n] of bB) doc.blocks.delete(n); for (const [k] of bT) doc.ltypes.delete(k);
    doc.begin('소거'); doc.tx.extra = { undo: d => { for (const [k, l] of bL) d.layers.set(k, l); for (const [n, b] of bB) d.blocks.set(n, b); for (const [k, t] of bT) d.ltypes.set(k, t); }, redo: d => { for (const [k] of bL) d.layers.delete(k); for (const [n] of bB) d.blocks.delete(n); for (const [k] of bT) d.ltypes.delete(k); } }; doc.commit();
    app.renderLayers(); app.toast(`레이어 ${bL.length} · 블록 ${bB.length} · 선종류 ${bT.length}개를 지웠습니다`);
  });
}
A('PURGE', 'file', '소거', 'purge', ['PU'], purge);
function audit(app) {
  const doc = app.doc, bad = [], fix = [];
  const fin = v => typeof v === 'number' && isFinite(v), okP = p => p && fin(p.x) && fin(p.y);
  for (const e of doc.ents) {
    let why = null;
    if (e.t === 'LINE') { if (!okP(e.a) || !okP(e.b)) why = '좌표 오류'; else if (dist(e.a, e.b) < 1e-9) why = '길이 0 선'; }
    else if (e.t === 'CIRCLE' || e.t === 'ARC') { if (!okP(e.c) || !(e.r > 1e-9)) why = '반지름 0 · 좌표 오류'; }
    else if (e.t === 'LWPOLYLINE') { if (!e.v || e.v.length < 2 || !e.v.every(okP)) why = '꼭짓점 부족 · 좌표 오류'; }
    else if (e.t === 'INSERT') { if (!doc.blocks.has(e.name)) why = '없는 블록을 가리킴'; }
    else if (e.t === 'TEXT' || e.t === 'MTEXT') { if (!okP(e.p) || !(e.h > 0)) why = '높이 0 문자'; else if (!String(e.s || '').trim()) why = '빈 문자'; }
    else if (e.t === 'DIMENSION') { if (!e.blk || !doc.blocks.has(e.blk)) fix.push(e); }
    if (why) bad.push([e, why]);
  }
  const by = {}; for (const [, w] of bad) by[w] = (by[w] || 0) + 1;
  const lines = Object.entries(by).map(([w, n]) => `${w}: ${n}개`).concat(fix.length ? [`모양이 없는 치수: ${fix.length}개 (다시 그림)`] : []);
  if (!lines.length) { app.info('도면 검사', `객체 ${doc.ents.length}개 · 문제 없음`); return; }
  app.sheet('도면 검사', `<pre style="font:15px ui-monospace,Menlo,monospace">${esc(lines.join('\n'))}</pre><p class="note">[고치기] 를 누르면 잘못된 객체를 지우고 치수를 다시 그립니다 (실행취소 됨).</p>`, [['닫기', ''], ['고치기', 'pri', () => { doc.begin('도면 검사'); for (const [e] of bad) doc.remove(e); for (const e of fix) { doc.modify(e); HJ.Dim.regen(doc, e); } doc.commit(); app.redraw(true); app.toast(`${bad.length}개 지움 · 치수 ${fix.length}개 다시 그림`); }]]);
}
A('AUDIT', 'file', '도면 검사', 'audit', [], audit);
const docNav = (app, k) => { const i = app.docs.indexOf(app.doc), n = app.docs.length; if (n < 2) { app.toast('열린 도면이 하나뿐입니다'); return; } app.switchDoc(app.docs[(i + k + n) % n]); };
A('NEXTDOC', 'file', '다음 도면', 'nextdoc', [], app => docNav(app, 1));
A('PREVDOC', 'file', '이전 도면', 'prevdoc', [], app => docNav(app, -1));
A('CLOSEALL', 'file', '모두 닫기', 'closeall', [], app => { const list = app.docs.slice(), dirty = list.filter(d => d.dirty).length; app.confirm('모두 닫기', `열린 도면 ${list.length}개를 닫습니다.${dirty ? `<br>저장 안 한 도면 ${dirty}개는 기기 안의 '최근 도면' 에 남습니다.` : ''}`, '모두 닫기', () => { for (const d of list) { const i = app.docs.indexOf(d); if (i >= 0) app.docs.splice(i, 1); } app.doc = null; HJ._doc = null; app.renderTabs(); app.redraw(true); app.autosaveNow && app.autosaveNow(); }); });
A('CLOSEOTHERS', 'file', '다른 도면 모두 닫기', 'closeothers', [], app => { const keep = app.doc; for (const d of app.docs.slice()) if (d !== keep) { const i = app.docs.indexOf(d); app.docs.splice(i, 1); } app.renderTabs(); app.toast('지금 도면만 남겼습니다'); });

// ================================================================== 조회
function entInfo(doc, e) {
  const f = v => HJ.fmt(v, 4), pt = p => p ? `${f(p.x)}, ${f(p.y)}` : '-', L = [];
  L.push(`종류: ${HJ.TYPE_KO[e.t] || e.t} (${e.t})`, `레이어: ${e.layer}`, `색: ${e.color === 256 ? '도면층별' : e.color}`, `선종류: ${e.lt || 'BYLAYER'}`, `선가중치: ${e.lw == null || e.lw === -1 ? '도면층별' : (e.lw / 100).toFixed(2) + ' mm'}`);
  if (e.h) L.push(`핸들: ${e.h}`);
  switch (e.t) {
    case 'LINE': L.push(`시작점: ${pt(e.a)}`, `끝점: ${pt(e.b)}`, `길이: ${f(dist(e.a, e.b))}`, `각도: ${f(normD(ang(e.a, e.b) * R2D))}°`, `ΔX ${f(e.b.x - e.a.x)} · ΔY ${f(e.b.y - e.a.y)}`); break;
    case 'CIRCLE': L.push(`중심: ${pt(e.c)}`, `반지름: ${f(e.r)}`, `지름: ${f(e.r * 2)}`, `둘레: ${f(TAU * e.r)}`, `면적: ${f(Math.PI * e.r * e.r)}`); break;
    case 'ARC': { const sw = normA((e.a2 - e.a1) * D2R) || TAU; L.push(`중심: ${pt(e.c)}`, `반지름: ${f(e.r)}`, `시작 각도: ${f(e.a1)}°`, `끝 각도: ${f(e.a2)}°`, `사이 각: ${f(sw * R2D)}°`, `호 길이: ${f(e.r * sw)}`); break; }
    case 'LWPOLYLINE': L.push(`꼭짓점: ${e.v.length}개 · ${e.closed ? '닫힘' : '열림'}`, `길이: ${f(HJ.entLength(e))}`); if (e.closed) L.push(`면적: ${f(Math.abs(HJ.area(e)))}`); if (e.cw) L.push(`폭: ${f(e.cw)}`); e.v.slice(0, 40).forEach((v, i) => L.push(`  ${i + 1}: ${pt(v)}${v.b ? ' (호 ' + f(v.b) + ')' : ''}`)); break;
    case 'ELLIPSE': L.push(`중심: ${pt(e.c)}`, `장축 반: ${f(len(e.mj))}`, `단축 반: ${f(len(e.mj) * e.ratio)}`); break;
    case 'TEXT': case 'MTEXT': L.push(`위치: ${pt(e.p)}`, `높이: ${f(e.h)}`, `각도: ${f(e.rot || 0)}°`, `내용: ${String(e.s).replace(/\\P/g, ' / ')}`); break;
    case 'INSERT': L.push(`블록: ${e.name}`, `위치: ${pt(e.p)}`, `배율: ${f(e.sx || 1)} × ${f(e.sy || 1)}`, `회전: ${f(e.rot || 0)}°`); if (e.att) e.att.forEach(a => L.push(`  ${a.tag || ''}: ${a.s || ''}`)); break;
    case 'DIMENSION': L.push(`치수 종류: ${['선형', '정렬', '각도', '지름', '반지름', '3점 각도', '세로좌표'][e.dt] || e.dt}${e.arcLen ? ' (호 길이)' : ''}`, `측정값: ${f(HJ.Dim.nominal(doc, e))}`); break;
    case 'HATCH': L.push(`무늬: ${e.grad ? '그라데이션' : e.solid ? 'SOLID' : e.pat}`, `면적: ${f(Math.abs((e.loops || []).reduce((s, lp) => s + HJ.area({ t: 'LWPOLYLINE', v: lp, closed: true }), 0)))}`); break;
    case 'POINT': L.push(`위치: ${pt(e.p)}`); break;
  }
  return L.join('\n');
}
HJ.entInfo = entInfo;
class ListTool extends SelTool { selected(ents) { this.app.info(`객체 정보 (${ents.length}개)`, ents.slice(0, 30).map(e => entInfo(this.doc, e)).join('\n\n────────\n\n')); this.done(); } }
C('LIST', 'query', '객체 정보', 'list', ['LI', 'LS'], a => new ListTool(a));
class DistObjTool extends Tool {
  constructor(app) { super(app); this.p = null; }
  wants() { return this.p ? 'ent' : 'point'; }
  prompt() { return { t: this.p ? '객체 고르기 (가장 가까운 거리)' : '점', inp: 'pt' }; }
  point(p) { this.p = P(p.x, p.y); }
  pick(e) { if (!e) return; let best = null; for (const q of HJ.entPieces(this.doc, e)) { const n = HJ.nearestOnPiece(q, this.p), d = dist(n.p, this.p); if (!best || d < best.d) best = { d, q: n.p }; } if (!best) return; this.app.info('점 ~ 객체 거리', `거리: ${HJ.fmt(best.d, 4)}\n가장 가까운 점: ${HJ.fmt(best.q.x, 4)}, ${HJ.fmt(best.q.y, 4)}\nΔX ${HJ.fmt(best.q.x - this.p.x, 4)} · ΔY ${HJ.fmt(best.q.y - this.p.y, 4)}`); this.done(); }
  get base() { return this.p; }
}
C('DISTOBJ', 'query', '점 ~ 객체 거리', 'distobj', [], a => new DistObjTool(a));
class Angle2Tool extends Tool {
  constructor(app) { super(app); this.l1 = null; }
  wants() { return 'ent'; }
  accepts(e) { return e.t === 'LINE' || e.t === 'LWPOLYLINE'; }
  prompt() { return { t: this.l1 ? '두 번째 선' : '첫 번째 선' }; }
  pick(e, p) { const pr = e && HJ.prim3(this.doc, e, p); if (!pr || pr.k !== 'L') { this.app.toast('선을 골라 주세요'); return; } if (!this.l1) { this.l1 = pr; return; }
    const a1 = ang(this.l1.a, this.l1.b), a2 = ang(pr.a, pr.b); let d = Math.abs(normD((a2 - a1) * R2D)); if (d > 180) d = 360 - d; const acute = Math.min(d, 180 - d);
    this.app.info('두 선 사이 각도', `사이 각: ${HJ.fmt(acute, 4)}° (예각)\n둔각: ${HJ.fmt(180 - acute, 4)}°\n첫 선 방향: ${HJ.fmt(normD(a1 * R2D), 4)}° · 두 번째 선 방향: ${HJ.fmt(normD(a2 * R2D), 4)}°`); this.done(); }
  highlight() { return this.l1 ? [this.l1.e] : []; }
}
C('ANGLE2', 'query', '두 선 사이 각도', 'angle2', [], a => new Angle2Tool(a));
class DistSumTool extends Tool {
  prompt() { const t = this.pts.reduce((s, p, i) => i ? s + dist(this.pts[i - 1], p) : 0, 0); return { t: this.pts.length ? `다음 점 · 누적 ${HJ.fmt(t, 4)} (끝나면 Enter)` : '첫 점', opts: this.pts.length > 1 ? [['U', '한 칸 취소'], ['OK', '끝']] : [], inp: 'pt' }; }
  point(p) { this.pts.push(P(p.x, p.y)); }
  option(k) { if (k === 'U') this.pts.pop(); if (k === 'OK') this.end(); }
  end() { if (this.pts.length >= 2) { const segs = this.pts.slice(1).map((p, i) => dist(this.pts[i], p)), tot = segs.reduce((a, b) => a + b, 0); this.app.info('구간 거리 누적', segs.map((d, i) => `${i + 1}: ${HJ.fmt(d, 4)}`).join('\n') + `\n\n합계: ${HJ.fmt(tot, 4)} (${segs.length}구간)`); } this.done(); }
  preview() { const v = this.pts.concat(this.cur ? [this.cur] : []); return v.length >= 2 ? [ent('LWPOLYLINE', { v: v.map(q => ({ x: q.x, y: q.y, b: 0 })), closed: false, color: 4 })] : []; }
}
C('DISTSUM', 'query', '구간 거리 누적', 'distsum', [], a => new DistSumTool(a));
// 빠른 계산기 - 식 (sin · cos 는 도) · 단위 변환 · 결과를 명령 칸으로
function calcEval(expr) {
  const s = String(expr).replace(/×/g, '*').replace(/÷/g, '/').replace(/\^/g, '**').replace(/π|pi/gi, 'PI');
  if (!/^[0-9+\-*/().,\s%A-Za-z_]*$/.test(s)) throw new Error('쓸 수 없는 글자');
  const ok = ['sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'atan2', 'sqrt', 'abs', 'round', 'floor', 'ceil', 'log', 'ln', 'exp', 'min', 'max', 'PI', 'hyp', 'r2d', 'd2r', 'pow'];
  for (const w of s.match(/[A-Za-z_]+/g) || []) if (!ok.includes(w)) throw new Error(`'${w}' 를 모릅니다`);
  const F = { sin: a => Math.sin(a * D2R), cos: a => Math.cos(a * D2R), tan: a => Math.tan(a * D2R), asin: x => Math.asin(x) * R2D, acos: x => Math.acos(x) * R2D, atan: x => Math.atan(x) * R2D, atan2: (y, x) => Math.atan2(y, x) * R2D,
    sqrt: Math.sqrt, abs: Math.abs, round: (x, d) => d ? Math.round(x * 10 ** d) / 10 ** d : Math.round(x), floor: Math.floor, ceil: Math.ceil, log: Math.log10, ln: Math.log, exp: Math.exp, min: Math.min, max: Math.max, PI: Math.PI, hyp: Math.hypot, r2d: x => x * R2D, d2r: x => x * D2R, pow: Math.pow };
  return Function(...Object.keys(F), '"use strict"; return (' + s + ');')(...Object.values(F));
}
HJ.calcEval = calcEval;
function quickCalc(app) {
  const hist = app.settings.calcHist || [];
  app.sheet('빠른 계산기', `<div class="fld"><input id="qcIn" placeholder="예: 25.4*3 + sqrt(2) · sin(30) · 2^10" autocomplete="off"></div><p id="qcOut" style="font-size:22px;margin:6px 0"><b>&nbsp;</b></p>
    <div class="btnrow">${['7', '8', '9', '/', 'sin(', '4', '5', '6', '*', 'cos(', '1', '2', '3', '-', 'sqrt(', '0', '.', '(', ')', '+', 'π', '^'].map(k => `<button class="btn" data-k="${k}">${k}</button>`).join('')}</div>
    <p class="note">각도는 도(°). 쓸 수 있는 것: sin cos tan asin acos atan sqrt abs round log ln exp min max hyp(a,b) pow π. inch = 25.4</p><div class="mlist" id="qcH">${hist.slice(-8).reverse().map(h => `<button class="mi" data-h="${esc(h[0])}"><span>${esc(h[0])}</span><small>= ${esc(h[1])}</small></button>`).join('')}</div>`,
    [['결과를 명령 칸에', '', () => { const v = document.getElementById('qcOut').dataset.v; if (v) { const pi = document.getElementById('pInput'); pi.value = v; pi.focus(); } }], ['닫기', 'pri']]);
  const i = document.getElementById('qcIn'), o = document.getElementById('qcOut');
  const run = () => { try { const v = calcEval(i.value.replace(/inch/gi, '*25.4')); if (typeof v !== 'number' || !isFinite(v)) throw new Error('값 아님'); const s = String(Math.round(v * 1e10) / 1e10); o.innerHTML = '<b>= ' + esc(s) + '</b>'; o.dataset.v = s; return s; } catch (e) { o.innerHTML = '<b>&nbsp;</b>'; o.dataset.v = ''; return null; } };
  i.oninput = run; i.onkeydown = e => { if (e.key === 'Enter') { const s = run(); if (s != null) { hist.push([i.value, s]); app.settings.calcHist = hist.slice(-20); app.saveSettings(); } } };
  document.getElementById('shBody').onclick = e => { const b = e.target.closest('[data-k]'), h = e.target.closest('[data-h]'); if (b) { i.value += b.dataset.k; run(); } if (h) { i.value = h.dataset.h; run(); } };
  setTimeout(() => i.focus(), 60);
}
A('QUICKCALC', 'query', '빠른 계산기', 'quickcalc', ['QC', 'CAL'], quickCalc, { noDoc: true, keep: true });
// 도면 비교 - 열린 다른 도면과 (개정 전 · 후)
function geomKey(e) { const k = HJ.Edit3.entKey(Object.assign({}, e, { layer: '', color: 0, lt: '' })); return k ? k.replace(/^\|0\|\|/, '') : null; }
function dwgCompare(app) {
  const others = app.docs.filter(d => d !== app.doc); if (!others.length) { app.toast('비교할 도면을 하나 더 열어 주세요 (개정 전 도면)'); return; }
  HJ.UI.choose(app, '도면 비교 - 개정 전 도면 고르기', others.map((d, i) => [i, d.name, `객체 ${d.ents.length}개`]), i => {
    const old = others[i], cur = app.doc, ko = new Map(), kc = new Map();
    for (const e of old.ents) { const k = geomKey(e); if (k) ko.set(k, e); }
    for (const e of cur.ents) { const k = geomKey(e); if (k) kc.set(k, e); }
    const added = [...kc].filter(([k]) => !ko.has(k)).map(x => x[1]), removed = [...ko].filter(([k]) => !kc.has(k)).map(x => x[1]);
    app.sheet('도면 비교', `<p>지금 도면 <b>${esc(cur.name)}</b> ↔ 개정 전 <b>${esc(old.name)}</b></p><p style="font-size:18px">새로 생김 (또는 바뀜) <b style="color:#4cb050">${added.length}</b>개 · 없어짐 <b style="color:#ef5350">${removed.length}</b>개</p><p class="note">[표시] 하면 새로 생긴 것을 고르고, 없어진 것을 빨간 점선으로 'HJ_비교_삭제' 레이어에 넣습니다 (실행취소 · 레이어 끄기로 숨김).</p>`,
      [['닫기', ''], ['표시', 'pri', () => {
        cur.begin('도면 비교'); cur.addLayer('HJ_비교_삭제', { color: 1, lt: 'DASHED' });
        for (const e of removed) { if (e.t === 'DIMENSION' || e.t === 'INSERT') continue; const c = HJ.clone(e); c.id = 0; delete c.h; c.layer = 'HJ_비교_삭제'; c.color = 256; c.lt = 'BYLAYER'; cur.add(c); }
        cur.commit(); app.sel.clear(); added.forEach(e => app.sel.add(e.id)); app.afterSel(); app.renderLayers(); app.redraw(true);
      }]]);
  });
}
A('DWGCOMPARE', 'query', '도면 비교', 'dwgcompare', ['COMPARE'], dwgCompare);
// 질량 · 부피 (닫힌 영역 → 면적 · 둘레 · 무게중심 · 단면 2차 모멘트, 두께 × 밀도 → 무게)
function regionProps(e) {
  let pts; if (e.t === 'CIRCLE') { const A = Math.PI * e.r * e.r, I = Math.PI * e.r ** 4 / 4; return { A, Lp: TAU * e.r, c: e.c, Ix: I, Iy: I }; }
  pts = HJ.outlinePts(e); if (pts.length < 3) return null;
  let A = 0, cx = 0, cy = 0, Ixx = 0, Iyy = 0;
  for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length], c = p.x * q.y - q.x * p.y; A += c; cx += (p.x + q.x) * c; cy += (p.y + q.y) * c; Ixx += (p.y * p.y + p.y * q.y + q.y * q.y) * c; Iyy += (p.x * p.x + p.x * q.x + q.x * q.x) * c; }
  A /= 2; cx /= 6 * A; cy /= 6 * A; Ixx = Ixx / 12; Iyy = Iyy / 12; const sA = Math.abs(A), sg = Math.sign(A);
  return { A: sA, Lp: HJ.entLength(e), c: P(cx, cy), Ix: sg * Ixx - sA * cy * cy, Iy: sg * Iyy - sA * cx * cx };
}
HJ.regionProps = regionProps;
class MassTool extends SelTool {
  selected(ents) {
    const closed = ents.filter(e => e.t === 'CIRCLE' || ((e.t === 'LWPOLYLINE' || e.t === 'SPLINE' || e.t === 'ELLIPSE') && (e.closed || e.t === 'ELLIPSE')));
    if (!closed.length) { this.app.toast('닫힌 폴리선 · 원을 골라 주세요 (구멍은 작은 쪽을 함께 고름)'); this.done(); return; }
    const rs = closed.map(regionProps).filter(Boolean).sort((a, b) => b.A - a.A), outer = rs[0], holes = rs.slice(1).filter(r => HJ.inPoly(r.c, HJ.outlinePts(closed.find(e => regionProps(e).A === outer.A))));
    const A = outer.A - holes.reduce((s, h) => s + h.A, 0), c = P((outer.c.x * outer.A - holes.reduce((s, h) => s + h.c.x * h.A, 0)) / A, (outer.c.y * outer.A - holes.reduce((s, h) => s + h.c.y * h.A, 0)) / A);
    const s = this.app.settings.mass || { t: 10, rho: 7.85, rev: false };
    form(this.app, '질량 · 부피', [['t', '두께 (mm, 돌출)', s.t], ['rho', '밀도 (g/cm³, 철 7.85 · 알루미늄 2.7 · 스테인리스 7.93 · 티타늄 4.51)', s.rho], ['rev', '회전체로 (X 축 = 고른 영역 아래쪽 y = 0 기준 회전)', s.rev, 'c']], v => {
      this.app.settings.mass = v; this.app.saveSettings();
      const vol = v.rev ? A * TAU * Math.abs(c.y) : A * (v.t || 0), mass = vol / 1000 * (v.rho || 0);
      this.app.info('질량 · 부피', `면적: ${HJ.fmt(A, 4)} mm²${holes.length ? ` (구멍 ${holes.length}개 뺌)` : ''}\n둘레(바깥): ${HJ.fmt(outer.Lp, 4)} mm\n무게중심: ${HJ.fmt(c.x, 4)}, ${HJ.fmt(c.y, 4)}\n단면 2차 모멘트 (중심, 바깥 영역): Ix ${HJ.fmt(outer.Ix, 2)} · Iy ${HJ.fmt(outer.Iy, 2)} mm⁴\n\n부피: ${HJ.fmt(vol, 3)} mm³ (${HJ.fmt(vol / 1000, 4)} cm³)\n무게: ${HJ.fmt(mass, 4)} g (${HJ.fmt(mass / 1000, 5)} kg)${v.rev ? '\n(회전체: 파푸스 정리 - 영역 × 무게중심이 도는 거리)' : ''}`);
    });
    this.app.clearSel(); this.done();
  }
}
C('MASS', 'query', '질량 · 부피', 'mass', ['MASSPROP'], a => new MassTool(a));

// ================================================================== 보기
HJ.vhPush = (app, v) => { const d = app.doc; if (!d) return; const h = d._vh || (d._vh = []), s = Object.assign({}, v || app.view); const t = h[h.length - 1]; if (t && Math.abs(t.k - s.k) < 1e-12 && Math.abs(t.cx - s.cx) < 1e-9 && Math.abs(t.cy - s.cy) < 1e-9) return; h.push(s); if (h.length > 30) h.shift(); };
A('ZOOMPREV', 'view', '이전 화면', 'zoomprev', ['ZP'], app => { const h = app.doc._vh; if (!h || !h.length) { app.toast('이전 화면이 없습니다'); return; } Object.assign(app.view, h.pop()); app.needBase = app.needOver = true; app.redraw(true); }, { keep: true });
class ZoomTool extends Tool {
  prompt() { return { t: this.pts.length ? '반대쪽 구석' : '확대할 창의 첫 구석 (또는 배율 숫자: 2 = 2배)', opts: [['E', '전체'], ['P', '이전'], ['S', '배율']], inp: this.pts.length ? 'pt' : 'num' }; }
  option(k) { if (k === 'E') { this.app.fit(); this.done(); } if (k === 'P') { this.done(); this.app.command('ZOOMPREV'); } if (k === 'S') this.app.ask('배율 (2 = 2배 확대, 0.5 = 반으로)', '2', v => this.input(v)); }
  input(s) { const f = NUM(s); if (!(f > 0)) return false; HJ.vhPush(this.app); this.app.zoomAt(this.app.W / 2, this.app.H / 2, f); this.app.needBase = true; this.done(); return true; }
  point(p) {
    if (!this.pts.length) { this.pts.push(P(p.x, p.y)); return; }
    const a = this.pts[0], w = Math.abs(p.x - a.x), h = Math.abs(p.y - a.y); if (w < 1e-9 || h < 1e-9) return;
    HJ.vhPush(this.app); const v = this.app.view; v.cx = (a.x + p.x) / 2; v.cy = (a.y + p.y) / 2; v.k = Math.min(this.app.W / w, this.app.H / h) * 0.95; this.app.needBase = this.app.needOver = true; this.done();
  }
  preview() { if (!this.pts.length || !this.cur) return []; const a = this.pts[0], b = this.cur; return [ent('LWPOLYLINE', { closed: true, color: 4, v: [a, P(b.x, a.y), b, P(a.x, b.y)].map(q => ({ x: q.x, y: q.y, b: 0 })) })]; }
}
C('ZOOM', 'view', '확대 (창)', 'zoom', ['ZW'], a => new ZoomTool(a));
A('REGEN', 'view', '다시 그리기', 'regen', ['RE'], app => { const d = app.doc; for (const e of d.ents) { HJ.touch(e); if (e.t === 'DIMENSION' && (!e.blk || !d.blocks.has(e.blk))) HJ.Dim.regen(d, e, true); } for (const b of d.blocks.values()) HJ.blockChanged && HJ.blockChanged(b); app.redraw(true); app.toast('다시 그렸습니다'); }, { keep: true });
A('VIEWRES', 'view', '선 해상도', 'viewres', [], app => form(app, '선 해상도', [['n', '타원 · 스플라인 나누는 수 배율 (1 = 기본, 2 = 더 매끄럽게)', app.settings.curveRes || 1]], v => { if (v.n > 0) { app.settings.curveRes = v.n; HJ.curveRes = v.n; app.saveSettings(); app.doc.ents.forEach(HJ.touch); app.redraw(true); } }, { head: '원 · 호는 늘 매끄럽게 그립니다 (화면 해상도대로). 타원 · 스플라인만 나누는 수를 바꿉니다.' }));
A('SCREENSET', 'view', '화면 설정', 'screenset', [], app => {
  const s = app.settings;
  form(app, '화면 설정', [['dark', '배경', s.dark ? 'dark' : 'light', 's', [['dark', '검정 (어두운 화면)'], ['light', '흰색']]], ['loupe', '찍을 때 확대경', s.loupe, 'c'], ['lw', '선 굵기 보이기', s.lw, 'c'], ['grid', '그리드 보이기', s.grid, 'c'], ['gridStep', '그리드 간격', s.gridStep || 10], ['gridSnap', '그리드에 붙기', !!s.gridSnap, 'c']], v => {
    s.dark = v.dark === 'dark'; s.loupe = v.loupe; s.lw = v.lw; s.grid = v.grid; if (v.gridStep > 0) s.gridStep = v.gridStep; s.gridSnap = v.gridSnap; app.saveSettings(); app.doc && app.doc.ents.forEach(HJ.touch); app.redraw(true);
  });
}, { noDoc: true, keep: true });
A('OSNAP', 'view', '객체 스냅', 'osnap', ['OS'], app => app.snapSettings(), { noDoc: true, keep: true });
A('GRIPSET', 'view', '그립 설정', 'gripset', [], app => form(app, '그립 (손잡이) 설정', [['px', '그립 크기 (화면 점, 기본 10)', app.settings.gripPx || 10]], v => { if (v.px >= 6 && v.px <= 30) { app.settings.gripPx = v.px; app.saveSettings(); app.needOver = true; app.redraw(); } }), { noDoc: true, keep: true });
HJ.Misc3 = { entInfo, calcEval, regionProps };
})();
