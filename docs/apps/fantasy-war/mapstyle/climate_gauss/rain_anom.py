"""気温の月の異常 → 雨の月の異常(項目8・12-05)。
考え方=『夏の陸は暖かい月ほど雨が少ない(晴れて乾く)・冬の高緯度と熱帯の海は暖かい月ほど雨が多い(湿った空気が来る)』。
  雨の月の異常(標準化) = ρ×気温の月の異常(標準化) + √(1−ρ²)×雨の自らの異常(ガウスの場・月→翌月の持続)
  雨の倍率 = exp(σ×異常 − σ²/2)(平均は1のまま)。ρ・σ・持続は地球(NCEP気温×GPCP降水 1979〜2024・2.5度)で
  緯度15度帯×陸海×季節(その半球の夏3か月/冬3か月/中間)ごとに測った表(cache/tp_anom_tab.npz・tp_anom_test.py)。帯の間は緯度で直線補間。"""
import os, numpy as np
from scipy.ndimage import gaussian_filter
HERE = os.path.dirname(os.path.abspath(__file__))
def _tab():
    z = np.load(os.path.join(HERE, 'cache', 'tp_anom_tab.npz')); return z['rho'], z['sig'], z['pers']
def _interp(tab_b, alat):
    c = np.arange(6) * 15 + 7.5; return np.stack([np.interp(alat, c, tab_b[:, i]) for i in range(tab_b.shape[1])], -1)
def monthly_factor(az, land, lat, seed=0, L_deg=2.5):
    rho, sig, pers = _tab(); h, w = land.shape; alat = np.abs(lat); N = lat > 0
    rng = np.random.default_rng(seed + 8000); sg = L_deg / (180.0 / h)
    def fld():
        f = gaussian_filter(rng.standard_normal((h, w)), sigma=(sg, sg), mode=['nearest', 'wrap']); return f / max(f.std(), 1e-9)
    li = (~land).astype(int)                                                   # 0=陸 1=海
    pr = np.where(land, np.interp(alat, np.arange(6) * 15 + 7.5, pers[:, 0])[:, None], np.interp(alat, np.arange(6) * 15 + 7.5, pers[:, 1])[:, None])
    e = fld(); F = np.zeros((12, h, w), np.float32)
    for m in range(12):
        s = np.where(N, 0 if m in (5, 6, 7) else 1 if m in (11, 0, 1) else 2, 0 if m in (11, 0, 1) else 1 if m in (5, 6, 7) else 2)   # 夏0/冬1/中間2(半球で入れ替え)
        R = np.zeros((h, w)); S = np.zeros((h, w))
        for l in (0, 1):
            rr = np.stack([np.interp(alat, np.arange(6) * 15 + 7.5, rho[:, l, k]) for k in range(3)], 1); ss = np.stack([np.interp(alat, np.arange(6) * 15 + 7.5, sig[:, l, k]) for k in range(3)], 1)
            R = np.where(li == l, rr[np.arange(h), s][:, None], R); S = np.where(li == l, ss[np.arange(h), s][:, None], S)
        if m > 0: e = pr * e + np.sqrt(1 - pr ** 2) * fld()
        zP = R * az[m].astype(np.float64) + np.sqrt(np.maximum(1 - R ** 2, 0)) * e
        F[m] = np.exp(S * zP - S ** 2 / 2)
    return F
def daily_from_monthly(F, days=365):
    x = (np.arange(days) + 0.5) / 30.42 - 0.5; i0 = np.floor(x).astype(int) % 12; i1 = (i0 + 1) % 12; f = (x - np.floor(x))[:, None, None]
    return F[i0] * (1 - f) + F[i1] * f
