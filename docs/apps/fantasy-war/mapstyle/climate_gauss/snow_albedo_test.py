"""項目7(雪・氷の反射→気温)の測定(地球・2015/2016の2年・2.5度・陸)。
問い: 冬に雪が多く積もった年は、春が寒くなるか(雪が日射を跳ね返す)。雪の量は冬の降水(気温とは別に決まる)で変わる=原因の向きを分けやすい。
年の差(2016−2015)で: 春(北3〜4月・南9〜10月)の気温の差 ~ 冬(北11〜2月・南5〜8月)の降水の差 + 冬の気温の差(大気の流れの持続の分を除く)。
対象=冬の平均気温が−5℃以下の陸(雪が残る所)。"""
import numpy as np, xarray as xr
P = np.load('/home/claude/earthdata/earth05.npz')['P'].astype(np.float32)     # (2,366?,360,720) mm/日・経度−180起点
T = []
for y in (2015, 2016):
    a = xr.open_dataset('/home/claude/earthdata/air.sig995.%d.nc' % y).air.values[:365] - 273.15; a = 0.5 * (a[:, :72] + a[:, 1:73]); T.append(np.roll(a, -72, axis=2))
T = np.stack(T)                                                                 # (2,365,72,144)
Pg = np.stack([np.nanmean(P[y, :365].reshape(365, 72, 5, 144, 5), axis=(2, 4)) for y in range(2)])   # (2,365,72,144)
land = np.isfinite(Pg[0, 0]); Pg = np.nan_to_num(Pg)
lat = 88.75 - 2.5 * np.arange(72); doy = np.arange(365)
def mean_days(X, days): return X[:, days].mean(1)
N = lat > 0
winN = np.r_[0:60, 305:365]; sprN = np.r_[59:120]; winS = np.r_[120:243]; sprS = np.r_[243:304]
out = []
for hemi, win, spr in ((N, winN, sprN), (~N, winS, sprS)):
    Tw = mean_days(T, win); Ts = mean_days(T, spr); Pw = Pg[:, win].sum(1)
    k = land & hemi[:, None] & (Tw.mean(0) < -5) & (Pw.mean(0) > 20)
    dTs = (Ts[1] - Ts[0])[k]; dTw = (Tw[1] - Tw[0])[k]; dPw = (Pw[1] - Pw[0])[k] / np.maximum(Pw.mean(0)[k], 1)   # 冬の降水の差は相対(割合)
    A = np.stack([np.ones_like(dTs), dTw, dPw], 1); c, *_ = np.linalg.lstsq(A, dTs, rcond=None)
    res = dTs - A @ c; se = np.sqrt((res ** 2).sum() / (len(dTs) - 3) * np.linalg.inv(A.T @ A).diagonal())
    r_p = np.corrcoef(dTs - c[1] * dTw, dPw)[0, 1]
    print('%s半球 マス%d: 春の気温の差 = %.2f×冬の気温の差 + %.2f℃×冬の降水の差(割合) [標準誤差 %.2f]・冬の降水と春の気温の相関(冬の気温を除く) %.2f' % ('北' if hemi is N else '南', k.sum(), c[1], c[2], se[2], r_p))
