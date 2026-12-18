// mono.js — 親の基準クラス「物」(Mono)。家・城・大きな建物・道・空き地・その他・街の物の系は、みなこの派生。
// 仕様: parts_spec.html 0-16-3(仕様・12-19 確定)・0-16-4(詳細設計)。このファイルは城の側(c-castle)だけが書く。
// 作る・壊すの口(need・release・construct・destruct・walk・all)は、街の木 town_classes.js の Node の形をそのまま引き継いだ(12-19 06:04 ユーザー決定)。
// 状態(新しい・古い・空き家・壊れた・焼けた)がいつ変わるかは街の側が決める。ここは状態を持ち、状態を受けた姿だけを返す。
//
// 1つの物 = 固定のメンバー(m) + メンバーの席(seats) + 動的メンバー(members)。
// 席ごとに、制約(cons)で候補を絞り、重みを付け、席の種(サイコロ)で選ぶ。候補は部品(葉)か、別の物(派生クラス)。
// 同じ入力なら必ず同じ答え。1つの席の種を変えても、ほかの席は変わらない。

// ---- 乱数(席の種) ----
// 種を混ぜる: 親の種 + 席の名前の文字 + 何番目か → 席の種(32ビット)。決まった計算なので、いつ組んでも同じ
export function mixSeed(seed, name = '', i = 0) {
  let h = (seed >>> 0) ^ 0x9e3779b9;
  const s = String(name);
  for (let k = 0; k < s.length; k++) { h = Math.imul(h ^ s.charCodeAt(k), 0x01000193) >>> 0; }
  h = Math.imul(h ^ (i + 1), 0x85ebca6b) >>> 0; h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35) >>> 0; h ^= h >>> 16;
  return h >>> 0;
}
// 0以上1未満の目を順に出す(同じ種なら同じ並び)
export function dice(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// ---- 制約 ----
// 幅は [小さい値, 大きい値]。印は has(持っている)・not(持ってはいけない)。
const RANGES = ['w', 'd', 'h', 'era', 'grade', 'rank'];
const isRange = v => Array.isArray(v) && v.length === 2 && v.every(x => typeof x === 'number');
const cut = (a, b) => { if (!a) return b; if (!b) return a; return [Math.max(a[0], b[0]), Math.min(a[1], b[1])]; };
const overlap = (a, b) => !a || !b || (a[0] <= b[1] + 1e-9 && b[0] <= a[1] + 1e-9);
// 子の制約 = 親の制約を写し、席の制約で狭める。幅は重なる所だけ、印は足す。文化は席で替えられない(狭めるだけ)
export function narrow(parent = {}, seat = {}) {
  const o = { ...parent };
  for (const k in seat) {
    const v = seat[k];
    if (RANGES.includes(k) && isRange(v)) o[k] = cut(parent[k], v);
    else if (k === 'has' || k === 'not') o[k] = [...new Set([...(parent[k] || []), ...v])];
    else if (k === 'culture' && parent.culture) continue;
    else o[k] = v;
  }
  return o;
}
const empty = r => r && r[0] > r[1] + 1e-9;

// ---- 候補の台帳 ----
// 候補 = {id, kind:'part'|'mono', role, w,d,h:[小,大], cultures:[], family, paint, rank, era, grade, has:[], not:[], needs:[], cls?(物の時の派生クラス)}
// 台帳は役ごとに分けて持つ。部品の台帳は道具(tools/mono_inventory.mjs)が mono_registry.json に書く。物の候補は派生クラスの declare から足す
export class Registry {
  constructor() { this.byRole = new Map(); this.byId = new Map(); }
  add(c) {
    if (!c.id || !c.role) throw new Error('候補に id と役が要る: ' + JSON.stringify(c));
    if (this.byId.has(c.id)) this.remove(c.id);
    this.byId.set(c.id, c);
    if (!this.byRole.has(c.role)) this.byRole.set(c.role, []);
    const L = this.byRole.get(c.role); L.push(c); L.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));   // id の順(サイコロの並び)
    return this;
  }
  remove(id) { const c = this.byId.get(id); if (!c) return; this.byId.delete(id); const L = this.byRole.get(c.role); L.splice(L.indexOf(c), 1); }
  role(r) { return this.byRole.get(r) || []; }
  get(id) { return this.byId.get(id); }
  // 物の派生クラスを候補として足す(クラスの申告 declare を読む)
  addClass(Cls, extra = {}) { const d = Cls.declare ? Cls.declare({}) : {}; return this.add({ kind: 'mono', cls: Cls, id: Cls.type || Cls.name, ...d, ...extra }); }
}
export const REG = new Registry();

