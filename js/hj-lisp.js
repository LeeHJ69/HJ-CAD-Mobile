/* HJ-CAD Mobile - LISP 실행기 (APPLOAD · LISP 창 · c: 명령)
   Ver 2.00 (2026-12-31 최초 작성) 작성자: Lee Ho Jeong
   데스크톱판 hjcad_lisp · hjcad_lisp_cad 의 핵심을 옮김 - 다른 CAD 용으로 쓴 LISP(*.lsp)를 읽어 실행
   읽기 : 괄호 식 · 'quote · "문자열"(\n \t \" \\ \e \nnn) · ; 주석 · ;| 여러 줄 주석 |; · (a . b) 점 쌍
   값   : 정수 · 실수 · 문자열 · 기호(대소문자 구분 없음) · 목록 · 점 쌍 · nil · T · 함수 · 객체 이름 · 선택 세트
   실행 : 동적 범위 (defun 의 / 뒤 지역 변수) · *error* 처리기 · vl-catch-all-apply · Esc 로 멈춤 (Function cancelled)
   CAD  : entget · entmod · entmake · entdel · entlast · entnext · entsel · ssget (X · 필터 · I · L · W · C) · ssname · sslength ·
          getpoint · getcorner · getdist · getangle · getreal · getint · getstring · getkword · initget · getvar · setvar · tblsearch ·
          command (LINE · PLINE · CIRCLE · ARC · RECTANG · POINT · TEXT · ERASE · MOVE · COPY · ROTATE · SCALE · MIRROR · CHPROP ·
          LAYER · ZOOM · DIMLINEAR · DIMALIGNED · REGEN · REDRAW · UNDO · OSNAP)
   보안 : 파일 쓰기 · 지우기 · 다른 프로그램 실행 · 레지스트리 함수는 없음 */
