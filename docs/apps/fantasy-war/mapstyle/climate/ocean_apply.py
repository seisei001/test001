# 世界地図へ海の降水を適用し、陸の降水(climate_formula2.npz)とつなぎ、地球と同じ見方で照合する。係数は仮。
# 使い方: python3 -I ocean_apply.py <ocean_coef.json> <world-data.png> <climate_formula2.npz(陸)> <出力ディレクトリ>
#   → <出力>/ocean_precip.npz(P_ocean 12×h×w, P_all=陸+海, ocean, land)・ocean_map.png(年降水の図)
import sys, os, json, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import climate_base as cb, ocean_common as oc
coef = json.load(open(sys.argv[1])); land, Hh = cb.load(sys.argv[2]); h, w = land.shape; lat = cb.lat_rows(h)
Z = np.load(sys.argv[3]); Pl = Z['P'].astype(np.float32); assert Pl.shape[1:] == (h, w)
ocean = oc.ocean_of(land); F = oc.feats_of(ocean, lat); seed = int(sys.argv[5]) if len(sys.argv) > 5 else 1; Po = oc.predict(coef, ocean, F, lat, seed=(None if os.environ.get('OCEAN_NOISE', '1') == '0' else seed))
Pall = np.where(land[None], Pl, Po); os.makedirs(sys.argv[4], exist_ok=True)
np.savez_compressed(os.path.join(sys.argv[4], 'ocean_precip.npz'), P_ocean=Po, P_all=Pall, ocean=ocean, land=land)
LAT = lat[:, None] * np.ones((1, w)); area = np.cos(np.deg2rad(lat))[:, None] * np.ones((1, w)); Ao = Po.sum(0); Al = Pl.sum(0)
print('海マス数', int(ocean.sum()), '(小さな水域は海に数えず)  陸マス数', int(land.sum()))
print('海の年降水 面積加重平均(|緯度|<70) mm:', round(float((Ao * area)[ocean & (np.abs(LAT) < 70)].sum() / area[ocean & (np.abs(LAT) < 70)].sum())))
print('緯度帯別の年降水 mm  海 / 陸(既存)   (地球 海GPCP / 陸CPC)')
ER = {-60: (1094, 525), -45: (1027, 633), -30: (738, 623), -15: (1129, 1277), 0: (1722, 1181), 15: (742, 547), 30: (1250, 532), 45: (1210, 547)}
for a in range(-60, 60, 15):
    mo = ocean & (LAT >= a) & (LAT < a + 15); ml = land & (LAT >= a) & (LAT < a + 15); f = lambda A, m: float((A * area)[m].sum() / area[m].sum()) if m.sum() > 20 else float('nan')
    print(f'  {a:>4}〜{a + 15:>3}度: {f(Ao, mo):6.0f} / {f(Al, ml):6.0f}   (地球 {ER[a][0]} / {ER[a][1]})')
for nm, lim in (('|緯度|<70', 70), ('|緯度|<60', 60)):
    m = np.abs(LAT) < lim; eo = float((Ao * area)[ocean & m].sum() / area[ocean & m].sum()); el = float((Al * area)[land & m].sum() / area[land & m].sum()); print(f'陸海比 世界({nm}): 陸 {el:.0f} / 海 {eo:.0f} = {el / eo:.2f}   (地球 GPCP同士 0.75〜0.77。0.72〜0.78が目安)')
east = F['dE'] < F['dW']; print('東西差(東側の海/西側の海 の年降水比) 世界  (地球 -35〜-12:0.42 -12〜0:0.56 0〜12:0.96 12〜35:0.55 35〜70:0.82)')
for a, b in ((-35, -12), (-12, 0), (0, 12), (12, 35), (35, 70)):
    mm = ocean & (LAT >= a) & (LAT < b); print(f'  {a:>4}〜{b:>3}度: {Ao[mm & east].mean() / Ao[mm & ~east].mean():.2f}')
rr = np.nonzero(np.abs(lat) < 20)[0]; zz = lambda m: np.array([Po[m][r][ocean[r]].mean() if ocean[r].any() else -1 for r in rr])
print('収束帯の緯度(|緯度|<20の海の経度平均のピーク) 1/4/7/10月:', [round(float(lat[rr][zz(m).argmax()]), 1) for m in (0, 3, 6, 9)], ' (地球 -8.75/6.25/8.75/8.75)')
# つなぎ目: 陸と海が隣り合う画素対の年降水(対数)の差。世界(陸=既存式, 海=本式)。地球の基準は ocean_coast_check.py
def pairs(A, ld, oc_, la_ok):
    lg = np.log1p(A); d = []
    for dy, dx in ((0, 1), (1, 0)):
        a = np.roll(ld, (-dy, -dx), (0, 1)); b = np.roll(oc_, (-dy, -dx), (0, 1)); A2 = np.roll(lg, (-dy, -dx), (0, 1))
        m1 = ld & b & la_ok; m2 = oc_ & a & la_ok; d.append((lg - A2)[m1]); d.append((A2 - lg)[m2])       # 陸−海 の対数差
    return np.concatenate(d)
dj = pairs(np.where(land, Al, Ao), land, ocean, np.abs(LAT) < 60)
print(f'つなぎ目(世界 陸−海の年降水の対数差 |緯度|<60, {len(dj)}対): 中央値 {np.median(dj):+.2f} (倍率 {np.exp(np.median(dj)):.2f}) 四分位 {np.percentile(dj, 25):+.2f}〜{np.percentile(dj, 75):+.2f}  |差|>1(約2.7倍以上)の割合 {100 * (np.abs(dj) > 1).mean():.0f}%')
def same(A, m):                                   # 同じ種類どうし(陸−陸・海−海)で隣り合う対の対数差の |差|>1 の割合
    lg = np.log1p(A); out = []
    for dy, dx in ((0, 1), (1, 0)): m2 = np.roll(m, (-dy, -dx), (0, 1)); k = m & m2 & (np.abs(LAT) < 60); out.append((lg - np.roll(lg, (-dy, -dx), (0, 1)))[k])
    o = np.concatenate(out); return 100 * (np.abs(o) > 1).mean()
print(f'参考: 隣り合う画素の年降水の対数差 |差|>1 の割合 陸−陸 {same(Al, land):.0f}% / 海−海 {same(Ao, ocean):.1f}%   (つなぎ目の差の大半は陸側の揺らぎ)')
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
fig, ax = plt.subplots(1, 2, figsize=(10, 2.7), dpi=100)
ax[0].imshow(Pall.sum(0), cmap='YlGnBu', vmin=0, vmax=3500); ax[0].set_title('annual precip land+ocean (mm)', fontsize=8)
ax[1].imshow(Po[0] - Po[6], cmap='RdBu', vmin=-250, vmax=250); ax[1].set_title('ocean Jan - Jul (mm/mo)', fontsize=8)
for a_ in ax: a_.axis('off')
plt.tight_layout(); plt.savefig(os.path.join(sys.argv[4], 'ocean_map.png')); print('図:', os.path.join(sys.argv[4], 'ocean_map.png'))