// 部品の台帳(mono_registry.json)と合わない組の表(mono_tags.json)を、台帳 reg に候補として足す
// 合わない組 [a, b] は、印 a を持つ部品に「b を持ってはいけない」を、b を持つ部品に「a を持ってはいけない」を付ける(族の中だけ)
export function addParts(reg, registry, tags = {}) {
  for (const id in registry.parts) {
    const e = registry.parts[id], not = new Set(e.not || []), T = (tags[e.family] || {}).not || [];
    for (const [a, b] of T) { if ((e.has || []).includes(a)) not.add(b); if ((e.has || []).includes(b)) not.add(a); }
    reg.add({kind: 'part', id, ...e, not: [...not]});
  }
  return reg;
}

// ---- 候補の絞り(台帳だけを見る。形は組まない) ----
// level: 緩め方の段。0=緩めない 1=隣の文化まで 2=同じ族のどれか 3=族をその種類の既定へ
export function fits(c, cons, level = 0) {
  for (const k of ['w', 'd', 'h', 'era', 'grade']) { if (cons[k] && c[k] && !overlap(c[k], cons[k])) return false; }
  if (cons.rank && c.rank != null && (c.rank < cons.rank[0] - 1 || c.rank > cons.rank[1] + 1)) return false;   // 格は2段以上ずれたら外す(1段は重みで下げる)
  const has = cons.has || [], not = cons.not || [];
  if ((c.has || []).some(t => not.includes(t))) return false;          // 持ってはいけない印を持つ
  if ((c.not || []).some(t => has.includes(t))) return false;          // 先に選んだ物と合わない
  if ((c.needs || []).some(t => !has.includes(t))) return false;       // 一緒に要る物がまだ無い
  const cul = cons.culture, fam = level >= 3 ? (cons.familyDefault || cons.family) : cons.family;
  if (fam && c.family && c.family !== fam) return false;
  if (cul && c.cultures && c.cultures.length) {
    if (c.cultures.includes(cul)) return true;
    if (level >= 1 && cons.mix && c.cultures.some(k => cons.mix[k] > 0)) return true;
    if (c.paint && (fam ? c.family === fam : true)) return true;          // 塗れる物は、族が同じなら残す(重みで下げる)
    if (level >= 2 && fam && c.family === fam) return true;
    return false;
  }
  return true;
}

// ---- 重み(案。作業台の「種を並べる」「通りで見る」で見て直す) ----
export const WEIGHT = { fitCulture: 4, painted: 0.3, rankStep: 0.5, sizeGood: 2, sizeBad: 0.5, eraNear: 1.5, eraYears: 50 };
export function weight(c, cons) {
  let w = c.weight != null ? c.weight : 1;
  const cul = cons.culture;
  if (cul && c.cultures && c.cultures.length) {
    if (c.cultures.includes(cul)) w *= WEIGHT.fitCulture;
    else { const m = cons.mix ? Math.max(0, ...c.cultures.map(k => cons.mix[k] || 0)) : 0; w *= m > 0 ? m : WEIGHT.painted; }
  }
  if (cons.rankAt != null && c.rank != null) w *= Math.pow(WEIGHT.rankStep, Math.abs(c.rank - cons.rankAt));
  if (cons.lot && c.w && c.d) {                                       // 区画を6〜9割使える物を好む(型は自分の幅の中で大きさを選べるので、届く使い方の幅で見る)
    const A = cons.lot.w * cons.lot.d, lo = c.w[0] * c.d[0] / A, hi = Math.min(c.w[1], cons.lot.w) * Math.min(c.d[1], cons.lot.d) / A;
    w *= lo <= 0.9 && hi >= 0.6 ? WEIGHT.sizeGood : WEIGHT.sizeBad;
  }
  if (cons.year != null && c.era) { const mid = (c.era[0] + c.era[1]) / 2; if (Math.abs(mid - cons.year) <= WEIGHT.eraYears) w *= WEIGHT.eraNear; }
  const f = cons.fashion && cons.fashion[c.role];                        // 流行: 親が配った手持ち
  if (f && f.ids.includes(c.id)) w *= f.strength || 1;
  const n = cons.near && cons.near[c.role];                               // 隣と全く同じにしない(そろい具合が高い親では見ない)
  if (n === c.id && !(f && f.strength >= 10)) w = 0;
  return w;
}

// 重みを足し上げた長さの上のどこに目が落ちるかで選ぶ。skip=もう試した id。何も無ければ null
export function pick(cands, cons, roll, skip = new Set()) {
  const L = cands.filter(c => !skip.has(c.id)).map(c => [c, weight(c, cons)]).filter(x => x[1] > 0);
  if (!L.length) return null;
  const tot = L.reduce((s, x) => s + x[1], 0); let r = roll() * tot;
  for (const [c, w] of L) { if ((r -= w) < 0) return c; }
  return L[L.length - 1][0];
}

