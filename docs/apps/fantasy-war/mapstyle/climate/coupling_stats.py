# 周りの点との雨の連動(地球の日降水の同時相関)の数え上げ。【担当: 周りの点との雨の連動係数】(11-29 サブ作業)
# 数えるだけ(差分法は使わない): 近い2点の同じ日の「雨の有無の相関」と「雨の量の相関(両方の点が雨の日だけ・順位を正規スコアにしたもの)」を、
#   ①距離 ②方向(風との角度・海の向きとの角度) ③標高差(風上へ登るか・風下へ下るか) ④緯度帯 ⑤季節 ⑥相対湿度(NCEP) ⑦海からの距離 のクラスごとに集計する。
# ALT=1: ⑥の代わりに月の雨の確率、⑦の代わりに地域(米・欧・豪・露・印・南米。ガウジ密度の代理)で集計。
# 使い方: [ALT=1] python3 -I coupling_stats.py <earth05.npz> <rhum.nc> <uwnd.nc> <vwnd.nc> <出力npz>   (メモリ節約のため float16 で持つ。約3GB)
import sys, os, numpy as np, xarray as xr
from scipy import ndimage as ndi
from scipy.special import ndtri
KM = 55.6
d = np.load(sys.argv[1]); z = d['z'].astype(np.float32); P = d['P'].reshape(730, 360, 720)
lat = 90 - 0.5 * (np.arange(360) + 0.5); LAT = (lat[:, None] * np.ones((1, 720))).astype(np.float32); coslat = np.cos(np.deg2rad(lat)).astype(np.float32)
land = (z > 0) & ~np.isnan(P[0]) & (np.abs(LAT) < 70)
MO = np.array([0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334, 365]); mon_of_day = np.concatenate([np.repeat(np.arange(12), np.diff(MO))] * 2)
def regrid(f, name):
    v = xr.open_dataset(f, decode_times=False)[name].values.astype(np.float32); out = np.empty((12, 360, 720), np.float32)
    ly = np.interp(lat, np.linspace(90, -90, 73)[::-1], np.arange(73)[::-1]); lx = (np.arange(720) * 0.5 + 0.25) / 2.5
    yy, xx = np.meshgrid(ly, lx, indexing='ij')
    for m in range(12): out[m] = ndi.map_coordinates(v[m], [yy, xx], order=1, mode='grid-wrap')
    return out
RH = regrid(sys.argv[2], 'rhum'); U = regrid(sys.argv[3], 'uwnd'); V = regrid(sys.argv[4], 'vwnd')
dist_c, (iy_, ix_) = ndi.distance_transform_edt(z > 0, return_indices=True); dist_km = (dist_c * KM).astype(np.float32)
Y, X = np.mgrid[0:360, 0:720]; sn_ = -(iy_ - Y).astype(np.float32); se_ = (((ix_ - X + 360) % 720 - 360) * coslat[:, None]).astype(np.float32)
nn = np.hypot(sn_, se_) + 1e-6; sn_ /= nn; se_ /= nn
wet = (P >= 1) & land[None]
pm = np.zeros((12, 360, 720), np.float32)
for m in range(12): pm[m] = wet[mon_of_day == m].mean(0)
okm = (pm > 0.03) & (pm < 0.97) & land[None]
zocc = np.zeros((730, 360, 720), np.float16)
for m in range(12):
    sel = np.nonzero(mon_of_day == m)[0]; sd = np.sqrt(np.clip(pm[m] * (1 - pm[m]), 1e-6, None))
    zocc[sel] = np.where(okm[m][None], (wet[sel].astype(np.float32) - pm[m][None]) / sd[None], 0.0)
zamt = np.zeros((730, 360, 720), np.float16)
for r0 in range(0, 360, 30):
    a = np.where(wet[:, r0:r0 + 30], P[:, r0:r0 + 30].astype(np.float32), np.nan); n = np.isfinite(a).sum(0)
    rk = np.argsort(np.argsort(np.where(np.isnan(a), np.inf, a), axis=0), axis=0).astype(np.float32)
    zz = ndtri(np.clip((rk + 0.5) / np.maximum(n, 1)[None], 1e-4, 1 - 1e-4)); zamt[:, r0:r0 + 30] = np.where(np.isfinite(a) & (n[None] >= 20), zz, 0.0)
wetf = (wet & (zamt != 0)); del wet, P, d
D_EDGES = np.array([0, 70, 110, 170, 250, 350, 500, 700, 1000, 1500]); ND = len(D_EDGES) - 1
NL = 7; NS = 4; NR = 4; NW = 4; NSA = 3; NZ = 5
RH_E = [0, 60, 70, 80, 101]; SD_E = [0, 150, 400, 900, 1e9]
ALT = os.environ.get('ALT') == '1'; NSD = 8 if ALT else 4
PW_E = [0, 0.1, 0.2, 0.35, 1.01]
LON = ((np.arange(720) * 0.5 + 0.25 + 180) % 360 - 180)[None, :] * np.ones((360, 1))
def region_of(la, lo):
    r = np.zeros(la.shape, int)
    r[(la > 25) & (la < 50) & (lo > -125) & (lo < -70)] = 1      # 米国
    r[(la > 35) & (la < 60) & (lo > -10) & (lo < 30)] = 2        # 欧州
    r[(la > -35) & (la < 12) & (lo > 10) & (lo < 42)] = 3        # アフリカ(CPCは欠測が多く空)
    r[(la > -38) & (la < -12) & (lo > 114) & (lo < 153)] = 4     # 豪州
    r[(la > 50) & (la < 70) & (lo > 30) & (lo < 140)] = 5        # ロシア
    r[(la > 8) & (la < 30) & (lo > 68) & (lo < 90)] = 6          # インド
    r[(la > -55) & (la < 10) & (lo > -80) & (lo < -35)] = 7      # 南米
    return r
