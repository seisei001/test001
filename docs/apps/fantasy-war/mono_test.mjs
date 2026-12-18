// mono_test.mjs — 親の基準クラス「物」(mono.js)の試験(parts_spec.html 0-16-4 の14 の段 ①)。
// 使い方(リポジトリの根から): node docs/apps/fantasy-war/mono_test.mjs
// 小さな試しの派生(城壁・塔・家・区画)と試しの台帳で、約束どおりに動くかを確かめる。本物の部品は読まない。
import {Mono, Node, Registry, narrow, fits, candidates, mixSeed, dice} from './mono.js';

let bad = 0, n = 0;
const ok = (c, msg) => { n++; if (!c) { bad++; console.log('NG', msg); } };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// ---- 試しの台帳 ----
const R = new Registry();
const part = (id, role, o = {}) => R.add({kind: 'part', id, role, ...o});
// 城壁の一間(西の族・文化つき)。ロシアは燕尾の歯
part('w_eu', 'wall_bay', {family: 'west', cultures: ['eu'], paint: true, has: ['merlon_square']});
part('w_ru', 'wall_bay', {family: 'west', cultures: ['ru'], paint: true, has: ['merlon_swallow']});
part('w_jp', 'wall_bay', {family: 'east', cultures: ['jp'], paint: false, has: ['dobe']});
part('t_eu', 'tower_top', {family: 'west', cultures: ['eu'], paint: true});
part('t_onion', 'tower_top', {family: 'west', cultures: ['ru'], paint: true, has: ['onion'], not: ['merlon_square']});
part('t_jp', 'tower_top', {family: 'east', cultures: ['jp'], not: ['onion']});
// 家の部品
part('roof_thatch', 'roof', {cultures: ['eu'], has: ['thatch']});
part('roof_tile', 'roof', {cultures: ['eu', 'ru']});
part('roof_slate', 'roof', {cultures: ['eu'], rank: 4});
part('chim_brick', 'chimney', {cultures: ['eu'], not: ['thatch']});
part('chim_stone', 'chimney', {cultures: ['eu']});
part('win_a', 'window', {cultures: ['eu']});
part('win_b', 'window', {cultures: ['eu']});
part('win_c', 'window', {cultures: ['eu']});

// ---- 試しの派生 ----
class Wall extends Mono {
  static type = 'test_wall';
  static get seats() { return [{name: 'bay', role: 'wall_bay', count: o => o.m.n || 5, group: 'bay'}, {name: 'top', role: 'tower_top', count: 2}]; }
  layout(seat, c, i) { return {at: [i * 4, 0, 0]}; }
}
class House extends Mono {
  static type = 'test_house';
  static get seats() { return [{name: 'roof', role: 'roof'}, {name: 'chimney', role: 'chimney', optional: true}, {name: 'win', role: 'window', count: 4, group: 'win'}]; }
  static declare() { return {role: 'building', w: [6, 10], d: [8, 14], cultures: ['eu'], family: 'west'}; }
  layout(seat, c, i) { return {at: [i * 2, seat.name === 'roof' ? 3 : 1, 0]}; }
}
class Hut extends Mono {           // 小さい家(幅4〜6)
  static type = 'test_hut';
  static get seats() { return [{name: 'roof', role: 'roof'}]; }
  static declare() { return {role: 'building', w: [4, 6], d: [5, 8], cultures: ['eu'], family: 'west'}; }
}
class Broken extends Mono {        // 中の席が必ず組めない家(候補の無い役)
  static type = 'test_broken';
  static get seats() { return [{name: 'x', role: 'no_such_role'}]; }
  static declare() { return {role: 'building', w: [5, 12], d: [5, 14], cultures: ['eu'], family: 'west', weight: 1000}; }
}
R.addClass(House).addClass(Hut);
class Lot extends Mono {
  static type = 'test_lot';
  static get seats() { return [{name: 'building', role: 'building', cons: {}}]; }
}
const W = (seed, cons = {culture: 'eu', family: 'west'}, m = {}) => new Wall(null, {cons, reg: R, ...m}, seed);
const lot = (seed, w, d, reg = R) => new Lot(null, {reg, cons: {culture: 'eu', family: 'west', w: [0, w], d: [0, d], lot: {w, d}}}, seed);