// 席の候補を絞る。候補が0なら緩め方の順に緩める(大きさ・役・持ってはいけない印は緩めない)
export function candidates(reg, seat, cons) {
  const all = reg.role(seat.role);
  const max = seat.relax === false ? 0 : 3;
  for (let lv = 0; lv <= max; lv++) { const L = all.filter(c => fits(c, cons, lv)); if (L.length) return { list: L, level: lv }; }
  return { list: [], level: max };
}

// ---- 親の基準クラス ----
// 席 = {name, role, take:'part'|'mono'(既定は候補の kind に従う), cons:{}, count:数か (物)=>数, optional, group, vary, relax}
export class Mono {
  constructor(parent, m = {}, seed = 1) { this.parent = parent; this.m = m; this.seed = seed >>> 0; this.kids = null; this.needers = new Set(); this.members = null; this.fail = null; this._extra = []; this._off = new Set(); }
  get kind() { return this.constructor.name; }
  // ---- 作る・壊すの口(街の木の Node の形のまま) ----
  construct() { if (this.members && this._k) return this._k; const r = this.fill(); return r.kids; }   // 親の席で先に組まれた物は、その結果を使う
  need(who, depth = 99) {
    this.needers.add(who);
    if (depth > 0) { if (!this.kids) this.kids = this.construct(); for (const k of this.kids) k.need(who, depth - 1); }
    return this;
  }
  release(who) {
    this.needers.delete(who);
    if (this.kids) for (const k of this.kids) k.release(who);
    if (!this.needers.size) this.destruct();
  }
  destruct() { if (this.kids) for (const k of this.kids) k.destruct(); this.kids = null; this.members = null; this._k = null; }
  *walk() { yield this; if (this.kids) for (const k of this.kids) yield* k.walk(); }
  all(K) { const o = []; for (const n of this.walk()) if (n instanceof K) o.push(n); return o; }

  // ---- 固定のメンバー ----
  get type() { return this.constructor.type || this.constructor.name; }
  get site() { return this.m.site || { kind: 'free' }; }
  get state() { return this.m.state || 'new'; }
  get cons() { return this.m.cons || {}; }
  // 派生が書く物(既定)
  static get seats() { return []; }
  static declare(cons) { return {}; }                // 組まずに答える申告(大きさ・役・数・似合う文化・族・格・寿命)
  layout(seat, chosen, i, n) { return { at: [0, 0, 0], ry: 0 }; }   // 席の i 番目を置く位置と向き(派生が書く)
  count(seat) { const c = seat.count; return typeof c === 'function' ? c(this) : c == null ? 1 : c; }
  registry() { return this.m.reg || (this.parent && this.parent.registry ? this.parent.registry() : REG); }

  // ---- 動的メンバー(実体だけの席) ----
  get seatList() { return [...this.constructor.seats.filter(s => !this._off.has(s.name)), ...this._extra.filter(s => !this._off.has(s.name))]; }
  addSeat(seat, after) { this._extra.push(after ? { ...seat, after } : seat); this._off.delete(seat.name); this._dirty(); return this; }
  removeSeat(name) { this._off.add(name); this._dirty(); return this; }
  // 席の中身を入れ替える(入れ替えは親が行う。渡すのは置き場所と代の番号だけで、新しい物は自分の席を振り直す)
  swap(name, id, gen) { this._fix = this._fix || {}; this._fix[name] = { id, gen }; this._dirty(); return this; }
  _dirty() { if (this.kids) { for (const k of this.kids) k.destruct(); this.kids = null; } this.members = null; this._k = null; }
  // 流行: この物(地区・通り・郭など)が、役 role の候補の中から k 個を手持ちとして選び、子の席の重みを strength 倍にする
  // そろい具合の目安: 計画地区・郭・兵舎の並び 10/古い核・街道沿い 4/外れ・村 1.5(案)
  setFashion(role, k, strength) {
    const reg = this.registry(), L = reg.role(role).filter(c => fits(c, this.cons, 2)), roll = dice(mixSeed(this.seed, 'fashion:' + role)), got = [];
    const pool = [...L];
    while (got.length < k && pool.length) { const c = pick(pool, { ...this.cons, near: null, fashion: null }, roll); if (!c) break; got.push(c.id); pool.splice(pool.indexOf(c), 1); }
    const f = { ...(this.cons.fashion || {}), [role]: { ids: got, strength } };
    this.m.cons = { ...this.cons, fashion: f }; this._dirty(); return got;
  }

