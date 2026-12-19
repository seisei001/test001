// 街を3Dで組む(街の形成シミュレーター 詳細設計 5章・5-1・5-2)。第1版(12-17)。
// town_plan.js の平面(道・城壁・区画・ランドマーク)を受け取り、THREE の Group にする。
// 家は見せ方の段(5-2・12-16 07:45 決定)どおり: 近くの家=作業台と同じ部品で実体化(house_build.js)、
// 離れた家=家クラスを部品から8つの向きで撮った絵(見る向きに合った絵を出す板)。箱と屋根の仮の形は使わない(12-17 ユーザー指摘)。
// 単位は m。y が上。
import {planTown} from './town_plan.js';
import {Town, Range, Village, Hamlet, House, River, Moat, CityWall, Gate, StoneBase, WallTrace, Bridge, Castle, Enclosure, Prop} from './town_classes.js';
import {loadHouses, recipeFor, makeKeyMat, collect, meshes, bounds, fromRecipe} from './house_build.js';
import * as CL from './castle_lib.js';
import {bigRecipe, bigClassFor} from './townbig_mono.js';
// 大きな建物(働きの器)の型を、役と街の文化から選ぶ(無ければ西の族)。外形は組まずに declare() で答える(12-19 敷地を先に取る)
const bigClass = (role, cul) => bigClassFor(role.slice(4), cul);   // 系統と文化から型を選ぶ(部品の側の口・12-19 m-townparts の問い1)
export const bigFootFor = cul => (role, st) => { const C = bigClass(role, cul); if (!C) return null; const S = C.declare().stages[st]; return S ? {w: S.w, d: S.d[1]} : null; };
import * as CB from './castle_build.js';
let HB = null; const HC = {};
async function houses() { return HB || (HB = await loadHouses()); }
function house(id, s) { const k = id + '#' + s; if (HC[k]) return HC[k]; const L = fromRecipe(recipeFor(HB, id, s).rec, s); return (HC[k] = [L, bounds(L)]); }
// 文化の手本に属し、街に出してよい(town_pool の ok)家クラス
export async function cultureHouses(key) { const H = await houses(); return H.HOUSES.filter(h => h.cult.includes(key) && H.POOL[h.id] && H.POOL[h.id].st === 'ok').map(h => h.id); }
const VIEWS = 8, CELL = 160;

