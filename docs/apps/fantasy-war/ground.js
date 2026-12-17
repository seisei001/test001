// ground.js — 地面のマス(項目 n-ground・詳細設計 ground_design.html)。第1版(12-17)。
// 12-17 17:50 ユーザー決定「街の部品と考えず地面の部品と考えた方がいい」・17:52「まず親の動的メンバクラスを作ろう」。
// 親は地面のマス。街・村・集落・畑・森・川・道は、地面のマスに乗る「地面の部品」。
// 世界(大元)は世界のデータを持ち、ほかのシミュレーターも書き換える(地形データと同じ 12-17 05:33)。
// 地面のマスのメンバーは写しを持たず、毎回 世界から読む(=動的メンバー)。世界が書き換わると版が上がり、マスは古くなった子を壊す。
import {Node, Range} from './town_classes.js';

// 世界のデータの欄(townsim.py の near_towns.json「地面」と同じ名前)。意味・単位は ground_design.html 2章
export const FIELDS = ['高さ', '種類', '下流', '流量', '気候', '畑', '街', '文化圏', '村', '集落', '農村人口', '柵', '危険', '魔力'];
export const KIND = ['陸', '海', '湖', '池', '川', '氷河'];

// ---- 世界(大元): 世界のデータの持ち主。いまは見る所のまわりの切り出し(5×5マス)だけを持つ ----
export class World {
  constructor(slice) {
    this.r0 = slice['行']; this.c0 = slice['列']; this.n = slice.n; this.km = slice['辺km']; this.W = 1400; this.H = 700;
    this.a = {}; for (const f of FIELDS) this.a[f] = Float32Array.from(slice[f]);
    this.ver = new Uint32Array(this.n * this.n);   // マスごとの版(書き換えのたびに上がる)
    this.cells = new Map();                        // 作った地面のマス(同じマスは1つだけ)
  }
  idx(r, c) { const i = r - this.r0, j = ((c - this.c0) % this.W + this.W) % this.W; return i >= 0 && j >= 0 && i < this.n && j < this.n ? i * this.n + j : -1; }
  has(r, c) { return this.idx(r, c) >= 0; }
  get(f, r, c) { const k = this.idx(r, c); return k < 0 ? undefined : this.a[f][k]; }
  // ほかのシミュレーターが書く口(例: 街の形成が畑の割合を変える・戦が村を焼く)。版が上がり、そのマスの子は次に要る時に作り直される
  set(f, r, c, v) { const k = this.idx(r, c); if (k < 0) return false; this.a[f][k] = v; this.ver[k]++; return true; }
  version(r, c) { const k = this.idx(r, c); return k < 0 ? 0 : this.ver[k]; }
  // 地面のマスを得る(無ければ作る。メンバーは持たないので作るのは軽い)
  cell(r, c, parts) { const key = r + ',' + ((c % this.W) + this.W) % this.W; let g = this.cells.get(key); if (!g) { g = new GroundCell(null, {world: this, r, c: ((c % this.W) + this.W) % this.W, level: 0, parts}, (r * 73856093) ^ (c * 19349663)); this.cells.set(key, g); } return g; }
}

// ---- 地面のマス ----
// メンバー(m): world・r・c(世界のマスの行と列)・level(0=世界のマス約28.6km。1=戦域 約1.4km・2=戦場 約130m は次の版)・parts(乗る物の元のデータ)。
// 地形・水・気候・土地・人・魔力のメンバーは、下の読み口で毎回世界から読む(写しを持たない)。
export class GroundCell extends Node {
  get w() { return this.m.world; }
  get r() { return this.m.r; }
  get c() { return this.m.c; }
  get(f) { return this.w.get(f, this.r, this.c); }
  // 地形
  get 高さ() { return this.get('高さ'); }                 // m(海は0以下)
  get 種類() { return KIND[this.get('種類')]; }           // 陸・海・湖・池・川・氷河
  get 陸() { const k = this.get('種類'); return k === 0 || k === 4; }
  // 水: 川はマスからマスへのつながり(下流の隣のマス)と、年の流量(m³/秒)。幅・深さは流量から出す(持たない 12-05)
  get 下流() { const d = this.get('下流'); return d < 0 ? null : [this.r + Math.floor(d / 3) - 1, this.c + (d % 3) - 1]; }
  get 上流() { const o = []; for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) { if (!dr && !dc) continue; const r = this.r + dr, c = this.c + dc; if (!this.w.has(r, c)) continue; const d = this.w.get('下流', r, c); if (d >= 0 && r + Math.floor(d / 3) - 1 === this.r && c + (d % 3) - 1 === this.c) o.push([r, c]); } return o; }
  get 流量() { return this.get('流量'); }
  get 川() { return this.流量 > 1 && this.陸; }
  // 気候・土地
  get 気候() { return this.get('気候'); }                  // ケッペンの区分の番号(climate/koppen.npz)
  get 畑() { return this.get('畑'); }                      // マスの中の畑の割合(街の形成が書く)
  get 街の割合() { return this.get('街'); }
  // 人(街の形成シミュレーターが決める)
  get 文化圏() { return this.get('文化圏'); }
  get 村() { return this.get('村'); }
  get 集落() { return this.get('集落'); }
  get 農村人口() { return this.get('農村人口'); }
  get 柵() { return !!this.get('柵'); }
  get 危険() { return this.get('危険'); }
  get 魔力() { return this.get('魔力'); }
  // 隣の8マス(端は世界の切り出しの外なら除く)。子を作る時、なめらかにつなぐのに使う
  get 隣() { const o = []; for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) if ((dr || dc) && this.w.has(this.r + dr, this.c + dc)) o.push(this.w.cell(this.r + dr, this.c + dc)); return o; }
  // いまのメンバーをまとめて見る(確かめ用)
  members() { const o = {}; for (const k of ['高さ', '種類', '流量', '川', '気候', '畑', '街の割合', '文化圏', '村', '集落', '農村人口', '柵', '危険', '魔力']) o[k] = this[k]; o.下流 = this.下流; o.上流 = this.上流; return o; }

  // 動的: 世界の版が作った時と違えば、古い子を壊してから作り直す
  need(who, depth = 99) {
    const v = this.w.version(this.r, this.c);
    if (this.kids && this._ver !== v) { const was = [...this.needers]; this.destruct(); this.needers = new Set(was); }
    this._ver = v; return super.need(who, depth);
  }
  // 子: 乗る物(地面の部品)。第1版は「範囲」(街・村・集落)だけ。細かい地形の子のマス(戦域・戦場)は次の版
  construct() {
    const o = [], p = this.m.parts;
    if (p && p.range) o.push(new Range(this, {...p.range, villages: this.村 | 0, hamlets: this.集落 | 0, fence: this.柵, danger: this.危険}, p.seed));
    return o;
  }
}
