# 月降水の季節の振れを地球と世界地図で同じ数え方で比べる: 乾いた4か月の降水が年に占める割合、月降水20mm未満の月数、最も雨の多い月と最も少ない月の比。
# 使い方: python3 -I season_check.py <earth05.npz> <climate_formula2.npz>
import sys, numpy as np
e = np.load(sys.argv[1]); z = e['z']; P = e['P'].astype(np.float32); MO = np.array([0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334, 365])
Pm = np.stack([np.nansum(np.nanmean(P, 0)[MO[m]:MO[m + 1]], 0) for m in range(12)]); have = ~np.isnan(P[0, 0]) & (z > 0); lat = 90 - 0.5 * (np.arange(360) + 0.5); LE = np.abs(lat)[:, None] * np.ones((1, 720))
m = np.load(sys.argv[2]); Q = m['P']; land = m['land']; h, w = land.shape; lm = np.abs(90 - 180.0 * (np.arange(h) + 0.5) / h)[:, None] * np.ones((1, w))
def met(X, sel):
    x = X[:, sel]; ann = x.sum(0); ok = ann > 50; x = x[:, ok]; ann = ann[ok]; srt = np.sort(x, 0)
    return srt[:4].sum(0).__truediv__(ann).mean(), (x < 20).sum(0).mean(), np.median(srt[-1] / np.maximum(srt[0], 1.0)), np.median(srt[-1] / np.maximum(srt[:3].mean(0), 1.0))
print('緯度帯 | 乾いた4か月の割合 | 20mm未満の月数 | 最多月/最少月(中央値) | 最多月/乾い3か月平均   (地球 → 世界地図)')
for lo, hi in ((0, 15), (15, 30), (30, 45), (45, 60)):
    a = met(Pm, have & (LE >= lo) & (LE < hi)); b = met(Q, land & (lm >= lo) & (lm < hi))
    print(f'{lo}-{hi}度: {a[0]:.3f} → {b[0]:.3f} | {a[1]:.2f} → {b[1]:.2f} | {a[2]:.1f} → {b[2]:.1f} | {a[3]:.1f} → {b[3]:.1f}')