// 1. 同じ入力なら同じ答え
for (let s = 1; s <= 30; s++) ok(same(W(s).parts(), W(s).parts()), '同じ入力で同じ答え 種' + s);
// 2. Node の口(街の木と同じ形)
{ const w = W(3); ok(Node === Mono, 'Node は Mono と同じ'); w.need('view', 2); ok(w.members && w.members.bay.length === 5, 'need で席が埋まる'); w.release('view'); ok(w.members === null && w.kids === null, 'release で壊れる'); }
// 3. そろえる組: 1本の城壁の一間はみな同じ部品
for (let s = 1; s <= 30; s++) { const w = W(s); w.fill(); const ids = new Set(w.members.bay.map(e => e.id)); ok(ids.size === 1, 'そろえる組 種' + s); }
// 4. 席の独立: 席を足しても、前の席の結果は変わらない
for (let s = 1; s <= 20; s++) { const a = W(s); a.fill(); const b = W(s); b.addSeat({name: 'extra', role: 'tower_top'}); b.fill(); ok(same(a.members.bay, b.members.bay) && same(a.members.top, b.members.top), '席を足してもほかの席は同じ 種' + s); }
// 5. 文化: ロシアには燕尾の歯がいちばん選ばれる(似合う文化の重み)
{ let ru = 0; for (let s = 1; s <= 200; s++) { const w = W(s, {culture: 'ru', family: 'west'}); w.fill(); if (w.members.bay[0].id === 'w_ru') ru++; } ok(ru > 140, 'ロシアには似合う城壁が多い ' + ru + '/200'); }
// 6. 合わない組: 四角の歯の城壁のあとに、ねぎ坊主(四角の歯と合わない)は出ない
for (let s = 1; s <= 200; s++) { const w = W(s, {culture: 'ru', family: 'west'}); w.fill(); if (w.members.bay[0].id === 'w_eu') ok(w.members.top.every(e => e.id !== 't_onion'), '合わない組 種' + s); }
// 7. 族: 東の族の城に西の部品は出ない(塗れる物でも族が違えば外す)
for (let s = 1; s <= 50; s++) { const w = W(s, {culture: 'jp', family: 'east'}); w.fill(); ok(w.members.bay.every(e => e.id === 'w_jp'), '族が違う物は出ない 種' + s); }
// 8. 緩め方: 似合う物が無い文化(oc)でも、塗れる物で埋まる/族の既定まで緩める
{ const w = W(1, {culture: 'oc', family: 'west'}); w.fill(); ok(!w.fail && w.members.bay.length === 5, '似合わない文化は塗れる物で埋まる'); }
{ const c = candidates(R, {role: 'wall_bay'}, {culture: 'oc', family: 'south', familyDefault: 'west'}); ok(c.level === 3 && c.list.length > 0, '族を既定へ緩める(段 ' + c.level + ')'); }
// 9. 大きさは緩めない: 区画に入る家が無ければ組めない
{ const L = lot(1, 3, 3); const r = L.fill(); ok(r.fail && /候補が無い/.test(r.fail.why), '小さすぎる区画は組めない: ' + (r.fail && r.fail.why)); }
// 10. 大きさで絞る: 幅5の区画には小さい家だけ/幅8には家
for (let s = 1; s <= 30; s++) { const L = lot(s, 5, 7); L.fill(); ok(L.members.building[0].id === 'test_hut', '幅5は小さい家 種' + s); }
{ const seen = new Set(); for (let s = 1; s <= 40; s++) { const L = lot(s, 8, 10); L.fill(); seen.add(L.members.building[0].id); } ok(seen.has('test_house') && seen.has('test_hut'), '幅8は家も小さい家も出る ' + [...seen]); }
// 11. 組めないが親に返り、親が次の候補を選ぶ(重みの大きい壊れた家が先に出ても、普通の家で埋まる)
{ const R2 = new Registry(); for (const c of R.byId.values()) R2.add(c); R2.addClass(Broken);
  let br = 0; for (let s = 1; s <= 30; s++) { const L = lot(s, 8, 10, R2); const r = L.fill(); ok(!r.fail && L.members.building[0].id !== 'test_broken', '組めない子のあと次を選ぶ 種' + s); } }
