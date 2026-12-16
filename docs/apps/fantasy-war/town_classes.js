// 街の形成シミュレーター: 必要な時に作るクラスの木(詳細設計 第2版 0章・12-17 承認)。
// どのクラスも同じ形: メンバー(必要な物だけ)・コンストラクタ(必要になった時に子を作る)・必要とする者・デストラクタ(誰も必要としなくなったら壊す)・合計の約束。
// 作る順: 範囲 → 街・村・集落(村は近い街の衛星) → 守り・水・道・地区 → 区画 → 囲い・庭・家(詳細設計 0-5・12-17 08:06 決定「作る単位は範囲」)。動く物と通れる所の地図は街が持つ。
// ここは形のデータだけを作る(3Dの網は town_view.js が作る)。同じメンバー・種なら同じ物になる。
import {planTown} from './town_plan.js';

function rng(seed) { let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
const add = (a, b) => [a[0] + b[0], a[1] + b[1]], sub = (a, b) => [a[0] - b[0], a[1] - b[1]], mul = (a, k) => [a[0] * k, a[1] * k];
const len = a => Math.hypot(a[0], a[1]), nrm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l]; };

export class Node {
  constructor(parent, m, seed) { this.parent = parent; this.m = m; this.seed = seed >>> 0; this.kids = null; this.needers = new Set(); }
  get kind() { return this.constructor.name; }
  construct() { return []; }                      // 子を作る(各クラスで書く)
  need(who, depth = 99) {                          // who が depth 段下まで必要とする
    this.needers.add(who);
    if (depth > 0) { if (!this.kids) this.kids = this.construct(); for (const k of this.kids) k.need(who, depth - 1); }
    return this;
  }
  release(who) {                                    // who がもう必要としない。誰もいなくなったら壊す
    this.needers.delete(who);
    if (this.kids) for (const k of this.kids) k.release(who);
    if (!this.needers.size) this.destruct();
  }
  destruct() { if (this.kids) for (const k of this.kids) k.destruct(); this.kids = null; }
  *walk() { yield this; if (this.kids) for (const k of this.kids) yield* k.walk(); }
  all(K) { const o = []; for (const n of this.walk()) if (n instanceof K) o.push(n); return o; }
}

