"""陸と海の温度差が作る風(季節風の仕組み)。12-04 ユーザー「陸と海の温度差が風の向きを変える仕組みを先に作って」。
考え方: 帯平均の東西風(wind_base)に、『同じ緯度の平均より暖かい所=低気圧になり、そこへ風が流れ込む』成分を足す。
 暖かい偏差(月ごとの気温−同じ緯度の平均)をなめらかにし、その傾き(暖かい側を向く)に比例して、流れ込む風と、(北半球は反時計・南半球は時計回りの)回り込みの風を出す。
 係数(流れ込み a・回り込み r)は緯度の帯ごとに、地球の実測(NCEP 850hPa の月平均の風)との最小二乗で1回だけ決める(置き値でなく測定)。広がり(km)は経度半分で選び、残り半分で試験。
使い方: python3 -I wind_thermal.py  (地球で係数を測って cache/wind_thermal.json に保存し、試験結果を表示)"""
import sys, os, json, numpy as np, xarray as xr
from scipy.ndimage import gaussian_filter1d
HERE = os.path.dirname(os.path.abspath(__file__)); CACHE = os.path.join(HERE, 'cache'); _D = '/home/claude/earthdata/'
BANDS = ((0, 15), (15, 30), (30, 60), (60, 90))
def smooth(F, lat, cell_km, sigma_km):
    """F=(12,H,W)の偏差を、緯度方向と経度方向にガウスでなめらかに(経度の幅は緯度のcosで補正)"""
    out = np.empty_like(F, dtype=np.float64)
    for i, la in enumerate(lat):
        sx = max(sigma_km / (cell_km * max(np.cos(np.deg2rad(la)), 0.1)), 0.3); out[:, i] = gaussian_filter1d(F[:, i].astype(np.float64), sx, axis=-1, mode='wrap')
    return gaussian_filter1d(out, max(sigma_km / cell_km, 0.3), axis=1, mode='nearest')
def gradient(T, lat, cell_km):
    """T=(12,H,W)。戻り=(gx,gy) 単位 K/1000km。gx=東向きの傾き・gy=北向きの傾き(行は北→南)"""
    H = T.shape[1]; dx = cell_km * np.maximum(np.cos(np.deg2rad(lat)), 0.1)[None, :, None]
    gx = (np.roll(T, -1, 2) - np.roll(T, 1, 2)) / (2 * dx) * 1000
    gy = np.zeros_like(T); gy[:, 1:-1] = (T[:, :-2] - T[:, 2:]) / (2 * cell_km) * 1000
    return gx, gy
def anomaly(T):
    return T - T.mean(2, keepdims=True)
def features(T, lat, cell_km, sigma_km):
    G = smooth(anomaly(T), lat, cell_km, sigma_km); gx, gy = gradient(G, lat, cell_km); s = np.sign(lat)[None, :, None] * np.ones_like(gx); return gx, gy, s
def predict(T, lat, cell_km, coef, sigma_km):
    """T=(12,H,W)の月ごとの気温→熱の風 (u',v') m/s"""
    gx, gy, s = features(T, lat, cell_km, sigma_km); a = np.zeros_like(gx); r = np.zeros_like(gx)
    for (lo, hi), c in zip(BANDS, coef):
        k = ((np.abs(lat) >= lo) & (np.abs(lat) < hi))[None, :, None] * np.ones_like(gx, bool); a[k] = c[0]; r[k] = c[1]
    return a * gx + r * s * gy, a * gy - r * s * gx
def fit_band(gx, gy, s, ua, va, mask):
    X = np.concatenate([np.stack([gx[mask], s[mask] * gy[mask]], 1), np.stack([gy[mask], -s[mask] * gx[mask]], 1)]); y = np.concatenate([ua[mask], va[mask]])
    c, *_ = np.linalg.lstsq(X, y, rcond=None); return c
