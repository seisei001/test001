"""気温シミュレーター(試作 12-03)。気温 = 土台(緯度×陸海の年平均+場所ごとのずれ+標高)+季節の波+月ごとの異常(ガウス)+日々の揺らぎ(ガウス)。
海の凍結 = 気温の31日平均が (−1℃ + 周りの陸の割合×10℃) 以下。表は地球(NCEP地表付近)から作る(build_tables)。
入力: land(H,W)陸=True・h(H,W)標高m(陸のみ)・lat(H)緯度。出力: T(365,H,W)日平均気温℃・ice(365,H,W)海氷あり。格子は 2.5度(地球と同じ)を前提(幅は2.5度のセル数)。"""
import numpy as np, xarray as xr
from scipy.ndimage import gaussian_filter, uniform_filter, uniform_filter1d, distance_transform_edt
from planet import KM_PER_DEG   # 星の大きさ(地表の距離)
D = '/home/claude/earthdata/'
LAPSE = -6.0            # ℃/km(地球で測定。緯度帯の中の標高の効き)
def _sb(lat): return np.clip(((np.asarray(lat) + 90) // 15).astype(int), 0, 11)
def _dist_km(land, lat):
    H, W = land.shape; lp = np.concatenate([land] * 3, 1); d = distance_transform_edt(lp)[:, W:2 * W]
    return np.where(land, d * (2.5 * KM_PER_DEG) * np.maximum(np.cos(np.deg2rad(lat)), 0.3)[:, None], 0.0)
def build_tables(land, h, lat):
    """地球の格子(73×144)で作る。戻り=表の辞書"""
    H, W = land.shape; sb = _sb(lat); ok = (np.abs(lat) <= 80)[:, None] * np.ones((1, W), bool)
    d = xr.open_dataset(D + 'air.mon.mean.nc'); A = d.air.values; t = d.time.values
    yr = t.astype('datetime64[Y]').astype(int) + 1970; mo = (t.astype('datetime64[M]').astype(int)) % 12
    s = (yr >= 1991) & (yr <= 2020); C = np.stack([A[s & (mo == m)].mean(0) for m in range(12)])       # 12ヵ月の平年(1991〜2020)
    CL = C - LAPSE * h[None] / 1000                                                                    # 海面換算
    dist = _dist_km(land, lat); db = np.digitize(dist, [1, 500, 1200, 2500]); T = {}
    gl = sb[:, None] * 2 + land.astype(int); gs = sb[:, None] * 10 + db
    T['ann'] = {}; T['reg'] = {}; T['seas'] = {}
    for k in np.unique(gl[ok]): mk = ok & (gl == k); T['ann'][int(k)] = float(CL.mean(0)[mk].mean()); T['reg'][int(k)] = float(CL.mean(0)[mk].std())
    for k in np.unique(gs[ok]): mk = ok & (gs == k); T['seas'][int(k)] = (CL[:, mk] - CL.mean(0)[mk]).mean(1)
    # 月ごとの異常(1981〜2002・直線の傾きを除く)
    s2 = (yr >= 1981) & (yr <= 2002); X = A[s2].copy(); y2 = yr[s2]; m2 = mo[s2]
    for m in range(12):
        i = np.where(m2 == m)[0]; x = y2[i] - y2[i].mean(); f = X[i].reshape(len(i), -1); b = (x[:, None] * (f - f.mean(0))).sum(0) / (x ** 2).sum(); X[i] = (f - f.mean(0) - x[:, None] * b).reshape(X[i].shape)
    T['asd'] = {}; T['rho'] = {}; T['asg'] = {}
    for b in range(12):
        for li, lm in enumerate((land, ~land)):
            k = (sb == b)[:, None] & lm & ok
            if k.sum() < 10: continue
            T['asd'][(b, li)] = np.array([X[m2 == c][:, k].std() for c in range(12)])
            T['rho'][(b, li)] = float(np.corrcoef(X[:-1][:, k].ravel(), X[1:][:, k].ravel())[0, 1])
            Y = X[:, np.where(sb == b)[0], :] * np.where(lm[sb == b] & ok[sb == b], 1.0, np.nan)[None]; Y = np.nan_to_num(Y - np.nanmean(Y))
            ac = [np.mean(Y * np.roll(Y, -s_, 2)) / max(np.mean(Y * Y), 1e-9) for s_ in range(30)]; e = next((i for i, v in enumerate(ac) if v < 1 / np.e), 29)
            T['asg'][(b, li)] = float(np.clip(e * 277.5 * np.cos(np.deg2rad(b * 15 - 82.5)) / 280.0 * 1.2, 1.5, 8))     # 場の幅の目安(セル)
    # 日々の揺らぎ(2015〜16の日平均−同じ月の平均)
    T['dsd'] = {}; Td = np.concatenate([xr.open_dataset(D + 'air.sig995.%d.nc' % y).air.values for y in (2015, 2016)]) - 273.15
    tt = np.concatenate([xr.open_dataset(D + 'air.sig995.%d.nc' % y).time.values for y in (2015, 2016)]); md = (tt.astype('datetime64[M]').astype(int)) % 12; ym = tt.astype('datetime64[Y]').astype(int)
    R = Td.copy()
    for y in np.unique(ym):
        for m in range(12):
            i = (ym == y) & (md == m)
            if i.any(): R[i] -= R[i].mean(0)
    for b in range(12):
        for li, lm in enumerate((land, ~land)):
            k = (sb == b)[:, None] & lm & ok
            if k.sum() >= 10: T['dsd'][(b, li)] = np.array([R[md == m][:, k].std() for m in range(12)])
    kk = (np.abs(lat) > 25)[:, None] & ok; T['phi'] = float(np.corrcoef(R[:-1][:, kk].ravel(), R[1:][:, kk].ravel())[0, 1])
    return T
def _monthly_interp(tab12, days):
    """月の値(12)を、日に直線補間(各月の真ん中に値を置く)"""
    x = (np.arange(days) + 0.5) / 365 * 12 - 0.5; i0 = np.floor(x).astype(int) % 12; i1 = (i0 + 1) % 12; f = x - np.floor(x)
    return tab12[i0] * (1 - f[:, None, None]) + tab12[i1] * f[:, None, None]
def simulate(T, land, h, lat, days=365, seed=0):
    rng = np.random.default_rng(seed); H, W = land.shape; sb = _sb(lat); dist = _dist_km(land, lat); db = np.digitize(dist, [1, 500, 1200, 2500])
    gl = sb[:, None] * 2 + land.astype(int); gs = sb[:, None] * 10 + db
    def fld(sg):
        e = gaussian_filter(rng.standard_normal((H, W)), sg, mode=('nearest', 'wrap'))
        for b in range(12):
            r = sb == b; e[r] /= max(e[r].std(), 1e-9)
        return e
    base = np.zeros((H, W)); reg = np.zeros((H, W))
    # 年平均・場所ごとのずれの表は、15度帯の中心の間を緯度で直線補間(帯の境目の段差=横縞を出さない)。陸と海は別々に補間
    for li in (0, 1):
        ks = sorted(k for k in T['ann'] if k % 2 == li)
        if not ks: continue
        cl = np.array([(k // 2) * 15 - 90 + 7.5 for k in ks]); av = np.array([T['ann'][k] for k in ks]); rv = np.array([T['reg'][k] for k in ks])
        m = (land if li == 1 else ~land)
        base[m] = np.broadcast_to(np.interp(lat, cl, av)[:, None], (H, W))[m]; reg[m] = np.broadcast_to(np.interp(lat, cl, rv)[:, None], (H, W))[m]
    base = base + reg * fld(4.0) + LAPSE * h / 1000                                          # 土台
    seas = np.zeros((12, H, W))
    for k, v in T['seas'].items(): seas[:, gs == k] = v[:, None]
    seasd = _monthly_interp(seas, days)                                                      # 季節の波
    # 月ごとの異常(ガウス・月→翌月の持続・場の幅は帯×陸海)
    nm = int(np.ceil(days / 30.4)) + 2; SD = np.zeros((12, H, W)); R = np.zeros((H, W)); SGb = {}
    for (b, li), v in T['asd'].items():
        k = (sb == b)[:, None] & (land if li == 0 else ~land); SD[:, k] = v[:, None]; R[k] = T['rho'][(b, li)]; SGb[(b, li)] = k
    SGS = [1.5, 2, 3, 4, 5, 6, 8]; Z = {sg: fld(sg) for sg in SGS}; an = np.zeros((nm, H, W))
    AZ = []
    for i in range(nm):
        row = np.zeros((H, W))
        for sg in SGS: Z[sg] = R * Z[sg] + np.sqrt(1 - R ** 2) * fld(sg)
        for key, k in SGb.items(): row[k] = Z[min(SGS, key=lambda g: abs(g - T['asg'][key]))][k]
        an[i] = SD[i % 12] * row; AZ.append(row.copy())   # AZ=月ごとの異常の標準化した場(項目8で雨の異常へ渡す)
    x = (np.arange(days) + 0.5) / 30.4; i0 = np.floor(x).astype(int); f = x - i0; anom = an[i0] * (1 - f[:, None, None]) + an[i0 + 1] * f[:, None, None]
    # 日々の揺らぎ(ガウス・1日相関・季節倍率)
    dsd = np.zeros((12, H, W))
    for k, v in T['dsd'].items(): dsd[:, (gl == (k[0] * 2 + (1 if k[1] == 0 else 0)))] = v[:, None]   # land=True→gl=...*2+1
    dsdd = _monthly_interp(dsd, days); phi = T['phi']; e = fld(2.0); fl = np.zeros((days, H, W))
    for t in range(days): e = phi * e + np.sqrt(1 - phi ** 2) * fld(2.0); fl[t] = e
    Tm = base[None] + seasd + anom + dsdd * fl
    # 海の凍結: 気温の31日平均 ≤ −1℃ + 周りの陸の割合×10℃
    lf = uniform_filter(land.astype(float), size=(5, 5), mode=('nearest', 'wrap')); Ts = uniform_filter1d(Tm, 31, axis=0, mode='wrap')
    ice = (Ts <= (-1.0 + 10.0 * lf)[None]) & (~land)[None] & (np.abs(lat) >= 45)[None, :, None]
    globals()['LAST_AZ'] = np.stack(AZ).astype(np.float32)
    return Tm.astype(np.float32), ice
def monthly(T, land, h, lat, seed=0):
    """毎日を作らずに、月ごとの中心と分散だけを返す(12-06 ユーザー「毎日の雨は必要な時だけ・そう作り直そう」)。
    戻り: center(12,H,W)=土台+季節の波(異常を足さない平年)・day_sd(12,H,W)=日々の揺らぎの標準偏差・mon_sd(12,H,W)=月の異常の標準偏差・mon_rho(H,W)=月→翌月の持続。
    土台の場所ごとのずれ(ガウス)は simulate と同じ乱数の順で作る=同じ seed なら同じ土台。"""
    rng = np.random.default_rng(seed); H, W = land.shape; sb = _sb(lat); dist = _dist_km(land, lat); db = np.digitize(dist, [1, 500, 1200, 2500])
    gl = sb[:, None] * 2 + land.astype(int); gs = sb[:, None] * 10 + db
    e = gaussian_filter(rng.standard_normal((H, W)), 4.0, mode=('nearest', 'wrap'))
    for b in range(12):
        r = sb == b; e[r] /= max(e[r].std(), 1e-9)
    base = np.zeros((H, W)); reg = np.zeros((H, W))
    for li in (0, 1):
        ks = sorted(k for k in T['ann'] if k % 2 == li)
        if not ks: continue
        cl = np.array([(k // 2) * 15 - 90 + 7.5 for k in ks]); av = np.array([T['ann'][k] for k in ks]); rv = np.array([T['reg'][k] for k in ks])
        m = (land if li == 1 else ~land)
        base[m] = np.broadcast_to(np.interp(lat, cl, av)[:, None], (H, W))[m]; reg[m] = np.broadcast_to(np.interp(lat, cl, rv)[:, None], (H, W))[m]
    base = base + reg * e + LAPSE * h / 1000
    seas = np.zeros((12, H, W))
    for k, v in T['seas'].items(): seas[:, gs == k] = v[:, None]
    SD = np.zeros((12, H, W)); R = np.zeros((H, W))
    for (b, li), v in T['asd'].items():
        k = (sb == b)[:, None] & (land if li == 0 else ~land); SD[:, k] = v[:, None]; R[k] = T['rho'][(b, li)]
    dsd = np.zeros((12, H, W))
    for k, v in T['dsd'].items(): dsd[:, (gl == (k[0] * 2 + (1 if k[1] == 0 else 0)))] = v[:, None]
    return (base[None] + seas).astype(np.float32), dsd.astype(np.float32), SD.astype(np.float32), R.astype(np.float32)
