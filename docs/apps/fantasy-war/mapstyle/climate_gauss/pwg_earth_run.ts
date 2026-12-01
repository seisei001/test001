import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from '../src/shared/config/resolve';
import { cubeGrid } from '../src/gen/grid/cube';
import { dirToCell, latLonDir } from '../src/shared/cube';
import { Noise3 } from '../src/shared/noise3';
import { computeClimate } from '../src/gen/climate/model';
const D = process.argv[2];
const raw = readFileSync(`${D}/earth_h5.bin`); const EH = new Float32Array(raw.buffer, raw.byteOffset, raw.byteLength / 4);
const EW = 4320, EHt = 2160, n = 512, C = 40075;
const resolved: any = resolve({ seed: 1, archetype: 'earth', pins: { worldShape: 'sphere', planetSize: C } } as any);
const v = resolved.values;
const grid: any = cubeGrid(n, C * 1000 / (2 * Math.PI));
const N = grid.cells; const sum = new Float64Array(N), cnt = new Float32Array(N); const d = new Float64Array(3);
for (let y = 0; y < EHt; y++) for (let x = 0; x < EW; x++) { latLonDir(90 - (y + .5) * 180 / EHt, (x + .5) * 360 / EW - 180, d); const c = dirToCell(d[0], d[1], d[2], n); sum[c] += EH[y * EW + x]; cnt[c]++; }
const h = new Float32Array(N), fixed = new Uint8Array(N).fill(1);
for (let i = 0; i < N; i++) h[i] = cnt[i] ? sum[i] / cnt[i] : 0;
const num = (k: string) => Number(v[k]);
const p: any = { latNorth: 65, latSouth: 20, tempOffset: num('temperatureOffset'), gradient: num('poleEquatorGradient'), humidity: num('humidity'), moistureLength: num('moistureLength'),
  seasonality: num('seasonality'), windOverrideAngle: num('windOverrideAngle'), windOverrideStrength: num('windOverrideStrength'), oceanCurrents: !!v['oceanCurrents'], outsideOcean: true,
  latitudeWarp: num('latitudeWarp'), windNoise: num('windNoise'), orographicStrength: num('orographicStrength'), rainShadowCap: num('rainShadowCap'), recycling: num('recycling') };
console.log(JSON.stringify(p));
const f = await computeClimate(h, fixed, grid, p, new Noise3(7), async () => {});
const W = 2160, H = 1080; const src: any = { temp: f.temp, precip: f.precip, tAmp: f.tAmp, pSummer: f.pSummer, h };
for (const nm of Object.keys(src)) { const a = new Float32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { latLonDir(90 - (y + .5) * 180 / H, (x + .5) * 360 / W - 180, d); a[y * W + x] = src[nm][dirToCell(d[0], d[1], d[2], n)]; }
  writeFileSync(`${D}/earth_pwg_${nm}.bin`, Buffer.from(a.buffer)); }
console.log(JSON.stringify(f.stats));
