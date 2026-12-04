"""陸の蒸発の水蒸気を風下へ運んで雨に戻す(項目5・12-04)。雨の本体(land_world)の年降水へ配線する。
考え方=『陸の雨のうち、陸の蒸発に由来する分が大きい(地球で約4割)。蒸発した水は風下で雨になる』。
  ①陸の蒸発 E = min(年降水, 潜在蒸発)(潜在蒸発は気温から=pet_temp.py)②E を月ごとの風の向きに運び、距離で e^(-d/L) に減りながら雨になる(L=1000km)
  ③新しい年降水 = κ×(元の年降水) + 還元の雨。κ は陸の平均降水が元と変わらない値(水の総量を保つ)。質量保存(海へ出た分は陸の雨に入らない)。
湖の蒸発・上流からの流入は使わない(水の層=water_close は別。ここは流れの向きを持たない世界でも動く簡易版)。"""
import numpy as np
from scipy.signal import lfilter
def recycle(P0, land, lat, upm, PET, Lkm=1000.0, iters=6):
    h, w = P0.shape; deg = 180.0 / h; dxk = np.maximum(111.32 * np.cos(np.deg2rad(lat)) * deg, 1e-3); A = (dxk * 111.32 * deg)[:, None]
    a = np.exp(-1 / np.maximum(Lkm / dxk, 0.5)); dirs = -np.asarray(upm); lf = land.astype(np.float64); Am = (A * lf).sum()
    mean = lambda x: float((x * A * lf).sum() / Am)
    def carry(E):
        V = E * A * lf; out = np.zeros((h, w))
        for m in range(12):
            for sgn in (1, -1):
                S = V * (dirs[m] == sgn) / 12.0
                for i in np.where(S.any(1))[0]:
                    v = S[i] if sgn == 1 else S[i][::-1]; F = lfilter([1.0], [1.0, -a[i]], np.concatenate([v, v, v])); r = np.concatenate([[0.0], F[:-1]]) * (1 - a[i]); rr = r[w:2 * w]
                    out[i] += rr if sgn == 1 else rr[::-1]
        return out / A * lf
    def run(k):
        Pt = P0.copy()
        for _ in range(iters):
            E = np.minimum(Pt, PET); rec = carry(E); Pt = np.where(land, k * P0 + rec, P0)
        return Pt, rec
    lo, hi = 0.2, 1.0
    for _ in range(9):
        k = (lo + hi) / 2; Pt, rec = run(k)
        if mean(Pt) > mean(P0): hi = k
        else: lo = k
    k = (lo + hi) / 2; Pt, rec = run(k); E = np.minimum(Pt, PET)
    return Pt, k, dict(kappa=k, E_over_P=mean(E) / mean(Pt), rec_share=mean(rec) / mean(Pt), PET_mean=mean(PET), P_mean=mean(Pt))
