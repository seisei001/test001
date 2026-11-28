# 乾いた期間・雨の連続・前日相関を、緯度帯×海からの距離で、地球(CPC)と世界地図(モデル)に同じ数え方で比べる。
# 使い方: python3 -I spell_check.py <earth05.npz> <model_full.npz>   (model_full は SAVE_FULL=... python3 daily_gen.py run ... で作る)
import sys, numpy as np
from scipy import ndimage as ndi
def runs(b):                                   # b: 365,N 真偽。真の連続の数と、最長
    n = b.sum(0); st = (b[1:] & ~b[:-1]).sum(0) + b[0]
    L = np.zeros(b.shape[1], np.int32); cur = np.zeros(b.shape[1], np.int32)
    for t in range(b.shape[0]): cur = np.where(b[t], cur + 1, 0); L = np.maximum(L, cur)
    return n, st, L
def stats(R):                                  # R: 365,N  → 画素ごとの量
    wet = R >= 1; nw, sw, _ = runs(wet); nd, sd, Ld = runs(~wet)
    x = np.sqrt(R); x = x - x.mean(0); return dict(wetn=nw, wets=sw, dryn=nd, drys=sd, maxdry=Ld, xx=(x * x).sum(0), xy=(x[1:] * x[:-1]).sum(0))
def table(st, lat, dist, tag):
    LB = [(0, 15), (15, 30), (30, 45), (45, 60)]; DB = [(0, 150), (150, 400), (400, 900), (900, 99999)]
    print(f'--- {tag}: 乾いた期間の平均日数 / 最長の乾き日数 / 雨の連続の平均日数 / 前日相関  (緯度帯 × 海からの距離km)')
    for lo, hi in LB:
        row = []
        for d0, d1 in DB:
            m = (np.abs(lat) >= lo) & (np.abs(lat) < hi) & (dist >= d0) & (dist < d1)
            if m.sum() < 30: row.append('        -        '); continue
            g = lambda k: st[k][m].sum()
            row.append('%4.1f/%3d/%3.1f/%.2f' % (g('dryn') / max(g('drys'), 1), np.median(st['maxdry'][m]), g('wetn') / max(g('wets'), 1), g('xy') / g('xx')))
        print(f'  {lo:2d}-{hi:2d}度: ' + ' | '.join(row))
    print('  (距離列: ' + ' | '.join(f'{a}-{b if b < 9999 else "以遠"}' for a, b in DB) + ')')
e = np.load(sys.argv[1]); z = e['z']; P = e['P']; lat = 90 - 0.5 * (np.arange(360) + 0.5)
LAT = lat[:, None] * np.ones((1, 720)); valid = ~np.isnan(P[0, 0]) & (z > 0) & (np.abs(LAT) < 70) & (np.abs(LAT) > 0)
sea = ~(z > 0); dist = ndi.distance_transform_edt(~sea) * 55.6                       # 陸画素から最寄りの海まで(km。0.5度≒55.6km)
iy, ix = np.nonzero(valid); out = {}
for yr in (0, 1):
    Rr = np.nan_to_num(P[yr][:, iy, ix].astype(np.float32)); s = stats(Rr)
    out = s if not out else {k: out[k] + s[k] if k != 'maxdry' else (out[k] + s[k]) / 2 for k in s}
table(out, LAT[iy, ix], dist[iy, ix], '地球(CPC 2015-2016, 陸)')
m = np.load(sys.argv[2]); R = m['R']; land = m['land']; h, w = land.shape; ly = 90 - 180.0 * (np.arange(h) + 0.5) / h
dm = ndi.distance_transform_edt(land) * 57.0                                      # 世界地図: 1マス≒57km(地球換算・確定ではない)
table(stats(R), ly[m['iy']], dm[m['iy'], m['ix']], '世界地図(seed31, 式で作成)')
