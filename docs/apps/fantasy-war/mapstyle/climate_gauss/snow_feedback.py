"""雪の反射→春の気温(項目7・12-04)。
考え方=『冬に雪(冬の降水)が多い所ほど、春に雪が残って日射を跳ね返し、春が寒い』。
  春の気温のずれ = c × (冬の降水 ÷ 地球の同じ緯度の雪国の冬の降水 − 1)、c=−0.95℃(地球2015/16の年の差で測定・snow_albedo_test.py)・±1.5℃で頭打ち。
  対象=冬の平均気温が−5℃以下の陸。春=北3〜4月・南9〜10月(前後半月をなめらかにつなぐ)。
  地球の平年(緯度5度ごと)は cache/snow_fb_norm.npy(earth_lib.obs から1回作る)。
戻り=日ごとの気温に足すずれ(365,h,w)を作る関数と、ずれの地図(h,w)。"""
import os, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); C = -0.95; LIM = 1.5
WIN_N, WIN_S = [10, 11, 0, 1], [4, 5, 6, 7]
def earth_norm():
    f = os.path.join(HERE, 'cache', 'snow_fb_norm.npy')
    if os.path.exists(f): return np.load(f)
    import sys; sys.path.insert(0, HERE); from earth_lib import obs, lat as elat
    O = obs(); el, Pm, Te = O['eland'], O['Pm'], O['Te']; N = elat > 0
    Pw = np.where(N[:, None], Pm[WIN_N].sum(0), Pm[WIN_S].sum(0)); Tw = np.where(N[:, None], Te[WIN_N].mean(0), Te[WIN_S].mean(0))
    edges = np.arange(-90, 91, 5); nm = np.full(len(edges) - 1, np.nan)
    for i in range(len(nm)):
        k = el & ((elat >= edges[i]) & (elat < edges[i + 1]))[:, None] & (Tw < -5)
        if k.sum() > 3: nm[i] = Pw[k].mean()
    np.save(f, nm); return nm
def delta_map(Tm, Pm, lat, land):
    """Tm, Pm: (12,h,w) 月平均気温℃・月降水mm。戻り (h,w) 春のずれ℃"""
    nm = earth_norm(); edges = np.arange(-90, 91, 5); i = np.clip(np.searchsorted(edges, lat, side='right') - 1, 0, len(nm) - 1); n = nm[i]
    N = lat > 0; Pw = np.where(N[:, None], Pm[WIN_N].sum(0), Pm[WIN_S].sum(0)); Tw = np.where(N[:, None], Tm[WIN_N].mean(0), Tm[WIN_S].mean(0))
    ok = np.isfinite(n)[:, None] & (Tw < -5) & land
    return np.where(ok, np.clip(C * (Pw / np.where(np.isfinite(n), n, 1)[:, None] - 1), -LIM, LIM), 0.0)
def day_weight(lat, ndays=365):
    """(ndays,h) 春の重み: 北は3/1〜4/30で1(前後15日でなめらかに)・南は9/1〜10/31"""
    d = np.arange(ndays)
    def bump(a, b):
        w = np.clip(np.minimum(d - (a - 15), (b + 15) - d) / 15.0, 0, 1); return w
    wn, ws = bump(59, 119), bump(243, 303)
    return np.where((lat > 0)[None, :], wn[:, None], ws[:, None])
