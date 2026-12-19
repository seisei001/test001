// 街の平面(道・城壁・区画・ランドマーク)を「歴史を早回しして」作る。街の形成シミュレーター 詳細設計 5-1(12-17 04:37 決定)。
// 単純な決まり(時代の層)を筋書きの順に重ねるだけ。保存はしない。同じ種なら同じ街になる。
// 単位は m。原点=街の核(広場)。x=東, y=南。
// 使い方: import {planTown, STORIES} from './town_plan.js'; const P = planTown({seed, stage, pop, story:'river', front:[5,10], depth:[14,26]});
// 大きな建物の敷地(12-19): bigFoot:(役, 段)=>{w,d} を渡すと、核の層で家より先に敷地を取り P.bigs に入れる(数は bigNeeds・big で上書き)。渡さなければ前と同じ。

export const LAYERS = {core: '核', street: '道沿いの区画', wall: '城壁の輪', gate: '門前の街道', trace: '壁の跡', planned: '計画地区', river: '川岸と港', scatter: '外れの散らばり'};
// 筋書き(街の型ごとの層の順)。案(詳細設計 5-1)
export const STORIES = {
  river: ['core', 'river', 'street', 'wall', 'gate', 'street'],
  hill: ['core', 'street', 'wall', 'gate', 'trace', 'wall', 'street'],
  cross: ['core', 'street', 'gate', 'street'],
  castle: ['core', 'street', 'wall', 'planned', 'gate'],
  planned: ['planned', 'wall', 'gate'],
};

function rng(seed) { let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
const add = (a, b) => [a[0] + b[0], a[1] + b[1]], sub = (a, b) => [a[0] - b[0], a[1] - b[1]], mul = (a, k) => [a[0] * k, a[1] * k];
const len = a => Math.hypot(a[0], a[1]), nrm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l]; };

// 区画どうしの重なりを見る軽い格子(3m のます目)
class Occ {
  constructor() { this.m = new Map(); }
  key(x, y) { return (Math.floor(x / 3) + 20000) * 40000 + (Math.floor(y / 3) + 20000); }
  // 多角形の外箱の中で、多角形に入るます目を順に見る(配列を作らない)。fn が true を返したらそこで止める
  each(poly, fn) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of poly) { if (p[0] < x0) x0 = p[0]; if (p[1] < y0) y0 = p[1]; if (p[0] > x1) x1 = p[0]; if (p[1] > y1) y1 = p[1]; }
    let any = false;
    for (let x = Math.floor(x0 / 3) * 3 + 1.5; x < x1; x += 3) for (let y = Math.floor(y0 / 3) * 3 + 1.5; y < y1; y += 3) if (inside([x, y], poly)) { any = true; if (fn(this.key(x, y))) return true; }
    if (!any) { let cx = 0, cy = 0; for (const p of poly) { cx += p[0]; cy += p[1]; } return !!fn(this.key(cx / poly.length, cy / poly.length)); }
    return false;
  }
  free(poly) { return !this.each(poly, k => this.m.has(k)); }
  take(poly, v = 1) { this.each(poly, k => { this.m.set(k, v); }); }
}
export function inside(p, poly) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }

// 道を引く: 少しずつ向きを揺らしながら進む(地形があれば傾きの小さい方へ曲げる)
function wander(R, p0, dir, L, step, bend, slope, stop) {
  const pts = [p0]; let p = p0, a = Math.atan2(dir[1], dir[0]);
  for (let s = 0; s < L; s += step) {
    a += (R() - 0.5) * bend;
    if (slope) { let best = a, bs = 1e9; for (const da of [-0.35, 0, 0.35]) { const q = add(p, [Math.cos(a + da) * step, Math.sin(a + da) * step]); const v = slope(p, q) + Math.abs(da) * 0.02; if (v < bs) { bs = v; best = a + da; } } a = best; }
    p = add(p, [Math.cos(a) * step, Math.sin(a) * step]); if (stop && stop(p)) break; pts.push(p);
  }
  return pts;
}
// 線を一定の長さごとに歩く(位置・向き)
function walk(pts, from, to, cb) {
  let acc = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], d = sub(b, a), l = len(d), u = nrm(d);
    let t = 0; while (t < l) { const at = acc + t; if (at >= to) return; const r = cb(add(a, mul(u, t)), u, at); if (r === false) return; t += r || 1; if (at < from) {} }
    acc += l;
  }
}