// ---- 街: メンバーは townsim.py の必須メンバー(場所・段階・人口・文化・経済・軍・創建の年・種) ----
export class Town extends Node {
  construct() {
    const m = this.m;
    const P = this.makePlan();
    this.plan = P;
    const kids = [new Defense(this, {level: m.defense, garrison: m.garrison, walls: P.walls, castle: P.marks.find(k => k.kind === 'castle'), danger: m.danger}, this.seed ^ 0x1111),
      new Water(this, {river: P.river, bridges: P.marks.filter(k => k.kind === 'bridge')}, this.seed ^ 0x2222),
      new Roads(this, {roads: P.roads, plaza: P.plaza, marks: P.marks, wealth: m.wealth, industry: m.industry}, this.seed ^ 0x3333)];
    // 地区=歴史の層ごと(古い核・壁の中・門前・計画地区…)
    const byLayer = new Map(); P.lots.forEach((l, i) => { const k = l.layer; if (!byLayer.has(k)) byLayer.set(k, []); byLayer.get(k).push(i); });
    for (const [layer, idx] of byLayer) kids.push(new District(this, {layer: P.layers[layer], idx, wealth: m.wealth}, this.seed ^ (layer * 7919)));
    return kids;
  }
  makePlan() { const m = this.m; return planTown({seed: this.seed, stage: m.stage, pop: m.pop, story: m.story, castle: m.castle}); }
  get pos() { return this.m.pos || [0, 0]; }        // 範囲の中の位置(m)。真ん中の街が [0,0]
  destruct() { super.destruct(); this.plan = null; this._walk = null; }
  // 合計の約束(0-1 ⑤): 子を足すと親のメンバーに合うか
  check(perHouse = 5) {
    const houses = this.all(House).length, need = Math.ceil(this.m.pop / perHouse);
    return {houses, need, popRatio: +(houses * perHouse / this.m.pop).toFixed(2), garrison: this.m.garrison, gates: this.all(Gate).length};
  }
  // 通れる所の地図(0-2): 2mの格子。1=通れる(道・広場・橋)、0=通れない/空き地(畑は通れる=2)
  walkGrid(cell = 2) {
    if (this._walk) return this._walk;
    const P = this.plan; let ext = 100; for (const l of P.lots) ext = Math.max(ext, Math.abs(l.c[0]) + 30, Math.abs(l.c[1]) + 30);
    const n = Math.ceil(ext * 2 / cell), g = new Uint8Array(n * n).fill(2);
    const idx = (x, y) => { const i = Math.floor((x + ext) / cell), j = Math.floor((y + ext) / cell); return i >= 0 && j >= 0 && i < n && j < n ? j * n + i : -1; };
    const line = (pts, w, v) => { for (let k = 1; k < pts.length; k++) { const a = pts[k - 1], b = pts[k], L = len(sub(b, a)), u = nrm(sub(b, a)), nn = [-u[1], u[0]]; for (let t = 0; t <= L; t += cell / 2) for (let s = -w / 2; s <= w / 2; s += cell / 2) { const q = add(add(a, mul(u, t)), mul(nn, s)), i = idx(q[0], q[1]); if (i >= 0) g[i] = v; } } };
    if (P.river) line(P.river.pts, P.river.w, 0);
    for (const r of P.roads) line(r.pts, r.w, 1);
    for (const b of P.marks.filter(k => k.kind === 'bridge' && k.a)) line([b.a, b.b], 5, 1);
    for (const w of P.walls) if (!w.razed) line(w.pts.concat([w.pts[0]]), 3, 0);
    for (const l of P.lots) { const [a, b, c, e] = l.poly; for (let s = 0; s <= 1; s += 0.2) for (let t = 0; t <= 1; t += 0.2) { const q = add(add(a, mul(sub(b, a), s)), mul(sub(e, a), t)), i = idx(q[0], q[1]); if (i >= 0) g[i] = 0; } }
    for (const gt of this.all(Gate)) { const i = idx(gt.m.pos[0], gt.m.pos[1]); if (i >= 0) g[i] = 1; }
    return (this._walk = {g, n, cell, ext, idx, walkable: (x, y) => { const i = idx(x, y); return i >= 0 && g[i] > 0; }});
  }
}

// ---- 守り: 守りの段 0=無し 1=土塁と柵 2=城壁 3=城壁と堀と石垣(軍のメンバーから) ----
export class Defense extends Node {
  construct() {
    const m = this.m, out = [];
    for (const w of m.walls) {
      if (w.razed) { out.push(new WallTrace(this, {pts: w.pts}, this.seed)); continue; }
      const kind = m.level >= 2 ? 'stone' : 'palisade';
      out.push(new CityWall(this, {pts: w.pts, kind, height: m.level >= 3 ? 11 : 9}, this.seed));
      for (const g of w.gates) out.push(new Gate(this, {pos: g, kind}, this.seed));
      if (m.level >= 3) { out.push(new Moat(this, {pts: w.pts, off: 14, width: 12}, this.seed)); out.push(new StoneBase(this, {pts: w.pts}, this.seed)); }
    }
    if (m.castle) out.push(new Castle(this, {pos: m.castle.pos, level: m.level}, this.seed));
    return out;
  }
}
export class CityWall extends Node {}
export class WallTrace extends Node {}
export class Gate extends Node {}
export class Moat extends Node {}
export class StoneBase extends Node {}
export class Castle extends Node {}

