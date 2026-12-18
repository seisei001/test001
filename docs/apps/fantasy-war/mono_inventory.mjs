// mono_inventory.mjs — 候補の台帳 mono_registry.json を作る道具(parts_spec.html 0-16-4 の11・段 ③)。持ち主: 城の側(c-castle)。
// 使い方(リポジトリの根から): node docs/apps/fantasy-war/mono_inventory.mjs [--write]
// 部品を全部読み、1つずつ形を組んで、外形(幅・奥行き・高さ)・使う材料キー・三角形の数を測る。
// 文化は「どの文化の家・城が使っているか」から取る(家の型を種1〜3で組んで、使った部品に家の文化を付ける)。
// 城の部品は組の名前と id の形から、役(胸壁・屋根など)と印(胸壁の形・屋根の形)を付ける。人が直す表は下の FAMILY と GROUP。
// 台帳は手で書かない。部品や家を足したら、この道具を回してから検査する。
import fs from 'node:fs';
const HERE = new URL('./', import.meta.url);
globalThis.fetch = async u => { const p = decodeURIComponent(new URL(u, HERE).pathname); return {json: async () => JSON.parse(fs.readFileSync(p, 'utf8'))}; };
const hb = await import('./house_build.js');
await import('./kits.js');
const cc = await import('./castle_class.js');
const {PARTS1, partBag} = await import('./fantasy_kit1.js');
const {CULTURE_KEYS} = await import('./castle_style.js');

// ---- 人が直す表(案) ----
// 形の族: 建て方の近い文化のまとまり(0-17 の4つの族と同じ考え)
export const FAMILY = {
  west: ['eu', 'eub', 'ru', 'alp', 'ne', 'rm', 'gr', 'af', 'an', 'oc'],     // 石と煉瓦
  east: ['jp', 'cn', 'kr', 'id'],                                          // 木と瓦
  middle: ['me', 'mea', 'in', 'tb', 'bt'],                                 // 中東と南アジア・ヒマラヤの煉瓦・土・丸屋根
  fantasy: ['fant', 'dark', 'wood'],                                       // 異世界
};
const famOf = c => Object.keys(FAMILY).find(f => FAMILY[f].includes(c)) || null;
// 城の部品の組 → 似合う文化(塗れるか)。組の名前の「(」より前で引く。無い組は、どの文化にも塗れる西の部品
const GROUP = {
  '城の部品: ロシアの城': {cultures: ['ru'], family: 'west'},
  '城の部品: イスラームの城塞': {cultures: ['me'], family: 'middle'},
  '城の部品: インドの砂岩の城': {cultures: ['in'], family: 'middle'},
  '城の部品: 日干し煉瓦の砦': {cultures: ['mea'], family: 'middle'},
  '城の部品: ヒマラヤの城': {cultures: ['tb', 'bt'], family: 'middle'},
  '城の部品: ゴンダールの城': {cultures: ['af'], family: 'west'},
  '城の部品: 日本の城': {cultures: ['jp'], family: 'east', paint: false},
  '城の部品: 中国と朝鮮の城壁と門楼': {cultures: ['cn', 'kr'], family: 'east', paint: false},
};
// 城の部品の id の形 → 役と印。役は「どこに付くか:何か」(例 wall:body・round_tower:parapet)。席は段 ④ でこの役で候補を探す
// どこに付くか(id の頭): w=城壁・rt3/rt4=丸い塔・st=四角い塔・ot=八角の塔・dt=D字の塔・kp=天守・shell=輪の天守・sv=中庭の建物・h=館・g=門
// 文化の組の部品(ck_ru_ など)は、名前の中の wall・tower・gate・keep などで決める
const HOST = [[/^ck_w_/, 'wall'], [/^ck_rt[34]_/, 'round_tower'], [/^ck_st_/, 'square_tower'], [/^ck_ot_/, 'octagonal_tower'], [/^ck_dt_/, 'd_tower'],
  [/^ck_kp_/, 'keep'], [/^ck_shell_/, 'shell_keep'], [/^ck_sv_/, 'yard_building'], [/^ck_h_/, 'hall'], [/^ck_g_|portcullis|drawbridge/, 'gate'],
  [/_wall/, 'wall'], [/_gate/, 'gate'], [/_(tower|utse|bastion)/, 'tower'], [/_(keep|tenshu|block|palace|fort)/, 'keep']];
