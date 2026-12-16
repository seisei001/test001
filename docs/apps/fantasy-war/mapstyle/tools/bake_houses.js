// 家クラスの8つの向きの絵を、文化ごとに作り置きする(街の形成シミュレーター 見せ方の段・12-17)。
// 出力: docs/apps/fantasy-war/w3d/houses/<文化>.png と .json(town_view.js が読むだけにする)。
// 使い方: リポジトリの根で python3 -m http.server 8765 を動かしてから
//   node docs/apps/fantasy-war/mapstyle/tools/bake_houses.js [文化 ...]
// 家の部品や組み合わせ表を変えたら、作り直す。
const {chromium} = require('playwright'); const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, '..', '..', 'w3d', 'houses');
const KEYS = process.argv.slice(2).length ? process.argv.slice(2) : ['fant', 'dark', 'wood', 'eu', 'eub', 'jp', 'kr', 'cn', 'mea', 'me', 'ne', 'ru', 'gr', 'tb', 'rm', 'an', 'af', 'id', 'oc', 'alp', 'bt', 'in'];
(async () => {
  const b = await chromium.launch({args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader']}); const p = await b.newPage();
  p.on('pageerror', e => console.log('ERR', e.message));
  await p.goto('http://localhost:8765/docs/apps/fantasy-war/world3d.html?w=sp36'); await p.waitForFunction(() => window.__ready, null, {timeout: 90000});
  fs.mkdirSync(OUT, {recursive: true});
  for (const k of KEYS) {
    const t0 = Date.now();
    const r = await p.evaluate(async key => { const THREE = await import('three'); const m = await import('./town_view.js'); const Rr = new THREE.WebGLRenderer({alpha: true}); const o = await m.bakeHouseTypes(THREE, Rr, key); Rr.dispose(); return o; }, k);
    if (!r.meta.types.length) { console.log(k, '家が無い'); continue; }
    fs.writeFileSync(path.join(OUT, k + '.png'), Buffer.from(r.png.split(',')[1], 'base64'));
    fs.writeFileSync(path.join(OUT, k + '.json'), JSON.stringify(r.meta));
    console.log(k, r.meta.types.length, '型', ((Date.now() - t0) / 1000).toFixed(1) + '秒');
  }
  await b.close();
})();