// ---- 水: 川・橋・井戸 ----
export class Water extends Node {
  construct() { const o = []; if (this.m.river) o.push(new River(this, this.m.river, this.seed)); for (const b of this.m.bridges) if (b.a) o.push(new Bridge(this, b, this.seed)); return o; }
}
export class River extends Node {}
export class Bridge extends Node {}

// ---- 道: 道と広場と、道に置く物(富と産業で数と種類が変わる) ----
export class Roads extends Node {
  construct() {
    const m = this.m, R = rng(this.seed), o = [], put = (id, pos, ry, why) => o.push(new Prop(this, {id, pos, ry, why}, (R() * 1e9) >>> 0));
    // 広場: 噴水・井戸・屋台(市の日)
    if (m.plaza) { put('whole:fountain', [0, 0], 0, '広場'); const ns = 2 + Math.round(m.wealth * 6); for (let i = 0; i < ns; i++) { const a = i / ns * Math.PI * 2 + R() * 0.3, r = 9 + R() * 4; put('whole:stall', [Math.cos(a) * r, Math.sin(a) * r], -a + Math.PI / 2, '市'); } }
    for (const r of m.roads) {
      const main = r.kind === 'main', quay = r.kind === 'quay';
      // 街灯: 富のある街の大通り / 荷車・木箱: 大通りと岸 / 道しるべ: 大通りの始まり
      const step = main ? (m.wealth > 0.6 ? 28 : 60) : quay ? 30 : 0; if (!step) continue;
      let acc = 0, next = step * (0.5 + R() * 0.5);
      for (let i = 1; i < r.pts.length; i++) {
        const a = r.pts[i - 1], b = r.pts[i], L = len(sub(b, a)), u = nrm(sub(b, a)), n = [-u[1], u[0]], ry = Math.atan2(u[0], u[1]);
        while (acc + L >= next) {
          const t = next - acc, p = add(a, mul(u, t)), side = R() < 0.5 ? 1 : -1, q = add(p, mul(n, side * (r.w / 2 - 0.6)));
          if (len(p) > 18) {
            if (quay) put(R() < 0.6 ? 'whole:crates' : 'whole:cart', q, ry, '荷揚げ');
            else if (m.wealth > 0.6 && R() < 0.6) put('whole:lamp', q, ry, '街灯');
            else put(R() < 0.5 ? 'whole:cart' : 'whole:crates', q, ry, '荷');
          }
          next += step * (0.7 + R() * 0.6);
        }
        acc += L;
      }
      if (main && r.pts.length > 3) put('whole:signpost', add(r.pts[2], mul(nrm(sub(r.pts[3], r.pts[2])), 0)), 0, '道しるべ');
    }
    return o;
  }
}
export class Prop extends Node {}

// ---- 地区: 歴史の層ごとの区画のまとまり ----
export class District extends Node {
  construct() { const P = this.parent.plan; return this.m.idx.map(i => new Lot(this, {...P.lots[i], i, wealth: this.m.wealth}, (this.seed ^ (i * 2654435761)) >>> 0)); }
}
// ---- 区画: 囲い(塀・柵)・庭・家。区画のメンバーを家へ渡す ----
export class Lot extends Node {
  construct() {
    const m = this.m, R = rng(this.seed), o = [];
    const rich = m.wealth > 0.75 && (m.wide ? R() < 0.6 : R() < 0.06);   // 豊かな街の、広い区画と一部の区画だけ
    // 家: 区画のメンバー(幅・奥行き・正面の向き・富・広い区画か)を渡す(0-2 段5)
    o.push(new House(this, {w: m.w, d: m.d, face: m.face, front: m.front, poly: m.poly, wide: m.wide, wealth: m.wealth, kind: m.kind, i: m.i}, R() * 1e9));
    // 囲い: 豊かな広い区画は石の塀、外れ・村の区画は柵と庭(区画の奥側の3辺)
    if (rich) o.push(new Enclosure(this, {poly: m.poly, kind: 'stone'}, this.seed));
    else if (m.kind === 'scatter' || (m.wide && R() < 0.5)) { o.push(new Enclosure(this, {poly: m.poly, kind: 'fence'}, this.seed)); }
    // 庭と薪: 奥行きに余りがある区画の奥
    if (m.d > 16 && R() < 0.5) { const back = mul(add(m.poly[2], m.poly[3]), 0.5), p = add(back, mul(m.face, 4)); o.push(new Prop(this, {id: R() < 0.6 ? 'whole:garden' : 'whole:woodpile', pos: p, ry: Math.atan2(m.face[0], m.face[1]), why: '庭'}, this.seed)); }
    return o;
  }
}
export class Enclosure extends Node {}
export class House extends Node {}

