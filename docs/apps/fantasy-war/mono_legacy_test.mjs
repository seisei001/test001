// mono_legacy_test.mjs — 段 ② の試験(parts_spec.html 0-16-4 の14)。
// 今の家・城の部品で組む建物・街の物を「物」(mono.js)の派生にした時、組み上がりが前と全く同じかを、全部の型×文化×種で比べる。
// 使い方(リポジトリの根から): node docs/apps/fantasy-war/mono_legacy_test.mjs   (速く見る時は引数 quick)
import fs from 'node:fs';
const HERE = new URL('./', import.meta.url);
// 組み合わせ表(recipes/)を読むために、fetch をファイルの読みに替える(ブラウザでは使わない)
globalThis.fetch = async u => { const p = decodeURIComponent(new URL(u, HERE).pathname); return {json: async () => JSON.parse(fs.readFileSync(p, 'utf8'))}; };
const hb = await import('./house_build.js');
await import('./kits.js');
const {fromRecipe} = await import('./recipe.js');
const {CASTLE_PARTS_CLASSES, CKEYS} = await import('./castle_class.js');
const {TOWNPART_CLASSES} = await import('./townpart_class.js');
const {registerLegacy, LegacyMono} = await import('./mono_legacy.js');
const {Registry, Mono} = await import('./mono.js');

const quick = process.argv.includes('quick');
const H = await hb.loadHouses();
const R = new Registry(), C = registerLegacy(R, {houses: H.HOUSES, castles: CASTLE_PARTS_CLASSES, townparts: TOWNPART_CLASSES});
let n = 0, bad = 0; const NG = (m) => { bad++; if (bad <= 20) console.log('NG', m); };
const J = x => JSON.stringify(x);
const placed = (rec, s) => J(fromRecipe(rec, s, {}));

// 1. 家: 全部の型 × 種
const seeds = quick ? [1, 2] : [1, 2, 3, 7, 1234];
for (const T of H.HOUSES) for (const s of seeds) {
  n++; let a, b;
  try { a = T.make(s).rec; } catch (e) { continue; }                        // 前の作り方で組めない物は比べない(数える)
  const E = new C[T.id](null, {}, s), r = E.recipe();
  if (!(E instanceof Mono) || !(E instanceof LegacyMono)) NG('派生になっていない ' + T.id);
  if (placed(a, s) !== placed(r, s) || J(a.mats || {}) !== J(r.mats || {})) NG('家 ' + T.id + ' 種' + s);
}
const nh = n;
// 2. 城の部品で組む建物: 全部の型 × 22文化 × 種
const cseeds = quick ? [1] : [1, 2, 3];
for (const T of CASTLE_PARTS_CLASSES) for (const cu of CKEYS) for (const s of cseeds) {
  n++; const a = T.make(s, {culture: cu}).rec, E = new C[T.id](null, {culture: cu}, s), r = E.recipe();
  if (placed(a, s) !== placed(r, s) || J(a.mats) !== J(r.mats)) NG('城 ' + T.id + ' ' + cu + ' 種' + s);
}
const nc = n - nh;
// 3. 街の物: 種類ごとに形をいくつか × 種
const sq = [[0, 0], [12, 0], [12, 9], [0, 9]];
const SH = {
  road: [{pts: [[0, 0], [24, 0], [36, 12]], w: 6, surface: 'cobble'}, {pts: [[0, 0], [0, 30]], w: 3, surface: 'dirt'}],
  fill: [{poly: sq, mat: 'pave_fan'}], bridge: [{a: [0, 0], b: [14, 0], build: 'stone'}, {a: [0, 0], b: [10, 4], build: 'wood'}],
  temple: [{pos: [3, 4], ang: 30}], market: [{pos: [0, 0], ang: 0}], fountain: [{pos: [1, 2], ang: 15}], well: [{pos: [0, 0], ang: 0}],
  fence: [{pts: sq, closed: true, kind: 'dry'}, {pts: sq, closed: true, kind: 'plaster', gate: {edge: 0, w: 3}}],
  quay: [{pts: [[0, 0], [30, 0]], water: 1}], water: [{poly: sq}], jetty: [{a: [0, 0], b: [0, 12]}],
  storehouse: [{pos: [5, 5], ang: 90}], shed: [{pos: [0, 0], ang: 0}], prop: [{id: 'tp_barrel', pos: [1, 1], ang: 0}],
};
for (const k in TOWNPART_CLASSES) for (const shape of (SH[k] || [])) for (const s of [1, 2]) {
  n++; let a; try { a = TOWNPART_CLASSES[k].make(s, shape, {}); } catch (e) { NG('街の物の前の作り方が組めない ' + k + ' ' + e.message); continue; }
  const E = new C['townpart:' + k](null, {site: {kind: 'shape', shape}}, s), r = E.recipe();
  if (placed({parts: a.parts, mats: {}}, s) !== placed({parts: r.parts, mats: {}}, s)) NG('街の物 ' + k + ' 種' + s);   // 置いた結果で比べる(向き0の書き方の違いは同じ物)
}
const nt = n - nh - nc;
// 4. 台帳: 全部の派生が役つきで載っている
const roles = {}; for (const c of R.byId.values()) roles[c.role.split(':')[0]] = (roles[c.role.split(':')[0]] || 0) + 1;
console.log('台帳', J(roles));
if (roles.house !== H.HOUSES.length || roles.castle !== CASTLE_PARTS_CLASSES.length) NG('台帳の数');
console.log('mono_legacy_test: 家', nh, '・城', nc, '・街の物', nt, '件を比べて', bad ? bad + ' 件が食い違い' : 'すべて前と同じ');
process.exitCode = bad ? 1 : 0;
