// intake_part.mjs — 外のAIが作って届いた3Dの部品(GLB・glTF・OBJ)を、ハブの部品の形(材料キーごとの三角形の JSON)に直す。
// 12-17 ユーザー指示「部品作りを絵の描けるAIに頼めるようにハブを整備して」。仕様=parts_spec.html 10章。
//
// 使い方(リポジトリの根で):
//   node docs/apps/fantasy-war/mapstyle/tools/intake_part.mjs <届いたファイル> --id <部品のid> --name <名前> --kit <キット名>
//        [--culture <文化キー>] [--h <高さm> | --w <幅m> | --scale <倍率>] [--by <作ったAI>] [--role <働き>] [--dry]
//   ・材料: 届いたファイルの材料の名前が材料キー(parts_common.js の MATERIALS)なら、そのキーにする。
//           名前が違う時は、材料の色に一番近い材料キーにする(どれにしたかを必ず表に出す)。
//   ・向きと原点: +Y が上・+Z が表のまま読む。足元の真ん中を原点(x=0, y=0, z=0)に動かす。
//   ・大きさ: --h(または --w)を渡すと、その高さ(幅)に合わせて全体を縮める・伸ばす。渡さなければ m のまま。
//   ・結果は docs/apps/fantasy-war/parts_in/<kit>.json に足し(同じ id は置き換え)、parts_in/index.json に載せる。
//   ・--dry は書かずに表だけ出す。
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const APP = path.resolve(HERE, '../..');
const {MATERIALS} = await import(path.join(APP, 'parts_common.js'));

// ---- 引数 ----
const argv = process.argv.slice(2), opt = {_: []};
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a.startsWith('--')) { const k = a.slice(2); if (k === 'dry') opt.dry = true; else opt[k] = argv[++i]; }
  else opt._.push(a);
}
const file = opt._[0];
if (!file || !opt.id || !opt.kit) {
  console.error('使い方: intake_part.mjs <ファイル> --id <id> --kit <キット名> [--name 名前] [--h 高さ] [--culture 文化] [--by 作ったAI] [--dry]');
  process.exit(1);
}

// ---- 行列の道具 ----
const I4 = () => [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1];
function mul(a, b) { const o = new Array(16).fill(0); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c*4+r] += a[k*4+r] * b[c*4+k]; return o; }
function trs(n) {
  if (n.matrix) return n.matrix.slice();
  const [x, y, z, w] = n.rotation || [0,0,0,1], [sx, sy, sz] = n.scale || [1,1,1], [tx, ty, tz] = n.translation || [0,0,0];
  return [
    (1-2*(y*y+z*z))*sx, (2*(x*y+z*w))*sx, (2*(x*z-y*w))*sx, 0,
    (2*(x*y-z*w))*sy, (1-2*(x*x+z*z))*sy, (2*(y*z+x*w))*sy, 0,
    (2*(x*z+y*w))*sz, (2*(y*z-x*w))*sz, (1-2*(x*x+y*y))*sz, 0,
    tx, ty, tz, 1];
}
const apply = (m, p) => [m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12], m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13], m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14]];
const det3 = m => m[0]*(m[5]*m[10]-m[9]*m[6]) - m[4]*(m[1]*m[10]-m[9]*m[2]) + m[8]*(m[1]*m[6]-m[5]*m[2]);

