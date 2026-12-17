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
    // 原点(m の座標の 0,0)=見る街の位置(世界の画素・小数)。x=東・z=南(m)
    const o = slice.origin || {x: this.c0 + this.n / 2, y: this.r0 + this.n / 2}; this.ox = o.x; this.oy = o.y;
    const lat = (90 - this.oy * 180 / this.H) * Math.PI / 180; this.mx = this.km * 1000 * Math.max(Math.cos(lat), 0.05); this.mz = this.km * 1000;
    this.seed = (slice.seed >>> 0) || 1; this.rivers = null; this._relief = null; this.flats = [];
    this.saved = new Map();                        // 一度見せた地面の区画(データ化した物)。ほかのシミュレーターの変更もここに書く
  }
  // ---- 場所の関数(主人公視点のマスはこれで高さ・水を出す。どのマスも単独で同じ値になる) ----
  toPx(x, z) { return [this.ox + x / this.mx, this.oy + z / this.mz]; }          // m → 世界の画素
  toM(px, py) { return [(px - this.ox) * this.mx, (py - this.oy) * this.mz]; }    // 世界の画素 → m
  _at(f, i, j) { const n = this.n; i = Math.max(0, Math.min(n - 1, i)); j = Math.max(0, Math.min(n - 1, j)); return this.a[f][i * n + j]; }
  // 世界の高さを、マスの真ん中どうしでなめらかにつなぐ(3次の補間)
  base(x, z) {
    const [px, py] = this.toPx(x, z), fi = py - this.r0 - 0.5, fj = px - this.c0 - 0.5, i0 = Math.floor(fi), j0 = Math.floor(fj), ti = fi - i0, tj = fj - j0;
    const cr = (p0, p1, p2, p3, t) => p1 + 0.5 * t * (p2 - p0 + t * (2 * p0 - 5 * p1 + 4 * p2 - p3 + t * (3 * (p1 - p2) + p3 - p0)));
    const row = di => cr(this._at('高さ', i0 + di, j0 - 1), this._at('高さ', i0 + di, j0), this._at('高さ', i0 + di, j0 + 1), this._at('高さ', i0 + di, j0 + 2), tj);
    return cr(row(-1), row(0), row(1), row(2), ti);
  }
  // マスのまわりの高さの差(起伏の大きさの元)。山は大きく、平野は小さい
  relief(x, z) {
    if (!this._relief) { const n = this.n, R = new Float32Array(n * n); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { let lo = 1e9, hi = -1e9; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const v = this._at('高さ', i + a, j + b); lo = Math.min(lo, v); hi = Math.max(hi, v); } R[i * n + j] = hi - lo; } this._relief = R; }
    const [px, py] = this.toPx(x, z), fi = py - this.r0 - 0.5, fj = px - this.c0 - 0.5, i0 = Math.floor(fi), j0 = Math.floor(fj), ti = fi - i0, tj = fj - j0, n = this.n;
    const g = (i, j) => this._relief[Math.max(0, Math.min(n - 1, i)) * n + Math.max(0, Math.min(n - 1, j))];
    return (g(i0, j0) * (1 - tj) + g(i0, j0 + 1) * tj) * (1 - ti) + (g(i0 + 1, j0) * (1 - tj) + g(i0 + 1, j0 + 1) * tj) * ti;
  }
  // ガウス揺らぎ(12-17 21:10 ユーザー決定「高さは…標準偏差みたいなもの。ガウス揺らぎで土地のアンジュレーション」)。
  // 平均0・標準偏差1の揺らぎ。値のノイズを 14km(世界のマスの半分)から 7m まで11の大きさで重ね、大きい波ほど強く(地球の地形に近い傾き H=0.8 私の案)。
  // いちばん大きい波をマスの半分にするので、マスの中の平均はほぼ0になり、世界のマスの高さ(平均)を崩さない。
  gauss(x, z) {
    const h = (a, b, k) => { let t = (Math.imul(a, 374761393) + Math.imul(b, 668265263) + Math.imul(k + this.seed, 2147483647)) | 0; t = Math.imul(t ^ (t >>> 13), 1274126177); return ((t ^ (t >>> 16)) >>> 0) / 4294967296 * 2 - 1; };
    let v = 0;
    for (let k = 0, L = 14000; k < 11; k++, L /= 2) { const u = x / L + k * 0.37, w = z / L + k * 0.71, a = Math.floor(u), b = Math.floor(w), fu = u - a, fw = w - b, su = fu * fu * (3 - 2 * fu), sw = fw * fw * (3 - 2 * fw);
      v += Math.pow(0.5, 0.8 * k) * ((h(a, b, k) * (1 - su) + h(a + 1, b, k) * su) * (1 - sw) + (h(a, b + 1, k) * (1 - su) + h(a + 1, b + 1, k) * su) * sw); }
    if (!this._gsd) { let s2 = 0, n = 0; this._gsd = 1; for (let q = 0; q < 4000; q++) { const g = this.gauss((q * 7919) % 200000 - 100000, (q * 104729) % 200000 - 100000); s2 += g * g; n++; } this._gsd = Math.sqrt(s2 / n); }
    return v / this._gsd;
  }
  // マスの起伏の大きさ(標準偏差 m)。世界のデータに標準偏差は無いので、まわり3×3マスの高さの差の半分とする(私の案)。平野でも最低8m
  sd(x, z) { return Math.max(8, 0.5 * this.relief(x, z)); }
  // 川の線: 世界の「このマスから下流のマスへ」を守り、マスの中の通る点をマスごとの種で決める(隣のマスと必ずつながる)。曲がりは線ごとの種
  riverLines() {
    if (this.rivers) return this.rivers;
    const n = this.n, L = [], pt = (i, j) => { const r = this.r0 + i, c = this.c0 + j, hh = (k) => { let t = Math.imul(r * 92821 + c * 68917 + k, 2654435761) ^ this.seed; t = Math.imul(t ^ (t >>> 15), 2246822519); return ((t ^ (t >>> 13)) >>> 0) / 4294967296 - 0.5; }; return this.toM(c + 0.5 + hh(1) * 0.5, r + 0.5 + hh(2) * 0.5); };
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const k = i * n + j, q = this.a['流量'][k], d = this.a['下流'][k], kind = this.a['種類'][k];
      if (q <= 1 || d < 0 || (kind !== 0 && kind !== 4)) continue;
      const i2 = i + Math.floor(d / 3) - 1, j2 = j + (d % 3) - 1; if (i2 < 0 || j2 < 0 || i2 >= n || j2 >= n) continue;
      const A = pt(i, j), B = pt(i2, j2), w = 3 * Math.sqrt(q);                    // 幅(m)の目安: 流量の平方根に比例(案)
      let pts = [A, B];
      for (let it = 0; it < 5; it++) { const o = [pts[0]]; for (let m = 1; m < pts.length; m++) { const a = pts[m - 1], b = pts[m], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz);
        const sd = Math.sin((a[0] * 12.9898 + a[1] * 78.233 + this.seed) * 0.001) * 43758.5453, r = (sd - Math.floor(sd)) - 0.5;
        o.push([(a[0] + b[0]) / 2 - dz / l * r * l * 0.35, (a[1] + b[1]) / 2 + dx / l * r * l * 0.35], b); } pts = o; }
      L.push({pts, w, q});
    }
    // 近い線を探すための入れ物(1km ごと)
    const grid = new Map(), key = (x, z) => Math.floor(x / 1000) + ',' + Math.floor(z / 1000);
    L.forEach((ln, li) => { for (let m = 1; m < ln.pts.length; m++) { const a = ln.pts[m - 1], b = ln.pts[m]; for (let t = 0; t <= 1; t += 0.25) { const p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { const kk = (Math.floor(p[0] / 1000) + dx) + ',' + (Math.floor(p[1] / 1000) + dz); if (!grid.has(kk)) grid.set(kk, new Set()); grid.get(kk).add(li * 10000 + m); } } } });
    return (this.rivers = {lines: L, grid, key});
  }
  // 川までの距離(m)と、その川の幅
  riverAt(x, z) {
    const R = this.riverLines(), set = R.grid.get(R.key(x, z)); let best = 1e9, w = 0;
    if (set) for (const id of set) { const ln = R.lines[Math.floor(id / 10000)], m = id % 10000, a = ln.pts[m - 1], b = ln.pts[m], dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1;
      const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l2)), d = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); if (d < best) { best = d; w = ln.w; } }
    return [best, w];
  }
  // その場所の地面: 高さ=世界の高さ(平均)+標準偏差×ガウス揺らぎ。川のそばは揺らぎを谷底(平均より2標準偏差下)へ下げ、川は低い所を通す。
  // 揺らぎ(川の谷を入れた後)。平均を崩さないための補正の前
  rawG(x, z) {
    const sd = this.sd(x, z); let g = this.gauss(x, z);
    const [d, w] = this.riverAt(x, z);
    if (w > 0) { const floor = Math.max(w * 2, 30), V = floor + 600 + 4 * sd;          // 谷底の平らな幅と、谷の斜面が尾根の高さに戻る距離(私の案)
      const t = Math.min(1, Math.max(0, (d - floor) / (V - floor))); g = Math.min(g, -2 + 4 * t * t * (3 - 2 * t)); }
    return [g, d, w, sd];
  }
  // 世界のマスごとの補正: マスの中の揺らぎの平均(20×20点で測る・マスごとに1回)。マスの真ん中どうしをなめらかにつないで引く
  gOff(x, z) {
    if (!this._off) this._off = new Map();
    const [px, py] = this.toPx(x, z), fi = py - 0.5, fj = px - 0.5, i0 = Math.floor(fi), j0 = Math.floor(fj), ti = fi - i0, tj = fj - j0;
    const m = (i, j) => { const k = i + ',' + j; let v = this._off.get(k); if (v === undefined) { let s = 0; for (let a = 0; a < 20; a++) for (let c = 0; c < 20; c++) { const [mx, mz] = this.toM(j + (c + 0.5) / 20, i + (a + 0.5) / 20); s += this.rawG(mx, mz)[0]; } v = s / 400; this._off.set(k, v); } return v; };
    return (m(i0, j0) * (1 - tj) + m(i0, j0 + 1) * tj) * (1 - ti) + (m(i0 + 1, j0) * (1 - tj) + m(i0 + 1, j0 + 1) * tj) * ti;
  }
  sample(x, z) {
    const b = this.base(x, z), [g0, d, w, sd] = this.rawG(x, z), water = d < w / 2, g = g0 - this.gOff(x, z);
    let h = b + sd * g;
    if (water) h -= 1 + Math.sqrt(w) * 0.5;                                              // 川の水面の下の深さ
    // 大きな街は地形を変える(12-15 ④の決定): 街の広さの中は街の高さに整地し、外へなだらかにつなぐ
    for (const f of this.flats) { const dd = Math.hypot(x - f.x, z - f.z); if (dd < f.r * 1.6) { const k = Math.min(1, Math.max(0, (dd - f.r) / (f.r * 0.6))), s = k * k * (3 - 2 * k); h = f.h * (1 - s) + h * s; } }
    return {h, water, riverD: d, riverW: w};
  }
  // 整地の輪を足す(範囲が街を置く時に呼ぶ)。輪の中の高さ=街の真ん中の、整地する前の高さ
  addFlat(x, z, r) { const f0 = this.flats; this.flats = []; const h = this.sample(x, z).h; this.flats = f0; this.flats.push({x, z, r, h}); this.bump(); }
  bump() { for (let k = 0; k < this.ver.length; k++) this.ver[k]++; }      // 地形が変わった(作った地面の区画を作り直す)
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

  // ---- 主人公視点のマスは GroundTile(2m・25cm)。世界のマスは、その区画の親(座標で決まる) ----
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

