# 海の毎日の雨(簡易)。daily_gen.py と同じ考え方(波形→雨の有無→量)を、海の月降水に当てはめて、GPCP 1DD(1度・2014〜2015・海)と照合する。係数は仮。
# 使い方: python3 -I ocean_daily.py <earth05.npz> <GPCP日降水フォルダ(gpcp_v01r03_daily_*.nc 730日)> <world-data.png> <ocean_precip.npz> [seed]
# 注意: GPCP 1DDは1度の平均(点より雨の日が多く強い日が少なめに出やすい)・衛星+雨量計の合成。比較の「地球」は同じ資料の同じ数え方(雨の日=1mm以上)。
import sys, os, glob, json, numpy as np, xarray as xr
from scipy import ndimage as ndi
from scipy.optimize import curve_fit
from scipy.special import ndtr
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import ocean_common as oc
MO = np.array([0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334, 365]); EDGES = [0, 15, 30, 45, 60, 70]; CENTS = np.array([7.5, 22.5, 37.5, 52.5, 65.0])
pcurve = lambda P, a, b: 1 - np.exp(-(P / a) ** b)
def stats(R, la, tag, ny=1):
    """R=(日,N) mm/日, la=緯度(N)。緯度帯別 雨の日%/上位10日の割合%/前日相関/雨の連続日数/年降水"""
    wt = np.cos(np.deg2rad(la)); ann = R.sum(0) * (365.0 / len(R)); wetf = (R >= 1).mean(0); top = np.mean([np.sort(Ry, 0)[::-1][:10].sum(0) / np.maximum(Ry.sum(0), 1e-6) for Ry in R.reshape(ny, 365, -1)], 0); out = {}   # 上位10日の割合=1年ごとに(その年の上位10日÷その年の年降水)を出して年で平均(daily_gen.py と同じ数え方)
    for lo, hi in zip(EDGES[:-1], EDGES[1:]):
        m = (np.abs(la) >= lo) & (np.abs(la) < hi)
        if m.sum() < 10: continue
        f = lambda x: float((x[m] * wt[m]).sum() / wt[m].sum()); x = np.sqrt(R[:, m]); x = x - x.mean(0); r1 = float((x[1:] * x[:-1]).sum() / (x * x).sum()); wd = R[:, m] >= 1
        sp = wd.sum() / np.maximum(((wd[1:] == 1) & (wd[:-1] == 0)).sum() + wd[0].sum(), 1)
        out[(lo, hi)] = (100 * f(wetf), 100 * f(top), r1, float(sp), f(ann))
    print(f'  [{tag}] 緯度帯 : 雨の日% / 上位10日% / 前日相関 / 雨の連続日 / 年降水mm')
    for k, v in out.items(): print(f'     {k[0]:>2}〜{k[1]:>2}度: {v[0]:5.1f} / {v[1]:5.1f} / {v[2]:.3f} / {v[3]:.2f} / {v[4]:6.0f}')
    return out