// ---- 届いた形を「材料ごとの三角形」に読む: [{mat:{name,col}, tris:[[p,p,p],...]}] ----
function readGLTF(buf, isGLB, dir) {
  let json, bin = null;
  if (isGLB) {
    if (buf.readUInt32LE(0) !== 0x46546C67) throw new Error('GLB ではない');
    let off = 12;
    while (off < buf.length) {
      const len = buf.readUInt32LE(off), type = buf.readUInt32LE(off + 4), chunk = buf.subarray(off + 8, off + 8 + len);
      if (type === 0x4E4F534A) json = JSON.parse(chunk.toString('utf8')); else if (type === 0x004E4942) bin = chunk;
      off += 8 + len;
    }
  } else json = JSON.parse(buf.toString('utf8'));
  const buffers = (json.buffers || []).map((b, i) => {
    if (b.uri === undefined) return bin;
    if (b.uri.startsWith('data:')) return Buffer.from(b.uri.split(',')[1], 'base64');
    return fs.readFileSync(path.join(dir, decodeURIComponent(b.uri)));
  });
  const SIZE = {SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4};
  function acc(i) {
    const a = json.accessors[i], v = json.bufferViews[a.bufferView], b = buffers[v.buffer];
    const n = SIZE[a.type], comp = a.componentType, bpe = {5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4}[comp];
    const stride = v.byteStride || n * bpe, base = (v.byteOffset || 0) + (a.byteOffset || 0), out = [];
    const rd = {5120: o => b.readInt8(o), 5121: o => b.readUInt8(o), 5122: o => b.readInt16LE(o), 5123: o => b.readUInt16LE(o), 5125: o => b.readUInt32LE(o), 5126: o => b.readFloatLE(o)}[comp];
    for (let k = 0; k < a.count; k++) { const e = []; for (let j = 0; j < n; j++) e.push(rd(base + k * stride + j * bpe)); out.push(n === 1 ? e[0] : e); }
    return out;
  }
  const mats = (json.materials || []).map((m, i) => {
    const f = (m.pbrMetallicRoughness && m.pbrMetallicRoughness.baseColorFactor) || [0.8, 0.8, 0.8, 1];
    const g = x => Math.round(255 * Math.pow(Math.max(0, Math.min(1, x)), 1 / 2.2)); // 直線の色 → 見た目の色
    return {name: m.name || 'mat' + i, col: (g(f[0]) << 16) | (g(f[1]) << 8) | g(f[2]), tex: !!(m.pbrMetallicRoughness && m.pbrMetallicRoughness.baseColorTexture)};
  });
  const groups = new Map(), notes = [];
  const scene = json.scenes ? json.scenes[json.scene || 0] : {nodes: (json.nodes || []).map((_, i) => i)};
  function walk(ni, parent) {
    const n = json.nodes[ni], m = mul(parent, trs(n));
    if (n.mesh !== undefined) for (const pr of json.meshes[n.mesh].primitives) {
      if (pr.mode !== undefined && pr.mode !== 4) { notes.push('三角形でない面は読まない(mode ' + pr.mode + ')'); continue; }
      if (pr.extensions && pr.extensions.KHR_draco_mesh_compression) throw new Error('Draco で縮めたファイルは読めない。縮めずに出してもらう');
      const P = acc(pr.attributes.POSITION).map(p => apply(m, p)), ix = pr.indices !== undefined ? acc(pr.indices) : P.map((_, k) => k);
      const flip = det3(m) < 0, mat = pr.material !== undefined ? mats[pr.material] : {name: 'none', col: 0xcccccc};
      if (!groups.has(mat)) groups.set(mat, []);
      const g = groups.get(mat);
      for (let k = 0; k + 2 < ix.length; k += 3) g.push(flip ? [P[ix[k]], P[ix[k+2]], P[ix[k+1]]] : [P[ix[k]], P[ix[k+1]], P[ix[k+2]]]);
    }
    for (const c of n.children || []) walk(c, m);
  }
  for (const ni of scene.nodes) walk(ni, I4());
  return {groups: [...groups].map(([mat, tris]) => ({mat, tris})), notes};
}

function readOBJ(text, dir) {
  const V = [], groups = new Map(), notes = [];
  let mtl = {}, cur = {name: 'none', col: 0xcccccc};
  const line = text.split(/\r?\n/);
  for (const l of line) {
    const t = l.trim().split(/\s+/);
    if (t[0] === 'mtllib') {
      try {
        let m = null;
        for (const ml of fs.readFileSync(path.join(dir, t.slice(1).join(' ')), 'utf8').split(/\r?\n/)) {
          const u = ml.trim().split(/\s+/);
          if (u[0] === 'newmtl') { m = {name: u[1], col: 0xcccccc}; mtl[u[1]] = m; }
          else if (u[0] === 'Kd' && m) { const g = x => Math.round(255 * Math.max(0, Math.min(1, +x))); m.col = (g(u[1]) << 16) | (g(u[2]) << 8) | g(u[3]); }
        }
      } catch (e) { notes.push('材料のファイル(.mtl)が読めない: ' + t[1]); }
    } else if (t[0] === 'v') V.push([+t[1], +t[2], +t[3]]);
    else if (t[0] === 'usemtl') cur = mtl[t[1]] || (mtl[t[1]] = {name: t[1], col: 0xcccccc});
    else if (t[0] === 'f') {
      const ix = t.slice(1).map(s => { const k = parseInt(s.split('/')[0], 10); return k < 0 ? V.length + k : k - 1; });
      if (!groups.has(cur)) groups.set(cur, []);
      for (let k = 1; k + 1 < ix.length; k++) groups.get(cur).push([V[ix[0]], V[ix[k]], V[ix[k+1]]]);
    }
  }
  return {groups: [...groups].map(([mat, tris]) => ({mat, tris})), notes};
}