// ---- 地面の区画と2mのマス(12-17 18:11 ユーザー決定「2メートル、25センチ」) ----
// 地面のマス=2m四方。細かい形が要る所は25cm四方(2mの8分の1)。世界のマス1つを全部2mで持つと約2億マスになるので、
// 64×64マス(128m四方)の「地面の区画」を要る所だけ作る(地形は場所の関数なので、どの区画も単独で同じ値になる)。
// 区画のメンバー: 角の高さ(65×65)・水か・傾き(度)。1つのマスは at(i,j)、25cm は fine(i,j)(8×8 の角の高さ 9×9)。
export const CELL = 2, SUB = 8, TILE = 64;
export class GroundTile extends Node {
  // m: world・ti・tj(区画の番号。区画の左上=ti*128m, tj*128m。x=東・z=南)
  get w() { return this.m.world; }
  get x0() { return this.m.tj * TILE * CELL; }
  get z0() { return this.m.ti * TILE * CELL; }
  get 親() { const [px, py] = this.w.toPx(this.x0 + TILE, this.z0 + TILE); return this.w.cell(Math.floor(py), Math.floor(px)); }   // 区画の真ん中がある世界のマス
  // 一度見せた区画はデータとして保存し、次からはそれを読む(12-17 21:12 ユーザー決定「一度見せればデータ化しときゃいいんだよ」)
  get key() { return this.m.ti + ',' + this.m.tj; }
  get grid() {
    if (this._g) return this._g;
    const sv = this.w.saved.get(this.key); if (sv) return (this._g = sv);
    const N = TILE + 1, h = new Float32Array(N * N), wa = new Uint8Array(TILE * TILE);
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) h[i * N + j] = this.w.sample(this.x0 + j * CELL, this.z0 + i * CELL).h;
    for (let i = 0; i < TILE; i++) for (let j = 0; j < TILE; j++) wa[i * TILE + j] = this.w.sample(this.x0 + (j + 0.5) * CELL, this.z0 + (i + 0.5) * CELL).water ? 1 : 0;
    this._g = {N, h, water: wa}; this.w.saved.set(this.key, this._g); return this._g;
  }
  at(i, j) { const G = this.grid, N = G.N, a = G.h[i * N + j], b = G.h[i * N + j + 1], c = G.h[(i + 1) * N + j], d = G.h[(i + 1) * N + j + 1];
    const sl = Math.hypot((b + d - a - c) / 2, (c + d - a - b) / 2) / CELL;
    return {i, j, x: this.x0 + (j + 0.5) * CELL, z: this.z0 + (i + 0.5) * CELL, 高さ: (a + b + c + d) / 4, 水: !!G.water[i * TILE + j], 傾き: Math.atan(sl) * 180 / Math.PI, 区画: this}; }
  // 25cm のマス(要る時だけ): 2m のマス(i,j)を 8×8 に割った角の高さ
  fine(i, j) { const N = SUB + 1, h = new Float32Array(N * N), x = this.x0 + j * CELL, z = this.z0 + i * CELL, st = CELL / SUB;
    for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) h[a * N + b] = this.w.sample(x + b * st, z + a * st).h; return {N, step: st, h}; }
}
// 区画を得る(無ければ作る)。x,z(m)の場所を含む区画
World.prototype.tile = function (x, z) {
  const ti = Math.floor(z / (TILE * CELL)), tj = Math.floor(x / (TILE * CELL)), key = ti + ',' + tj;
  if (!this.tiles) this.tiles = new Map();
  let t = this.tiles.get(key); if (!t) { t = new GroundTile(null, {world: this, ti, tj}, (ti * 73856093) ^ (tj * 19349663)); this.tiles.set(key, t); } return t;
};
// 要らなくなった区画を捨てる(デストラクタ)。keep(t) が偽の区画を壊す
World.prototype.dropTiles = function (keep) { if (!this.tiles) return; for (const [k, t] of this.tiles) if (!keep(t)) { t.destruct(); t._g = null; this.tiles.delete(k); } };

// 保存した区画を書き出す・読み込む(端末やファイルに置く口)。高さは cm の整数
World.prototype.exportSaved = function () { const o = {}; for (const [k, g] of this.saved) o[k] = {h: Array.from(g.h, v => Math.round(v * 100)), w: Array.from(g.water)}; return o; };
World.prototype.importSaved = function (o) { for (const k in o) this.saved.set(k, {N: TILE + 1, h: Float32Array.from(o[k].h, v => v / 100), water: Uint8Array.from(o[k].w)}); };