REG = region_of(LAT, LON)
shape = (ND, NL, NS, NR, NW, NSA, NSD, NZ); NC = int(np.prod(shape))
acc = {k: np.zeros(NC) for k in ('so', 'no', 'spm', 'sa', 'na')}
shifts = [(0, k) for k in (1, 2, 3, 4, 6, 8, 12, 16, 20)] + [(k, 0) for k in (1, 2, 3, 4, 6, 8, 12, 16, 20)] + [(k, k) for k in (1, 2, 3, 4, 6, 8, 12, 14)] + [(k, -k) for k in (1, 2, 3, 4, 6, 8, 12, 14)]
def sh(arr, dy, dx):
    r0 = max(0, -dy); r1 = min(arr.shape[-2], arr.shape[-2] - dy)
    return arr[..., r0:r1, :], np.roll(arr[..., r0 + dy:r1 + dy, :], -dx, axis=-1), r0, r1
for (dy, dx) in shifts:
    _, zj, r0, r1 = sh(z, dy, dx); zi = z[r0:r1]; dz = zj - zi
    li = land[r0:r1]; lj = np.roll(land[r0 + dy:r1 + dy], -dx, axis=-1); lm = li & lj
    latm = 0.5 * (LAT[r0:r1] + np.roll(LAT[r0 + dy:r1 + dy], -dx, axis=-1)); cm = np.cos(np.deg2rad(latm))
    e_km = dx * KM * cm; n_km = -dy * KM * np.ones_like(cm); sl = np.hypot(e_km, n_km)
    dcls = np.clip(np.searchsorted(D_EDGES, sl, side='right') - 1, 0, ND - 1)
    lcls = np.clip((np.abs(LAT[r0:r1]) // 10).astype(int), 0, NL - 1)
    cs = np.abs(e_km * se_[r0:r1] + n_km * sn_[r0:r1]) / sl; sacls = np.where(cs > 0.8, 0, np.where(cs > 0.45, 1, 2))
    sdi = dist_km[r0:r1]; sdcls = REG[r0:r1] if ALT else np.clip(np.searchsorted(SD_E, sdi, side='right') - 1, 0, NSD - 1)
    for m in range(12):
        sel = np.nonzero(mon_of_day == m)[0]
        zo_i = zocc[sel][:, r0:r1].astype(np.float32); zo_j = np.roll(zocc[sel][:, r0 + dy:r1 + dy], -dx, axis=-1).astype(np.float32)
        so = (zo_i * zo_j).sum(0)
        okp = okm[m][r0:r1] & np.roll(okm[m][r0 + dy:r1 + dy], -dx, axis=-1) & lm; nd = len(sel) * okp.astype(np.float64)
        za_i = zamt[sel][:, r0:r1].astype(np.float32); za_j = np.roll(zamt[sel][:, r0 + dy:r1 + dy], -dx, axis=-1).astype(np.float32)
        wb = (wetf[sel][:, r0:r1] & np.roll(wetf[sel][:, r0 + dy:r1 + dy], -dx, axis=-1)).astype(np.float32)
        sa = (za_i * za_j * wb).sum(0); na = wb.sum(0) * lm
        pmm = 0.5 * (pm[m][r0:r1] + np.roll(pm[m][r0 + dy:r1 + dy], -dx, axis=-1))
        seas0 = ((m + 1) // 3) % 4; seas = np.where(LAT[r0:r1] >= 0, seas0, (seas0 + 2) % 4)
        rhm = 0.5 * (RH[m][r0:r1] + np.roll(RH[m][r0 + dy:r1 + dy], -dx, axis=-1)); rcls = np.clip(np.searchsorted(PW_E, pmm, side='right') - 1, 0, NR - 1) if ALT else np.clip(np.searchsorted(RH_E, rhm, side='right') - 1, 0, NR - 1)
        um = 0.5 * (U[m][r0:r1] + np.roll(U[m][r0 + dy:r1 + dy], -dx, axis=-1)); vm = 0.5 * (V[m][r0:r1] + np.roll(V[m][r0 + dy:r1 + dy], -dx, axis=-1)); ws = np.hypot(um, vm)
        cw = np.abs(e_km * um + n_km * vm) / (sl * ws + 1e-6); wcls = np.where(ws < 1.5, 3, np.where(cw > 0.8, 0, np.where(cw > 0.45, 1, 2)))
        sgn = (e_km * um + n_km * vm) / (sl * ws + 1e-6); dzw = np.where(sgn >= 0, dz, -dz)
        adz = np.abs(dz); zcls = np.where(adz < 150, 0, np.where(adz > 500, 4, np.where(wcls == 0, np.where(dzw > 0, 1, 2), 3)))
        idx = np.ravel_multi_index((dcls, lcls, seas, rcls, wcls, sacls, sdcls, zcls), shape)
        for k, v in (('so', so * okp), ('no', nd), ('spm', nd * pmm), ('sa', sa * lm), ('na', na)):
            acc[k] += np.bincount(idx.ravel(), weights=np.asarray(v, np.float64).ravel(), minlength=NC)
    print('shift', dy, dx, flush=True)
np.savez(sys.argv[5], shape=np.array(shape), D_EDGES=D_EDGES, **acc)