// ---- 材料キーを決める ----
const KEYS = Object.keys(MATERIALS);
function keyOf(mat) {
  const nm = (mat.name || '').toLowerCase().replace(/[^a-z0-9_]/g, '_');
  if (MATERIALS[nm]) return {key: nm, how: '名前'};
  const hit = KEYS.find(k => nm === k || nm.startsWith(k + '_') || nm.endsWith('_' + k));
  if (hit) return {key: hit, how: '名前'};
  const c = mat.col, r = (c >> 16) & 255, g = (c >> 8) & 255, b = c & 255;
  let best = null, bd = 1e9;
  for (const k of KEYS) {
    const d = MATERIALS[k].col, dr = ((d >> 16) & 255) - r, dg = ((d >> 8) & 255) - g, db = (d & 255) - b, e = 2*dr*dr + 4*dg*dg + 3*db*db;
    if (e < bd) { bd = e; best = k; }
  }
  return {key: best, how: '色が近い'};
}

// ---- 本体 ----
const ext = path.extname(file).toLowerCase(), buf = fs.readFileSync(file), dir = path.dirname(file);
const got = ext === '.obj' ? readOBJ(buf.toString('utf8'), dir) : readGLTF(buf, ext === '.glb' || buf.readUInt32LE(0) === 0x46546C67, dir);
let all = got.groups.flatMap(g => g.tris);
if (!all.length) { console.error('三角形が1つも無い'); process.exit(1); }
const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
for (const t of all) for (const p of t) for (let j = 0; j < 3; j++) { mn[j] = Math.min(mn[j], p[j]); mx[j] = Math.max(mx[j], p[j]); }
const size0 = mx.map((v, j) => v - mn[j]);
let s = 1;
if (opt.scale) s = +opt.scale; else if (opt.h) s = +opt.h / size0[1]; else if (opt.w) s = +opt.w / size0[0];
const cx = (mn[0] + mx[0]) / 2, cz = (mn[2] + mx[2]) / 2, r4 = v => Math.round(v * 1e4) / 1e4;
const tris = {}, table = [];
for (const g of got.groups) {
  const {key, how} = keyOf(g.mat), a = tris[key] || (tris[key] = []);
  for (const t of g.tris) for (const p of t) a.push(r4((p[0] - cx) * s), r4((p[1] - mn[1]) * s), r4((p[2] - cz) * s));
  table.push({材料: g.mat.name, 色: '#' + g.mat.col.toString(16).padStart(6, '0'), 絵つき: g.mat.tex ? 'はい(絵は使わない)' : '', 材料キー: key, 決め方: how, 三角形: g.tris.length});
}
const size = size0.map(v => r4(v * s));
console.log('部品', opt.id, '三角形', all.length, '大きさ(幅・高さ・奥行き m)', size.join(' × '), '倍率', r4(s));
console.table(table);
for (const n of new Set(got.notes)) console.log('注意:', n);
if (size[1] > 60 || Math.max(size[0], size[2]) > 120) console.log('注意: 大きすぎる。単位が m でない見込み(--h か --w で直す)');
if (Math.max(...size) < 0.3) console.log('注意: 小さすぎる。単位が m でない見込み(--h か --w で直す)');
if (opt.dry) process.exit(0);

const IN = path.join(APP, 'parts_in'), kf = path.join(IN, opt.kit + '.json'), xf = path.join(IN, 'index.json');
fs.mkdirSync(IN, {recursive: true});
const kit = fs.existsSync(kf) ? JSON.parse(fs.readFileSync(kf, 'utf8')) : {kit: opt.kit, by: opt.by || '', unit: 'm', up: '+Y', front: '+Z', origin: '足元の真ん中', parts: []};
if (opt.by) kit.by = opt.by;
const row = {id: opt.id, name: opt.name || opt.id, role: opt.role || '', model: opt.culture || '', src: path.basename(file), size, tri: all.length, keys: table.map(t => t.材料 + '→' + t.材料キー + '(' + t.決め方 + ')'), tris};
const i = kit.parts.findIndex(p => p.id === opt.id);
if (i >= 0) kit.parts[i] = row; else kit.parts.push(row);
fs.writeFileSync(kf, JSON.stringify(kit));
const idx = fs.existsSync(xf) ? JSON.parse(fs.readFileSync(xf, 'utf8')) : {kits: []};
if (!idx.kits.includes(opt.kit + '.json')) idx.kits.push(opt.kit + '.json');
fs.writeFileSync(xf, JSON.stringify(idx, null, 1) + '\n');
console.log('書いた:', path.relative(process.cwd(), kf), '(部品', kit.parts.length, ')');