function rng(seed) { let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

// 文化の手本ごとの見た目(案): 壁の色・屋根の色・屋根の傾き・階の高さ
const LOOK = {
  fant: {wall: [0xd8c8a8, 0xc8b090, 0xe0d4b8, 0xb89878], roof: [0x8a4a32, 0x6a3a2a, 0x9a5a3a, 0x5a4a44], pitch: 0.9, floor: 3.2},
  default: {wall: [0xd8c8a8, 0xc8b090, 0xe0d4b8], roof: [0x8a4a32, 0x6a3a2a, 0x9a5a3a], pitch: 0.8, floor: 3.0},
};

function stripGeo(THREE, pts, w, y) { // 線を幅 w の平たい帯にする
  const pos = [], idx = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, nx = -dz / l * w / 2, nz = dx / l * w / 2;
    const yy = typeof y === 'function' ? y(pts[i][0], pts[i][1]) : y; pos.push(pts[i][0] + nx, yy, pts[i][1] + nz, pts[i][0] - nx, yy, pts[i][1] - nz);
    if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

// 街を見る: 街クラスの木(town_classes.js)を「見せ方」が必要とする深さまで作り、木を読んで3Dにする。
// 戻り値の Group の userData.town を release('view') すると、木はデストラクトされる(詳細設計 0-1)。
export async function buildTown(THREE, o) {
  const town = new Town(null, {stage: o.stage, pop: o.pop, story: o.story, castle: o.castle, defense: o.defense ?? (o.stage >= 4 ? 3 : o.stage >= 3 ? 2 : 0), garrison: o.garrison ?? 0, wealth: o.wealth ?? 0.5, industry: o.industry || 'craft', danger: o.danger ?? 0}, o.seed);
  if (!town.m.bigFoot) town.m.bigFoot = bigFootFor(town.m.culture || o.look || 'fant');
  const T0 = performance.now(); town.need('view'); const tTree = performance.now() - T0;
  const G = await drawTown(THREE, town, o, {ground: true});
  G.userData.stat.ms.tree = +tTree.toFixed(0);
  return G;
}
// 地面: 街の広さより一回り大きい草地と畑の帯(5-2 の地面の色)。fields だけなら草地を敷かない(範囲の地面に重ねる)
function groundAndFields(THREE, G, ext, R, o) {
  if (o.ground) { const ground = new THREE.Mesh(new THREE.PlaneGeometry(ext * 2, ext * 2), new THREE.MeshLambertMaterial({color: 0x8fa463})); ground.rotation.x = -Math.PI / 2; G.add(ground); }
  const fieldM = [0xb7a55a, 0x9fae5c, 0xc4b46e, 0x7f9a4e].map(c => new THREE.MeshLambertMaterial({color: c}));
  const n = o.fields ?? 70, s = o.fieldScale ?? 1;
  for (let i = 0; i < n; i++) {
    const a = R() * Math.PI * 2, r = ext * (0.45 + R() * 0.5), w = (40 + R() * 80) * s, d = (120 + R() * 160) * s;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), fieldM[i % 4]); m.rotation.x = -Math.PI / 2; m.rotation.z = a; m.position.set(Math.cos(a) * r, 0.05 + (o.lift || 0), Math.sin(a) * r); G.add(m);
  }
}
// 1つの街・村・集落を3Dにする(木はもう必要とされている)。範囲の中では、位置 town.pos に置く
async function drawTown(THREE, town, o, g = {}) {
  const P = town.plan, R = rng((town.seed ^ 0x5bd1e995) >>> 0);
  const G = new THREE.Group(); G.userData.plan = P; G.userData.town = town;
  const Y = g.yfn || (() => 0);                        // 地面の高さ(範囲では地面のマスの関数。街の中から見た高さ)
  const keyMat = o.keyMat || makeKeyMat(THREE, {tex: () => true, loaded: () => o.redraw && o.redraw()});
  await houses();
  let ext = town instanceof Hamlet ? 40 : 200; for (const l of P.lots) ext = Math.max(ext, Math.abs(l.c[0]), Math.abs(l.c[1]));
  ext += town instanceof Hamlet ? 30 : town instanceof Village ? 60 : 250;
  if (!g.noFields) groundAndFields(THREE, G, ext, R, {ground: g.ground, fields: town instanceof Hamlet ? 4 : town instanceof Village ? 16 : 70, fieldScale: town instanceof Town && !(town instanceof Village) && !(town instanceof Hamlet) ? 1 : 0.6, lift: g.ground ? 0 : 0.02});
  const waterM = new THREE.MeshLambertMaterial({color: 0x5f8fb4, side: THREE.DoubleSide});
  for (const n of town.all(River)) G.add(new THREE.Mesh(stripGeo(THREE, n.m.pts, n.m.w, 0.15), waterM));
  for (const n of town.all(Moat)) { const pts = n.m.pts.map(p => mul2(p, 1 + n.m.off / Math.hypot(p[0], p[1]))); G.add(new THREE.Mesh(stripGeo(THREE, pts.concat([pts[0]]), n.m.width, 0.12), waterM)); }
  const roadM = new THREE.MeshLambertMaterial({color: 0xcdbb8e, side: THREE.DoubleSide}), ringM = new THREE.MeshLambertMaterial({color: 0xb8a070, side: THREE.DoubleSide});
  for (const r of P.roads) G.add(new THREE.Mesh(stripGeo(THREE, dens(r.pts, 20), r.w, (x, z) => Y(x, z) + 0.25), r.kind === 'ring' ? ringM : roadM));
  if (P.plaza) { const sh = new THREE.Shape(P.plaza.map(p => new THREE.Vector2(p[0], -p[1]))); const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshLambertMaterial({color: 0xd9cba0})); m.rotation.x = -Math.PI / 2; m.position.y = 0.3; G.add(m); }

  // ---- 家(区画のメンバーを受け取る House)。家クラスの入口に区画を渡す口が無いので、今は型の中から区画に入る物を選ぶ(liaison.md で依頼中) ----
  const HT = await houseTypes(THREE, o.renderer, o.look), TYPES = HT.types, atlas = HT.atlas, useIds = [...new Set(TYPES.map(t => t.id))];
  const fitType = (l, i) => { const n = TYPES.length; for (let k = 0; k < n; k++) { const t = TYPES[(i * 7 + k * 3 + town.seed) % n]; if (t.w <= l.w + 1 && t.d <= l.d + 1) return t; } return null; };
  const near = g.near ?? o.near ?? 80; const HS = town.all(House).map(h => [Math.hypot((h.m.poly[0][0] + h.m.poly[2][0]) / 2, (h.m.poly[0][1] + h.m.poly[2][1]) / 2), h]).sort((a, b) => a[0] - b[0]);
  // 家は種で大きさと間取りが変わる(組む決まり・間取り・丸ごとの家の大きさ)。作り置きの型が区画に入らない時は、城の町(castle_town.html)と同じく、
  // 文化の家クラスの別の種を試して区画に入る家を探す(縮めない・12-19 05:59 決定)。見つかった家は実体で置く
  const IDS = await cultureHouses(o.look || 'fant'); let CAT = null;
  const fitSeed = (l, i) => {                           // 家クラス×種1〜6の外形の一覧を1度だけ作り、区画に入る物からくじで選ぶ(組むのは1軒2ms ほど)
    if (!CAT) { CAT = []; for (const id of IDS) for (let sd = 1; sd <= 6; sd++) { try { const b = house(id, sd)[1]; CAT.push({id, sd, b, w: b[1] - b[0], d: b[3] - b[2], h: b[4], seeded: true}); } catch (e) {} } }
    const ok = CAT.filter(t => t.w <= l.w + 1 && t.d <= l.d + 1); if (!ok.length) return null;
    ok.sort((a, b) => b.w * b.d - a.w * a.d); const top = ok.slice(0, Math.max(3, Math.ceil(ok.length / 3)));   // 区画をよく埋める大きめの家から
    return top[(i * 7 + town.seed) % top.length]; };
  const realG = {}, bb = []; let nReal = 0, noFit = 0, nSeeded = 0;
  HS.forEach(([, h], rank) => {
    const l = h.m; let t = fitType(l, l.i); if (!t && IDS.length) { t = fitSeed(l, l.i); if (t) nSeeded++; } if (!t) { noFit++; return; }
    const f = l.face, ry = Math.atan2(f[0], f[1]);           // 家の正面(+z)を道へ向ける
    const fx = l.poly[0][0] + (l.poly[1][0] - l.poly[0][0]) / 2, fz = l.poly[0][1] + (l.poly[1][1] - l.poly[0][1]) / 2;
    const ax = [Math.cos(ry), -Math.sin(ry)], cxh = (t.b[0] + t.b[1]) / 2;
    const x = fx - f[0] * (t.b[3] + 0.5) - ax[0] * cxh, z = fz - f[1] * (t.b[3] + 0.5) - ax[1] * cxh;
    h.placed = {id: t.id, sd: t.sd, x, z, ry};
    if (rank < near || t.seeded) { collect(house(t.id, t.sd)[0], realG, null, {x, y: Y(x, z), z, ry, shade: 0.94 + ((l.i * 31) % 13) / 100}); nReal++; }
    else { const cx = x + (ax[0] * cxh + f[0] * (t.b[2] + t.b[3]) / 2), cz = z + (ax[1] * cxh + f[1] * (t.b[2] + t.b[3]) / 2); bb.push([cx, cz, ry, TYPES.indexOf(t), Y(cx, cz)]); }
  });
  const real = new THREE.Group(); const tri = meshes(THREE, realG, keyMat, real); G.add(real);
  if (bb.length) G.add(boards(THREE, atlas, TYPES, bb));

  // ---- 守り・水の建物(城の部品 castle_lib.js / castle_build.js) ----
  CL.reset();
  const outN = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; let n = CL.perp(d); const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (n[0] * m[0] + n[1] * m[1] < 0) n = [-n[0], -n[1]]; return n; };   // 外向き
  for (const n of town.all(StoneBase)) { const pts = n.m.pts.concat([n.m.pts[0]]); for (let i = 1; i < pts.length; i++) CB.plinth(pts[i - 1], pts[i], outN(pts[i - 1], pts[i]), 6, 0, 3); }   // 石垣(壁の足もと)
  const lift = town.all(StoneBase).length ? 3 : 0;
  for (const w of town.all(CityWall)) {
    const pts = w.m.pts.concat([w.m.pts[0]]), gates = town.all(Gate).map(g => g.m.pos), H = w.m.height;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], nn = outN(a, b), L = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
      const g = gates.find(g => CB.segD(g, a, b) < 6), wall = (A, B) => w.m.kind === 'stone' ? CB.at(lift, () => CL.wallRun(A, B, 3, H, nn)) : palisade(A, B);
      if (g) { const t = (g[0] - a[0]) * d[0] + (g[1] - a[1]) * d[1]; wall(a, [a[0] + d[0] * Math.max(0, t - 7), a[1] + d[1] * Math.max(0, t - 7)]); wall([a[0] + d[0] * Math.min(L, t + 7), a[1] + d[1] * Math.min(L, t + 7)], b); CB.at(lift, () => CL.gateBlock(a[0] + d[0] * t, a[1] + d[1] * t, d, nn, 14, 10, H + 4)); }
      else wall(a, b);
      if (w.m.kind === 'stone') CB.at(lift, () => CL.drumTower(a[0], a[1], 4.5, H + 4));
    }
  }
  function palisade(A, B) { const L = Math.hypot(B[0] - A[0], B[1] - A[1]), d = [(B[0] - A[0]) / L, (B[1] - A[1]) / L]; CL.obox('wood', A, d, CL.perp(d), 0, L, -0.3, 0.3, 0, 4); }   // 柵(仮: 柵の部品が無い liaison.md 4章)
  for (const n of town.all(WallTrace)) for (let i = 0; i < n.m.pts.length; i += 6) CL.drumTower(n.m.pts[i][0], n.m.pts[i][1], 4.5, 12, {small: true});
  for (const n of town.all(Bridge)) CB.bridge(n.m.a, n.m.b, 3, false);
  for (const n of town.all(Castle)) { const [x, z] = n.m.pos; CL.keep(x, z, 18, 18, 24, 0); const q = [[-26, -26], [26, -26], [26, 26], [-26, 26]]; for (let i = 0; i < 4; i++) { const a = q[i], b = q[(i + 1) % 4]; CL.wallRun([x + a[0], z + a[1]], [x + b[0], z + b[1]], 3, 10, outN(a, b)); CL.drumTower(x + a[0], z + a[1], 5, 15); } }
  // 区画の石の塀(豊かな区画。区画の奥側の3辺)
  const nearR0 = (HS[Math.min(near, HS.length) - 1] || [60])[0] * 1.5 + 20;
  for (const n of town.all(Enclosure)) if (n.m.kind === 'stone' && Math.hypot(n.m.poly[0][0], n.m.poly[0][1]) < nearR0) { const [a, b, c, e] = n.m.poly; for (const [A, B] of [[b, c], [c, e], [e, a]]) CB.plinth(A, B, outN(A, B), 0.6, 0, 1.6); }   // 石積みの低い塀(城の石垣の部品。塀の専用部品は liaison.md 4章で依頼)
  const CM = CL.makeMats(); let ctri = 0;
  for (const m of CL.MAT_KEYS) { const g = CL.G[m]; if (!g.p.length) continue; const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(g.p, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(g.u, 2)); geo.computeVertexNormals(); G.add(new THREE.Mesh(geo, CM[m] || CM.wall)); ctri += g.p.length / 9; }

  // ---- 広場の建物・道に置く物・区画の庭と柵(作業台の部品 house_build.js) ----
  const lmG = {};
  const putB = (id, x, z, ry, sd = 1) => { try { const [L, b] = house(id, sd); const cx = (b[0] + b[1]) / 2, cz = (b[2] + b[3]) / 2, c = Math.cos(ry), s2 = Math.sin(ry); collect(L, lmG, null, {x: x - (cx * c + cz * s2), y: Y(x, z), z: z - (-cx * s2 + cz * c), ry}); return true; } catch (e) { console.warn('建物が組めない', id, e); return false; } };
  for (const k of P.marks) if (k.kind === 'church') putB('whole:church', k.pos[0], k.pos[1], Math.atan2(-k.pos[0], -k.pos[1]));
  // 大きな建物: 先に取った敷地(P.bigs)ごとに型で組む(段・区画を渡す。縮めず、入らなければ置かない)。正面(+Z)を道か広場へ向ける
  let nBig = 0, bigFail = [], bigTri = 0; const cul = town.m.culture || o.look || 'fant';
  for (const [i, b] of (P.bigs || []).entries()) {
    const C = bigClass(b.role, cul); if (!C) { bigFail.push(b.role + ':型が無い'); continue; }
    const r = bigRecipe(C, ((town.seed ^ (i * 2654435761)) >>> 0) % 997 + 1, {culture: C.cultures.includes(cul) ? cul : C.cultures[0], stage: b.stage, lot: {w: b.w - 1, d: b.d - 1}, built: town.m.founded});
    if (r.rec.fail || !r.rec.parts || !r.rec.parts.length) { bigFail.push(b.role + b.stage + ':' + ((r.rec.fail && r.rec.fail.why) || '組めない')); continue; }
    const L = fromRecipe(r.rec, 1), ry = Math.atan2(b.face[0], b.face[1]);
    collect(L, lmG, null, {x: b.c[0], y: Y(b.c[0], b.c[1]), z: b.c[1], ry}); nBig++; bigTri += L.length;
  }
  // 小物は近くだけ形にする(遠くは見えない大きさ。木には残る)。近く=実体化した家の範囲の1.5倍
  const nearR = (HS[Math.min(near, HS.length) - 1] || [60])[0] * 1.5 + 20, isNear = p => Math.hypot(p[0], p[1]) < nearR;
  let nProp = 0; for (const n of town.all(Prop)) { if (n.m.why === '広場' || isNear(n.m.pos)) { if (putB(n.m.id, n.m.pos[0], n.m.pos[1], n.m.ry || 0, 1 + (n.seed % 5))) nProp++; } }
  for (const n of town.all(Enclosure)) if (n.m.kind === 'fence') { const [a, b, c, e] = n.m.poly, back = [(c[0] + e[0]) / 2, (c[1] + e[1]) / 2], f = n.parent.m.face, p = [back[0] + f[0] * 5, back[1] + f[1] * 5]; if (n.parent.m.d >= 18 && n.parent.m.w >= 9 && isNear(p)) { putB('whole:fence', p[0], p[1], Math.atan2(f[0], f[1])); nProp++; } }
  const lm = new THREE.Group(); meshes(THREE, lmG, keyMat, lm); G.add(lm);
  const T1 = performance.now(); const C = town.check(), W = town.walkGrid(); const tWalk = performance.now() - T1;
  let walk = 0; for (const v of W.g) if (v === 1) walk++;
  G.userData.stat = {real: nReal, boards: bb.length, noFit, types: TYPES.length, ids: useIds, tri, baked: HT.baked, props: nProp, seeded: nSeeded, big: nBig, bigFail, castleTri: ctri, check: C, walkCells: walk, walkKm2: +(walk * W.cell * W.cell / 1e6).toFixed(3), nodes: [...town.walk()].length, ms: {tree: 0, walk: Math.round(tWalk)}};
  G.userData.ext = ext;
  return G;
}
const mul2 = (p, k) => [p[0] * k, p[1] * k];
const dens = (pts, step) => { const o = [pts[0]]; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)); for (let k = 1; k <= n; k++) o.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } return o; };   // 線を細かく(地面に沿わせるため)
// 範囲を見る(詳細設計 0-5・12-17 08:06 決定「作る単位は範囲」): 範囲の木を作り、真ん中の街だけ近くの家を実体にし、
// ほかの街・村・集落は家の絵の板にする(5-2)。街道は地面の帯。範囲の地面は1枚の草地。
export async function buildRange(THREE, o) {
  const T0 = performance.now();
  const rg = o.rangeNode || new Range(null, o.range, o.seed); rg.need('view', 1);   // 範囲 → 街・村・集落まで。地面のマス(ground.js)の子として渡されることもある
  for (const k of rg.kids) { if (!k.m.bigFoot) k.m.bigFoot = bigFootFor(k.m.culture || o.look || 'fant'); k.need('view'); }                                    // 今は範囲の中を全部作る(遠くは絵の板なので軽い)
  const tTree = performance.now() - T0;
  const G = new THREE.Group(); G.userData.range = rg; G.userData.town = o.owner || rg;   // 見終わったら壊す相手(地面のマスか範囲)
  const half = rg.m.side / 2, W = o.world;
  const hwM = new THREE.MeshLambertMaterial({color: 0xc2ad7c, side: THREE.DoubleSide});
  let H = () => 0, H0 = 0;
  if (W) {
    // 大きな街(市場町より上)は整地する(12-15 ④)。村・集落は地形に合わせる
    for (const k of rg.kids) if (!(k instanceof Village) && !(k instanceof Hamlet)) W.addFlat(k.pos[0], k.pos[1], 80 + 60 * Math.sqrt(k.m.pop / 100));
    H0 = W.sample(0, 0).h; H = (x, z) => W.sample(x, z).h - H0;
    const t1 = performance.now(); G.add(terrainFar(THREE, W, half * 1.1, 110, H0, o.nearR ?? 320)); G.add(terrainNear(THREE, W, o.nearR ?? 320, H0)); G.userData.tTerrain = Math.round(performance.now() - t1);
    const rvM = new THREE.MeshLambertMaterial({color: 0x5f8fb4, side: THREE.DoubleSide});
    for (const ln of W.riverLines().lines) G.add(new THREE.Mesh(stripGeo(THREE, dens(ln.pts, 40), ln.w, (x, z) => H(x, z) + 0.4), rvM));
  } else { const ground = new THREE.Mesh(new THREE.PlaneGeometry(rg.m.side * 1.1, rg.m.side * 1.1), new THREE.MeshLambertMaterial({color: 0x8fa463})); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.05; G.add(ground); }
  for (const r of rg.roads) G.add(new THREE.Mesh(stripGeo(THREE, dens(r.pts, 60), r.w, (x, z) => H(x, z) + 0.5), hwM));
  const keyMat = makeKeyMat(THREE, {tex: () => true, loaded: () => o.redraw && o.redraw()});
  let center = null; const st = {towns: 0, villages: 0, hamlets: 0, real: 0, boards: 0, noFit: 0};
  for (const k of rg.kids) {
    const isC = k.pos[0] === 0 && k.pos[1] === 0 && !(k instanceof Village) && !(k instanceof Hamlet);
    const g = await drawTown(THREE, k, {...o, keyMat}, {ground: false, noFields: !!W, near: isC ? (o.near ?? 80) : 0, yfn: W ? (x, z) => H(k.pos[0] + x, k.pos[1] + z) : null});
    g.position.set(k.pos[0], 0, k.pos[1]); G.add(g);
    if (isC) center = g;
    const u = g.userData.stat; st.real += u.real; st.boards += u.boards; st.noFit += u.noFit;
    st[k instanceof Hamlet ? 'hamlets' : k instanceof Village ? 'villages' : 'towns']++;
  }
  G.userData.plan = center ? center.userData.plan : null;
  G.userData.stat = {...(center ? center.userData.stat : {}), range: rg.check(), all: st, ms: {...(center ? center.userData.stat.ms : {}), tree: Math.round(tTree), total: Math.round(performance.now() - T0)}};
  G.userData.ext = center ? center.userData.ext : 600; G.userData.half = half; G.userData.world = W;
  return G;
}
// 見終わった街を壊す(デストラクタ)。3Dの網を捨て、街の木も壊す
export function dropTown(G) { if (!G) return; G.traverse(m => { if (m.geometry) m.geometry.dispose(); }); if (G.userData.town) G.userData.town.release('view'); G.userData.town = null; }

