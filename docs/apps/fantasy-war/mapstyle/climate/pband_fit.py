# 月降水→雨の日割合の曲線を緯度帯ごとに当てる(同じ月降水でも、高緯度は弱い雨が長く、熱帯は強い雨が短い、を確かめる)。
import sys, json, numpy as np
from scipy.optimize import curve_fit
e = np.load(sys.argv[1]); z = e['z']; P = e['P'].astype(np.float32)
MO = np.array([0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334, 365]); EDGES = [0, 15, 30, 45, 60, 70]
lat = 90 - 0.5 * (np.arange(360) + 0.5); LAT = lat[:, None] * np.ones((1, 720)); valid = ~np.isnan(P[0, 0]) & (z > 0) & (np.abs(LAT) < 70)
iy, ix = np.nonzero(valid); Pe = np.nan_to_num(P[:, :, iy, ix]); la = np.abs(LAT[iy, ix])
pm = np.array([Pe[:, MO[m]:MO[m + 1]].sum(1).mean(0) for m in range(12)]); wm = np.array([(Pe[:, MO[m]:MO[m + 1]] >= 1).mean((0, 1)) for m in range(12)])
f = lambda P, a, b: 1 - np.exp(-(P / a) ** b); bins = np.array([0, 3, 8, 15, 30, 60, 100, 150, 220, 320, 450, 700, 1500]); out = []
for i in range(5):
    m = (la >= EDGES[i]) & (la < EDGES[i + 1]); x = pm[:, m].ravel(); y = wm[:, m].ravel(); xb, yb = [], []
    for j in range(len(bins) - 1):
        k = (x >= bins[j]) & (x < bins[j + 1])
        if k.sum() > 30: xb.append(x[k].mean()); yb.append(y[k].mean())
    (a, b), _ = curve_fit(f, np.array(xb), np.array(yb), p0=[100, 0.8], maxfev=20000); out.append([float(a), float(b)])
    print(f'{EDGES[i]}-{EDGES[i+1]}度: a={a:.0f} b={b:.2f}  月降水30/100/300mmの雨の日割合 {f(30,a,b):.2f}/{f(100,a,b):.2f}/{f(300,a,b):.2f}')
json.dump(out, open(sys.argv[2], 'w'))
