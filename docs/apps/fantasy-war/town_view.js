// 街を3Dで組む(街の形成シミュレーター 詳細設計 5章・5-1・5-2)。第1版(12-17)。
// town_plan.js の平面(道・城壁・区画・ランドマーク)を受け取り、THREE の Group にする。
// 家は「箱と屋根の簡略形」を InstancedMesh で置く(5-2 の中景の代わり)。家クラスの絵・部品の実体化は次の版。
// 単位は m。y が上。
import {planTown} from './town_plan.js';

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

export function buildTown(THREE, o) {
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
  // 家: 箱+切妻の屋根(区画の表を道に向け、奥行きは区画の6〜9割)
  const n = P.lots.length;
  const box = new THREE.BoxGeometry(1, 1, 1); box.translate(0, 0.5, 0);
  const roof = new THREE.BufferGeometry(); // 底 1x1・高さ1 の三角柱(棟は x 方向)
  roof.setAttribute('position', new THREE.Float32BufferAttribute([-.5, 0, -.5, .5, 0, -.5, .5, 1, 0, -.5, 1, 0, -.5, 0, .5, .5, 0, .5, .5, 1, 0, -.5, 1, 0, -.5, 0, -.5, -.5, 1, 0, -.5, 0, .5, .5, 0, -.5, .5, 0, .5, .5, 1, 0], 3));
  roof.setIndex([0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7, 8, 10, 9, 11, 13, 12]); roof.computeVertexNormals();
  const wallMat = new THREE.MeshLambertMaterial({color: 0xffffff}), roofMat = new THREE.MeshLambertMaterial({color: 0xffffff, side: THREE.DoubleSide});
  const IB = new THREE.InstancedMesh(box, wallMat, n), IR = new THREE.InstancedMesh(roof, roofMat, n);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), Sc = new THREE.Vector3(), C = new THREE.Color(), up = new THREE.Vector3(0, 1, 0);
  let far = 1; for (const l of P.lots) far = Math.max(far, Math.hypot(l.c[0], l.c[1]));
  P.lots.forEach((l, i) => {
    const ang = Math.atan2(l.front[1], l.front[0]);           // 表の向き(棟は道に平行)
    const w = l.w * 0.94, d = Math.min(l.d * (0.55 + R() * 0.35), l.kind === 'scatter' ? 12 : 99);
    const cen = Math.hypot(l.c[0], l.c[1]) / far;              // 中心に近いほど高い
    const fl = l.kind === 'ware' ? 1 : Math.max(1, Math.round((o.stage >= 4 ? 3.4 : 2.4) * (1 - cen) + R() * 1.2));
    const h = fl * look.floor;
    // 家は区画の表(道側)に寄せる
    const fx = l.poly[0][0] + (l.poly[1][0] - l.poly[0][0]) / 2, fz = l.poly[0][1] + (l.poly[1][1] - l.poly[0][1]) / 2;
    const cx = fx - l.face[0] * d / 2, cz = fz - l.face[1] * d / 2;
    Q.setFromAxisAngle(up, -ang);
    M.compose(V.set(cx, 0, cz), Q, Sc.set(w, h, d)); IB.setMatrixAt(i, M);
    M.compose(V.set(cx, h, cz), Q, Sc.set(w * 1.02, Math.min(w, d) * 0.5 * look.pitch, d * 1.08)); IR.setMatrixAt(i, M);
    IB.setColorAt(i, C.setHex(look.wall[Math.floor(R() * look.wall.length)]));
    IR.setColorAt(i, C.setHex(l.kind === 'ware' ? 0x5a5048 : look.roof[Math.floor(R() * look.roof.length)]));
  });
  G.add(IB, IR);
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