// ---- 大きな建物(働きの器)の数: 街の側が決める(連絡帳 12-19 06:20 の見立て・案)。どう組むかは街の物の担当(townbig_mono.js)。
// 段: S=小・M=中・L=大。並びは敷地を取る順(大きい物・中心に要る物から)。守備兵・富・交通の要が分かれば、兵舎・大倉庫・宿屋の数をそこから増やす。
export function bigNeeds(stage, pop, o = {}) {
  const R = rng(((o.seed ?? 1) ^ 0x5bd1e995) >>> 0), pick = (a, b) => a + Math.floor(R() * (b - a + 1)), L = [];
  const put = (role, st, n = 1) => { for (let i = 0; i < n; i++) L.push({role: 'big:' + role, stage: st, main: role === 'faith' && i === 0 && st !== 'S'}); };
  if (stage <= 0) return L;
  if (stage === 1) { put('faith', 'S'); return L; }
  if (stage === 2) { put('faith', 'M'); put('civic', 'M'); put('trade', 'M'); put('inn', 'M', pick(1, 2)); if (!o.castle && R() < 0.5) put('manor', 'M'); return L; }
  if (stage === 3) { put('faith', 'L'); put('civic', 'M'); put('manor', 'M', pick(1, 2)); put('barracks', 'M'); put('trade', 'M', 2); put('inn', 'M', 3); if (R() < 0.5) put('learning', 'M'); put('faith', 'S', pick(2, 4)); return L; }
  if (stage === 4) { put('faith', 'L', pick(1, 2)); put('civic', 'L'); put('manor', 'M', pick(3, 5)); put('barracks', 'M', 2); put('trade', 'L', 4); put('inn', 'M', pick(5, 8)); put('learning', 'M'); if (R() < 0.5) put('spectacle', 'M'); put('faith', 'S', pick(5, 10)); return L; }
  put('faith', 'L', pick(2, 3)); put('civic', 'L'); put('manor', 'L', pick(6, 10)); put('barracks', 'L', pick(3, 4)); put('trade', 'L', 6); put('inn', 'L', 10); put('learning', 'L', pick(1, 2)); put('spectacle', 'L'); put('theater', 'L'); put('faith', 'S', pick(8, 14));
  return L;
}
// 敷地を取る所: 中心からの近さ(街の道の長さに対する割合)。信仰の大は広場に面し、政・交易・宿は大通りの中ほど、館・学び・催し・兵舎は外寄り
const BIG_AT = {'big:faith': [0.1, 0.5], 'big:civic': [0, 0.3], 'big:trade': [0.25, 0.75], 'big:inn': [0.2, 0.8], 'big:manor': [0.35, 0.85], 'big:learning': [0.3, 0.8], 'big:spectacle': [0.45, 0.95], 'big:theater': [0.3, 0.8], 'big:barracks': [0.55, 1]};

