# 式の前後の風の一致の表(地球 NCEP との比較)。monsoon_coef.json の各案を、緯度帯×陸/海・モンスーン域×1月/7月で比べる。使い方: python3 -I monsoon_wind_compare.py
import sys, os, json, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import monsoon_features as mf, monsoon_wind_eval as ev
from monsoon_ncep import load_ncep
d = np.load('/home/claude/earthdata/earth05.npz'); land = d['z'] > 0; Un, Vn = load_ncep(); LAT, LON = ev.grids()
V = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'monsoon_coef.json'), encoding='utf-8'))['variants']
W = {k: mf.wind_all(land, v) for k, v in V.items()}; names = list(W)
def row(sel, mo):
    return ' | '.join('%3.0f/%4.1f/%3.1f' % ((lambda s: (100 * s['m45'], s['spd'], s['rms']) if s else (np.nan,) * 3)(ev.stats(W[k][0], W[k][1], Un, Vn, sel, mo))) for k in names)
print('各列=一致45(%%)/モデル平均速さ(m/s)/ベクトル誤差RMS(m/s)。案=%s' % names)
for nm, mo in (('年', list(range(12))), ('1月', [0]), ('7月', [6])):
    print('## %s 緯度帯×陸海 (NCEP平均速さ付)' % nm)
    for a in range(-60, 60, 15):
        for ln, lm in (('陸', land), ('海', ~land)):
            sel = lm & (LAT >= a) & (LAT < a + 15); s = ev.stats(Un, Vn, Un, Vn, sel, mo)
            if s: print('  %4d~%3d %s NCEP%3.1f | %s' % (a, a + 15, ln, s['spdN'], row(sel, mo)))
for nm, mo in (('1月', [0]), ('7月', [6])):
    print('## モンスーン域 %s' % nm)
    for bn, b in ev.BOXES.items():
        sel = ev.box_mask(LAT, LON, b); s = ev.stats(Un, Vn, Un, Vn, sel, mo); print('  %-26s NCEP%3.1f | %s' % (bn, s['spdN'], row(sel, mo)))
print('## モンスーン域の月平均風(u東向き,v北向き m/s)  NCEP | 各案')
for bn, b in list(ev.BOXES.items())[:4]:
    sel = ev.box_mask(LAT, LON, b)
    for m in (0, 3, 6, 9):
        print('  %-26s %2d月 NCEP(%+5.1f,%+5.1f) | ' % (bn, m + 1, Un[m][sel].mean(), Vn[m][sel].mean()) + ' '.join('(%+5.1f,%+5.1f)' % (W[k][0][m][sel].mean(), W[k][1][m][sel].mean()) for k in names))