(function () {
'use strict';
const HJ = window.HJ; const { P, dist } = HJ.V;
const D2R = Math.PI / 180;

// ================================================================== 값
class Sym { constructor(n) { this.n = n; } toString() { return this.n; } }
const SYMS = new Map(); const S = n => { const u = String(n).toUpperCase(); let s = SYMS.get(u); if (!s) { s = new Sym(u); SYMS.set(u, s); } return s; };
const T = S('T'), NIL = null, QUOTE = S('QUOTE');
class Pair { constructor(a, d) { this.car = a; this.cdr = d; } }
class Real { constructor(v) { this.v = v; } }
class Ename { constructor(id) { this.id = id; } }
class SS { constructor(ids) { this.ids = ids || []; } }
class Lambda { constructor(params, locals, body, name) { this.params = params; this.locals = locals; this.body = body; this.name = name || 'lambda'; } }
class Builtin { constructor(name, f, lazy) { this.name = name; this.f = f; this.lazy = !!lazy; } }
class LispError extends Error { constructor(m, cancel) { super(m); this.cancel = !!cancel; } }
class CatchErr { constructor(m) { this.msg = m; } }
const isNum = x => typeof x === 'number' || x instanceof Real;
const nv = x => x instanceof Real ? x.v : x;
const R = v => new Real(v);
const isList = x => x === null || Array.isArray(x);
const truthy = x => !(x == null || (Array.isArray(x) && !x.length));
const lst = a => (a && a.length ? a : null);
const toArr = x => x == null ? [] : Array.isArray(x) ? x : x instanceof Pair ? [x.car, x.cdr] : [x];
const err = m => { throw new LispError(m); };
const need = (x, k, fn) => { const ok = k === 'num' ? isNum(x) : k === 'str' ? typeof x === 'string' : k === 'list' ? isList(x) || x instanceof Pair : k === 'sym' ? x instanceof Sym : k === 'int' ? typeof x === 'number' && Number.isInteger(x) : true; if (!ok) err(`bad argument type: ${k === 'num' ? 'numberp' : k === 'str' ? 'stringp' : k === 'list' ? 'listp' : k === 'int' ? 'fixnump' : 'symbolp'}: ${fmt(x, true)}`); return x; };
const pt = x => { const a = toArr(x); if (a.length < 2 || !isNum(a[0]) || !isNum(a[1])) err('bad argument type: point: ' + fmt(x, true)); return P(nv(a[0]), nv(a[1])); };
const lpt = (p, z) => [R(p.x), R(p.y), R(z || 0)];
const isPt = x => Array.isArray(x) && (x.length === 2 || x.length === 3) && x.every(isNum);

// ================================================================== 읽기
function read(src) {
  const s = String(src), out = []; let i = 0;
  const ws = () => { for (;;) { while (i < s.length && /\s/.test(s[i])) i++; if (s[i] === ';') { if (s[i + 1] === '|') { const j = s.indexOf('|;', i + 2); i = j < 0 ? s.length : j + 2; } else { while (i < s.length && s[i] !== '\n') i++; } continue; } break; } };
  const atom = tok => {
    if (/^[-+]?\d+$/.test(tok)) { const v = parseInt(tok, 10); return Math.abs(v) < 2147483648 ? v : R(v); }
    if (/^[-+]?(\d+\.\d*|\.\d+|\d+)([eE][-+]?\d+)?$/.test(tok)) return R(parseFloat(tok));
    if (tok.toUpperCase() === 'NIL') return null;
    return S(tok);
  };
  const one = () => {
    ws(); if (i >= s.length) return undefined;
    const c = s[i];
    if (c === '(') {
      i++; const a = []; let dot = undefined;
      for (;;) { ws(); if (i >= s.length) err('괄호가 닫히지 않았습니다 (malformed list)'); if (s[i] === ')') { i++; break; } if (s[i] === '.' && /[\s()]/.test(s[i + 1] || ' ') && a.length) { i++; dot = one(); ws(); if (s[i] === ')') i++; break; } a.push(one()); }
      if (dot !== undefined) { if (isList(dot)) return lst(a.concat(toArr(dot))); if (a.length === 1) return new Pair(a[0], dot); return a.concat([dot]); }   // (a b . c) 는 드물어 (a b c) 로
      return lst(a);
    }
    if (c === ')') { i++; return one(); }
    if (c === "'") { i++; return [QUOTE, one()]; }
    if (c === '"') {
      i++; let t = '';
      while (i < s.length && s[i] !== '"') { if (s[i] === '\\') { i++; const e = s[i]; if (e === 'n') t += '\n'; else if (e === 't') t += '\t'; else if (e === 'r') t += '\r'; else if (e === 'e') t += '\x1b'; else if (/[0-7]/.test(e)) { let o = ''; while (o.length < 3 && /[0-7]/.test(s[i])) o += s[i++]; i--; t += String.fromCharCode(parseInt(o, 8)); } else t += e; i++; } else t += s[i++]; }
      i++; return t;
    }
    let j = i; while (j < s.length && !/[\s()'";]/.test(s[j])) j++;
    const tok = s.slice(i, j); i = j; return atom(tok);
  };
  for (;;) { const x = one(); if (x === undefined) break; out.push(x); }
  return out;
}

// ================================================================== 출력 형식
function fmtReal(v) { if (!isFinite(v)) return v > 0 ? '1.#INF' : v < 0 ? '-1.#INF' : '-1.#IND'; let s = (+v.toPrecision(6)).toString(); if (/e/.test(s)) return v.toExponential(5).replace(/\.?0+e/, 'e'); if (!s.includes('.')) s += '.0'; return s; }
function fmt(x, quoteStr) {
  if (x === null) return 'nil';
  if (x === undefined) return 'nil';
  if (typeof x === 'number') return String(x);
  if (x instanceof Real) return fmtReal(x.v);
  if (typeof x === 'string') return quoteStr ? '"' + x.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n').replace(/\t/g, '\\t') + '"' : x;
  if (x instanceof Sym) return x.n;
  if (x instanceof Pair) return `(${fmt(x.car, true)} . ${fmt(x.cdr, true)})`;
  if (Array.isArray(x)) { if (x[0] === QUOTE && x.length === 2) return "'" + fmt(x[1], true); return '(' + x.map(e => fmt(e, true)).join(' ') + ')'; }
  if (x instanceof Ename) return `<Entity name: ${(0x7ff6a0000000 + x.id * 16).toString(16)}>`;
  if (x instanceof SS) return `<Selection set: ${x.ids.length}>`;
  if (x instanceof Lambda) return `#<USUBR @${x.name}>`;
  if (x instanceof Builtin) return `#<SUBR @${x.name}>`;
  if (x instanceof CatchErr) return '#<%catch-all-apply-error%>';
  return String(x);
}
const equal = (a, b, fuzz) => {
  if (isNum(a) && isNum(b)) return Math.abs(nv(a) - nv(b)) <= (fuzz || 0);
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((x, i) => equal(x, b[i], fuzz));
  if (a instanceof Pair && b instanceof Pair) return equal(a.car, b.car, fuzz) && equal(a.cdr, b.cdr, fuzz);
  if (a instanceof Ename && b instanceof Ename) return a.id === b.id;
  return a === b;
};
const eq = (a, b) => (isNum(a) && isNum(b)) ? nv(a) === nv(b) && (a instanceof Real) === (b instanceof Real) : (a instanceof Ename && b instanceof Ename) ? a.id === b.id : a === b || (a === null && Array.isArray(b) && !b.length);
// 와일드카드 (wcmatch): * ? # @ . ~ [..] , 와 ` 이스케이프
function wcRegex(pat) {
  const alts = []; let cur = '', i = 0; const p = String(pat);
  while (i < p.length) { const c = p[i]; if (c === '`') { cur += p[i + 1] || ''; i += 2; continue; } if (c === ',') { alts.push(cur); cur = ''; i++; continue; } cur += c; i++; }
  alts.push(cur);
  const one = a => { let neg = false; if (a[0] === '~') { neg = true; a = a.slice(1); } let r = ''; for (let k = 0; k < a.length; k++) { const c = a[k]; if (c === '*') r += '.*'; else if (c === '?') r += '.'; else if (c === '#') r += '[0-9]'; else if (c === '@') r += '[A-Za-z가-힣]'; else if (c === '.') r += '[^A-Za-z0-9가-힣]'; else if (c === '[') { const j = a.indexOf(']', k); const body = a.slice(k + 1, j < 0 ? a.length : j); r += '[' + (body[0] === '~' ? '^' + body.slice(1) : body).replace(/\\/g, '\\\\') + ']'; k = j < 0 ? a.length : j; } else r += c.replace(/[\\^$+(){}|]/g, '\\$&'); } return { re: new RegExp('^' + r + '$', 'i'), neg }; };
  return alts.map(one);
}
const wcmatch = (s, pat) => { const al = wcRegex(pat); let m = false; for (const a of al) { const t = a.re.test(s); if (a.neg ? !t : t) { m = true; break; } } return m; };

// ================================================================== 해석기
class Interp {
  constructor(host) {
    this.host = host; this.g = new Map(); this.steps = 0; this.stop = false; this.out = []; this.depth = 0;
    this.g.set('PI', R(Math.PI)); this.g.set('T', T); this.g.set('PAUSE', '\\');
    installCore(this);
    if (host) installCad(this, host);
  }
  def(name, f, lazy) { this.g.set(name.toUpperCase(), new Builtin(name.toUpperCase(), f, lazy)); }
  print(s) { this.out.push(s); if (this.host && this.host.onOut) this.host.onOut(s); }
  async evalAll(forms) { let v = null; for (const f of forms) v = await this.eval(f); return v; }
  async eval(x) {
    if (this.stop) throw new LispError('Function cancelled', true);
    if (++this.steps % 5000 === 0) await new Promise(r => setTimeout(r, 0));   // 화면이 멈추지 않게 가끔 쉼
    if (x instanceof Sym) { if (x === T) return T; const v = this.g.get(x.n); return v === undefined ? null : v; }
    if (!Array.isArray(x)) return x;
    const h = x[0];
    if (h instanceof Sym) {
      const sf = SPECIAL[h.n]; if (sf) return sf(this, x);
      const f = this.g.get(h.n); if (!(f instanceof Builtin || f instanceof Lambda)) err(`no function definition: ${h.n}`);
      if (f instanceof Builtin && f.lazy) return f.f(this, x.slice(1));
      const args = []; for (let k = 1; k < x.length; k++) args.push(await this.eval(x[k]));
      return this.apply(f, args);
    }
    const f = await this.eval(h); if (!(f instanceof Builtin || f instanceof Lambda)) err('bad function: ' + fmt(h, true));
    const args = []; for (let k = 1; k < x.length; k++) args.push(await this.eval(x[k]));
    return this.apply(f, args);
  }
  async apply(f, args) {
    if (f instanceof Builtin) return f.f(this, args);
    if (f instanceof Sym) { const g = this.g.get(f.n); if (!g) err('no function definition: ' + f.n); return this.apply(g, args); }
    if (Array.isArray(f) && f[0] instanceof Sym && f[0].n === 'LAMBDA') f = mkLambda(f.slice(1));
    if (!(f instanceof Lambda)) err('bad function: ' + fmt(f, true));
    if (args.length !== f.params.length) err(args.length > f.params.length ? 'too many arguments' : 'too few arguments');
    if (++this.depth > 4000) { this.depth = 0; err('스택이 너무 깊습니다 (끝없는 되부름?)'); }
    const names = f.params.concat(f.locals), saved = names.map(n => [n, this.g.has(n.n) ? this.g.get(n.n) : undefined]);
    f.params.forEach((p, i) => this.g.set(p.n, args[i]));
    f.locals.forEach(p => this.g.set(p.n, null));
    try { let v = null; for (const b of f.body) v = await this.eval(b); return v; }
    finally { this.depth--; for (const [n, v] of saved) { if (v === undefined) this.g.delete(n.n); else this.g.set(n.n, v); } }
  }
}
function mkLambda(rest, name) {
  const plist = toArr(rest[0]), params = [], locals = []; let loc = false;
  for (const p of plist) { if (p instanceof Sym && p.n === '/') { loc = true; continue; } (loc ? locals : params).push(p); }
  return new Lambda(params, locals, rest.slice(1), name);
}
const SPECIAL = {
  QUOTE: (I, x) => x[1] === undefined ? null : x[1],
  FUNCTION: async (I, x) => { const v = x[1]; if (Array.isArray(v) && v[0] instanceof Sym && v[0].n === 'LAMBDA') return mkLambda(v.slice(1)); return v instanceof Sym ? (I.g.get(v.n) || v) : v; },
  SETQ: async (I, x) => { let v = null; for (let k = 1; k < x.length; k += 2) { const s = x[k]; if (!(s instanceof Sym)) err('bad argument type: symbolp: ' + fmt(s, true)); v = x[k + 1] === undefined ? null : await I.eval(x[k + 1]); I.g.set(s.n, v); } return v; },
  DEFUN: (I, x) => { const name = x[1]; if (!(name instanceof Sym)) err('bad function name'); const f = mkLambda(x.slice(2), name.n); I.g.set(name.n, f); if (I.host && name.n.startsWith('C:')) I.host.registerCmd(name.n.slice(2), f); return name; },
  'DEFUN-Q': (I, x) => SPECIAL.DEFUN(I, x),
  LAMBDA: (I, x) => mkLambda(x.slice(1)),
  IF: async (I, x) => truthy(await I.eval(x[1])) ? I.eval(x[2]) : (x.length > 3 ? I.eval(x[3]) : null),
  COND: async (I, x) => { for (const cl of x.slice(1)) { const a = toArr(cl); const t = await I.eval(a[0]); if (truthy(t)) { let v = t; for (const b of a.slice(1)) v = await I.eval(b); return v; } } return null; },
  PROGN: async (I, x) => { let v = null; for (const b of x.slice(1)) v = await I.eval(b); return v; },
  WHILE: async (I, x) => { let v = null; while (truthy(await I.eval(x[1]))) { for (const b of x.slice(2)) v = await I.eval(b); } return v; },
  REPEAT: async (I, x) => { const n = nv(await I.eval(x[1])); let v = null; for (let k = 0; k < n; k++) for (const b of x.slice(2)) v = await I.eval(b); return v; },
  FOREACH: async (I, x) => { const s = x[1], L = toArr(await I.eval(x[2])), old = I.g.has(s.n) ? I.g.get(s.n) : undefined; let v = null; try { for (const e of L) { I.g.set(s.n, e); for (const b of x.slice(3)) v = await I.eval(b); } } finally { if (old === undefined) I.g.delete(s.n); else I.g.set(s.n, old); } return v; },
  AND: async (I, x) => { for (const b of x.slice(1)) if (!truthy(await I.eval(b))) return null; return T; },
  OR: async (I, x) => { for (const b of x.slice(1)) if (truthy(await I.eval(b))) return T; return null; },
};
function arith(op, a) {
  if (!a.length) return op === '*' ? 0 : 0;
  a.forEach(x => need(x, 'num'));
  const real = a.some(x => x instanceof Real);
  let v = nv(a[0]);
  if (a.length === 1) { if (op === '-') v = -v; if (op === '/') v = real ? 1 / v : Math.trunc(1 / v); return real ? R(v) : v; }
  for (const x of a.slice(1)) { const y = nv(x); if (op === '+') v += y; else if (op === '-') v -= y; else if (op === '*') v *= y; else { if (y === 0) err('divide by zero'); v = real ? v / y : Math.trunc(v / y); } }
  return real ? R(v) : v;
}
function rtos(v, mode, prec) {
  prec = prec == null ? 4 : prec; mode = mode == null ? 2 : mode;
  if (mode === 1) return v.toExponential(prec).replace('e', 'E').replace(/E\+?(-?)(\d)$/, 'E$10$2');
  if (mode === 4 || mode === 3) { const inch = v; const ft = Math.trunc(inch / 12), r = +(inch - ft * 12).toFixed(prec); return mode === 4 ? `${ft}'-${r}"` : `${ft}'-${r}"`; }
  return (+v).toFixed(prec);
}
function angtos(a, mode, prec) { prec = prec == null ? 4 : prec; mode = mode || 0; const d = HJ.V.normD(a / D2R); if (mode === 3) return (((a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)).toFixed(prec) + 'r'; if (mode === 2) return (d * 400 / 360).toFixed(prec) + 'g'; if (mode === 1) { const D = Math.floor(d), m = Math.floor((d - D) * 60), s = ((d - D) * 60 - m) * 60; return `${D}d${m}'${s.toFixed(Math.max(0, prec - 4))}"`; } return d.toFixed(prec); }
function distof(s) { s = String(s).trim(); const v = parseFloat(s); if (!isFinite(v)) return null; return R(v); }
function installCore(I) {
  const d = (n, f) => I.def(n, (Ix, a) => f(a, Ix));
  d('+', a => arith('+', a)); d('-', a => arith('-', a)); d('*', a => a.length ? arith('*', a) : 0); d('/', a => arith('/', a));
  d('1+', a => isNum(need(a[0], 'num')) && a[0] instanceof Real ? R(a[0].v + 1) : a[0] + 1); d('1-', a => a[0] instanceof Real ? R(a[0].v - 1) : need(a[0], 'num') - 1);
  d('ABS', a => a[0] instanceof Real ? R(Math.abs(a[0].v)) : Math.abs(need(a[0], 'num'))); d('MINUSP', a => nv(a[0]) < 0 ? T : null); d('ZEROP', a => nv(a[0]) === 0 ? T : null);
  d('MAX', a => { const r = a.some(x => x instanceof Real), v = Math.max(...a.map(nv)); return r ? R(v) : v; }); d('MIN', a => { const r = a.some(x => x instanceof Real), v = Math.min(...a.map(nv)); return r ? R(v) : v; });
  d('REM', a => { const r = a.some(x => x instanceof Real); let v = nv(a[0]); for (const x of a.slice(1)) v = v % nv(x); return r ? R(v) : v; });
  d('FIX', a => Math.trunc(nv(need(a[0], 'num')))); d('FLOAT', a => R(nv(need(a[0], 'num'))));
  d('SQRT', a => R(Math.sqrt(nv(a[0])))); d('SIN', a => R(Math.sin(nv(a[0])))); d('COS', a => R(Math.cos(nv(a[0])))); d('EXP', a => R(Math.exp(nv(a[0])))); d('LOG', a => R(Math.log(nv(a[0]))));
  d('ATAN', a => R(a.length > 1 ? Math.atan2(nv(a[0]), nv(a[1])) : Math.atan(nv(a[0])))); d('EXPT', a => { const v = Math.pow(nv(a[0]), nv(a[1])); return (a[0] instanceof Real || a[1] instanceof Real) ? R(v) : v; });
  d('GCD', a => { let x = Math.abs(a[0]), y = Math.abs(a[1]); while (y) [x, y] = [y, x % y]; return x; }); d('LOGAND', a => a.reduce((s, v) => s & v, -1)); d('LOGIOR', a => a.reduce((s, v) => s | v, 0)); d('~', a => ~a[0]); d('LSH', a => a[1] >= 0 ? a[0] << a[1] : a[0] >> -a[1]);
  d('BOOLE', a => { const op = a[0]; let v = a[1]; for (const y of a.slice(2)) { let r = 0; for (let b = 0; b < 32; b++) { const i = ((v >> b) & 1) * 2 + ((y >> b) & 1); if ((op >> (3 - i)) & 1) r |= 1 << b; } v = r; } return v; });
  d('=', a => a.slice(1).every((x, i) => (isNum(x) ? nv(x) === nv(a[i]) : x === a[i])) ? T : null);
  d('/=', a => a.slice(1).every((x, i) => (isNum(x) ? nv(x) !== nv(a[i]) : x !== a[i])) ? T : null);
  const cmp = f => a => a.slice(1).every((x, i) => { const p = a[i]; return typeof p === 'string' ? f(p < x ? -1 : p > x ? 1 : 0) : f(nv(p) - nv(x)); }) ? T : null;
  d('<', cmp(c => c < 0)); d('>', cmp(c => c > 0)); d('<=', cmp(c => c <= 0)); d('>=', cmp(c => c >= 0));
  d('EQ', a => eq(a[0], a[1]) ? T : null); d('EQUAL', a => equal(a[0], a[1], a[2] != null ? nv(a[2]) : 0) ? T : null); d('NOT', a => truthy(a[0]) ? null : T); d('NULL', a => truthy(a[0]) ? null : T);
  d('ATOM', a => (Array.isArray(a[0]) && a[0].length) || a[0] instanceof Pair ? null : T); d('LISTP', a => isList(a[0]) || a[0] instanceof Pair ? T : null); d('NUMBERP', a => isNum(a[0]) ? T : null);
  d('BOUNDP', a => a[0] instanceof Sym && I.g.get(a[0].n) != null ? T : null); d('VL-SYMBOLP', a => a[0] instanceof Sym ? T : null);
  d('TYPE', a => { const x = a[0]; if (x === null) return null; return S(typeof x === 'number' ? 'INT' : x instanceof Real ? 'REAL' : typeof x === 'string' ? 'STR' : x instanceof Sym ? 'SYM' : Array.isArray(x) || x instanceof Pair ? 'LIST' : x instanceof Ename ? 'ENAME' : x instanceof SS ? 'PICKSET' : x instanceof Lambda ? 'USUBR' : 'SUBR'); });
  d('LIST', a => lst(a.slice())); d('CONS', a => isList(a[1]) ? [a[0]].concat(toArr(a[1])) : new Pair(a[0], a[1]));
  const car = x => x instanceof Pair ? x.car : Array.isArray(x) ? x[0] : x === null ? null : err('bad argument type: consp: ' + fmt(x, true));
  const cdr = x => x instanceof Pair ? x.cdr : Array.isArray(x) ? (x.length > 1 ? x.slice(1) : null) : x === null ? null : err('bad argument type: consp: ' + fmt(x, true));
  d('CAR', a => car(a[0])); d('CDR', a => cdr(a[0]));
  for (const nm of ['CAAR', 'CADR', 'CDAR', 'CDDR', 'CAAAR', 'CAADR', 'CADAR', 'CADDR', 'CDAAR', 'CDADR', 'CDDAR', 'CDDDR', 'CADDDR']) { const ops = nm.slice(1, -1).split('').reverse(); d(nm, a => ops.reduce((v, o) => o === 'A' ? car(v) : cdr(v), a[0])); }
  d('LAST', a => { const x = toArr(a[0]); return x.length ? x[x.length - 1] : null; }); d('NTH', a => { const x = toArr(a[1]); return a[0] < x.length ? x[a[0]] : null; });
  d('LENGTH', a => toArr(a[0]).length); d('REVERSE', a => lst(toArr(a[0]).slice().reverse())); d('APPEND', a => lst([].concat(...a.map(toArr))));
  d('MEMBER', a => { const x = toArr(a[1]); const i = x.findIndex(y => equal(y, a[0])); return i < 0 ? null : x.slice(i); });
  d('ASSOC', a => toArr(a[1]).find(e => equal(car(e), a[0])) || null);
  d('SUBST', a => { const rep = x => equal(x, a[1]) ? a[0] : Array.isArray(x) ? x.map(rep) : x instanceof Pair ? new Pair(rep(x.car), rep(x.cdr)) : x; return rep(a[2]); });
  d('VL-REMOVE', a => lst(toArr(a[1]).filter(x => !equal(x, a[0])))); d('VL-POSITION', a => { const i = toArr(a[1]).findIndex(x => equal(x, a[0])); return i < 0 ? null : i; });
  d('VL-LIST*', a => { const l = a[a.length - 1]; return isList(l) ? lst(a.slice(0, -1).concat(toArr(l))) : a.length === 2 ? new Pair(a[0], a[1]) : a; });
  d('VL-SORT', async (a, Ix) => { const x = toArr(a[0]).slice(), f = a[1], out = []; for (const e of x) { let k = 0; while (k < out.length && truthy(await Ix.apply(f, [out[k], e]))) k++; out.splice(k, 0, e); } return lst(out); });
  d('VL-SORT-I', async (a, Ix) => { const x = toArr(a[0]), idx = x.map((_, i) => i), out = []; for (const i of idx) { let k = 0; while (k < out.length && truthy(await Ix.apply(a[1], [x[out[k]], x[i]]))) k++; out.splice(k, 0, i); } return lst(out); });
  d('MAPCAR', async (a, Ix) => { const ls = a.slice(1).map(toArr), n = Math.min(...ls.map(l => l.length)), out = []; for (let i = 0; i < n; i++) out.push(await Ix.apply(a[0], ls.map(l => l[i]))); return lst(out); });
  d('APPLY', (a, Ix) => Ix.apply(a[0], toArr(a[1]))); d('EVAL', (a, Ix) => Ix.eval(a[0])); d('READ', a => { const r = read(a[0] || ''); return r.length ? r[0] : null; });
  d('VL-MEMBER-IF', async (a, Ix) => { const x = toArr(a[1]); for (let i = 0; i < x.length; i++) if (truthy(await Ix.apply(a[0], [x[i]]))) return x.slice(i); return null; });
  d('VL-REMOVE-IF', async (a, Ix) => { const o = []; for (const e of toArr(a[1])) if (!truthy(await Ix.apply(a[0], [e]))) o.push(e); return lst(o); });
  d('VL-REMOVE-IF-NOT', async (a, Ix) => { const o = []; for (const e of toArr(a[1])) if (truthy(await Ix.apply(a[0], [e]))) o.push(e); return lst(o); });
  d('VL-SOME', async (a, Ix) => { const ls = a.slice(1).map(toArr), n = Math.min(...ls.map(l => l.length)); for (let i = 0; i < n; i++) { const v = await Ix.apply(a[0], ls.map(l => l[i])); if (truthy(v)) return v; } return null; });
  d('VL-EVERY', async (a, Ix) => { const ls = a.slice(1).map(toArr), n = Math.min(...ls.map(l => l.length)); for (let i = 0; i < n; i++) if (!truthy(await Ix.apply(a[0], ls.map(l => l[i])))) return null; return T; });
  d('VL-CATCH-ALL-APPLY', async (a, Ix) => { try { return await Ix.apply(a[0], toArr(a[1])); } catch (e) { if (e.cancel) throw e; return new CatchErr(e.message); } });
  d('VL-CATCH-ALL-ERROR-P', a => a[0] instanceof CatchErr ? T : null); d('VL-CATCH-ALL-ERROR-MESSAGE', a => a[0] instanceof CatchErr ? a[0].msg : '');
  d('VL-CONSP', a => (Array.isArray(a[0]) && a[0].length) || a[0] instanceof Pair ? T : null);
  // 문자열
  d('STRCAT', a => a.map(x => need(x, 'str')).join('')); d('STRLEN', a => a.reduce((s, x) => s + String(x).length, 0));
  d('SUBSTR', a => { const s = need(a[0], 'str'), st = need(a[1], 'int') - 1; return a[2] == null ? s.slice(st) : s.substr(st, a[2]); });
  d('STRCASE', a => truthy(a[1]) ? String(a[0]).toLowerCase() : String(a[0]).toUpperCase());
  d('ITOA', a => String(need(a[0], 'int'))); d('ATOI', a => { const v = parseInt(String(a[0]), 10); return isFinite(v) ? v : 0; }); d('ATOF', a => R(parseFloat(String(a[0])) || 0));
  d('RTOS', a => rtos(nv(need(a[0], 'num')), a[1], a[2])); d('ANGTOS', a => angtos(nv(a[0]), a[1], a[2])); d('DISTOF', a => distof(a[0]));
  d('ANGTOF', a => { const s = String(a[0]).trim(), m = a[1] || 0; if (m === 3) return R(parseFloat(s)); if (m === 1) { const r = /(-?\d+(?:\.\d+)?)d(?:(\d+(?:\.\d+)?)')?(?:(\d+(?:\.\d+)?)")?/.exec(s); if (!r) return null; return R((+r[1] + (+r[2] || 0) / 60 + (+r[3] || 0) / 3600) * D2R); } const v = parseFloat(s); return isFinite(v) ? R((m === 2 ? v * 0.9 : v) * D2R) : null; });
  d('CHR', a => String.fromCharCode(a[0])); d('ASCII', a => String(a[0]).length ? String(a[0]).charCodeAt(0) : 0); d('WCMATCH', a => wcmatch(a[0], a[1]) ? T : null);
  d('VL-STRING-SEARCH', a => { const i = String(a[1]).indexOf(String(a[0]), a[2] || 0); return i < 0 ? null : i; });
  d('VL-STRING-SUBST', a => { const s = String(a[2]), i = s.indexOf(String(a[1]), a[3] || 0); return i < 0 ? s : s.slice(0, i) + a[0] + s.slice(i + String(a[1]).length); });
  d('VL-STRING-TRIM', a => { const set = String(a[0]); let s = String(a[1]); while (s && set.includes(s[0])) s = s.slice(1); while (s && set.includes(s[s.length - 1])) s = s.slice(0, -1); return s; });
  d('VL-STRING-LEFT-TRIM', a => { const set = String(a[0]); let s = String(a[1]); while (s && set.includes(s[0])) s = s.slice(1); return s; });
  d('VL-STRING-RIGHT-TRIM', a => { const set = String(a[0]); let s = String(a[1]); while (s && set.includes(s[s.length - 1])) s = s.slice(0, -1); return s; });
  d('VL-STRING-TRANSLATE', a => String(a[2]).split('').map(c => { const i = String(a[0]).indexOf(c); return i < 0 ? c : String(a[1])[i] || c; }).join(''));
  d('VL-STRING->LIST', a => lst(String(a[0]).split('').map(c => c.charCodeAt(0)))); d('VL-LIST->STRING', a => toArr(a[0]).map(c => String.fromCharCode(c)).join(''));
  d('VL-PRINC-TO-STRING', a => fmt(a[0], false)); d('VL-PRIN1-TO-STRING', a => fmt(a[0], true)); d('VL-SYMBOL-NAME', a => a[0].n); d('VL-SYMBOL-VALUE', a => I.g.get(a[0].n) ?? null);
  d('READ-FROM-STRING', a => { const r = read(a[0]); return r.length ? r[0] : null; });
  // 출력
  const out = (x, q) => { const s = typeof x === 'string' && !q ? x : fmt(x, q); I.print(s); return x; };
  d('PRINC', a => a.length ? out(a[0], false) : (S('')), 0); d('PRIN1', a => a.length ? out(a[0], true) : S('')); d('PRINT', a => { I.print('\n'); out(a[0], true); I.print(' '); return a[0]; });
  d('PROMPT', a => { I.print(String(a[0])); return null; }); d('TERPRI', () => { I.print('\n'); return null; });
  d('ALERT', async a => { if (I.host) await I.host.alert(String(a[0])); else I.print('\n[알림] ' + a[0] + '\n'); return null; });
  // 기하
  d('POLAR', a => { const p = pt(a[0]), an = nv(a[1]), r = nv(a[2]), z = toArr(a[0])[2]; return [R(p.x + r * Math.cos(an)), R(p.y + r * Math.sin(an))].concat(z != null ? [R(nv(z))] : []); });
  d('DISTANCE', a => { const A = toArr(a[0]), B = toArr(a[1]); let s = (nv(A[0]) - nv(B[0])) ** 2 + (nv(A[1]) - nv(B[1])) ** 2; if (A.length > 2 && B.length > 2) s += (nv(A[2]) - nv(B[2])) ** 2; return R(Math.sqrt(s)); });
  d('ANGLE', a => { const p = pt(a[0]), q = pt(a[1]); let v = Math.atan2(q.y - p.y, q.x - p.x); if (v < 0) v += 2 * Math.PI; return R(v); });
  d('INTERS', a => { const p1 = pt(a[0]), p2 = pt(a[1]), p3 = pt(a[2]), p4 = pt(a[3]), onseg = a.length < 5 || truthy(a[4]); const x = HJ.interLL(p1, p2, p3, p4, true); if (!x.length) return null; const q = x[0]; if (onseg && (q.t < -1e-10 || q.t > 1 + 1e-10 || q.u < -1e-10 || q.u > 1 + 1e-10)) return null; return [R(q.p.x), R(q.p.y), R(0)]; });
  d('TRANS', a => a[0]); d('OSNAP', async (a, Ix) => Ix.host ? Ix.host.osnap(a[0], String(a[1])) : a[0]);
  d('VL-LOAD-COM', () => null); d('VL-LOAD-ALL', () => null); d('VLR-REMOVE-ALL', () => null); d('GC', () => null); d('MEM', () => null); d('REDRAW', () => null); d('GRAPHSCR', () => null); d('TEXTSCR', () => null); d('TEXTPAGE', () => null); d('MENUCMD', () => null); d('SETFUNHELP', () => null); d('ACAD_STRLSORT', a => lst(toArr(a[0]).slice().sort()));
  d('EXIT', () => { throw new LispError('quit / exit abort'); }); d('QUIT', () => { throw new LispError('quit / exit abort'); });
  d('VER', () => 'HJ-CAD Mobile LISP 2.00 (ko_KR)'); d('GETENV', () => null); d('SETENV', a => a[1]);
  d('NUMBERP', a => isNum(a[0]) ? T : null); d('FIXP', a => typeof a[0] === 'number' ? T : null);
  d('*ERROR*', a => { I.print('\n오류: ' + a[0]); return null; });
  d('DEFUN-Q-LIST-REF', a => null); d('ATOMS-FAMILY', () => null);
  d('LOAD', async (a, Ix) => { if (Ix.host && Ix.host.loadByName) return Ix.host.loadByName(String(a[0])); err('LOAD: 파일을 열 수 없습니다 - [LISP 불러오기]로 파일을 고르세요'); });
}

// ================================================================== CAD 함수
function installCad(I, H) {
  const d = (n, f) => I.def(n, (Ix, a) => f(a, Ix));
  const doc = () => H.app.doc;
  const ent = id => { const e = doc().byId(id); if (!e) err('bad argument type: lentityp: <Entity name>'); return e; };
  // ---------------- 입력 (getxxx)
  let ig = { bits: 0, kws: [] };
  d('INITGET', a => { let bits = 0, kw = ''; for (const x of a) { if (typeof x === 'number') bits = x; else if (typeof x === 'string') kw = x; } ig = { bits, kws: kw.split(/\s+/).filter(Boolean) }; return null; });
  const take = () => { const g = ig; ig = { bits: 0, kws: [] }; return g; };
  const kwMatch = (s, kws) => { const u = s.toUpperCase(); for (const k of kws) { const ks = k.split(/[_,]/)[0], caps = (ks.match(/[A-Z가-힣0-9]/g) || []).join(''); if (u === ks.toUpperCase() || (caps && u === caps.toUpperCase()) || (u.length >= 1 && ks.toUpperCase().startsWith(u))) return ks; } return null; };
  const ask = (kind, msg, base, g) => H.input({ kind, msg: (msg || '').replace(/^\n/, '').trim(), base, kws: g.kws, bits: g.bits });
  d('GETPOINT', async a => { const g = take(); let base = null, msg = ''; for (const x of a) { if (typeof x === 'string') msg = x; else if (x) base = pt(x); } const r = await ask('point', msg || '점', base, g); return r == null ? null : typeof r === 'string' ? r : lpt(r); });
  d('GETCORNER', async a => { const g = take(), base = pt(a[0]); const r = await ask('point', a[1] || '반대 구석', base, g); return r == null ? null : typeof r === 'string' ? r : lpt(r); });
  d('GETDIST', async a => { const g = take(); let base = null, msg = ''; for (const x of a) { if (typeof x === 'string') msg = x; else if (x) base = pt(x); } const r = await ask('dist', msg || '거리', base, g); return r == null ? null : typeof r === 'string' ? r : R(r); });
  d('GETANGLE', async a => { const g = take(); let base = null, msg = ''; for (const x of a) { if (typeof x === 'string') msg = x; else if (x) base = pt(x); } const r = await ask('angle', msg || '각도', base, g); return r == null ? null : typeof r === 'string' ? r : R(r); });
  d('GETORIENT', async a => SPECIALGET('GETANGLE', a));
  const SPECIALGET = (n, a) => I.g.get(n).f(I, a);
  d('GETREAL', async a => { const g = take(); const r = await ask('real', a[0] || '실수', null, g); return r == null ? null : typeof r === 'string' ? r : R(r); });
  d('GETINT', async a => { const g = take(); const r = await ask('int', a[0] || '정수', null, g); return r == null ? null : typeof r === 'string' ? r : Math.round(r); });
  d('GETSTRING', async a => { let sp = false, msg = ''; for (const x of a) { if (typeof x === 'string') msg = x; else sp = truthy(x); } take(); const r = await H.text(msg.replace(/^\n/, '').trim() || '글자', sp); return r == null ? '' : r; });
  d('GETKWORD', async a => { const g = take(); const r = await ask('kword', a[0] || '선택', null, g); return r == null ? null : r; });
  d('ENTSEL', async a => { const r = await H.input({ kind: 'ent', msg: String(a[0] || '객체 고르기').replace(/^\n/, '').trim() }); return r ? [new Ename(r.e.id), lpt(r.p)] : null; });
  d('NENTSEL', async a => { const r = await H.input({ kind: 'ent', msg: String(a[0] || '객체 고르기').replace(/^\n/, '').trim() }); return r ? [new Ename(r.e.id), lpt(r.p)] : null; });
  // ---------------- 선택 세트
  const matchFilter = (e, flt) => {
    if (!flt) return true;
    const ed = entget(e); const get = c => { const x = toArr(ed).find(p => (p instanceof Pair ? p.car : p[0]) === c); return x ? (x instanceof Pair ? x.cdr : x.slice(1)) : undefined; };
    for (const f of toArr(flt)) {
      const c = f instanceof Pair ? f.car : f[0], v = f instanceof Pair ? f.cdr : f.slice(1);
      if (c === -4) continue;   // 논리 묶음은 무시 (모두 AND)
      const ev = get(c); if (ev === undefined) { if (c === 62 && nv(v) === 256) continue; return false; }
      if (typeof v === 'string') { if (!wcmatch(String(ev), v)) return false; }
      else if (isNum(v)) { if (nv(ev) !== nv(v)) return false; }
    }
    return true;
  };
  const ssOf = ids => new SS(ids.slice());
  d('SSGET', async a => {
    let mode = null, rest = a;
    if (typeof a[0] === 'string') { mode = a[0].replace(/^[_+.:]+/, '').toUpperCase(); rest = a.slice(1); }
    const flt = rest.find(x => Array.isArray(x) && x.length && (x[0] instanceof Pair || Array.isArray(x[0])));
    const vis = e => H.app.isVisible(e);
    let ids;
    if (mode === 'X' || mode === 'A') ids = doc().ents.filter(e => matchFilter(e, flt)).map(e => e.id);
    else if (mode === 'I') ids = [...H.app.sel].filter(id => { const e = doc().byId(id); return e && matchFilter(e, flt); });
    else if (mode === 'L') { const e = doc().ents[doc().ents.length - 1]; ids = e ? [e.id] : []; }
    else if (mode === 'P') ids = (H.prevSel || []).filter(id => doc().byId(id));
    else if (mode === 'W' || mode === 'C' || mode === 'WP' || mode === 'CP' || mode === 'F') {
      const pts = mode.length === 1 ? [pt(rest[0]), pt(rest[1])] : toArr(rest[0]).map(pt), bb = HJ.bboxPts(pts);
      ids = doc().ents.filter(e => vis(e) && matchFilter(e, flt)).filter(e => { const b = HJ.entBBox(doc(), e); if (!HJ.bboxValid(b)) return false; if (mode[0] === 'W') return b[0] >= bb[0] && b[2] <= bb[2] && b[1] >= bb[1] && b[3] <= bb[3]; return !(b[2] < bb[0] || b[0] > bb[2] || b[3] < bb[1] || b[1] > bb[3]); }).map(e => e.id);
    } else {
      const r = await H.input({ kind: 'sel', msg: '객체 고르기 → [완료]' });
      ids = (r || []).filter(e => matchFilter(e, flt)).map(e => e.id);
    }
    if (!ids.length) return null; H.prevSel = ids; return ssOf(ids);
  });
  d('SSLENGTH', a => a[0] instanceof SS ? a[0].ids.length : null); d('SSNAME', a => a[0] instanceof SS && a[0].ids[a[1]] != null ? new Ename(a[0].ids[a[1]]) : null);
  d('SSADD', a => { if (!a.length) return new SS([]); const s = a[1] instanceof SS ? a[1] : new SS([]); if (!s.ids.includes(a[0].id)) s.ids.push(a[0].id); return s; });
  d('SSDEL', a => { const s = a[1]; const i = s.ids.indexOf(a[0].id); if (i < 0) return null; s.ids.splice(i, 1); return s; });
  d('SSMEMB', a => a[1] instanceof SS && a[1].ids.includes(a[0].id) ? a[0] : null);
  d('SSSETFIRST', a => { H.app.sel.clear(); if (a[1] instanceof SS) a[1].ids.forEach(id => H.app.sel.add(id)); H.app.afterSel && H.app.afterSel(); return null; });
  d('SSGETFIRST', () => [null, H.app.sel.size ? ssOf([...H.app.sel]) : null]);
  // ---------------- 객체 자료 (entget · entmod · entmake)
  function entget(e) {
    const L = [new Pair(-1, new Ename(e.id)), new Pair(0, e.t === 'LWPOLYLINE' ? 'LWPOLYLINE' : e.t), new Pair(5, (0xA00 + e.id).toString(16).toUpperCase()), new Pair(8, e.layer || '0')];
    if (e.lt && e.lt.toUpperCase() !== 'BYLAYER') L.push(new Pair(6, e.lt)); if (e.color !== 256 && e.color != null) L.push(new Pair(62, e.color)); if (e.lw != null && e.lw !== -1) L.push(new Pair(370, e.lw));
    const p3 = (c, p) => L.push([c, R(p.x), R(p.y), R(0)]);
    switch (e.t) {
      case 'LINE': p3(10, e.a); p3(11, e.b); break;
      case 'CIRCLE': p3(10, e.c); L.push(new Pair(40, R(e.r))); break;
      case 'ARC': p3(10, e.c); L.push(new Pair(40, R(e.r)), new Pair(50, R(e.a1 * D2R)), new Pair(51, R(e.a2 * D2R))); break;
      case 'POINT': p3(10, e.p); break;
      case 'LWPOLYLINE': L.push(new Pair(90, e.v.length), new Pair(70, e.closed ? 1 : 0)); for (const v of e.v) { L.push([10, R(v.x), R(v.y)]); L.push(new Pair(40, R(0)), new Pair(41, R(0)), new Pair(42, R(v.b || 0))); } break;
      case 'TEXT': p3(10, e.p); L.push(new Pair(40, R(e.h)), new Pair(1, e.s || ''), new Pair(50, R((e.rot || 0) * D2R)), new Pair(7, e.style || 'Standard'), new Pair(72, e.ha || 0), new Pair(73, e.va || 0)); if (e.p2) p3(11, e.p2); break;
      case 'MTEXT': p3(10, e.p); L.push(new Pair(40, R(e.h)), new Pair(1, e.s || ''), new Pair(50, R((e.rot || 0) * D2R)), new Pair(71, e.attach || 1), new Pair(7, e.style || 'Standard')); break;
      case 'INSERT': L.push(new Pair(2, e.name)); p3(10, e.p); L.push(new Pair(41, R(e.sx || 1)), new Pair(42, R(e.sy || 1)), new Pair(50, R((e.rot || 0) * D2R))); break;
      case 'ELLIPSE': p3(10, e.c); L.push([11, R(e.mj.x), R(e.mj.y), R(0)], new Pair(40, R(e.ratio)), new Pair(41, R(e.t1 || 0)), new Pair(42, R(e.t2 == null ? 2 * Math.PI : e.t2))); break;
      case 'DIMENSION': L.push(new Pair(1, e.txt || ''), new Pair(70, e.dt || 0)); if (e.p13) p3(13, e.p13); if (e.p14) p3(14, e.p14); if (e.p10) p3(10, e.p10); L.push(new Pair(42, R(e.meas || HJ.Dim.measure(e)))); break;
      case 'HATCH': L.push(new Pair(2, e.pat || 'SOLID'), new Pair(70, e.solid ? 1 : 0)); break;
    }
    return L;
  }
  const field = (L, c) => { for (const x of toArr(L)) { const k = x instanceof Pair ? x.car : Array.isArray(x) ? x[0] : null; if (k === c) return x instanceof Pair ? x.cdr : x.slice(1); } return undefined; };
  const fieldsAll = (L, c) => toArr(L).filter(x => (x instanceof Pair ? x.car : Array.isArray(x) ? x[0] : null) === c).map(x => x instanceof Pair ? x.cdr : x.slice(1));
  const P3 = v => P(nv(v[0]), nv(v[1]));
  function applyList(e, L) {
    const lay = field(L, 8); if (lay != null) { e.layer = String(lay); doc().ensureLayer(e.layer); }
    const col = field(L, 62); if (col != null) e.color = nv(col); const lt = field(L, 6); if (lt != null) e.lt = String(lt); const lw = field(L, 370); if (lw != null) e.lw = nv(lw);
    const g = c => field(L, c);
    switch (e.t) {
      case 'LINE': if (g(10)) e.a = P3(g(10)); if (g(11)) e.b = P3(g(11)); break;
      case 'CIRCLE': if (g(10)) e.c = P3(g(10)); if (g(40) != null) e.r = nv(g(40)); break;
      case 'ARC': if (g(10)) e.c = P3(g(10)); if (g(40) != null) e.r = nv(g(40)); if (g(50) != null) e.a1 = HJ.V.normD(nv(g(50)) / D2R); if (g(51) != null) e.a2 = HJ.V.normD(nv(g(51)) / D2R); break;
      case 'POINT': if (g(10)) e.p = P3(g(10)); break;
      case 'LWPOLYLINE': { const ps = fieldsAll(L, 10), bs = fieldsAll(L, 42); if (ps.length) e.v = ps.map((p, i) => ({ x: nv(p[0]), y: nv(p[1]), b: bs[i] != null ? nv(bs[i]) : 0 })); if (g(70) != null) e.closed = !!(nv(g(70)) & 1); break; }
      case 'TEXT': case 'MTEXT': if (g(10)) e.p = P3(g(10)); if (g(40) != null) e.h = nv(g(40)); if (g(1) != null) e.s = String(g(1)); if (g(50) != null) e.rot = nv(g(50)) / D2R; if (g(7) != null) e.style = String(g(7)); if (e.t === 'TEXT') { if (g(72) != null) e.ha = nv(g(72)); if (g(73) != null) e.va = nv(g(73)); if (g(11)) e.p2 = P3(g(11)); } else if (g(71) != null) e.attach = nv(g(71)); break;
      case 'INSERT': if (g(10)) e.p = P3(g(10)); if (g(41) != null) e.sx = nv(g(41)); if (g(42) != null) e.sy = nv(g(42)); if (g(50) != null) e.rot = nv(g(50)) / D2R; break;
      case 'DIMENSION': if (g(1) != null) { e.info = Object.assign({}, HJ.Dim.readInfo(e), { base: HJ.Dim.fromDxf(String(g(1)) || '<>') }); } HJ.Dim.regen(doc(), e); break;
    }
    HJ.touch(e);
  }
  d('ENTGET', a => { if (!(a[0] instanceof Ename)) err('bad argument type: lentityp: ' + fmt(a[0], true)); const e = doc().byId(a[0].id); return e ? entget(e) : null; });
  d('ENTMOD', a => { const en = field(a[0], -1); if (!(en instanceof Ename)) err('entmod: -1 그룹이 없습니다'); const e = ent(en.id); H.tx('LISP entmod', () => { doc().modify(e); applyList(e, a[0]); }); return a[0]; });
  d('ENTUPD', a => { H.app.redraw(true); return a[0]; });
  d('ENTMAKE', a => {
    const L = a[0], t = String(field(L, 0) || '').toUpperCase(); const base = { color: 256, lt: 'BYLAYER', lw: -1, lts: 1, layer: doc().clayer };
    const mk = { LINE: { a: P(0, 0), b: P(0, 0) }, CIRCLE: { c: P(0, 0), r: 1 }, ARC: { c: P(0, 0), r: 1, a1: 0, a2: 90 }, POINT: { p: P(0, 0) }, LWPOLYLINE: { v: [], closed: false }, TEXT: { p: P(0, 0), h: 2.5, s: '', rot: 0, style: 'HJ_KOR', wf: 1, ha: 0, va: 0 }, MTEXT: { p: P(0, 0), h: 2.5, s: '', w: 0, attach: 1, rot: 0, style: 'HJ_KOR' }, INSERT: { name: String(field(L, 2) || ''), p: P(0, 0), sx: 1, sy: 1, rot: 0, att: [] } }[t === 'POLYLINE' ? 'LWPOLYLINE' : t];
    if (!mk) return null;
    if (t === 'INSERT' && !doc().blocks.has(mk.name)) return null;
    const e = Object.assign({ t: t === 'POLYLINE' ? 'LWPOLYLINE' : t }, base, mk); applyList(e, L);
    H.tx('LISP entmake', () => doc().add(e)); return L;
  });
  d('ENTMAKEX', a => { const r = I.g.get('ENTMAKE').f(I, a); return r ? new Ename(doc().ents[doc().ents.length - 1].id) : null; });
  d('ENTDEL', a => { const e = doc().byId(a[0].id); if (e) H.tx('LISP entdel', () => doc().remove(e)); else if (H.deleted && H.deleted.has(a[0].id)) { const x = H.deleted.get(a[0].id); H.tx('LISP 되살리기', () => doc().add(x)); H.deleted.delete(a[0].id); return a[0]; } if (e) { H.deleted = H.deleted || new Map(); H.deleted.set(e.id, e); } return a[0]; });
  d('ENTLAST', () => { const L = doc().ents; return L.length ? new Ename(L[L.length - 1].id) : null; });
  d('ENTNEXT', a => { const L = doc().ents; if (!a.length || a[0] == null) return L.length ? new Ename(L[0].id) : null; const i = L.findIndex(e => e.id === a[0].id); return i >= 0 && i + 1 < L.length ? new Ename(L[i + 1].id) : null; });
  d('HANDENT', a => { const id = parseInt(String(a[0]), 16) - 0xA00; return doc().byId(id) ? new Ename(id) : null; });
  // ---------------- 표 · 변수
  d('TBLSEARCH', a => {
    const tbl = String(a[0]).toUpperCase(), nm = String(a[1]), D = doc();
    if (tbl === 'LAYER') { const L = D.layers.get(nm.toUpperCase()); return L ? [new Pair(0, 'LAYER'), new Pair(2, L.name), new Pair(70, (L.frozen ? 1 : 0) | (L.locked ? 4 : 0)), new Pair(62, L.on === false ? -Math.abs(L.color) : L.color), new Pair(6, L.lt || 'Continuous')] : null; }
    if (tbl === 'BLOCK') { const b = D.blocks.get(nm) || [...D.blocks.values()].find(x => x.name.toUpperCase() === nm.toUpperCase()); return b ? [new Pair(0, 'BLOCK'), new Pair(2, b.name), new Pair(70, b.flags || 0), [10, R(b.base.x), R(b.base.y), R(0)]] : null; }
    if (tbl === 'LTYPE') { const l = D.ltypes.get(nm.toUpperCase()); return l || ['CONTINUOUS', 'BYLAYER', 'BYBLOCK'].includes(nm.toUpperCase()) ? [new Pair(0, 'LTYPE'), new Pair(2, l ? l.name : nm)] : null; }
    if (tbl === 'STYLE') { const s = D.styles.get(nm.toUpperCase()); return s ? [new Pair(0, 'STYLE'), new Pair(2, s.name), new Pair(40, R(s.h || 0))] : null; }
    if (tbl === 'DIMSTYLE') { const s = D.dimstyles.get(nm.toUpperCase()); return s ? [new Pair(0, 'DIMSTYLE'), new Pair(2, s.name)] : null; }
    return null;
  });
  let tblIt = {};
  d('TBLNEXT', a => { const tbl = String(a[0]).toUpperCase(), D = doc(); const list = tbl === 'LAYER' ? [...D.layers.values()].map(L => L.name) : tbl === 'BLOCK' ? [...D.blocks.keys()].filter(n => !n.startsWith('*')) : tbl === 'LTYPE' ? [...D.ltypes.values()].map(l => l.name) : tbl === 'STYLE' ? [...D.styles.values()].map(s => s.name) : []; if (truthy(a[1]) || !(tbl in tblIt)) tblIt[tbl] = 0; const n = list[tblIt[tbl]++]; return n == null ? null : I.g.get('TBLSEARCH').f(I, [tbl, n]); });
  const VARS = {
    CLAYER: () => doc().clayer, TEXTSIZE: () => R(H.app.settings.textH || 2.5), DIMSCALE: () => R(doc().header.dimscale || 1), LTSCALE: () => R(doc().header.ltscale || 1), CELTSCALE: () => R(doc().header.celtscale || 1),
    ORTHOMODE: () => H.app.settings.ortho ? 1 : 0, OSMODE: () => H.app.settings.snap ? 4133 : 0, CMDECHO: () => 0, BLIPMODE: () => 0, PICKBOX: () => 3, LUNITS: () => 2, LUPREC: () => 4, AUNITS: () => 0, AUPREC: () => 2, ANGBASE: () => R(0), ANGDIR: () => 0,
    PDMODE: () => 0, PDSIZE: () => R(0), FILLETRAD: () => R(H.app.settings.filletR || 0), CHAMFERA: () => R(H.app.settings.chamD || 0), OFFSETDIST: () => R(H.app.settings.offsetD || 0), DIMSTYLE: () => 'HJCAD', TEXTSTYLE: () => 'HJ_KOR', CECOLOR: () => 'BYLAYER', CELTYPE: () => 'BYLAYER',
    DWGNAME: () => (doc().fileName || doc().name || 'drawing') + (/(\.dxf|\.dwg)$/i.test(doc().fileName || '') ? '' : '.dwg'), DWGPREFIX: () => '', DATE: () => { const t = Date.now() / 86400000 + 2440587.5; return R(t); }, CDATE: () => { const n = new Date(); return R(+`${n.getFullYear()}${String(n.getMonth() + 1).padStart(2, '0')}${String(n.getDate()).padStart(2, '0')}.${String(n.getHours()).padStart(2, '0')}${String(n.getMinutes()).padStart(2, '0')}${String(n.getSeconds()).padStart(2, '0')}`); },
    MILLISECS: () => Math.round(performance.now()), ACADVER: () => '24.0s (HJ-CAD Mobile)', PRODUCT: () => 'HJ-CAD Mobile', VIEWCTR: () => lpt(P(H.app.view.cx, H.app.view.cy)), VIEWSIZE: () => R(H.app.H / H.app.view.k), EXTMIN: () => { const b = H.ext(); return lpt(P(b[0], b[1])); }, EXTMAX: () => { const b = H.ext(); return lpt(P(b[2], b[3])); },
    LIMMIN: () => lpt(P(0, 0)), LIMMAX: () => lpt(P(420, 297)), INSUNITS: () => 4, MEASUREMENT: () => 1, ERRNO: () => 0, LASTPOINT: () => lpt(H.lastPt || P(0, 0)), USERI1: () => H.user.i1 || 0, USERR1: () => R(H.user.r1 || 0), USERS1: () => H.user.s1 || '',
  };
  d('GETVAR', a => { const n = String(a[0]).toUpperCase(); const f = VARS[n]; return f ? f() : (H.vars[n] !== undefined ? H.vars[n] : null); });
  d('SETVAR', a => {
    const n = String(a[0]).toUpperCase(), v = a[1], D = doc();
    if (n === 'CLAYER') { if (!D.layers.has(String(v).toUpperCase())) err('setvar: 없는 레이어 ' + v); D.clayer = D.layer(String(v)).name; H.app.updateLayerChip && H.app.updateLayerChip(); }
    else if (n === 'TEXTSIZE') H.app.settings.textH = nv(v); else if (n === 'DIMSCALE') D.header.dimscale = nv(v); else if (n === 'LTSCALE') { D.header.ltscale = nv(v); H.app.redraw(true); }
    else if (n === 'ORTHOMODE') { H.app.settings.ortho = !!nv(v); H.app.renderChips && H.app.renderChips(); } else if (n === 'OSMODE') { H.app.settings.snap = nv(v) !== 0 && !(nv(v) & 16384); H.app.renderChips && H.app.renderChips(); }
    else if (n === 'FILLETRAD') H.app.settings.filletR = nv(v); else if (n === 'OFFSETDIST') H.app.settings.offsetD = nv(v);
    else if (n === 'USERI1') H.user.i1 = v; else if (n === 'USERR1') H.user.r1 = nv(v); else if (n === 'USERS1') H.user.s1 = v;
    else H.vars[n] = v;
    return v;
  });
  // ---------------- command
  I.def('COMMAND', (Ix, a) => H.command(Ix, a));
  I.def('COMMAND-S', (Ix, a) => H.command(Ix, a));
  I.def('VL-CMDF', (Ix, a) => H.command(Ix, a));
  d('VLAX-ENAME->VLA-OBJECT', a => a[0]); d('VLAX-VLA-OBJECT->ENAME', a => a[0]);
  d('VLAX-CURVE-GETSTARTPOINT', a => { const e = ent(a[0].id), q = HJ.pieces(e)[0]; if (!q) return null; return lpt(q.k === 'L' ? q.a : HJ.V.polar(q.c, q.r, q.rev ? q.e : q.s)); });
  d('VLAX-CURVE-GETENDPOINT', a => { const e = ent(a[0].id), ps = HJ.pieces(e), q = ps[ps.length - 1]; if (!q) return null; return lpt(q.k === 'L' ? q.b : HJ.V.polar(q.c, q.r, q.rev ? q.s : q.e)); });
  d('VLAX-CURVE-GETDISTATPARAM', a => { const e = ent(a[0].id); return R(HJ.entLength ? HJ.entLength(e) * (nv(a[1]) / Math.max(1, HJ.pieces(e).length)) : 0); });
  d('VLAX-CURVE-GETDISTATPOINT', a => { const e = ent(a[0].id), p = pt(a[1]); let s = 0; for (const q of HJ.pieces(e)) { const n = HJ.nearestOnPiece(q, p); if (dist(n.p, p) < 1e-6) return R(s + HJ.pieceLen(q) * n.t); s += HJ.pieceLen(q); } return null; });
  d('VLAX-CURVE-GETCLOSESTPOINTTO', a => { const e = ent(a[0].id), p = pt(a[1]); let best = null; for (const q of HJ.pieces(e)) { const n = HJ.nearestOnPiece(q, p); if (!best || dist(n.p, p) < dist(best, p)) best = n.p; } return best ? lpt(best) : null; });
  d('VLAX-CURVE-GETPOINTATDIST', a => { const e = ent(a[0].id); let s = nv(a[1]); for (const q of HJ.pieces(e)) { const L = HJ.pieceLen(q); if (s <= L + 1e-9) return lpt(HJ.pieceAt(q, L > 0 ? s / L : 0)); s -= L; } return null; });
  d('VLAX-CURVE-GETENDPARAM', a => R(HJ.pieces(ent(a[0].id)).length)); d('VLAX-CURVE-GETSTARTPARAM', () => R(0));
  d('VLAX-CURVE-ISCLOSED', a => { const e = ent(a[0].id); return e.t === 'CIRCLE' || (e.t === 'LWPOLYLINE' && e.closed) ? T : null; });
  d('VLAX-CURVE-GETAREA', a => R(Math.abs(HJ.area(ent(a[0].id)) || 0)));
}

// ================================================================== 호스트 (앱과 연결: 입력 · 명령 · 묶음)
class Host {
  constructor(app) { this.app = app; this.cmds = new Map(); this.vars = {}; this.user = {}; this.onOut = null; this.files = new Map(); this.I = new Interp(this); }
  registerCmd(n, f) { this.cmds.set(n.toUpperCase(), f); }
  ext() { const d = this.app.doc; let bb = [Infinity, Infinity, -Infinity, -Infinity]; for (const e of d.ents) { const b = HJ.entBBox(d, e); if (HJ.bboxValid(b)) bb = HJ.bboxUnion(bb, b); } return HJ.bboxValid(bb) ? bb : [0, 0, 0, 0]; }
  tx(name, fn) { const d = this.app.doc; if (this.batch) { fn(); return; } d.begin(name); try { fn(); } finally { d.commit(); } this.app.redraw(true); }
  alert(msg) { return new Promise(res => { this.app.sheet('LISP 알림', `<p style="white-space:pre-wrap">${HJ.esc(msg)}</p>`, [['확인', 'pri', () => res()]]); this.app._onClose = () => res(); }); }
  text(msg, spaces) { return new Promise(res => { this.app.ask(msg, '', v => res(spaces ? v : String(v).split(/\s/)[0])); this.app._onClose = () => res(null); }); }
  osnap(p, mode) { return p; }
  // 사용자 입력 (점 · 거리 · 각도 · 숫자 · 낱말 · 객체 · 선택)
  input(o) {
    const app = this.app, host = this;
    return new Promise((resolve, reject) => {
      const t = new (class extends HJ.Tool {
        constructor() { super(app); this.base0 = o.base || null; this.p1 = null; }
        get base() { return this.p1 || this.base0; }
        wants() { return o.kind === 'ent' ? 'ent' : o.kind === 'sel' ? 'sel' : (o.kind === 'kword' || o.kind === 'real' || o.kind === 'int') ? 'none' : 'point'; }
        prompt() { return { t: (o.msg || '입력'), opts: (o.kws || []).map(k => { const ks = k.split(/[_,]/)[0]; return [ks, ks]; }), inp: o.kind === 'point' ? 'pt' : (o.kind === 'kword' ? '' : 'num') }; }
        option(k) { this.ok(k); }
        ok(v) { this.finished = true; this.done(); resolve(v); }
        point(p) {
          host.lastPt = p;
          if (o.kind === 'point') { this.ok(p); return; }
          if (o.kind === 'dist') { if (this.base) { this.ok(dist(this.base, p)); return; } this.p1 = P(p.x, p.y); return; }
          if (o.kind === 'angle') { if (this.base) { let a = Math.atan2(p.y - this.base.y, p.x - this.base.x); if (a < 0) a += 2 * Math.PI; this.ok(a); return; } this.p1 = P(p.x, p.y); return; }
        }
        pick(e, p) { if (!e) { app.toast('객체가 없습니다 - 다시 고르세요'); return; } this.ok({ e, p }); }
        selected(ents) { this.ok(ents); }
        input(s) {
          const kw = o.kws && o.kws.length ? (() => { const u = s.toUpperCase(); for (const k of o.kws) { const ks = k.split(/[_,]/)[0], caps = (ks.match(/[A-Z가-힣0-9]/g) || []).join(''); if (u === ks.toUpperCase() || (caps && u === caps.toUpperCase()) || ks.toUpperCase().startsWith(u)) return ks; } return null; })() : null;
          if (kw) { this.ok(kw); return true; }
          if (o.kind === 'kword') { if (!o.kws.length) { this.ok(s); return true; } app.toast('다음 중 하나: ' + o.kws.join(' · ')); return true; }
          if (o.kind === 'real' || o.kind === 'int' || o.kind === 'dist') { const v = parseFloat(s); if (isFinite(v)) { if ((o.bits & 4) && v < 0) { app.toast('음수는 안 됩니다'); return true; } if ((o.bits & 2) && v === 0) { app.toast('0 은 안 됩니다'); return true; } this.ok(v); return true; } }
          if (o.kind === 'angle') { const v = parseFloat(s); if (isFinite(v)) { this.ok(v * D2R); return true; } }
          if (o.kind === 'point') { const p = app.parsePoint(s); if (p) { host.lastPt = p; this.ok(p); return true; } }
          if (o.bits & 128) { this.ok(s); return true; }
          return false;
        }
        end() { if (o.bits & 1) { app.toast('값을 넣어 주세요'); return; } this.ok(null); }
        cancel() { if (!this.finished) { this.finished = true; reject(new LispError('Function cancelled', true)); } this.done(); }
        preview() { const b = this.base; return b && this.cur && (o.kind === 'dist' || o.kind === 'angle' || o.kind === 'point') ? [{ t: 'LINE', a: b, b: this.cur, color: 256, lt: 'BYLAYER', lw: -1 }] : []; }
      })();
      t._cmd = 'LISP'; t._name = 'LISP';
      if (app.tool && app.tool !== t) app.escape(true);
      app.setToolObj(t);
      if (o.kind === 'sel' && app.sel.size) { const ents = [...app.sel].map(id => app.doc.byId(id)).filter(Boolean); app.clearSel(); t.ok(ents); }
    });
  }
  // ---------------- (command ...) - 인자를 읽어 바로 그림
  async command(I, args) {
    // 인자 펼치기 (목록 점은 그대로)
    const a = []; for (const x of args) a.push(x);
    const app = this.app, doc = app.doc; let k = 0;
    const next = () => a[k++]; const peek = () => a[k];
    const isEnd = x => x === '' || x === undefined || x === null;
    const getPt = async (msg) => { const x = next(); if (x === '\\' || (x instanceof Sym && x.n === 'PAUSE')) { const r = await this.input({ kind: 'point', msg }); if (!r || typeof r === 'string') throw new LispError('Function cancelled', true); return r; } if (typeof x === 'string') { const p = app.parsePoint(x.replace(/^_/, '')); if (p) return p; throw new LispError('command: 점이 아닙니다 - ' + x); } return pt(x); };
    const getNum = async (msg, base) => { const x = next(); if (x === '\\') { const r = await this.input({ kind: 'dist', msg, base }); return r; } if (typeof x === 'string') return parseFloat(x); if (isPt(x)) return base ? dist(base, pt(x)) : 0; return nv(x); };
    const getSel = async () => { const ids = []; for (;;) { const x = peek(); if (isEnd(x)) { k++; break; } k++; if (x instanceof Ename) ids.push(x.id); else if (x instanceof SS) ids.push(...x.ids); else if (typeof x === 'string' && /^_?L$/i.test(x)) { const e = doc.ents[doc.ents.length - 1]; if (e) ids.push(e.id); } else if (typeof x === 'string' && /^_?P$/i.test(x)) ids.push(...(this.prevSel || [])); else if (x === '\\') { const r = await this.input({ kind: 'sel', msg: '객체 고르기 → [완료]' }); (r || []).forEach(e => ids.push(e.id)); } else if (isPt(x)) { const e = app.hitTestModel ? app.hitTestModel(pt(x)) : null; if (e) ids.push(e.id); } } this.prevSel = ids; return ids.map(id => doc.byId(id)).filter(Boolean); };
    const E = (t, o) => Object.assign({ t, color: 256, lt: 'BYLAYER', lw: -1, lts: 1, layer: doc.clayer }, o);
    const add = e => { doc.add(e); return e; };
    while (k < a.length) {
      let c = next(); if (isEnd(c)) continue; if (c instanceof Sym) c = c.n;
      if (typeof c !== 'string') throw new LispError('command: 명령 이름이 아닙니다 - ' + fmt(c, true));
      const cmd = c.replace(/^[_.\-+]+/, '').toUpperCase();
      doc.begin('LISP ' + cmd); this.batch = true;
      try {
        if (cmd === 'LINE' || cmd === 'L') {
          let p0 = await getPt('첫 점'), first = p0;
          while (k < a.length && !isEnd(peek())) { const x = peek(); if (typeof x === 'string' && /^_?C(LOSE)?$/i.test(x)) { k++; add(E('LINE', { a: p0, b: first })); break; } if (typeof x === 'string' && /^_?U(NDO)?$/i.test(x)) { k++; continue; } const p = await getPt('다음 점'); add(E('LINE', { a: p0, b: p })); p0 = p; }
          if (isEnd(peek())) k++;
        } else if (cmd === 'PLINE' || cmd === 'PL') {
          const v = []; let closed = false, w = 0;
          v.push(await getPt('시작점'));
          while (k < a.length && !isEnd(peek())) { const x = peek(); if (typeof x === 'string') { const u = x.replace(/^_/, '').toUpperCase(); if (u === 'C' || u === 'CLOSE') { k++; closed = true; break; } if (u === 'W' || u === 'WIDTH') { k++; w = await getNum('폭'); await getNum('끝 폭'); continue; } if (u === 'L' || u === 'A') { k++; continue; } } const p = await getPt('다음 점'); v.push(p); }
          if (isEnd(peek())) k++;
          add(E('LWPOLYLINE', { v: v.map(p => ({ x: p.x, y: p.y, b: 0 })), closed, gw: w || undefined }));
        } else if (cmd === 'CIRCLE' || cmd === 'C') {
          const x = peek();
          if (typeof x === 'string' && /^_?3P$/i.test(x)) { k++; const p1 = await getPt('첫 점'), p2 = await getPt('두 번째 점'), p3 = await getPt('세 번째 점'); const c3 = HJ.circle3(p1, p2, p3); if (c3) add(E('CIRCLE', { c: c3.c, r: c3.r })); }
          else if (typeof x === 'string' && /^_?2P$/i.test(x)) { k++; const p1 = await getPt('첫 점'), p2 = await getPt('두 번째 점'); add(E('CIRCLE', { c: P((p1.x + p2.x) / 2, (p1.y + p2.y) / 2), r: dist(p1, p2) / 2 })); }
          else { const cc = await getPt('중심'); let r; const y = peek(); if (typeof y === 'string' && /^_?D(IAMETER)?$/i.test(y)) { k++; r = (await getNum('지름', cc)) / 2; } else r = await getNum('반지름', cc); add(E('CIRCLE', { c: cc, r: Math.abs(r) })); }
        } else if (cmd === 'ARC' || cmd === 'A') {
          const x = peek();
          if (typeof x === 'string' && /^_?C(E|ENTER)?$/i.test(x)) { k++; const cc = await getPt('중심'), s = await getPt('시작점'), e = await getPt('끝점'); add(E('ARC', { c: cc, r: dist(cc, s), a1: HJ.V.normD(Math.atan2(s.y - cc.y, s.x - cc.x) / D2R), a2: HJ.V.normD(Math.atan2(e.y - cc.y, e.x - cc.x) / D2R) })); }
          else { const p1 = await getPt('시작점'), p2 = await getPt('두 번째 점'), p3 = await getPt('끝점'); const c3 = HJ.circle3(p1, p2, p3); if (c3) { let a1 = Math.atan2(p1.y - c3.c.y, p1.x - c3.c.x) / D2R, a2 = Math.atan2(p3.y - c3.c.y, p3.x - c3.c.x) / D2R; const am = Math.atan2(p2.y - c3.c.y, p2.x - c3.c.x) / D2R; if (HJ.V.normD(am - a1) > HJ.V.normD(a2 - a1)) [a1, a2] = [a2, a1]; add(E('ARC', { c: c3.c, r: c3.r, a1: HJ.V.normD(a1), a2: HJ.V.normD(a2) })); } }
        } else if (cmd === 'RECTANG' || cmd === 'RECTANGLE' || cmd === 'REC') {
          const p1 = await getPt('첫 구석'), p2 = await getPt('반대 구석');
          add(E('LWPOLYLINE', { v: [P(p1.x, p1.y), P(p2.x, p1.y), P(p2.x, p2.y), P(p1.x, p2.y)].map(p => ({ x: p.x, y: p.y, b: 0 })), closed: true }));
        } else if (cmd === 'POINT' || cmd === 'PO') add(E('POINT', { p: await getPt('점') }));
        else if (cmd === 'TEXT' || cmd === 'DTEXT' || cmd === '-TEXT') {
          let x = peek(), ha = 0, va = 0;
          if (typeof x === 'string' && /^_?(J|JUSTIFY|S|STYLE)$/i.test(x)) { k++; if (/^_?S/i.test(x)) next(); else { const j = String(next()).replace(/^_/, '').toUpperCase(); ({ C: [1, 0], M: [4, 0], R: [2, 0], TL: [0, 3], TC: [1, 3], TR: [2, 3], ML: [0, 2], MC: [1, 2], MR: [2, 2], BL: [0, 1], BC: [1, 1], BR: [2, 1] })[j] && ([ha, va] = ({ C: [1, 0], M: [4, 0], R: [2, 0], TL: [0, 3], TC: [1, 3], TR: [2, 3], ML: [0, 2], MC: [1, 2], MR: [2, 2], BL: [0, 1], BC: [1, 1], BR: [2, 1] })[j]); } }
          const p = await getPt('글자 위치'), h = await getNum('높이', p), rot = nv(await getNum('각도')) || 0; let s = next(); if (s === '\\') s = await this.text('글자', true);
          add(E('TEXT', { p, p2: (ha || va) ? p : undefined, h: h || 2.5, rot, s: String(s == null ? '' : s), style: 'HJ_KOR', wf: 1, ha, va, layer: app.autoLayer('text') }));
        } else if (cmd === 'ERASE' || cmd === 'E') { for (const e of await getSel()) doc.remove(e); }
        else if (['MOVE', 'M', 'COPY', 'CO', 'CP'].includes(cmd)) {
          const ents = await getSel(), b = await getPt('기준점'); let to; const y = peek(); if (isEnd(y)) { k++; to = P(b.x + b.x, b.y + b.y); } else to = await getPt('두 번째 점');   // 두 번째 점 Enter = 첫 점을 변위로
          const m = HJ.M.T(to.x - b.x, to.y - b.y);
          for (const e of ents) { if (cmd.startsWith('C')) { const c2 = HJ.clone(e); c2.id = 0; HJ.xformEnt(c2, m, doc); doc.add(c2); } else { doc.modify(e); HJ.xformEnt(e, m, doc); } }
        } else if (cmd === 'ROTATE' || cmd === 'RO') {
          const ents = await getSel(), b = await getPt('기준점'); const an = nv(await getNum('각도')); const m = HJ.M.mul(HJ.M.T(b.x, b.y), HJ.M.mul(HJ.M.R(an * D2R), HJ.M.T(-b.x, -b.y)));
          for (const e of ents) { doc.modify(e); HJ.xformEnt(e, m, doc); }
        } else if (cmd === 'SCALE' || cmd === 'SC') {
          const ents = await getSel(), b = await getPt('기준점'), f = nv(await getNum('축척')); const m = HJ.M.mul(HJ.M.T(b.x, b.y), HJ.M.mul(HJ.M.S(f, f), HJ.M.T(-b.x, -b.y)));
          for (const e of ents) { doc.modify(e); HJ.xformEnt(e, m, doc); }
        } else if (cmd === 'MIRROR' || cmd === 'MI') {
          const ents = await getSel(), p1 = await getPt('대칭선 첫 점'), p2 = await getPt('대칭선 둘째 점'); let del = false; const y = peek(); if (typeof y === 'string') { k++; del = /^_?Y/i.test(y); }
          const m = HJ.M.mirror(p1, p2); for (const e of ents) { const c2 = HJ.clone(e); c2.id = 0; HJ.xformEnt(c2, m, doc); doc.add(c2); if (del) doc.remove(e); }
        } else if (cmd === 'CHPROP' || cmd === 'CHANGE') {
          const ents = await getSel(); if (cmd === 'CHANGE' && isPt(peek())) next();
          while (k < a.length && !isEnd(peek())) { const p = String(next()).replace(/^_/, '').toUpperCase(), v = next(); for (const e of ents) { doc.modify(e); if (p === 'P') continue; if (p === 'LA' || p === 'LAYER') { e.layer = String(v); doc.ensureLayer(e.layer); } else if (p === 'C' || p === 'COLOR') e.color = /^BYLAYER$/i.test(String(v)) ? 256 : /^BYBLOCK$/i.test(String(v)) ? 0 : nv(typeof v === 'string' ? parseInt(v, 10) : v); else if (p === 'LT' || p === 'LTYPE') e.lt = String(v); HJ.touch(e); } }
          if (isEnd(peek())) k++;
        } else if (cmd === 'LAYER' || cmd === 'LA' || cmd === '-LAYER') {
          while (k < a.length && !isEnd(peek())) {
            const op = String(next()).replace(/^_/, '').toUpperCase(), nm = String(next() || ''); const names = nm.split(',').filter(Boolean);
            if (op === 'M' || op === 'MAKE') { doc.ensureLayer(names[0]); doc.clayer = doc.layer(names[0]).name; }
            else if (op === 'S' || op === 'SET') { if (doc.layers.has(names[0].toUpperCase())) doc.clayer = doc.layer(names[0]).name; }
            else if (op === 'N' || op === 'NEW') names.forEach(n => doc.ensureLayer(n));
            else if (op === 'C' || op === 'COLOR') { const ln = String(next() || ''); for (const L of [...doc.layers.values()].filter(L => wcmatch(L.name, ln || '*'))) L.color = parseInt(nm, 10) || 7; }
            else if (op === 'ON' || op === 'OFF' || op === 'F' || op === 'FREEZE' || op === 'T' || op === 'THAW' || op === 'LO' || op === 'LOCK' || op === 'U' || op === 'UNLOCK') { for (const L of [...doc.layers.values()].filter(L => names.some(n => wcmatch(L.name, n)))) { if (op === 'ON') L.on = true; else if (op === 'OFF') L.on = false; else if (op[0] === 'F') L.frozen = true; else if (op[0] === 'T') L.frozen = false; else if (op === 'LO' || op === 'LOCK') L.locked = true; else L.locked = false; } }
            else if (op === 'LT' || op === 'LTYPE') { const ln = String(next() || ''); for (const L of [...doc.layers.values()].filter(L => wcmatch(L.name, ln || '*'))) L.lt = nm; }
          }
          if (isEnd(peek())) k++;
          app.updateLayerChip && app.updateLayerChip(); app.renderLayers && app.renderLayers();
        } else if (cmd === 'ZOOM' || cmd === 'Z') { const o = String(next() || 'E').replace(/^_/, '').toUpperCase(); if (o === 'W' || o === 'WINDOW') { await getPt(); await getPt(); } app.fit(); }
        else if (cmd === 'DIMLINEAR' || cmd === 'DIMLIN' || cmd === 'DIMALIGNED' || cmd === 'DIMALI') {
          const p1 = await getPt('첫 점'), p2 = await getPt('둘째 점'); let loc = null, txt = null; while (!loc) { const x = peek(); if (typeof x === 'string' && /^_?(T|TEXT)$/i.test(x)) { k++; txt = String(next()); continue; } if (typeof x === 'string' && /^_?[HVR]$/i.test(x)) { k++; continue; } loc = await getPt('치수선 위치'); }
          const e = HJ.Dim.linear(doc, p1, p2, loc, cmd.startsWith('DIMALI') ? 'aligned' : 'auto'); if (txt != null) { e.info = Object.assign({}, HJ.Dim.readInfo(e), { base: HJ.Dim.fromDxf(txt) }); HJ.Dim.regen(doc, e, true); } doc.add(e);
        } else if (['REGEN', 'RE', 'REDRAW', 'R', 'OSNAP', 'OS', 'CMDECHO', 'BLIPMODE'].includes(cmd)) { if (cmd === 'OSNAP' || cmd === 'OS') next(); app.redraw(true); }
        else if (cmd === 'UNDO' || cmd === 'U') { const o = String(peek() || ''); if (/^_?(BE|BEGIN|E|END|M|MARK|AUTO|CONTROL)$/i.test(o)) { k++; if (/AUTO|CONTROL/i.test(o)) next(); } else { const n = parseInt(next(), 10) || 1; doc.commit(); this.batch = false; for (let q = 0; q < n; q++) doc.undo(); doc.begin('LISP'); this.batch = true; } }
        else if (this.cmds.has(cmd)) { this.batch = false; doc.commit(); await this.I.apply(this.cmds.get(cmd), []); doc.begin('LISP'); this.batch = true; }
        else throw new LispError(`command: '${c}' 명령은 LISP 에서 아직 쓸 수 없습니다 (지원: LINE PLINE CIRCLE ARC RECTANG POINT TEXT ERASE MOVE COPY ROTATE SCALE MIRROR CHPROP LAYER ZOOM DIMLINEAR DIMALIGNED UNDO)`);
      } finally { this.batch = false; doc.commit(); }
      app.redraw(true);
    }
    return null;
  }
  async run(src, name) {
    const I = this.I; I.stop = false; I.steps = 0; I.depth = 0;
    let forms; try { forms = read(src); } catch (e) { this.onOut && this.onOut('\n읽기 오류: ' + e.message + '\n'); return { ok: false, err: e.message }; }
    try { const v = await I.evalAll(forms); return { ok: true, v }; }
    catch (e) { await this.handleErr(e); return { ok: false, err: e.message }; }
  }
  async handleErr(e) {
    const I = this.I, h = I.g.get('*ERROR*');
    if (!(e instanceof LispError)) console.error(e);
    const msg = e.cancel ? 'Function cancelled' : e.message;
    if (h instanceof Lambda) { try { await I.apply(h, [msg]); } catch (e2) { this.onOut && this.onOut('\n오류 (*error* 안에서): ' + e2.message + '\n'); } }
    else this.onOut && this.onOut('\n오류: ' + msg + '\n');
  }
  async runCommand(name) {
    const f = this.cmds.get(name.toUpperCase()); if (!f) return false;
    this.I.stop = false;
    try { await this.I.apply(f, []); } catch (e) { await this.handleErr(e); }
    return true;
  }
}

// ================================================================== 창 · 불러오기
let host = null; const log = [];
function getHost(app) { if (!host) { host = new Host(app); host.onOut = s => { log.push(s); if (log.length > 4000) log.splice(0, 1000); const el = document.getElementById('lispOut'); if (el) { el.textContent = log.join(''); el.scrollTop = el.scrollHeight; } else { const last = String(s).trim(); if (last) app.toast('LISP: ' + last.slice(-120), 2600); } }; } return host; }
function decode(buf) { const u = new Uint8Array(buf); try { return new TextDecoder('utf-8', { fatal: true }).decode(u); } catch (e) { try { return new TextDecoder('euc-kr').decode(u); } catch (e2) { return new TextDecoder('utf-8').decode(u); } } }
async function loadFile(app, file) {
  const H = getHost(app), text = decode(await file.arrayBuffer()); H.files.set(file.name.toUpperCase(), text);
  const before = new Set(H.cmds.keys()); log.push(`\n; ${file.name} 불러오기\n`);
  const r = await H.run(text, file.name);
  const added = [...H.cmds.keys()].filter(k => !before.has(k));
  app.toast(r.ok ? `${file.name} 불러옴${added.length ? ' - 새 명령: ' + added.join(', ') : ''}` : `${file.name}: 오류 - ${r.err}`, 4500);
  saveLibrary(app, file.name, text);
  return added;
}
function saveLibrary(app, name, text) { try { const lib = JSON.parse(localStorage.getItem('hjcad.lisp') || '{}'); lib[name] = text; localStorage.setItem('hjcad.lisp', JSON.stringify(lib)); } catch (e) { /* 저장 못 함 */ } }
function library() { try { return JSON.parse(localStorage.getItem('hjcad.lisp') || '{}'); } catch (e) { return {}; } }
async function autoload(app) {   // 저장해 둔 LISP 를 다시 읽어 c: 명령을 되살림 (조용히)
  const lib = library(), H = getHost(app); const out = H.onOut; H.onOut = s => log.push(s);
  for (const [n, t] of Object.entries(lib)) { H.files.set(n.toUpperCase(), t); try { await H.run(t, n); } catch (e) { /* 무시 */ } }
  H.onOut = out;
}
function consoleSheet(app) {
  const H = getHost(app), lib = library(), cmds = [...H.cmds.keys()];
  app.sheet('LISP', `<div class="fld"><label for="lispIn">LISP 식 (여러 줄 가능)</label><textarea id="lispIn" rows="5" spellcheck="false" autocapitalize="off" autocomplete="off" style="font:14px ui-monospace,Menlo,monospace" placeholder='(command "LINE" (list 0 0) (list 50 30) "")'>${HJ.esc(app._lispLast || '')}</textarea></div>
    <div class="btnrow"><button class="btn pri" id="lispRun">실행</button><button class="btn" id="lispLoad">LISP 파일 불러오기 (.lsp)</button><button class="btn" id="lispClr">출력 지우기</button></div>
    <div class="sec">불러온 명령 (눌러서 실행)</div><div class="btnrow" id="lispCmds">${cmds.map(c => `<button class="btn" data-c="${HJ.esc(c)}">${HJ.esc(c)}</button>`).join('') || '<span class="note">없음 - (defun c:이름 () ...) 이 있는 LISP 를 불러오면 명령으로 쓸 수 있습니다</span>'}</div>
    <div class="sec">저장된 LISP 파일 (${Object.keys(lib).length})</div><div class="btnrow">${Object.keys(lib).map(n => `<button class="btn" data-rm="${HJ.esc(n)}">✕ ${HJ.esc(n)}</button>`).join('') || '<span class="note">없음</span>'}</div>
    <div class="sec">출력</div><pre id="lispOut" style="max-height:30vh;overflow:auto;white-space:pre-wrap;font:12.5px/1.45 ui-monospace,Menlo,monospace;background:#0b0e12;border:1px solid var(--line);border-radius:8px;padding:8px;margin:0">${HJ.esc(log.join(''))}</pre>
    <p class="note">불러온 LISP 는 이 기기에 저장되어 다음에 앱을 열어도 c: 명령을 그대로 쓸 수 있습니다. 명령 칸에 이름을 쳐도 실행됩니다. 파일 쓰기 · 다른 프로그램 실행 함수는 없습니다.</p>`, [['닫기', 'pri']]);
  const out = document.getElementById('lispOut'); out.scrollTop = out.scrollHeight;
  document.getElementById('lispRun').onclick = async () => {
    const src = document.getElementById('lispIn').value; app._lispLast = src; if (!src.trim()) return;
    log.push('\n> ' + src.trim().split('\n')[0] + (src.includes('\n') ? ' …' : '') + '\n');
    const needsInput = /\(\s*(get|entsel|ssget|command|alert)/i.test(src) || /\(\s*c:/i.test(src);
    if (needsInput) app.closeSheet();
    const r = await H.run(src, '입력'); if (r.ok) log.push(fmt(r.v, true) + '\n');
    if (r.ok && /\(\s*defun\s+c:/i.test(src)) { const lib = library(); lib['직접 입력.lsp'] = ((lib['직접 입력.lsp'] || '') + '\n' + src).trim(); try { localStorage.setItem('hjcad.lisp', JSON.stringify(lib)); } catch (e) { /* 저장 못 함 */ } }
    if (needsInput) { app.toast(r.ok ? 'LISP 결과: ' + fmt(r.v, true).slice(0, 120) : 'LISP 오류: ' + r.err, 3500); } else { const el = document.getElementById('lispOut'); if (el) { el.textContent = log.join(''); el.scrollTop = el.scrollHeight; } }
  };
  document.getElementById('lispLoad').onclick = () => app.pickFiles(async fs => { for (const f of fs) await loadFile(app, f); consoleSheet(app); }, '.lsp,.LSP,text/plain');
  document.getElementById('lispClr').onclick = () => { log.length = 0; document.getElementById('lispOut').textContent = ''; };
  document.getElementById('shBody').onclick = e => {
    const b = e.target.closest('[data-c]'); if (b) { app.closeSheet(); H.runCommand(b.dataset.c); return; }
    const rm = e.target.closest('[data-rm]'); if (rm) { const lib2 = library(); delete lib2[rm.dataset.rm]; try { localStorage.setItem('hjcad.lisp', JSON.stringify(lib2)); } catch (er) { /* */ } consoleSheet(app); }
  };
}
HJ.Lisp = {
  read, fmt, Interp, Host, S, Real, Pair, Ename, SS, LispError, wcmatch,
  console: consoleSheet, load: (app) => app.pickFiles(async fs => { for (const f of fs) await loadFile(app, f); }, '.lsp,.LSP,text/plain'),
  has: (app, n) => getHost(app).cmds.has(String(n).toUpperCase()), run: (app, n) => getHost(app).runCommand(n), commands: app => [...getHost(app).cmds.keys()],
  eval: (app, src) => getHost(app).run(src), autoload, host: getHost, log,
};
})();
