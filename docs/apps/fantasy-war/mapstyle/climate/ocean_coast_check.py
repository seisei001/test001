# 地球での「陸と海のつなぎ目」の基準: 0.5度で陸(CPC日降水の年合計)と隣の海(GPCP月降水を0.5度へ内挿した年合計)の対数差。世界地図のつなぎ目(ocean_apply.py)と比べる。
# 使い方: python3 -I ocean_coast_check.py <earth05.npz> <gpcp月降水 precip.mon.mean.nc>
import sys, os, numpy as np, xarray as xr
from scipy import ndimage as ndi
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import ocean_common as oc
d = np.load(sys.argv[1]); z = d['z']; land = z > 0; H, W = land.shape; lat = 90 - 0.5 * (np.arange(H) + 0.5); ocean = oc.ocean_of(land)
Pc = np.nansum(np.nanmean(d['P'].astype(np.float32), axis=0), axis=0)                  # 陸の年降水(CPC)
ds = xr.open_dataset(sys.argv[2], decode_times=False); yr = 1800 + ds['time'].values / 365.25; sel = (yr >= 1991) & (yr < 2021)
pr = ds['precip'].values[sel]; ann = np.nanmean(pr[:len(pr) // 12 * 12].reshape(-1, 12, 72, 144), 0)
ann = (ann * np.array([31, 28.25, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31])[:, None, None]).sum(0)[::-1]; ann = np.roll(ann, -72, axis=1)
yy = (90 - lat) / 2.5 - 0.5; xx = (np.arange(W) * 0.5 + 0.25) / 2.5 - 0.5; Y, X = np.meshgrid(yy, xx, indexing='ij'); Po = ndi.map_coordinates(np.concatenate([ann[:, -2:], ann, ann[:, :2]], 1), [Y, X + 2], order=1, mode='nearest')
LAT = lat[:, None] * np.ones((1, W)); ok = np.isfinite(Pc) & land & (np.abs(LAT) < 60); lg = np.log1p(np.where(land, np.nan_to_num(Pc), Po)); dd = []
for dy, dx in ((0, 1), (1, 0)):
    b = np.roll(ocean, (-dy, -dx), (0, 1)); a = np.roll(land, (-dy, -dx), (0, 1)); L2 = np.roll(lg, (-dy, -dx), (0, 1)); okr = np.roll(ok, (-dy, -dx), (0, 1))
    dd.append((lg - L2)[ok & b]); dd.append((L2 - lg)[ocean & a & okr & (np.abs(LAT) < 60)])
dd = np.concatenate(dd); print(f'地球 つなぎ目(陸CPC−海GPCP内挿の年降水の対数差 |緯度|<60, {len(dd)}対): 中央値 {np.median(dd):+.2f} (倍率 {np.exp(np.median(dd)):.2f}) 四分位 {np.percentile(dd, 25):+.2f}〜{np.percentile(dd, 75):+.2f} |差|>1の割合 {100 * (np.abs(dd) > 1).mean():.0f}%')