// ---- 範囲(詳細設計 0-5・12-17 08:06 ユーザー決定): 1マス四方の中の街・村・集落を一緒に作る ----
// メンバー(townsim.py の near_towns.json の「範囲」): 辺m・街[{dx,dz,段階,人口,…}]・村と集落の数と人口・柵・危険。
// 置き方(案): 街は世界のデータの位置。街どうしを街道で結び、真ん中の街から外へも街道を出す。
// 村は街道沿い(街の外側 0.8〜6km)に置き、いちばん近い街に結ぶ(衛星村落・街の子 sats)。集落は街道から離れた所にばらばらに置く。
// 地形(高さ・川・畑の向き)は、まだ範囲の中の細かい形を持っていないので使っていない(限界)。
export class Range extends Node {
  construct() {
    const m = this.m, R = rng(this.seed), half = m.side / 2, kids = [], towns = [];
    for (const t of m.towns) { const k = new Town(this, {...t, pos: [t.dx, t.dz]}, t.seed); k.sats = []; towns.push(k); kids.push(k); }
    // 街道: 真ん中の街から外へ(4〜6本)と、街どうし
    const roads = [], wander = (a, b, w, kind) => { const pts = [a], n = Math.max(2, Math.round(len(sub(b, a)) / 600)), u = nrm(sub(b, a)), nn = [-u[1], u[0]];
      for (let i = 1; i < n; i++) pts.push(add(add(a, mul(sub(b, a), i / n)), mul(nn, (R() - 0.5) * 160))); pts.push(b); roads.push({pts, w, kind}); };
    const nOut = 4 + Math.floor(R() * 3), a0 = R() * Math.PI * 2;
    for (let i = 0; i < nOut; i++) { const a = a0 + i / nOut * Math.PI * 2 + (R() - 0.5) * 0.5; wander([0, 0], [Math.cos(a) * half * 1.2, Math.sin(a) * half * 1.2], 6, 'highway'); }
    for (let i = 1; i < towns.length; i++) wander([0, 0], towns[i].pos, 5, 'highway');
    this.roads = roads;
    const reach = t => 80 + 60 * Math.sqrt(t.m.pop / 100);          // 街の広さの目安(m)。村を街の外に置くため
    const far = p => towns.every(t => len(sub(p, t.pos)) > reach(t) + 300) && Math.abs(p[0]) < half && Math.abs(p[1]) < half;
    const placed = [], spaced = (p, d) => placed.every(q => len(sub(p, q)) > d);
    const onRoad = () => { const r = roads[Math.floor(R() * roads.length)], k = 1 + Math.floor(R() * (r.pts.length - 1)), a = r.pts[k - 1], b = r.pts[k], t = R(); const p = add(a, mul(sub(b, a), t)), u = nrm(sub(b, a)); return add(p, mul([-u[1], u[0]], (R() < 0.5 ? -1 : 1) * (40 + R() * 80))); };
    const nearest = p => towns.reduce((b, t) => len(sub(p, t.pos)) < len(sub(p, b.pos)) ? t : b, towns[0]);
    const vp = m.villages ? m.villagePop / m.villages : 0, hp = m.hamlets ? m.hamletPop / m.hamlets : 0;
    for (let i = 0; i < m.villages; i++) {
      let p = null; for (let k = 0; k < 60 && !p; k++) { const q = onRoad(); if (far(q) && spaced(q, 900)) p = q; }
      if (!p) continue; placed.push(p);
      const t = nearest(p), v = new Village(this, {stage: 1, pop: Math.round(vp * (0.6 + R() * 0.8)), story: 'cross', castle: false, defense: m.fence ? 1 : 0, garrison: 0, wealth: 0.3 + R() * 0.2, industry: 'farming', danger: m.danger, pos: p, town: t.m.id}, R() * 1e9);
      t.sats.push(v); kids.push(v);
    }
    for (let i = 0; i < m.hamlets; i++) {
      let p = null; for (let k = 0; k < 60 && !p; k++) { const q = [(R() - 0.5) * 2 * half * 0.95, (R() - 0.5) * 2 * half * 0.95]; if (far(q) && spaced(q, 500)) p = q; }
      if (!p) continue; placed.push(p);
      kids.push(new Hamlet(this, {stage: 0, pop: Math.max(5, Math.round(hp * (0.6 + R() * 0.8))), defense: 0, garrison: 0, wealth: 0.25, industry: 'farming', danger: m.danger, pos: p, town: nearest(p).m.id}, R() * 1e9));
    }
    // 合計の約束: 置けた村・集落で、世界のデータの人口をちょうど分ける(置けなかった分も残りの村へ)
    for (const [K, total] of [[Village, m.villagePop], [Hamlet, m.hamletPop]]) {
      const vs = kids.filter(x => x instanceof K), w = vs.reduce((a, x) => a + x.m.pop, 0); let left = total;
      vs.forEach((x, i) => { x.m.pop = i === vs.length - 1 ? Math.max(1, left) : Math.max(1, Math.round(x.m.pop / w * total)); left -= x.m.pop; });
    }
    return kids;
  }
  // 合計の約束: 範囲の街・村・集落の人口の和が、世界のデータの和に合うか
  check() { const k = this.kids || [], sum = K => k.filter(x => x.constructor === K).reduce((s, x) => s + x.m.pop, 0);
    return {towns: k.filter(x => x.constructor === Town).length, villages: k.filter(x => x instanceof Village).length, hamlets: k.filter(x => x instanceof Hamlet).length,
      villagePop: sum(Village), villagePopData: this.m.villagePop, hamletPop: sum(Hamlet), hamletPopData: this.m.hamletPop,
      sats: Object.fromEntries(k.filter(x => x.constructor === Town).map(t => [t.m.id, t.sats.length]))}; }
}
// 村: 街と同じ作り方(歴史の筋書き)を小さく。結ばれた街(衛星)の寿命で残る・消える
export class Village extends Town {}
// 集落: 道を作らず、家を数軒ばらばらに置く(地形に影響される小さな集まり 12-15 決定)
export class Hamlet extends Town {
  makePlan() {
    const R = rng(this.seed), n = Math.max(1, Math.ceil(this.m.pop / 5)), lots = [];
    for (let i = 0; i < n * 4 && lots.length < n; i++) {
      const c = [(R() - 0.5) * 70, (R() - 0.5) * 70], a = R() * Math.PI * 2, f = [Math.cos(a), Math.sin(a)], u = [-f[1], f[0]], w = 9 + R() * 4, d = 12 + R() * 6;
      if (lots.some(l => len(sub(l.c, c)) < 16)) continue;
      const fc = add(c, mul(f, d / 2)), poly = [add(fc, mul(u, -w / 2)), add(fc, mul(u, w / 2)), add(add(fc, mul(u, w / 2)), mul(f, -d)), add(add(fc, mul(u, -w / 2)), mul(f, -d))];
      lots.push({poly, c, front: u, face: f, w, d, wide: false, gen: 0, kind: 'scatter', layer: 0});
    }
    return {roads: [], walls: [], lots, marks: [], river: null, layers: ['scatter'], need: n, plaza: null};
  }
}