if __name__ == '__main__':
    d = np.load(sys.argv[1]); z = d['z']; land05 = z > 0; ocean05 = oc.ocean_of(land05)
    files = sorted(glob.glob(os.path.join(sys.argv[2], '*.nc'))); n = len(files) // 365; assert n >= 1
    P = np.stack([xr.open_dataset(f, decode_times=False)['precip'].values[0] for f in files]).astype(np.float32).reshape(n, 365, 180, 360)   # n年,365,180,360(南が先頭・経度0〜360)
    P = P[:, :, ::-1, :]; P = np.roll(P, -180, axis=3)                                                                                       # 北が先頭・経度-180〜180
    Pf = np.ascontiguousarray(P).reshape(-1, 180, 360); neg = Pf < 0; print('欠測(-99999)の割合 %.2f%% → 前の日の値で埋める(連続日の時系列を保つため)' % (100 * neg.mean()))
    for t in range(1, len(Pf)): Pf[t] = np.where(neg[t], Pf[t - 1], Pf[t])
    for t in range(len(Pf) - 2, -1, -1): Pf[t] = np.where(Pf[t] < 0, Pf[t + 1], Pf[t])
    P = Pf.reshape(n, 365, 180, 360); assert (P >= 0).all()
    blk = lambda a: a.reshape(180, 2, 360, 2); of = blk(ocean05.astype(float)).mean((1, 3)); lf = blk(land05.astype(float)).mean((1, 3)); lat1 = 89.5 - np.arange(180)
    LA = lat1[:, None] * np.ones((1, 360)); mo_ = (of >= 0.99) & (np.abs(LA) < 70); ml_ = (lf >= 0.99) & (np.abs(LA) < 70)
    iy, ix = np.nonzero(mo_); la = lat1[iy]; Pe = P[:, :, iy, ix]                                                                            # n,365,N
    print('GPCP 1DD', len(files), '日 /', n, '年。1度の海マス', len(iy), '(陸が1マスも混ざらないもの)')
    st_o = stats(Pe.reshape(-1, len(iy)), la, 'GPCP 海 (2年を1年ごとに数えて平均)', n)
    iyl, ixl = np.nonzero(ml_); stats(P[:, :, iyl, ixl].reshape(-1, len(iyl)), lat1[iyl], 'GPCP 陸 (資料の違いの目安。CPC陸は 31.7/35.8, 16.2/57.1, 19.1/45.7, 27.3/32.2, 24.5/32.4)', n)
    pm = np.array([Pe[:, MO[m]:MO[m + 1]].sum(1).mean(0) for m in range(12)]); wm = np.array([(Pe[:, MO[m]:MO[m + 1]] >= 1).mean((0, 1)) for m in range(12)]); x = pm.ravel(); y = wm.ravel()
    bins = np.array([0, 3, 8, 15, 30, 60, 100, 150, 220, 320, 450, 700, 1500]); xb, yb = [], []
    for i in range(len(bins) - 1):
        m = (x >= bins[i]) & (x < bins[i + 1])
        if m.sum() > 50: xb.append(x[m].mean()); yb.append(y[m].mean())
    (a, b), _ = curve_fit(pcurve, np.array(xb), np.array(yb), p0=[100, 0.8], maxfev=20000); lc = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'daily_coef.json')))
    print(f'雨の日割合=1-exp(-(月降水/a)^b): 海 a={a:.1f} b={b:.2f}  (陸 a={lc["p_a"]:.1f} b={lc["p_b"]:.2f})')
    bandab = []                                                                                             # 緯度帯ごとの曲線(陸の pband_fit.py と同じ考え。11-29 統合)
    for lo, hi in zip(EDGES[:-1], EDGES[1:]):
        mb = (np.abs(la) >= lo) & (np.abs(la) < hi); xb_, yb_ = [], []; xx = pm[:, mb].ravel(); yy = wm[:, mb].ravel()
        for i in range(len(bins) - 1):
            mm = (xx >= bins[i]) & (xx < bins[i + 1])
            if mm.sum() > 50: xb_.append(xx[mm].mean()); yb_.append(yy[mm].mean())
        (a_, b_), _ = curve_fit(pcurve, np.array(xb_), np.array(yb_), p0=[100, 0.8], maxfev=20000); bandab.append([float(a_), float(b_)])
    print('緯度帯別の曲線(海) a,b:', [(round(x[0]), round(x[1], 2)) for x in bandab])
    Sq = np.sqrt(Pe); clim = ndi.uniform_filter1d(Sq.mean(0), 31, axis=0, mode='wrap'); An = Sq - clim[None]; pw = (np.abs(np.fft.rfft(An, axis=1)) ** 2).mean(0)
    spec = np.array([pw[:, (np.abs(la) >= EDGES[i]) & (np.abs(la) < EDGES[i + 1])].mean(1) for i in range(5)]); spec = spec / spec[:, 1:].sum(1, keepdims=True)
    import climate_base as cb
    land, _ = cb.load(sys.argv[3]); h, w = land.shape; lat = cb.lat_rows(h); Z = np.load(sys.argv[4]); Pm = Z['P_ocean'].astype(np.float32); ocean = oc.ocean_of(land); seed = int(sys.argv[5]) if len(sys.argv) > 5 else 1
    LAT = lat[:, None] * np.ones((1, w)); jy, jx = np.nonzero(ocean & (np.abs(LAT) < 70)); jy, jx = jy[::4], jx[::4]; N = len(jy); lw = np.abs(LAT[jy, jx]); Pv = Pm[:, jy, jx]
    day = np.arange(365) + 0.5; mid = (MO[:-1] + MO[1:]) / 2.0; idx = np.searchsorted(mid, day) % 12; i0 = (idx - 1) % 12; d0 = (mid[i0] - day) % 365; d1 = (mid[idx % 12] - day) % 365; wg = d1 / np.maximum(d0 + d1, 1e-9)
    Pday = (Pv[i0] * wg[:, None] + Pv[idx % 12] * (1 - wg)[:, None]).astype(np.float32); f = np.fft.rfftfreq(365, 1.0)
    amp0 = np.sqrt(np.stack([np.interp(lw, CENTS, spec[:, k]) for k in range(len(f))], 0)); amp0[0] = 0
    rs = np.random.RandomState(seed); Wn = ndi.gaussian_filter(rs.randn(365, h, w).astype(np.float32), (0, 1.5, 1.5), mode=('nearest', 'nearest', 'wrap'))[:, jy, jx]
    W2n = ndi.gaussian_filter(np.random.RandomState(seed + 99).randn(365, h, w).astype(np.float32), (0, 1.5, 1.5), mode=('nearest', 'nearest', 'wrap'))[:, jy, jx]
    def gen(pa, pb_, G):
        if np.ndim(pa) == 1: pa = np.interp(lw, CENTS, np.array(pa))[None]; pb_ = np.interp(lw, CENTS, np.array(pb_))[None]
        if np.ndim(G) == 1: G = np.interp(lw, CENTS, np.array(G))[None]
        p = pcurve(Pday, pa, pb_).clip(0.01, 0.95); md = Pday / 30.4; amp = amp0 * (1 + G * np.exp(-f / 0.15)[:, None])
        Wt = np.fft.irfft(np.fft.rfft(Wn, axis=0) * amp, n=365, axis=0); Wt = Wt / Wt.std(0, keepdims=True); u = ndtr(Wt); wet = u > (1 - p)
        W2 = np.fft.irfft(np.fft.rfft(W2n, axis=0) * amp0[:], n=365, axis=0); W2 = W2 / W2.std(0, keepdims=True); ex = -np.log(np.clip(1 - ndtr(W2), 1e-9, 1))      # 量は独立の波形(daily_gen.py の既定と同じ約束)
        return np.where(wet, 1.0 + np.maximum(md / p - 1.0, 0.1) * ex, 0.0).astype(np.float32)
    print('\n--- 世界地図(海)の毎日の雨。月降水=ocean_precip.npz の P_ocean')
    BA = np.array(bandab)
    for tag, pa, pb_, G in (('海で当てはめた曲線・G=0.8', a, b, 0.8), ('緯度帯別の曲線・G=0.8', BA[:, 0], BA[:, 1], 0.8), ('緯度帯別の曲線・G=2', BA[:, 0], BA[:, 1], 2.0), ('緯度帯別の曲線・G=4', BA[:, 0], BA[:, 1], 4.0), ('緯度帯別の曲線・帯ごとのG(OCEAN_G)', BA[:, 0], BA[:, 1], np.array([float(x) for x in os.environ.get('OCEAN_G', '4,4,1.2,0.3,1.3').split(',')]))):
        R = gen(pa, pb_, G); stats(R, lw, tag)
    print('\n地球(GPCP海)の行を再掲:'); [print(f'     {k[0]:>2}〜{k[1]:>2}度: {v[0]:5.1f} / {v[1]:5.1f} / {v[2]:.3f} / {v[3]:.2f} / {v[4]:6.0f}') for k, v in st_o.items()]
    json.dump({'p_a': float(a), 'p_b': float(b), 'band_ab': bandab, 'spec': spec.tolist(), 'cents': CENTS.tolist(), 'note': '仮。GPCP 1DD 2014-2015 海の当てはめ'}, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ocean_daily_coef.json'), 'w'), ensure_ascii=False)