// ---- 家の型(家クラス×種)と、8つの向きの絵 ----
// 作り置きの絵 w3d/houses/<文化>.png と型の表 .json があれば読むだけ。無ければその場で1回だけ撮り、ページを開いている間は使い回す。
const TYPE_CACHE = {};
const U = p => new URL(p, import.meta.url).href;
function pickTypes(ids) { // 型は24まで(絵の大きさの上限)。家クラスが多い文化は、決まった一部を使う
  const maxT = 24, per = Math.max(1, Math.min(3, Math.floor(maxT / Math.max(1, ids.length))));
  const useIds = ids.length * per <= maxT ? ids : ids.map((id, i) => [((i + 1) * 2654435761) >>> 0, id]).sort((a, b) => a[0] - b[0]).slice(0, maxT).map(x => x[1]);
  const T = []; for (const id of useIds) for (let k = 0; k < per; k++) { const sd = 1 + k * 7; try { const b = house(id, sd)[1]; T.push({id, sd, b, w: b[1] - b[0], d: b[3] - b[2], h: b[4]}); } catch (e) { console.warn('家が組めない', id, e); } }
  return T;
}
export async function houseTypes(THREE, Rr, key) {
  if (TYPE_CACHE[key]) return TYPE_CACHE[key];
  try {
    const r = await fetch(U('w3d/houses/' + key + '.json'));
    if (r.ok) { const meta = await r.json(); const tex = await new THREE.TextureLoader().loadAsync(U('w3d/houses/' + key + '.png')); tex.colorSpace = THREE.LinearSRGBColorSpace; return (TYPE_CACHE[key] = {types: meta.types, atlas: tex, baked: true}); }
  } catch (e) {}
  await houses(); const ids = await cultureHouses(key), types = pickTypes(ids);
  const atlas = shootAtlas(THREE, Rr, types, makeKeyMat(THREE, {tex: () => false, loaded: () => {}}));
  return (TYPE_CACHE[key] = {types, atlas, baked: false});
}
// 作り置きの絵を作る(道具 mapstyle/tools/bake_houses.js から呼ぶ)。{meta, png(dataURL)}
export async function bakeHouseTypes(THREE, Rr, key) {
  await houses(); const ids = await cultureHouses(key), types = pickTypes(ids);
  const atlas = shootAtlas(THREE, Rr, types, makeKeyMat(THREE, {tex: () => false, loaded: () => {}}));
  return {meta: {note: '家クラスを部品から8つの向きで撮った絵の型の表(town_view.js)。行=型、列=向き(正面から右回りに45度ずつ)', key, views: VIEWS, cell: CELL, types: types.map(t => ({id: t.id, sd: t.sd, b: t.b, w: t.w, d: t.d, h: t.h, bw: t.bw, bh: t.bh}))}, png: atlas.userData.canvas.toDataURL('image/png')};
}
// 家の型を8つの向きから撮る(正面=+z から右回りに45度ずつ。見下ろし20度)。1枚の絵に並べる
function shootAtlas(THREE, Rr, TYPES, keyMat) {
  const cv = document.createElement('canvas'); cv.width = VIEWS * CELL; cv.height = Math.max(1, TYPES.length) * CELL;
  const g = cv.getContext('2d'), rt = new THREE.WebGLRenderTarget(CELL, CELL), px = new Uint8Array(CELL * CELL * 4), img = g.createImageData(CELL, CELL);
  const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight(0xfffaf0, 0x6d7458, 1.0)); const sun = new THREE.DirectionalLight(0xfff4e0, 1.2); sun.position.set(-0.6, 1, 0.5); sc.add(sun);
  const EL = 20 * Math.PI / 180, prevT = Rr.getRenderTarget(), prevC = Rr.getClearAlpha(), prevCol = Rr.getClearColor(new THREE.Color());
  Rr.setClearColor(0x000000, 0);
  TYPES.forEach((t, k) => {
    const grp = new THREE.Group(); meshes(THREE, collect(house(t.id, t.sd)[0], {}), keyMat, grp); sc.add(grp);
    const cx = (t.b[0] + t.b[1]) / 2, cz = (t.b[2] + t.b[3]) / 2, r = Math.hypot(t.w, t.d) / 2 + 0.3, H = t.h + 0.3;
    // 板の大きさ: 幅=2r、高さ=見下ろしで見える高さ
    t.bw = 2 * r; t.bh = H * Math.cos(EL) + 2 * r * Math.sin(EL);
    const cam = new THREE.OrthographicCamera(-r, r, t.bh / 2, -t.bh / 2, 0.1, 500);
    for (let v = 0; v < VIEWS; v++) {
      const a = v / VIEWS * Math.PI * 2, d = 100;
      // 地面の中心(足もと)が板の下の辺に来るように、見る点を決める
      const base = new THREE.Vector3(cx, 0, cz), dir = new THREE.Vector3(Math.sin(a) * Math.cos(EL), Math.sin(EL), Math.cos(a) * Math.cos(EL));
      const up = new THREE.Vector3(-Math.sin(a) * Math.sin(EL), Math.cos(EL), -Math.cos(a) * Math.sin(EL));
      const ctr = base.clone().add(up.clone().multiplyScalar(t.bh / 2 - r * Math.sin(EL)));
      cam.position.copy(ctr).add(dir.multiplyScalar(d)); cam.up.copy(up); cam.lookAt(ctr); cam.updateProjectionMatrix();
      Rr.setRenderTarget(rt); Rr.clear(); Rr.render(sc, cam); Rr.readRenderTargetPixels(rt, 0, 0, CELL, CELL, px);
      for (let y = 0; y < CELL; y++) img.data.set(px.subarray((CELL - 1 - y) * CELL * 4, (CELL - y) * CELL * 4), y * CELL * 4);
      g.putImageData(img, v * CELL, k * CELL);
    }
    sc.remove(grp); grp.traverse(m => m.geometry && m.geometry.dispose());
  });
  Rr.setRenderTarget(prevT); Rr.setClearColor(prevCol, prevC); rt.dispose();
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.LinearSRGBColorSpace;   // 撮った色は直線の値のまま(二重に暗くしない) tex.flipY = true; tex.generateMipmaps = true;
  tex.userData = {canvas: cv}; return tex;
}
// 離れた家の板: 縦の軸のまわりだけカメラへ向き、カメラの向きに合った絵(8つの向きのどれか)を出す
function boards(THREE, atlas, TYPES, bb) {
  const n = bb.length, geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([-.5, 0, 0, .5, 0, 0, .5, 1, 0, -.5, 1, 0], 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); geo.setIndex([0, 1, 2, 0, 2, 3]);
  const pos = new Float32Array(n * 3), face = new Float32Array(n), row = new Float32Array(n), size = new Float32Array(n * 2);
  bb.forEach(([x, z, ry, k, y], i) => { pos.set([x, y || 0, z], i * 3); face[i] = ry; row[i] = k; size[i * 2] = TYPES[k].bw; size[i * 2 + 1] = TYPES[k].bh; });
  geo.setAttribute('aPos', new THREE.InstancedBufferAttribute(pos, 3)); geo.setAttribute('aFace', new THREE.InstancedBufferAttribute(face, 1));
  geo.setAttribute('aRow', new THREE.InstancedBufferAttribute(row, 1)); geo.setAttribute('aSize', new THREE.InstancedBufferAttribute(size, 2));
  geo.instanceCount = n;
  const mat = new THREE.ShaderMaterial({
    uniforms: {map: {value: atlas}, rows: {value: TYPES.length}, views: {value: VIEWS}, fogColor: {value: new THREE.Color(0xb9cdd6)}, fogNear: {value: 1e6}, fogFar: {value: 2e6}},
    vertexShader: `attribute vec3 aPos; attribute float aFace; attribute float aRow; attribute vec2 aSize; uniform float rows; uniform float views; varying vec2 vUv; varying float vFog;
      void main(){ vec3 tc = cameraPosition - aPos; float a = atan(tc.x, tc.z); float rel = a - aFace; float s = mod(floor(rel / 6.2831853 * views + 0.5), views);
        vec3 right = normalize(vec3(tc.z, 0.0, -tc.x)); vec3 p = aPos + right * position.x * aSize.x + vec3(0.0, 1.0, 0.0) * position.y * aSize.y;
        vUv = vec2((s + uv.x) / views, 1.0 - (aRow + 1.0 - uv.y) / rows);
        vec4 mv = modelViewMatrix * vec4(p, 1.0); vFog = -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform sampler2D map; uniform vec3 fogColor; uniform float fogNear; uniform float fogFar; varying vec2 vUv; varying float vFog;
      void main(){ vec4 c = texture2D(map, vUv); if (c.a < 0.5) discard; gl_FragColor = vec4(mix(c.rgb, fogColor, smoothstep(fogNear, fogFar, vFog)), 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.name = 'boards'; return m;
}

// ---- 範囲の地面(地面のマス ground.js): 遠く=場所の関数を粗く(110m)引いた網、近く=2mの地面のマス(区画)の網 ----
function tint(h, slope, water, x, z) {   // 地面の色(案): 草地・畑(平らで低い所)・岩(急)・雪(高い所)・水
  if (water) return [0.37, 0.56, 0.71];
  const n = Math.sin(x * 0.013) * Math.cos(z * 0.011), farm = slope < 0.08 && n > 0.2;
  let c = farm ? [0.72, 0.65, 0.36] : [0.52, 0.62, 0.36];
  if (slope > 0.35) c = [0.5, 0.48, 0.44]; else if (slope > 0.2) c = c.map((v, i) => v * 0.6 + [0.5, 0.48, 0.44][i] * 0.4);
  return c;
}
function terrainFar(THREE, W, half, step, H0, hole) {
  const n = Math.ceil(half * 2 / step) + 1, pos = new Float32Array(n * n * 3), col = new Float32Array(n * n * 3), hs = new Float32Array(n * n);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x = -half + j * step, z = -half + i * step, s = W.sample(x, z); hs[i * n + j] = s.h; pos.set([x, s.h - H0 - 0.6, z], (i * n + j) * 3); }
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const k = i * n + j, a = hs[Math.min(n - 1, i + 1) * n + j] - hs[Math.max(0, i - 1) * n + j], b = hs[i * n + Math.min(n - 1, j + 1)] - hs[i * n + Math.max(0, j - 1)];
    col.set(tint(hs[k], Math.hypot(a, b) / (2 * step), false, pos[k * 3], pos[k * 3 + 2]), k * 3); }
  const idx = []; for (let i = 0; i < n - 1; i++) for (let j = 0; j < n - 1; j++) { const x = -half + (j + 0.5) * step, z = -half + (i + 0.5) * step; if (Math.abs(x) < hole - step && Math.abs(z) < hole - step) continue; const k = i * n + j; idx.push(k, k + n, k + 1, k + 1, k + n, k + n + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({vertexColors: true})); m.name = 'terrainFar'; return m;
}
function terrainNear(THREE, W, R, H0) {
  const grp = new THREE.Group(); grp.name = 'terrainNear';
  const T = 128; for (let tz = Math.floor(-R / T); tz * T < R; tz++) for (let tx = Math.floor(-R / T); tx * T < R; tx++) {
    const t = W.tile(tx * T + 1, tz * T + 1), Gd = t.grid, N = Gd.N, pos = new Float32Array(N * N * 3), col = new Float32Array(N * N * 3);
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const k = i * N + j, x = t.x0 + j * 2, z = t.z0 + i * 2; pos.set([x, Gd.h[k] - H0, z], k * 3);
      const a = Gd.h[Math.min(N - 1, i + 1) * N + j] - Gd.h[Math.max(0, i - 1) * N + j], b = Gd.h[i * N + Math.min(N - 1, j + 1)] - Gd.h[i * N + Math.max(0, j - 1)];
      col.set(tint(Gd.h[k], Math.hypot(a, b) / 4, Gd.water[Math.min(63, i) * 64 + Math.min(63, j)], x, z), k * 3); }
    const idx = []; for (let i = 0; i < N - 1; i++) for (let j = 0; j < N - 1; j++) { const k = i * N + j; idx.push(k, k + N, k + 1, k + 1, k + N, k + N + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    grp.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({vertexColors: true})));
  }
  return grp;
}
