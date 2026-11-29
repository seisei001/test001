# 異常係数(11-29 ユーザー「異常係数の話は簡易的に揺らぎで発生させて欲しい」「魔力はこれから。世界の異常気象の発生について」)。
# 読み: 異常気象=年・月ごとの降水が平年からずれる(干ばつ・多雨)こと。係数=その月の降水÷平年の月降水。簡易=ガウス揺らぎ(空間になめらか・月ごとに持続)を、地球の分位点で係数へ写す(ガウスコピュラ)。
# 地球の基準: GPCP v2.3 月降水(2.5度・1979〜2025年の47年)。陸(2.5度マスのうち陸が半分以上)と海を分ける。係数は【仮】。魔力の影響は含めない。
# 使い方: python3 -I anomaly_fit.py <earth05.npz> <gpcp月降水 precip.mon.mean.nc> <出力 anomaly_coef.json>
import sys, os, json, numpy as np, xarray as xr
from scipy.special import ndtri
from scipy import ndimage as ndi
d = np.load(sys.argv[1]); land05 = d['z'] > 0; H, W = land05.shape
ds = xr.open_dataset(sys.argv[2], decode_times=False); pr = ds['precip'].values.astype(np.float64); n = pr.shape[0] // 12; pr = pr[:n * 12].reshape(n, 12, 72, 144)
dim = np.array([31, 28.25, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31])[None, :, None, None]; P = (pr * dim)[:, :, ::-1, :]; P = np.roll(P, -72, axis=3)        # 年,月,北が先頭,経度-180〜180 mm/月
lf = land05.reshape(72, 5, 144, 5).mean((1, 3)); isl = lf >= 0.5; LA = (88.75 - 2.5 * np.arange(72))[:, None] * np.ones((1, 144)); AL = np.abs(LA)
clim = np.nanmean(P, 0); C = P / np.maximum(clim[None], 1e-9); valid = (clim >= 5) & (AL < 70) & np.isfinite(C).all((0,)) if False else (clim >= 5) & (AL < 70)
CB = [5, 20, 60, 150, 1e9]; LB = [0, 15, 30, 50, 70]; pc = np.array([0.5, 1, 3, 5, 10, 15, 20, 30, 40, 50, 60, 70, 80, 85, 90, 95, 97, 99, 99.5]) / 100.0
cb_i = np.digitize(clim, CB[1:-1]); lb_i = np.digitize(AL, LB[1:-1]); tab = {}; Z = np.full(C.shape, np.nan)  # 年,月,緯,経
print(f'GPCP {n}年 / 係数=月降水÷平年(平年5mm/月以上)。分位点 5%・50%・95% と標準偏差')
for li in range(4):
    for ld in (0, 1):
        for ci in range(4):
            m = valid & (lb_i == li) & (isl == bool(ld)) & (cb_i == ci)
            if m.sum() < 20: continue
            x = C[:, m].ravel(); x = x[np.isfinite(x)]; q = np.quantile(x, pc); tab[f'{li},{ld},{ci}'] = q.tolist()
            u = np.interp(C[:, m], q + 1e-9 * np.arange(len(q)), pc); Z[:, m] = ndtri(np.clip(u, 0.002, 0.998))
            print(f'  |緯度|{LB[li]}〜{LB[li + 1]}度 {"陸" if ld else "海"} 平年{CB[ci]}〜{CB[ci + 1] if CB[ci + 1] < 1e8 else "∞"}mm: マス{m.sum()} 5%/50%/95% {q[3]:.2f}/{q[9]:.2f}/{q[15]:.2f} 標準偏差 {x.std():.2f}')
Zf = Z.reshape(n * 12, 72, 144); res = {'tables': tab, 'clim_bins': CB, 'lat_bins': LB, 'p': pc.tolist()}
def lagcorr(A, k):
    a = A[:-k]; b = A[k:]; ok = np.isfinite(a) & np.isfinite(b); return float((a[ok] * b[ok]).sum() / np.sqrt((a[ok] ** 2).sum() * (b[ok] ** 2).sum()))
print('月→k月後の相関(正規スコア。緯度帯別・全体)  k=1,2,3,6,12')
rho, a2 = [], []
for li in range(4):
    mm = np.tile((lb_i == li)[None] & valid, (n, 1, 1)); A = np.where(mm, Zf, np.nan); lc = [lagcorr(A, k) for k in (1, 2, 3, 6, 12)]
    # corr_k ≈ a2 + (1-a2)*rho^k を最小二乗(格子探索)
    best = None
    for r in np.linspace(0, 0.95, 96):
        for a_ in np.linspace(0, 0.5, 51):
            e = sum((a_ + (1 - a_) * r ** k - c) ** 2 for k, c in zip((1, 2, 3, 6, 12), lc))
            if best is None or e < best[0]: best = (e, r, a_)
    rho.append(best[1]); a2.append(best[2]); print(f'  |緯度|{LB[li]}〜{LB[li + 1]}度: ' + ' '.join(f'{c:.2f}' for c in lc) + f'   → 当てはめ rho={best[1]:.2f} 年の共通部分a2={best[2]:.2f}')
# 空間の広がり: 経度方向の相関(2.5度刻み)→ガウス σ(2.5度マス)
def lonc(li, k):
    mm = np.tile((lb_i == li)[None] & valid, (n, 1, 1)); A = np.where(mm, Zf, np.nan); a = A; b = np.roll(A, -k, axis=2); ok = np.isfinite(a) & np.isfinite(b); return float((a[ok] * b[ok]).sum() / np.sqrt((a[ok] ** 2).sum() * (b[ok] ** 2).sum()))
rng = np.random.RandomState(0); sig = []
print('東西の空間相関(2.5度刻み 1〜4マス)と、当てはめたガウスの広がり(2.5度マス単位。同じ並びで比べる)')
for li in range(4):
    ac = np.array([lonc(li, k) for k in (1, 2, 3, 4)]); best = None
    for sg in (0.3, 0.5, 0.7, 1.0, 1.3, 1.7, 2.2, 3.0, 4.0):
        g = ndi.gaussian_filter(rng.randn(40, 72, 144), (0, sg, sg), mode=('nearest', 'nearest', 'wrap')); g = g / g.std(); a = np.array([float((g * np.roll(g, -k, 2)).mean()) for k in (1, 2, 3, 4)]); e = ((a - ac) ** 2).sum()
        if best is None or e < best[0]: best = (e, sg)
    sig.append(best[1]); print(f'  |緯度|{LB[li]}〜{LB[li + 1]}度: ' + ' '.join(f'{c:.2f}' for c in ac) + f'   → σ={best[1]}マス(約{best[1] * 2.5:.1f}度)')
res.update({'rho': rho, 'a2': a2, 'sigma_coarse': sig, 'メモ': '仮。GPCP v2.3 月降水 1979-2025・2.5度・魔力なし(11-29)'})
json.dump(res, open(sys.argv[3], 'w'), ensure_ascii=False, indent=1)
