"""日々の風の揺らぎ(項目9・12-05)。月ごとの風(wind_world)に、日々の揺らぎを足し、雨の日々の揺らぎと結ぶ。
考え方=『風は日ごとに数m/s揺れ、数日で入れ替わる。雨の多い日は風の揺らぎとわずかに連動する』。
  日々の風の揺らぎ(標準化) = ρ×雨の日々の揺らぎ(順位の正規の点数・その月の平均を引く) + √(1−ρ²)×風自らのガウス(1日後の持続・東西の広がり)
  大きさ・持続・広がり・ρ は地球2015/16(NCEP地表付近の風 sig995・CPC降水・陸・2.5度)の緯度15度帯×夏/冬の表(cache/wind_daily_tab.npy・wind_rain_daily_test.py)。
戻り=(u,v) 日ごと(365,72,144) m/s(2.5度格子)。"""
import os, numpy as np
from scipy.ndimage import gaussian_filter
from scipy.special import ndtri
from scipy.stats import rankdata
HERE = os.path.dirname(os.path.abspath(__file__))
def _tab():
    t = np.load(os.path.join(HERE, 'cache', 'wind_daily_tab.npy')).reshape(5, 2, 8)   # 帯×(夏,冬)×(su,sv,ru,rv,Lu,Lv,cu,cv)
    return np.nan_to_num(t)
def rain_z(rain2):
    """rain2: (D,72,144) 日の雨 → 順位の正規の点数からその月の平均を引いた揺らぎ"""
    D = rain2.shape[0]; Z = np.zeros_like(rain2, dtype=np.float32)
    flat = rain2.reshape(D, -1); r = np.apply_along_axis(rankdata, 0, flat) / (D + 1); Z = ndtri(r).reshape(rain2.shape).astype(np.float32)
    mo = np.minimum((np.arange(D) / 30.42).astype(int), 11)
    for m in range(12): k = mo == m; Z[k] -= Z[k].mean(0)
    return Z / max(Z.std(), 1e-6)
def generate(u_month, v_month, rain2, seed=0):
    t = _tab(); D = rain2.shape[0]; H, W = 72, 144; lat = 88.75 - 2.5 * np.arange(H); al = np.abs(lat); N = lat > 0
    c = np.arange(5) * 15 + 7.5; ip = lambda a: np.interp(al, c, a)
    mo = np.minimum((np.arange(D) / 30.42).astype(int), 11)
    # その日の季節の重み(夏=1・冬=0・間は余弦)
    ph = np.cos(2 * np.pi * (np.arange(D) - 196) / 365.0) * 0.5 + 0.5                 # 北の夏で1
    wS = np.where(N[None, :], ph[:, None], 1 - ph[:, None])                            # (D,H)
    def tabv(k): return ip(t[:, 0, k])[None, :] * wS + ip(t[:, 1, k])[None, :] * (1 - wS)   # (D,H)
    Z = rain_z(rain2); rng = np.random.default_rng(seed + 9000); dx = np.maximum(111.32 * 2.5 * np.cos(np.deg2rad(lat)), 30.0)
    out = []
    for comp, (ks, kr, kL, kc) in (('u', (0, 2, 4, 6)), ('v', (1, 3, 5, 7))):
        S, R, L, C = tabv(ks), tabv(kr), tabv(kL), tabv(kc)
        sgs = [1.0, 1.5, 2.0, 3.0]; e = {g: None for g in sgs}; X = np.zeros((D, H, W), np.float32)
        for d in range(D):
            f = {}
            for g in sgs:
                n = gaussian_filter(rng.standard_normal((H, W)), sigma=(g * 0.6, g), mode=['nearest', 'wrap']); n /= max(n.std(), 1e-9)
                e[g] = n if e[g] is None else R[d][:, None] * e[g] + np.sqrt(1 - R[d][:, None] ** 2) * n; f[g] = e[g]
            want = (L[d] / 2) / dx                                                       # 広がり(1/e)の半分=ぼかしの幅(マス)
            idx = np.abs(np.array(sgs)[None, :] - want[:, None]).argmin(1); own = np.stack([f[sgs[i]][h] for h, i in enumerate(idx)])
            X[d] = S[d][:, None] * (C[d][:, None] * Z[d] + np.sqrt(np.maximum(1 - C[d][:, None] ** 2, 0)) * own)
        base = u_month if comp == 'u' else v_month
        out.append((base[mo] + X).astype(np.float32))
    return out[0], out[1]
def stats(dU, dV, Z, land, lat):
    """検証用: 帯×季節の 標準偏差・1日後の相関・雨との相関"""
    D = dU.shape[0]; N = lat > 0; res = {}
    ph = np.cos(2 * np.pi * (np.arange(D) - 196) / 365.0); summ = np.where(N[None, :], ph[:, None] > 0.7, ph[:, None] < -0.7); wint = np.where(N[None, :], ph[:, None] < -0.7, ph[:, None] > 0.7)
    for b in range(5):
        rk = (np.abs(lat) >= 15 * b) & (np.abs(lat) < 15 * b + 15)
        for sn, sm in (('夏', summ), ('冬', wint)):
            k = sm[:, :, None] & rk[None, :, None] & land[None]; k1 = k[1:] & k[:-1]
            res[(b, sn)] = (dU[k].std(), dV[k].std(), np.corrcoef(dU[1:][k1], dU[:-1][k1])[0, 1], np.corrcoef(dV[1:][k1], dV[:-1][k1])[0, 1], np.corrcoef(dU[k], Z[k])[0, 1], np.corrcoef(dV[k], Z[k])[0, 1])
    return res
