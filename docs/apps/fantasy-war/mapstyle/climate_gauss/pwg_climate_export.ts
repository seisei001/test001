import { writeFileSync } from 'node:fs';
import { Pipeline } from '../src/gen/pipeline';
import { STAGES } from '../src/gen/stages';
import { resolve } from '../src/shared/config/resolve';
import { dirToCell, latLonDir } from '../src/shared/cube';
const seed = Number(process.argv[2]); const pins = JSON.parse(process.argv[3] || '{}'); const out = process.argv[4];
const resolved = resolve({ seed, archetype: 'earth', pins: { worldShape: 'sphere', ...pins } } as any);
const p = new Pipeline(STAGES); let err = '';
await p.run(resolved, 'build', 1, (m: any) => { if (m.type === 'error') err = m.message; }, () => false);
if (err) throw new Error(err);
const hy: any = p.output('hydro')!.extra, cl: any = p.output('climate')!.extra, n = hy.n;
const W = 1400, H = 700, d = new Float64Array(3);
const src: any = { elev: hy.elevation, temp: cl.temp, precip: cl.precip, tAmp: cl.tAmp, pSummer: cl.pSummer, marine: cl.marine };
for (const nm of Object.keys(src)) { const a = new Float32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { latLonDir(90 - (y + .5) * 180 / H, (x + .5) * 360 / W - 180, d); a[y * W + x] = src[nm][dirToCell(d[0], d[1], d[2], n)]; }
  writeFileSync(`${out}_${nm}.bin`, Buffer.from(a.buffer)); }
console.log(JSON.stringify({ seed, n, stats: p.output('climate')!.stats }));
