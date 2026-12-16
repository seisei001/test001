// 街を3Dで組む(街の形成シミュレーター 詳細設計 5章・5-1・5-2)。第1版(12-17)。
// town_plan.js の平面(道・城壁・区画・ランドマーク)を受け取り、THREE の Group にする。
// 家は見せ方の段(5-2・12-16 07:45 決定)どおり: 近くの家=作業台と同じ部品で実体化(house_build.js)、
// 離れた家=家クラスを部品から8つの向きで撮った絵(見る向きに合った絵を出す板)。箱と屋根の仮の形は使わない(12-17 ユーザー指摘)。
// 単位は m。y が上。
import {planTown} from './town_plan.js';
import {loadHouses, recipeFor, makeKeyMat, collect, meshes, bounds, fromRecipe} from './house_build.js';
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
    pos.push(pts[i][0] + nx, y, pts[i][1] + nz, pts[i][0] - nx, y, pts[i][1] - nz);
    if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

export async function buildTown(THREE, o) {
  const P = o.plan || planTown(o), R = rng((o.seed ^ 0x5bd1e995) >>> 0), look = LOOK[o.look] || LOOK.default;
  const G = new THREE.Group(); G.userData.plan = P;
  // 地面: 街の広さより一回り大きい畑と草地
  let ext = 200; for (const l of P.lots) ext = Math.max(ext, Math.abs(l.c[0]), Math.abs(l.c[1]));
  ext += 250;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(ext * 2, ext * 2), new THREE.MeshLambertMaterial({color: 0x8fa463}));
  ground.rotation.x = -Math.PI / 2; G.add(ground);
  // 畑の帯(街の外。5-2 の「地面の色」)
  const fieldM = [0xb7a55a, 0x9fae5c, 0xc4b46e, 0x7f9a4e].map(c => new THREE.MeshLambertMaterial({color: c}));
  for (let i = 0; i < 70; i++) {
    const a = R() * Math.PI * 2, r = ext * (0.45 + R() * 0.5), w = 40 + R() * 80, d = 120 + R() * 160;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), fieldM[i % 4]); m.rotation.x = -Math.PI / 2; m.rotation.z = a; m.position.set(Math.cos(a) * r, 0.05, Math.sin(a) * r); G.add(m);
  }
  if (P.river) { const m = new THREE.Mesh(stripGeo(THREE, P.river.pts, P.river.w, 0.15), new THREE.MeshLambertMaterial({color: 0x5f8fb4, side: THREE.DoubleSide})); G.add(m); }
  const roadM = new THREE.MeshLambertMaterial({color: 0xcdbb8e, side: THREE.DoubleSide}), ringM = new THREE.MeshLambertMaterial({color: 0xb8a070, side: THREE.DoubleSide});
  for (const r of P.roads) G.add(new THREE.Mesh(stripGeo(THREE, r.pts, r.w, 0.25), r.kind === 'ring' ? ringM : roadM));
  if (P.plaza) { const sh = new THREE.Shape(P.plaza.map(p => new THREE.Vector2(p[0], -p[1]))); const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshLambertMaterial({color: 0xd9cba0})); m.rotation.x = -Math.PI / 2; m.position.y = 0.3; G.add(m); }
  // ---- 家 ----
  const keyMat = makeKeyMat(THREE, {tex: () => true, loaded: () => o.redraw && o.redraw()});
  // 家の型と、8つの向きの絵(作り置き。文化ごとに1回だけ。12-17 ユーザー「直して」)
  const HT = await houseTypes(THREE, o.renderer, o.look), TYPES = HT.types, atlas = HT.atlas, useIds = [...new Set(TYPES.map(t => t.id))];
  await houses();
  // 区画に入る型を選ぶ(区画の種で決まる。入らなければ別の型を試す)
  const fitType = (l, i) => { const n = TYPES.length; for (let k = 0; k < n; k++) { const t = TYPES[(i * 7 + k * 3 + o.seed) % n]; if (t.w <= l.w + 1 && t.d <= l.d + 1) return t; } return null; };
  const near = o.near ?? 80; const order = P.lots.map((l, i) => [Math.hypot(l.c[0], l.c[1]), i]).sort((a, b) => a[0] - b[0]);
  const realG = {}, bb = []; let nReal = 0, noFit = 0;
  order.forEach(([, i], rank) => {
    const l = P.lots[i], t = fitType(l, i); if (!t) { noFit++; return; }
    const f = l.face, ry = Math.atan2(f[0], f[1]);           // 家の正面(+z)を道へ向ける
    const fx = l.poly[0][0] + (l.poly[1][0] - l.poly[0][0]) / 2, fz = l.poly[0][1] + (l.poly[1][1] - l.poly[0][1]) / 2;
    const ax = [Math.cos(ry), -Math.sin(ry)], cxh = (t.b[0] + t.b[1]) / 2;
    const x = fx - f[0] * (t.b[3] + 0.5) - ax[0] * cxh, z = fz - f[1] * (t.b[3] + 0.5) - ax[1] * cxh;
    if (rank < near) { collect(house(t.id, t.sd)[0], realG, null, {x, y: 0, z, ry, shade: 0.94 + ((i * 31) % 13) / 100}); nReal++; }
    else { const cx = x + (ax[0] * cxh + f[0] * (t.b[2] + t.b[3]) / 2), cz = z + (ax[1] * cxh + f[1] * (t.b[2] + t.b[3]) / 2); bb.push([cx, cz, ry, TYPES.indexOf(t)]); }
  });
  const real = new THREE.Group(); const tri = meshes(THREE, realG, keyMat, real); G.add(real);
  if (bb.length) G.add(boards(THREE, atlas, TYPES, bb));
  G.userData.stat = {real: nReal, boards: bb.length, noFit, types: TYPES.length, ids: useIds, tri, baked: HT.baked};
  // 城壁と塔
  const stone = new THREE.MeshLambertMaterial({color: 0x9a9284}), ruin = new THREE.MeshLambertMaterial({color: 0x8a8274});
  for (const w of P.walls) {
    if (w.razed) continue;
    const pts = w.pts.concat([w.pts[0]]);
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const m = new THREE.Mesh(new THREE.BoxGeometry(l, 9, 2.5), stone); m.position.set((a[0] + b[0]) / 2, 4.5, (a[1] + b[1]) / 2); m.rotation.y = -Math.atan2(b[1] - a[1], b[0] - a[0]); G.add(m);
      const t = new THREE.Mesh(new THREE.CylinderGeometry(4, 4.5, 14, 8), stone); t.position.set(a[0], 7, a[1]); G.add(t);
    }
  }
  // ランドマーク(粗い実体。5-2 ④)
  for (const k of P.marks) {
    const [x, z] = k.pos;
    if (k.kind === 'church') { const b = new THREE.Mesh(new THREE.BoxGeometry(34, 16, 14), new THREE.MeshLambertMaterial({color: 0xcfc6b0})); b.position.set(x, 8, z); G.add(b); const s = new THREE.Mesh(new THREE.ConeGeometry(5, 38, 4), new THREE.MeshLambertMaterial({color: 0x4f5a66})); s.position.set(x + 15, 32, z); G.add(s); const tw = new THREE.Mesh(new THREE.BoxGeometry(9, 26, 9), new THREE.MeshLambertMaterial({color: 0xcfc6b0})); tw.position.set(x + 15, 13, z); G.add(tw); }
    else if (k.kind === 'gate') { const g = new THREE.Mesh(new THREE.BoxGeometry(12, 16, 10), stone); g.position.set(x, 8, z); G.add(g); }
    else if (k.kind === 'tower') { const t = new THREE.Mesh(new THREE.CylinderGeometry(5, 6, 20, 8), ruin); t.position.set(x, 10, z); G.add(t); }
    else if (k.kind === 'bridge') { const b = new THREE.Mesh(new THREE.BoxGeometry(10, 2, (P.river?.w || 20) + 10), stone); b.position.set(x, 2, z); G.add(b); }
    else if (k.kind === 'castle') { const k2 = new THREE.Mesh(new THREE.BoxGeometry(30, 26, 30), stone); k2.position.set(x, 13, z); G.add(k2); for (const [dx, dz] of [[-28, -28], [28, -28], [28, 28], [-28, 28]]) { const t = new THREE.Mesh(new THREE.CylinderGeometry(6, 7, 22, 8), stone); t.position.set(x + dx, 11, z + dz); G.add(t); } const cw = new THREE.Mesh(new THREE.BoxGeometry(60, 8, 60), stone); cw.position.set(x, 4, z); G.add(cw); }
    else if (k.kind === 'market') { const m = new THREE.Mesh(new THREE.BoxGeometry(12, 6, 8), new THREE.MeshLambertMaterial({color: 0xb08850})); m.position.set(x, 3, z); G.add(m); }
  }
  G.userData.ext = ext;
  return G;
}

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
  bb.forEach(([x, z, ry, k], i) => { pos.set([x, 0, z], i * 3); face[i] = ry; row[i] = k; size[i * 2] = TYPES[k].bw; size[i * 2 + 1] = TYPES[k].bh; });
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