def load_earth(level=850):
    u = xr.open_dataset(_D + 'uwnd.mon.ltm.nc', use_cftime=True).uwnd.sel(level=level).values; v = xr.open_dataset(_D + 'vwnd.mon.ltm.nc', use_cftime=True).vwnd.sel(level=level).values
    ds = xr.open_dataset(_D + 'air.mon.mean.nc'); A = ds.air.values; yr = ds.time.values.astype('datetime64[Y]').astype(int) + 1970; mon = ds.time.values.astype('datetime64[M]').astype(int) % 12
    T = np.stack([A[(yr >= 1991) & (yr <= 2020) & (mon == m)].mean(0) for m in range(12)]); return T, u, v, ds.lat.values
if __name__ == '__main__':
    T, u, v, lat = load_earth(); cell_km = 2.5 * 111.0; lon = np.arange(144); ua = u - u.mean(2, keepdims=True); va = v - v.mean(2, keepdims=True)
    halves = (lon < 72, lon >= 72); res = {}
    def cor(p, o): return float(np.corrcoef(p.ravel(), o.ravel())[0, 1])
    print('広がり(km)ごとの、試験側の説明率(風の偏差 u・v をあわせた相関の2乗)。係数は片方の経度半分で測り、もう片方で試験')
    for sig in (500, 1000, 1500, 2500, 4000):
        gx, gy, s = features(T, lat, cell_km, sig); scores = []
        for tr, te in (halves, halves[::-1]):
            coef = []; 
            for lo, hi in BANDS:
                lm = ((np.abs(lat) >= lo) & (np.abs(lat) < hi))[None, :, None] * np.ones_like(gx, bool); coef.append(fit_band(gx, gy, s, ua, va, lm & tr[None, None, :]))
            pu, pv = predict(T, lat, cell_km, coef, sig); m = ((np.abs(lat) < 75)[None, :, None] * te[None, None, :] * np.ones_like(gx, bool)).astype(bool)
            scores.append(cor(np.concatenate([pu[m], pv[m]]), np.concatenate([ua[m], va[m]])) ** 2)
        print('  %4d km: 試験の説明率 %.3f / %.3f' % (sig, scores[0], scores[1])); res[sig] = float(np.mean(scores))
    best = max(res, key=res.get); print('選んだ広がり(試験の説明率が最大): %d km' % best)
    gx, gy, s = features(T, lat, cell_km, best); coef = []
    for lo, hi in BANDS:
        lm = ((np.abs(lat) >= lo) & (np.abs(lat) < hi))[None, :, None] * np.ones_like(gx, bool); coef.append(fit_band(gx, gy, s, ua, va, lm))
    print('係数(緯度帯ごと・全経度で測定): 流れ込み a / 回り込み r  単位 m/s per (K/1000km)'); [print('  %d〜%d度: %.2f / %.2f' % (lo, hi, c[0], c[1])) for (lo, hi), c in zip(BANDS, coef)]
    pu, pv = predict(T, lat, cell_km, coef, best)
    # 東西風の向きの当たり(南北風も) ベースライン=帯平均だけ vs 熱の風を足す(全経度で係数を測ったので参考値。試験の厳密な値は上の経度半分)
    print('東西風の向き(符号)の一致率% 帯平均だけ → 熱の風あり (季節: 12-2月/6-8月 × 緯度帯)')
    for nm, ms in (('12-2月', (11, 0, 1)), ('6-8月', (5, 6, 7))):
        for lo, hi in BANDS[:3]:
            k = ((np.abs(lat) >= lo) & (np.abs(lat) < hi))[None, :, None] * np.ones_like(u, bool); k = k.copy(); k[[i for i in range(12) if i not in ms]] = False
            base = np.sign(u.mean(2, keepdims=True) * np.ones_like(u)); full = np.sign(u.mean(2, keepdims=True) + pu * np.ones_like(u)); o = np.sign(u)
            print('  %s %d〜%d度: %.1f → %.1f' % (nm, lo, hi, (base[k] == o[k]).mean() * 100, (full[k] == o[k]).mean() * 100))
    os.makedirs(CACHE, exist_ok=True); json.dump(dict(sigma_km=best, bands=BANDS, coef=[c.tolist() for c in coef], level=850, note='地球の実測(NCEP)で測定。試験=経度半分ずつの交差'), open(os.path.join(CACHE, 'wind_thermal.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
