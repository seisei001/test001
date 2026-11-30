"""山の雨の簡単な式(採用中の案・確定ではない 12-01)。風上側150km先との標高差で、登りは増やし降りは減らす。
地球(WorldClim 2.1 の月降水を足した年降水 約18km格子 × ETOPO標高)で、2度より細かい変化を説明する式として当てた:
  局所の log(雨) ≈ +0.16×登り(km) −0.15×降り(km)  (登り・降りは風上150km先との標高差。相関 +0.20/-0.18、R2≈0.055)
風向は緯度で決める(30〜60度=西風・それ以外=東風)。気温・湿度は使わない。"""
import numpy as np
A_UP, A_DOWN, KM = 0.16, 0.15, 150.0
def oro_factor(h_m, lat, cell_deg, lo=0.4, hi=2.0):
    H, W = h_m.shape; wd = np.where((np.abs(lat) >= 30) & (np.abs(lat) < 60), -1, 1)
    kmx = np.maximum(111 * cell_deg * np.cos(np.deg2rad(lat)), 20.0); k = np.maximum(np.round(KM / kmx).astype(int), 1)
    up = np.empty_like(h_m)
    for i in range(H): up[i] = np.roll(h_m[i], -wd[i] * k[i])
    d = (h_m - up) / 1000.0
    return np.clip(np.exp(A_UP * np.maximum(d, 0) - A_DOWN * np.maximum(-d, 0)), lo, hi)
