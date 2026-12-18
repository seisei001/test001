// mono_legacy.js — 今の家・城・街の物のクラスを、親の基準クラス「物」(mono.js)の派生にする(parts_spec.html 0-16-4 の14 の段 ②)。
// 中身(組み方)は変えない。今の型1つごとに、「全体」の席1つだけを持つ Mono の派生クラスを作り、その席に今の組み方の結果をそのまま入れる。
// だから組み上がりは前と全く同じ(mono_legacy_test.mjs で全部の型×文化×種を比べる)。席に分けるのは段 ④ から。持ち主: 城の側(c-castle)。
import {Mono, Registry} from './mono.js';

// 今の組み合わせ表の部品1つ → 席に入る葉(部品)。p が選び(部品の並び)の時もそのまま持つ
const leaf = q => { const {p, at, ry, mat, ...extra} = q; const e = {id: p, kind: 'part', at, ry: ry || 0, extra}; if (mat) e.mat = mat; return e; };

export class LegacyMono extends Mono {
  static T = null;            // 今の型(家のクラス・城のクラス・街の物のクラス)
  static legacy = '';         // house | castle | townpart
  static get seats() { return [{name: '全体', role: '__legacy'}]; }
  static declare() { const T = this.T; return {role: this.legacy === 'townpart' ? 'townpart:' + this.type : this.legacy, cultures: T.cult || null, name: T.name || this.type}; }
  // 今の作り方で組む。家=make(種)、城=make(種,{culture})、街の物=make(種,形,opts)
  legacyMake() {
    const T = this.constructor.T, k = this.constructor.legacy, s = this.seed;
    if (k === 'house') return T.make(s).rec;
    if (k === 'castle') return T.make(s, {culture: this.m.culture || this.cons.culture || 'eu'}).rec;
    const r = T.make(s, this.site.shape || {}, this.m.opts || {}); return {id: this.type, parts: r.parts || [], mats: {}};
  }
  fill() {
    const rec = this.legacyMake();
    this._rec = rec; this.members = {'全体': (rec.parts || []).map(leaf)}; this.fail = null; this._k = [];
    return {fail: null, kids: []};
  }
  recipe() { if (!this.members) this.fill(); const {parts, ...meta} = this._rec; return {...meta, parts: this.parts()}; }
}

// 今の型1つから派生クラスを1つ作る
export function legacyClass(T, legacy, id = T.id) {
  const C = class extends LegacyMono {};
  Object.defineProperty(C, 'name', {value: 'Legacy_' + String(id).replace(/[^A-Za-z0-9_]/g, '_')});
  C.type = id; C.T = T; C.legacy = legacy;
  return C;
}

// 今の家・城・街の物を全部、派生クラスにして台帳に載せる。返すのは id → 派生クラス
// houses = loadHouses() の H.HOUSES / castles = castle_class.js の CASTLE_PARTS_CLASSES / townparts = townpart_class.js の TOWNPART_CLASSES
// 城の生成の型(CastleGenClass)は組み合わせ表を返さないので、ここでは扱わない(段 ④ で「城の囲い」の配置へ移す)
export function registerLegacy(reg, {houses = [], castles = [], townparts = {}} = {}) {
  const out = {};
  for (const T of houses) { const C = legacyClass(T, 'house'); out[C.type] = C; reg.addClass(C); }
  for (const T of castles) { const C = legacyClass(T, 'castle'); out[C.type] = C; reg.addClass(C); }
  for (const k in townparts) { const T = {...townparts[k], id: 'townpart:' + k, name: k}; T.make = townparts[k].make.bind(townparts[k]); const C = legacyClass(T, 'townpart', 'townpart:' + k); out[C.type] = C; reg.addClass(C); }
  return out;
}
export {Registry};
