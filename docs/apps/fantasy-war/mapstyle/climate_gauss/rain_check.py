"""水蒸気の還元を入れた年降水(vapor_close の Pt)を日々の雨の生成器(land_carry.world_rain)へ渡し、雨の統計が壊れないか見る。
元=今の年降水P(PWGハイブリッド)・新=陸だけ還元つきPt。同じ乱数・同じ風。実行は作業dir(pwgh)で: python3 -I rain_check.py <Pt_Lxxx.npy>"""
import sys, numpy as np
sys.path.insert(0, '/home/claude/test001/docs/apps/fantasy-war/mapstyle/climate_gauss')
from land_carry import world_rain
from wind_base import up_table
h, w = 350, 700; W, H = 1400, 700
b2 = lambda a: a.reshape(h, 2, w, 2).mean((1, 3)); land = np.load('land.half.npy'); lat = 90 - 180 * (np.arange(h) + .5) / h
P = b2(np.fromfile('B_eq_precip.bin', np.float32).reshape(H, W)); Pt = np.load(sys.argv[1]); upm = up_table(lat, 850)
new = np.where(land, Pt, P)
def stats(r):
    out = {}
    for lo, hi in ((0, 15), (15, 30), (30, 45), (45, 60), (60, 75)):
        k = ((np.abs(lat) >= lo) & (np.abs(lat) < hi))[:, None] & land
        if not k.any(): continue
        x = r[:, k]; ann = x.sum(0); wet = (x >= 1).mean(); srt = np.sort(x, 0)[::-1]; top = srt[:37].sum() / max(ann.sum(), 1e-9)
        c = np.mean([np.corrcoef(x[:-1, j], x[1:, j])[0, 1] for j in range(0, x.shape[1], max(x.shape[1] // 300, 1)) if x[:, j].std() > 0])
        out[(lo, hi)] = (ann.mean(), wet * 100, top * 100, c)
    return out
res = {}
for nm, an in (('元(今の年降水)', P), ('新(還元つき)', new)):
    rain, info = world_rain(lat, land, 365, 3, annual=an, up_month=upm); rain = np.asarray(rain, np.float32); res[nm] = stats(rain); np.save('rain_old.npy' if an is P else 'rain_new.npy', rain.astype(np.float16))
    sea = ~land; print(nm, '海の年降水の平均 %.0f' % rain.sum(0)[sea].mean())
print('緯度帯別(陸) 年降水mm / 雨の日% / 上位10日の割合% / 前日相関  (地球CPC 2015: 0〜15 1222/34/34/0.19・15〜30 579/17/56/0.24・30〜45 554/20/44/0.24・45〜60 541/28/31/0.24・60〜75 337/20/36/0.26)')
for k in res['元(今の年降水)']:
    a = res['元(今の年降水)'][k]; b = res['新(還元つき)'][k]
    print('%d〜%d度  元 %.0f/%.1f/%.1f/%.2f  → 新 %.0f/%.1f/%.1f/%.2f' % (k[0], k[1], *a, *b))
