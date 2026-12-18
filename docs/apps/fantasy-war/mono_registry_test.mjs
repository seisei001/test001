// mono_registry_test.mjs — 段 ③ の試験(parts_spec.html 0-16-4 の14)。候補の台帳 mono_registry.json が今の部品と合っているか。
// 使い方(リポジトリの根から): node docs/apps/fantasy-war/mono_registry_test.mjs
import fs from 'node:fs';
const HERE = new URL('./', import.meta.url);
const file = JSON.parse(fs.readFileSync(new URL('mono_registry.json', HERE), 'utf8'));
const tags = JSON.parse(fs.readFileSync(new URL('mono_tags.json', HERE), 'utf8'));
const {out} = await import('./mono_inventory.mjs');      // 今の部品から作り直した台帳(書かない)
const {PARTS1} = await import('./fantasy_kit1.js');
const {Registry, addParts, candidates} = await import('./mono.js');
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; if (bad <= 20) console.log('NG', m); } };
// 1. 台帳が古くない(部品を足したのに道具を回していない、を見つける)
ok(JSON.stringify(file.parts) === JSON.stringify(out.parts), '台帳が古い: node docs/apps/fantasy-war/mono_inventory.mjs --write を回す');
// 2. 全部の部品が載り、役と外形がある
ok(Object.keys(file.parts).length === Object.keys(PARTS1).length, '部品の数 ' + Object.keys(file.parts).length + ' / ' + Object.keys(PARTS1).length);
for (const id in file.parts) { const e = file.parts[id]; ok(e.role && e.w[0] >= 0 && e.d[0] >= 0 && e.h[0] >= 0 && Array.isArray(e.mats), '役と外形 ' + id); }
// 3. 城の部品には族と文化がある・文化の組の部品は似合う文化を持つ
for (const id in file.parts) if (id.startsWith('ck_')) { const e = file.parts[id]; ok(e.family && e.cultures && e.cultures.length, '城の族と文化 ' + id); }
ok(file.parts.ck_ru_wall && file.parts.ck_ru_wall.cultures.join() === 'ru' && file.parts.ck_ru_wall.role === 'wall:body', 'ロシアの城壁はロシアの城壁の胴');
// 4. 台帳に載せて、役で絞れる・合わない組が付く
const R = addParts(new Registry(), file, tags);
ok(R.role('wall:parapet').length > 0, '城壁の胸壁の候補がある');
const machi = [...R.byId.values()].find(c => (c.has || []).includes('machi') && c.family === 'west');
ok(machi && machi.not.includes('hoard'), '石落としと木の張り出しは合わない組');
const c = candidates(R, {role: 'wall:parapet'}, {culture: 'ru', family: 'west'});
ok(c.list.length > 0 && c.level === 0, 'ロシアの城壁の胸壁が絞れる ' + c.list.length);
console.log('mono_registry_test:', n, '件中', bad ? bad + ' 件が不合格' : 'すべて合格');
process.exitCode = bad ? 1 : 0;