export function planTown(o) {
  const R = rng(o.seed), st = o.stage ?? 3, pop = o.pop ?? 5000;
  const story = (o.story && STORIES[o.story]) || o.layers || STORIES.cross;
  const F = o.front || [5, 10], Dp = o.depth || [14, 26], wideK = o.wideK ?? 1.6;
  const need = Math.ceil(pop / 5);                     // 家の数(1軒約5人)
  const P = {roads: [], walls: [], lots: [], marks: [], river: null, layers: [], need, bigs: [], bigMiss: []};
  const occ = new Occ(); const roadOcc = new Occ(); const riverOcc = new Occ(); const wet = p => riverOcc.m.has(riverOcc.key(p[0], p[1]));
  const bigOcc = new Occ(); const blocked = p => wet(p) || bigOcc.m.has(bigOcc.key(p[0], p[1]));   // 大きな建物の敷地は、後の層の道が通らない
  let rCache = 40, rAt = -1;
  const reachR = () => { if (P.lots.length === rAt) return rCache; if (rAt >= 0 && P.lots.length - rAt < 50 && P.lots.length > 0) return rCache; rAt = P.lots.length; if (!P.lots.length) return (rCache = 40); const ds = P.lots.map(l => len(l.c)).sort((a, b) => a - b); return (rCache = ds[Math.floor(ds.length * 0.92)] + 12); };
  let gen = 0;                                           // 何番目の層か(古い層ほど区画がふぞろい)
  const road = (pts, kind, w) => { const r = {pts, kind, w, gen}; P.roads.push(r); for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], n = nrm([-(b[1] - a[1]), b[0] - a[0]]); roadOcc.take([add(a, mul(n, w / 2)), add(b, mul(n, w / 2)), add(b, mul(n, -w / 2)), add(a, mul(n, -w / 2))]); occ.take([add(a, mul(n, w / 2 + 1)), add(b, mul(n, w / 2 + 1)), add(b, mul(n, -w / 2 - 1)), add(a, mul(n, -w / 2 - 1))]); } return r; };
  // 道沿いに区画を切る: 表の幅はまちまち、奥に細長い。角地(道の端)と外れは広い
  const lotsAlong = (r, from = 0, to = 1e9, sides = [1, -1], mode = 'house') => {
    let made = 0;
    for (const sd of sides) {
      walk(r.pts, from, to, (p, u, at) => {
        if (P.lots.length >= need * 1.05 && mode === 'house') return false;
        const edge = at - from < 10;                         // 角地(道の始まり)
        let w = F[0] + R() * (F[1] - F[0]); const old = Math.max(0, 1 - gen / 6);
        if (R() < 0.12 * old) w *= 1.8;                     // 古い層ほど区画がつながって不ぞろい
        if (edge || mode === 'wide') w *= wideK; else if (R() < 0.05) w *= wideK;   // まれに広い区画(裕福な家・宿)
        const d = (Dp[0] + R() * (Dp[1] - Dp[0])) * (mode === 'ware' ? 0.7 : 1);
        const n = [-u[1] * sd, u[0] * sd], off = r.w / 2 + 1;
        const a = add(p, mul(n, off)), b = add(a, mul(u, w)), c = add(b, mul(n, d)), e = add(a, mul(n, d));
        const poly = [a, b, c, e];
        if (occ.free(poly) && roadOcc.free(poly) ) {
          occ.take(poly); const ctr = mul(add(add(a, b), add(c, e)), 0.25);
          P.lots.push({poly, c: ctr, front: u, face: mul(n, -1), w, d, wide: w >= F[1] * 1.3, gen, kind: mode, layer: P.layers.length - 1}); made++;
        }
        return w + 0.4;
      });
    }
    return made;
  };
  const nearRiver = poly => { for (const q of poly) { for (let i = 1; i < P.river.pts.length; i += 1) { const a = P.river.pts[i - 1], b = P.river.pts[i]; const ab = sub(b, a), t = Math.max(0, Math.min(1, ((q[0] - a[0]) * ab[0] + (q[1] - a[1]) * ab[1]) / (ab[0] ** 2 + ab[1] ** 2))); if (len(sub(q, add(a, mul(ab, t))) ) < P.river.w / 2 + 3) return true; } } return false; };
  const radials = [];
  // 大きな建物の敷地を、家の区画より先に取る(12-19 まとめ役の頼み・連絡帳 06:20 ③)。外形は型が組まずに答える(o.bigFoot(役, 段) → {w, d} か null)。
  // 縮めない: 入らなければ取らずに P.bigMiss へ(型の「入らない」と同じ考え)。区画は {poly, c, face, w, d, role, stage, kind:'big'}。
  const bigLots = pr => {
    const need_ = o.big || bigNeeds(st, pop, {seed: o.seed, castle: o.castle});
    const putLot = (poly, ctr, face, w, d, q) => { occ.take(poly); bigOcc.take(poly); P.bigs.push({poly, c: ctr, face, w, d, role: q.role, stage: q.stage, main: q.main, kind: 'big', gen: 0}); };
    for (const q of need_) {
      const f = o.bigFoot(q.role, q.stage); if (!f) { P.bigMiss.push({...q, why: '型が無い'}); continue; }
      const w = f.w + 2, d = f.d + 2;                   // 1m の余白(塀と前庭)
      let done = false;
      if (q.main) {                                     // 信仰の大: 広場に面し、正面を広場へ向ける(奥へ長い)
        for (let t = 0; t < 48 && !done; t++) {
          const a = (t * 0.618034 % 1) * Math.PI * 2, v = [Math.cos(a), Math.sin(a)], u = [-v[1], v[0]];
          const f0 = mul(v, pr + 2), A = add(f0, mul(u, -w / 2)), B = add(f0, mul(u, w / 2)), C = add(B, mul(v, d)), E = add(A, mul(v, d)), poly = [A, B, C, E];
          if (occ.free(poly) && roadOcc.free(poly)) { putLot(poly, mul(add(add(A, B), add(C, E)), 0.25), mul(v, -1), w, d, q); done = true; }
        }
      }
      const [r0, r1] = BIG_AT[q.role] || [0.2, 0.9];
      for (let t = 0; t < 4 * radials.length && !done; t++) {     // ほかは大通りに面して(正面=道)。中心に近い所から
        const r = radials[(t + Math.floor(R() * radials.length)) % radials.length], tot = r.pts.length * 10;
        for (const sd of R() < 0.5 ? [1, -1] : [-1, 1]) {
          walk(r.pts, tot * r0, tot * r1, (p, u, at) => {
            if (at < tot * r0) return 4;
            const n = [-u[1] * sd, u[0] * sd], A = add(p, mul(n, r.w / 2 + 1)), B = add(A, mul(u, w)), C = add(B, mul(n, d)), E = add(A, mul(n, d)), poly = [A, B, C, E];
            if (occ.free(poly) && roadOcc.free(poly) && !poly.some(wet)) { putLot(poly, mul(add(add(A, B), add(C, E)), 0.25), mul(n, -1), w, d, q); done = true; return false; }
            return 4;
          });
          if (done) break;
        }
      }
      if (!done) P.bigMiss.push({...q, why: '敷地が取れない'});
    }
    if (P.bigs.some(b => b.main)) P.marks = P.marks.filter(m => m.kind !== 'church');   // 広場の教会の印は、信仰の大きな建物の敷地に替わる
  };
  const L0 = 60 + Math.sqrt(pop) * 2.2;                 // 道の長さの目安
  const doLayer = k => {
    P.layers.push(k);
    if (k === 'core') {
      const pr = 14 + Math.sqrt(pop) * 0.12;            // 広場
      const pl = []; for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; pl.push([Math.cos(a) * pr * (0.8 + R() * 0.4), Math.sin(a) * pr * (0.8 + R() * 0.4)]); }
      occ.take(pl); P.plaza = pl; P.marks.push({kind: st >= 3 ? 'church' : 'market', pos: [pr * 0.4, -pr * 0.4]});
      const n = 3 + Math.floor(R() * 3) + (st >= 4 ? 1 : 0);
      const a0 = R() * Math.PI * 2;
      for (let i = 0; i < n; i++) { const a = a0 + i / n * Math.PI * 2 + (R() - 0.5) * 0.7; const pts = wander(R, [Math.cos(a) * pr, Math.sin(a) * pr], [Math.cos(a), Math.sin(a)], L0, 10, 0.35, o.slope); radials.push(road(pts, 'main', 7)); }
      if (o.bigFoot) bigLots(pr);
    } else if (k === 'river') {
      const a = R() * Math.PI, d = [Math.cos(a), Math.sin(a)], off = 30 + R() * 20;
      const p0 = add(mul(d, -L0 * 2.5), mul([-d[1], d[0]], off));
      const pts = wander(R, p0, d, L0 * 5, 15, 0.12); P.river = {pts, w: 18 + st * 6};
      for (let i = 1; i < pts.length; i++) { const A = pts[i - 1], B = pts[i], n = nrm([-(B[1] - A[1]), B[0] - A[0]]), hw = P.river.w / 2 + 2; const q = [add(A, mul(n, hw)), add(B, mul(n, hw)), add(B, mul(n, -hw)), add(A, mul(n, -hw))]; roadOcc.take(q); riverOcc.take(q); }
      // 川岸の荷揚げ場と倉の列(川沿いの道+倉の区画)
      const bank = pts.map(p => add(p, mul([-d[1], d[0]], -(P.river.w / 2 + 6))));
      const r = road(bank, 'quay', 6); lotsAlong(r, L0 * 1.6, L0 * 3.4, [-1], 'ware');
      // 橋: 川を渡る大通りごとに、川の手前から向こう岸まで
      for (const r of radials) { const i = r.pts.findIndex(wet); if (i < 1) continue; let j = i; while (j < r.pts.length - 1 && wet(r.pts[j])) j++; if (wet(r.pts[j])) continue; P.marks.push({kind: 'bridge', a: r.pts[i - 1], b: r.pts[j], pos: mul(add(r.pts[i - 1], r.pts[j]), 0.5)}); }
    } else if (k === 'street') {
      gen++;
      // 今ある道に沿って区画を切る。足りなければ枝の道を出す
      for (const r of P.roads.filter(r => r.kind !== 'quay')) lotsAlong(r);
      let tries = 0, cand = [];
      while (P.lots.length < need * (gen < 3 ? 0.45 * gen : 1) && tries++ < 40 + need / 10) {
        // 枝は、いまの街の外寄り(空きのある所)から出す
        if (tries % 25 === 1) { const rr = gen <= 1 ? 0 : reachR() * 0.55; cand = []; for (const r of P.roads) if (r.kind !== 'quay') for (let j = 1; j < r.pts.length; j++) if (len(r.pts[j]) > rr) cand.push([r, j]); }
        if (!cand.length) break;
        const [base, i] = cand[Math.floor(R() * cand.length)], p = base.pts[i], q = base.pts[i - 1];
        const u = nrm(sub(p, q)), sd = R() < 0.5 ? 1 : -1, n = [-u[1] * sd, u[0] * sd];
        const bp = wander(R, add(p, mul(n, 5)), n, 40 + R() * 80, 8, 0.5, o.slope, blocked); if (bp.length < 3) continue;
        if (!occ.free([bp[1], add(bp[1], [1, 0]), add(bp[1], [1, 1]), add(bp[1], [0, 1])])) continue;   // 出口がふさがっていれば道を引かない
        const br = road(bp, 'lane', 4); if (!lotsAlong(br)) P.roads.pop();   // 区画が1つも取れない道は残さない
      }
    } else if (k === 'wall') {
      gen++;
      const rr = reachR() + 8, pts = [], m = 24; for (let i = 0; i < m; i++) { const a = i / m * Math.PI * 2; const q = rr * (0.92 + R() * 0.16); pts.push([Math.cos(a) * q, Math.sin(a) * q]); }
      const w = {pts, r: rr, gen, gates: []};
      for (const r of radials) { const j = r.pts.findIndex(p => len(p) > rr); if (j > 0) w.gates.push(r.pts[j]); }
      P.walls.push(w); for (const g of w.gates) P.marks.push({kind: 'gate', pos: g});
      // 壁の中を詰める: 壁の内側に沿う裏道と、その区画
      const inner = pts.map(p => mul(p, (rr - 16) / rr)); inner.push(inner[0]);
      const back = road(inner, 'lane', 4); lotsAlong(back, 0, 1e9, [1, -1]);
    } else if (k === 'gate') {
      gen++;
      // 門から出る街道沿い(壁の外)に家が細長く伸びる
      const wr = P.walls.length ? P.walls[P.walls.length - 1].r : 0;
      for (const r of radials) { const last = r.pts[r.pts.length - 1], u = nrm(sub(last, r.pts[r.pts.length - 2])); const ext = wander(R, last, u, L0 * 0.8, 10, 0.3, o.slope); r.pts.push(...ext.slice(1)); }
      for (const r of radials) { let acc = 0, from = 0; for (let i = 1; i < r.pts.length; i++) { acc += len(sub(r.pts[i], r.pts[i - 1])); if (len(r.pts[i]) < wr + 6) from = acc; } lotsAlong(r, from + 6); }
    } else if (k === 'trace') {
      // 古い壁は壊れて環状の道になる(門の一つは塔として残る)
      const w = P.walls[P.walls.length - 1]; if (!w) return;
      w.razed = true; const ring = w.pts.concat([w.pts[0]]); const r = road(ring, 'ring', 8);
      if (w.gates[0]) P.marks.push({kind: 'tower', pos: w.gates[0]});
      gen++; lotsAlong(r, 0, 1e9, [-1]);
    } else if (k === 'planned') {
      gen++;
      // 計画地区: この層だけ升目。今の街の外側の1方向に置く
      const rr = reachR() + 20, a = R() * Math.PI * 2, c0 = [Math.cos(a) * (rr + 60), Math.sin(a) * (rr + 60)], u = [Math.cos(a + Math.PI / 2), Math.sin(a + Math.PI / 2)], v = [Math.cos(a), Math.sin(a)];
      const bw = 40 + R() * 20, nb = 2 + Math.floor(st / 2);
      for (let i = -nb; i <= nb; i++) { const s = road([add(c0, add(mul(u, i * bw), mul(v, -nb * bw))), add(c0, add(mul(u, i * bw), mul(v, nb * bw)))], 'grid', 5); lotsAlong(s, 0, 1e9, [1, -1], 'house'); }
      for (let j = -nb; j <= nb; j += nb) road([add(c0, add(mul(u, -nb * bw), mul(v, j * bw))), add(c0, add(mul(u, nb * bw), mul(v, j * bw)))], 'grid', 5);
      radials.push(road(wander(R, mul(v, 20), v, rr + 40, 10, 0.1), 'main', 7));
    } else if (k === 'scatter') {
      const rr = reachR();
      for (let i = 0; i < 30; i++) { const a = R() * Math.PI * 2, q = rr + 20 + R() * 120, p = [Math.cos(a) * q, Math.sin(a) * q], w = 10 + R() * 8, d = 14 + R() * 10; const poly = [p, add(p, [w, 0]), add(p, [w, d]), add(p, [0, d])]; if (occ.free(poly)) { occ.take(poly); P.lots.push({poly, c: add(p, [w / 2, d / 2]), front: [1, 0], face: [0, -1], w, d, wide: true, gen, kind: 'scatter', layer: P.layers.length - 1}); } }
    }
  };
  for (const k of story) doLayer(k);
  let extra = 0; while (P.lots.length < need * 0.9 && extra++ < 3) doLayer('street');   // 足りなければ道沿いの層を足す
  if (st >= 3 && o.castle) P.marks.push({kind: 'castle', pos: mul(nrm([R() - 0.5, R() - 0.5]), reachR() * 0.5)});
  P.houses = P.lots.length;
  return P;
}