const WHAT = [
  [/_par_(\w+)$/, m => ({what: 'parapet', has: ['merlon_' + m[1]]})],
  [/_roof_(\w+?)(_x|_edge)?$/, m => ({what: 'roof', has: ['roof_' + m[1]]})],
  [/_(onion|dome)(_|$)/, m => ({what: 'roof', has: ['roof_' + m[1]]})],
  [/_machi$/, () => ({what: 'machicolation', has: ['machi']})],
  [/_(hoard|bretache)$/, () => ({what: 'hoarding', has: ['hoard']})],
  [/_end(_|\d|$)/, () => ({what: 'end'})],
  [/_(slit|win|vent)(_|\d|$)/, () => ({what: 'window'})],
  [/_(door|wdoor|sdoor|postern)(_|\d|$)|_doors$/, () => ({what: 'door'})],
  [/finial|flag|banner|gyaltsen|_cross/, () => ({what: 'top'})],
  [/_seg(\d|$)|_batter$|_wall(\d|$)|_body|_tower(\d|$)/, () => ({what: 'body'})],
];
const castleRole = id => {
  const h = (HOST.find(([re]) => re.test(id)) || [0, 'castle'])[1];
  for (const [re, f] of WHAT) { const m = id.match(re); if (m) { const r = f(m); return {role: h + ':' + r.what, ...(r.has ? {has: r.has} : {})}; } }
  return {role: h + ':other'};
};

// ---- 測る ----
function measure(id) {
  const B = partBag(id), mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9], mats = new Set(); let tri = 0;
  for (const k in B.g) { const a = B.g[k]; mats.add(k.split('|')[0]); tri += a.length / 9; for (let j = 0; j < a.length; j += 3) for (let q = 0; q < 3; q++) { const v = a[j + q]; if (v < mn[q]) mn[q] = v; if (v > mx[q]) mx[q] = v; } }
  const r = v => Math.round(v * 100) / 100, ok = mn[0] <= mx[0];
  return {w: ok ? r(mx[0] - mn[0]) : 0, d: ok ? r(mx[2] - mn[2]) : 0, h: ok ? r(mx[1] - mn[1]) : 0, y0: ok ? r(mn[1]) : 0, mats: [...mats].sort(), tri};
}

// ---- 文化: 使われ方から ----
const used = {};                                   // 部品 id → 使う文化の集まり
const mark = (key, cults) => { const ks = Array.isArray(key) ? key : [key]; for (const k of ks) { if (!PARTS1[k]) continue; (used[k] ||= new Set()); for (const c of cults || []) used[k].add(c); } };
const H = await hb.loadHouses();
for (const T of H.HOUSES) for (const s of [1, 2, 3]) { let rec; try { rec = T.make(s).rec; } catch (e) { continue; } for (const q of rec.parts) mark(q.p, T.cult); }
const castleUse = {};                              // 城の建物が使う部品(どの文化にも塗るので、文化は付けない)
for (const T of cc.CASTLE_PARTS_CLASSES) for (const s of [1, 2, 3]) { const rec = T.make(s, {culture: 'eu'}).rec; for (const q of rec.parts) for (const k of [].concat(q.p)) castleUse[k] = (castleUse[k] || 0) + 1; }

// ---- 台帳 ----
const parts = {};
for (const id of Object.keys(PARTS1).sort()) {
  const P = PARTS1[id], g = String(P.model || '').replace(/\(.*$/, ''), M = measure(id);
  const e = {name: P.name, roleText: P.role, group: g, w: [M.w, M.w], d: [M.d, M.d], h: [M.h, M.h], y0: M.y0, mats: M.mats, tri: M.tri};
  if (id.startsWith('ck_')) {
    const G = GROUP[g]; Object.assign(e, castleRole(id));
    if (G) { e.cultures = G.cultures; e.family = G.family; e.paint = G.paint !== false; }
    else { e.cultures = CULTURE_KEYS.filter(c => famOf(c) === 'west'); e.family = 'west'; e.paint = true; }   // 西の城の部品: どの文化にも塗れる
    e.usedByCastles = castleUse[id] || 0;
  } else {
    e.role = 'part';                               // 家と街の部品の役(席の役)は、それぞれの担当が席の表を書く時に付ける
    const cs = used[id] ? [...used[id]].filter(c => CULTURE_KEYS.includes(c)).sort() : [];
    if (cs.length) { e.cultures = cs; const fs2 = [...new Set(cs.map(famOf).filter(Boolean))]; if (fs2.length === 1) e.family = fs2[0]; }
    e.usedByHouses = used[id] ? 1 : 0;
  }
  parts[id] = e;
}
const out = {_about: '候補の台帳(親の基準クラス「物」の部品の申告)。mono_inventory.mjs が作る。手で書かない。仕様 parts_spec.html 0-16-4', families: FAMILY, count: Object.keys(parts).length, parts};
const roles = {}; for (const id in parts) roles[parts[id].role] = (roles[parts[id].role] || 0) + 1;
const noCult = Object.values(parts).filter(e => !e.cultures || !e.cultures.length).length;
console.log('部品', out.count, '・役', JSON.stringify(roles), '・文化の付かない部品', noCult);
if (process.argv.includes('--write')) { fs.writeFileSync(new URL('mono_registry.json', HERE), JSON.stringify(out, null, 0).replace(/\},"/g, '},\n"') + '\n'); console.log('mono_registry.json を書いた'); }
export {out};