// 12. 物の中の席: 家の中の茅葺きのあとに煉瓦の煙突は出ない・窓はそろう・部品の座標は区画の座標に直る
for (let s = 1; s <= 60; s++) { const L = lot(s, 8, 10); L.fill(); const h = L.members.building[0].mono; if (h.type !== 'test_house') continue;
  if (h.members.roof[0].id === 'roof_thatch') ok(!h.members.chimney.some(e => e.id === 'chim_brick'), '茅葺きと煉瓦の煙突 種' + s);
  ok(new Set(h.members.win.map(e => e.id)).size === 1, '窓はそろう 種' + s); }
{ let s = 1, L; do { L = lot(s++, 8, 10); L.fill(); } while (L.members.building[0].id !== 'test_house'); const P = L.parts(), h = L.members.building[0].mono; ok(P.length === 1 + 4 + h.members.chimney.length, '葉の部品の数 ' + P.length);
  const e = L.members.building[0]; ok(P.every(p => p.at.length === 3), '部品の座標'); }
// 12b. 座標: 親が子を位置と向きで置くと、子の部品は親の座標に直る(向きは度。+Y 回りで表 +Z が +X へ回る向き)
{ class One extends Mono { static type = 'one'; static get seats() { return [{name: 'w', role: 'window'}]; } layout() { return {at: [2, 1, 0]}; } static declare() { return {role: 'thing'}; } }
  const R3 = new Registry(); R3.add({kind: 'part', id: 'win_a', role: 'window'}); R3.addClass(One);
  class Holder extends Mono { static get seats() { return [{name: 't', role: 'thing'}]; } layout() { return {at: [10, 0, 0], ry: 90}; } }
  const H = new Holder(null, {reg: R3}, 1), P = H.parts(); ok(same(P, [{p: 'win_a', at: [10, 1, -2], ry: 90}]), '親の座標に直る ' + JSON.stringify(P)); }
// 12c. 区画ごと同じ入力で同じ組み合わせ表
for (let s = 1; s <= 20; s++) ok(same(lot(s, 9, 12).recipe(), lot(s, 9, 12).recipe()), '区画ごと同じ答え 種' + s);
// 13. 動的メンバー: 席を外す・入れ替える
{ const h = new House(null, {reg: R, cons: {culture: 'eu'}}, 5); h.fill(); const n0 = h.parts().length; h.removeSeat('chimney'); ok(h.parts().every(p => !/chim/.test(p.p)), '席を外す'); h.swap('roof', 'roof_slate'); ok(h.parts().some(p => p.p === 'roof_slate'), '入れ替える'); }
// 14. 流行: 手持ちを配ると、子の席はその中から選ばれやすい
{ const parent = new Mono(null, {reg: R, cons: {culture: 'eu'}}, 9); const got = parent.setFashion('window', 1, 10); let inF = 0;
  for (let s = 1; s <= 100; s++) { const h = new House(parent, {cons: {...parent.cons}}, s); h.fill(); if (got.includes(h.members.win[0].id)) inF++; }
  ok(inF > 70, '流行の中から選ばれやすい ' + inF + '/100(手持ち ' + got + ')'); }
// 15. 隣と全く同じにしない(near)
{ class Row extends Mono { static get seats() { return [{name: 'roof', role: 'roof', count: 6, near: true}]; } }
  for (let s = 1; s <= 30; s++) { const r = new Row(null, {reg: R, cons: {culture: 'eu'}}, s); r.fill(); const ids = r.members.roof.map(e => e.id); ok(ids.every((x, i) => i === 0 || x !== ids[i - 1]), '隣と同じにしない 種' + s); } }
// 16. 制約は狭めるだけ
{ const c = narrow({w: [0, 10], culture: 'eu', has: ['a']}, {w: [5, 20], culture: 'jp', has: ['b']}); ok(same(c.w, [5, 10]) && c.culture === 'eu' && c.has.join() === 'a,b', '狭め方'); }
// 17. 種の混ぜ方: 席の名前と番号で違う種
ok(mixSeed(1, 'a', 0) !== mixSeed(1, 'b', 0) && mixSeed(1, 'a', 0) !== mixSeed(1, 'a', 1), '席の種');

console.log('mono_test:', n, '件中', bad ? bad + ' 件が不合格' : 'すべて合格');
process.exitCode = bad ? 1 : 0;
