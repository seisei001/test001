import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { Pipeline } from '../src/gen/pipeline';
import { STAGES } from '../src/gen/stages';
import { climateStage } from '../src/gen/stages/climate';
import { resolve } from '../src/shared/config/resolve';
import { dirToCell, latLonDir } from '../src/shared/cube';
import { cubeGrid, unitPositions } from '../src/gen/grid/cube';
const [mode, D, seedS] = process.argv.slice(2); const seed = Number(seedS);
const pins = { worldShape: 'sphere', planetSize: 8192, landFraction: 0.5, continentCount: [3, 3] };
const resolved = resolve({ seed, archetype: 'earth', pins } as any);
const rd = (f: string) => { const b = readFileSync(`${D}/${f}.bin`); return new Float32Array(b.buffer, b.byteOffset, b.byteLength / 4); };
let stages: any[] = [...STAGES];
if (mode === 'B') {
  const P = rd('h_precip'), PS = rd('h_pSummer'), TA = rd('h_tAmp');
  stages = stages.map((s) => s.id !== 'climate' ? s : { ...s, async run(ctx: any) {
    const r: any = await (climateStage as any).run(ctx);                       // 元の気候を計算してから、降水・夏割合・年較差だけ差し替える
    const e = r.extra; e.precip = Float32Array.from(P); e.pSummer = Float32Array.from(PS); e.tAmp = Float32Array.from(TA); return r; } });
}
const p = new Pipeline(stages as any); let err = '';
await p.run(resolved, 'build', 1, (m: any) => { if (m.type === 'error') err = m.message; }, () => false);
if (err) throw new Error(err);
const wr = (nm: string, a: ArrayLike<number>) => writeFileSync(`${D}/${mode}_${nm}.bin`, Buffer.from(Float32Array.from(a as any).buffer));
const rf: any = p.output('refine')!.extra, cl: any = p.output('climate')!.extra, hy: any = p.output('hydro')!.extra, bi: any = p.output('biome')!.extra, n = hy.n;
if (mode === 'A') {
  const g: any = cubeGrid(n, 8192 * 1000 / (2 * Math.PI)); const pos = unitPositions(g); const N = n * n * 6;
  const lat = new Float32Array(N), lon = new Float32Array(N);
  for (let i = 0; i < N; i++) { lat[i] = Math.asin(pos[i * 3 + 2]) * 180 / Math.PI; lon[i] = Math.atan2(pos[i * 3 + 1], pos[i * 3]) * 180 / Math.PI; }
  wr('lat', lat); wr('lon', lon); wr('refine_h', rf.h);
  for (const k of ['temp', 'precip', 'pet', 'tAmp', 'pSummer', 'marine', 'coastKm']) wr('cl_' + k, cl[k]);
}
const W = 1400, H = 700, d = new Float64Array(3);
const src: any = { waterClass: hy.waterClass, discharge: hy.discharge, waterLevel: hy.waterLevel, area: hy.area, elev: hy.elevation, biome: bi.biome, aridity: bi.aridity, snow: bi.snow, precip: cl.precip };
for (const nm of Object.keys(src)) { const a = new Float32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { latLonDir(90 - (y + .5) * 180 / H, (x + .5) * 360 / W - 180, d); a[y * W + x] = src[nm][dirToCell(d[0], d[1], d[2], n)]; }
  wr('eq_' + nm, a); }
console.log(JSON.stringify({ mode, n, ok: true }));