  // 選んだ物の印を、後の席の制約に足す
  _carry(cons, c) { if (c && c.has && c.has.length) cons.has = [...new Set([...(cons.has || []), ...c.has])]; }

  // ---- 席を埋める(construct の既定) ----
  fill() {
    const reg = this.registry(), cons0 = { ...this.cons }, members = {}, kids = [], groups = {};
    let cons = cons0;
    for (const seat of this.seatList) {
      const n = this.count(seat), got = [];
      for (let i = 0; i < n; i++) {
        const sc = narrow(cons, seat.cons || {});
        if (seat.near && got.length) sc.near = { ...(sc.near || {}), [seat.role]: got[got.length - 1].id };
        let c = null, child = null;
        const fix = this._fix && this._fix[seat.name];
        const gkey = seat.group && !seat.vary ? seat.group : null;
        if (fix) c = reg.get(fix.id) || null;
        else if (gkey && groups[gkey]) c = groups[gkey];
        const roll = dice(mixSeed(this.seed, seat.name, i)), tried = new Set();
        const { list } = c ? { list: [c] } : candidates(reg, seat, sc);
        while (true) {
          if (!c) c = pick(list, sc, roll, tried);
          if (!c) break;
          if (c.kind === 'mono') {                                   // 物なら子として作り、中の席を埋めさせる
            const g = fix ? fix.gen || 0 : 0;
            child = new c.cls(this, { site: sc.site || this.site, cons: sc, state: this.m.state, built: this.m.built, culture: this.m.culture, slot: seat.name, i, gen: g, reg: this.m.reg }, mixSeed(this.seed, seat.name + '#' + c.id + '#' + g, i));
            const r = child.fill();
            if (r.fail) { tried.add(c.id); child = null; c = null; if (fix || (gkey && groups[gkey])) break; continue; }
          }
          break;
        }
        if (!c) {
          if (seat.optional) continue;
          this.fail = { fail: true, seat: seat.name, why: (list.length ? '候補がどれも組めない' : '制約に合う候補が無い') + '(' + this.type + ' の席 ' + seat.name + ')' };
          this.members = members; return { fail: this.fail, kids: [] };
        }
        if (gkey && !groups[gkey]) groups[gkey] = c;
        const pl = this.layout(seat, c, i, n);
        const e = { id: c.id, kind: c.kind, at: pl.at || [0, 0, 0], ry: pl.ry || 0 };
        if (pl.mat) e.mat = pl.mat;
        if (child) { child.m.at = e.at; child.m.ry = e.ry; e.mono = child; kids.push(child); }
        got.push(e);
        this._carry(cons = { ...cons }, c);
      }
      members[seat.name] = got;
    }
    this.fail = null; this.members = members; this._k = kids;
    return { fail: null, kids };
  }

  // ---- 書き出し: 葉の部品を、この物の座標に直して並べる(recipe.js の組み合わせ表の parts の形) ----
  parts(at = [0, 0, 0], ry = 0) {
    if (!this.members) { const r = this.fill(); if (r.fail) return []; this.kids = r.kids; }
    const out = [], rad = ry * Math.PI / 180, cs = Math.cos(rad), sn = Math.sin(rad);
    const T = p => [at[0] + p[0] * cs + p[2] * sn, at[1] + p[1], at[2] - p[0] * sn + p[2] * cs];
    const same = !at[0] && !at[1] && !at[2] && !ry;                     // 動かさない時は、値をそのまま写す(今の組み合わせ表と1桁も変えない)
    for (const name in this.members) for (const e of this.members[name]) {
      const p = same ? e.at : T(e.at), r = ry + (e.ry || 0);
      if (e.mono) out.push(...e.mono.parts(p, r));
      else { const q = { ...(e.extra || {}), p: e.id, at: same ? e.at : p.map(v => Math.round(v * 1000) / 1000) }; delete q.ry; if (r) q.ry = same ? e.ry : Math.round(r * 1000) / 1000; if (e.mat) q.mat = e.mat; out.push(q); }
    }
    return out;
  }
  recipe(info = {}) {
    const parts = this.parts();
    return { id: info.id || this.type, name: info.name || this.type, culture: this.m.culture || this.cons.culture || null, from: info.from || ('親の基準クラス「物」の派生 ' + this.type + '(種' + this.seed + ')'),
      model: info.model || { arch: null, photos: [], checked: null }, mats: info.mats || {}, parts, ...(this.fail ? { fail: this.fail } : {}) };
  }
}
// 街の木が今の名前のまま読めるように(街の側は town_classes.js の Node をこれに替える)
export { Mono as Node };
