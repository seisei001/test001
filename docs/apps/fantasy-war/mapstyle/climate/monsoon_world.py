# 世界地図(sp31・sp32)と地球に、季節風の案(monsoon_coef.json)を適用: 1月・7月の風の図(PNG)と、月降水の変化(緯度帯別・陸。揺らぎ・乱数なしの「土台×倍率」の決まった値)。
# 使い方: python3 -I monsoon_world.py [案名の先頭(既定 V2)]  出力: monsoon_wind_earth.png / monsoon_wind_sp31.png / monsoon_wind_sp32.png / monsoon_world_result.txt (このフォルダ)
import sys, os, json, numpy as np, matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); os.environ['MONSOON_EARTH'] = '0'
import climate_base as cb, monsoon_features as mf, monsoon_wind_eval as ev
from monsoon_ncep import load_ncep
import monsoon_rain as mr
from climate_formula import rh_design
V = json.load(open(os.path.join(HERE, 'monsoon_coef.json'), encoding='utf-8'))['variants']; name = [k for k in V if k.startswith(sys.argv[1] if len(sys.argv) > 1 else 'V2')][0]; mon = V[name]; tag = 'with monsoon term ' + name[:2]
lines = []
def P(*a):
    s = ' '.join(str(x) for x in a); print(s); lines.append(s)
def quiv(ax, land, U, V_, st, title):
    h, w = land.shape; ax.imshow(land, cmap='Greys', alpha=.3, extent=(-180, 180, -90, 90), aspect='auto'); yy, xx = np.mgrid[0:h:st, 0:w:st]
    ax.quiver(-180 + 360 * (xx + .5) / w, 90 - 180 * (yy + .5) / h, U[::st, ::st], V_[::st, ::st], scale=260, width=.002, color='k'); ax.set_ylim(-60, 70); ax.set_xlim(-180, 180); ax.set_title(title, fontsize=8); ax.tick_params(labelsize=6)
mn = ('Jan', 'Jul')
d = np.load('/home/claude/earthdata/earth05.npz'); lE = d['z'] > 0; Un, Vn = load_ncep(); U0, V0 = mf.wind_all(lE, None); U1, V1 = mf.wind_all(lE, mon)
fig, ax = plt.subplots(3, 2, figsize=(9, 7.2))
for j, m in enumerate((0, 6)):
    for i, (U, Vv, t) in enumerate(((Un, Vn, 'NCEP (observed)'), (U0, V0, 'current (band only)'), (U1, V1, tag))): quiv(ax[i, j], lE, U[m], Vv[m], 10, '%s  %s' % (t, mn[j]))
plt.tight_layout(); plt.savefig(os.path.join(HERE, 'monsoon_wind_earth.png'), dpi=60); plt.close()
for sp in ('sp31', 'sp32'):
    land, H = cb.load(os.path.join(HERE, '..', 'pwgsphere', sp, 'world-data.png')); elev = np.where(land, np.clip((H - 20.3) / (100 - 20.3), 0, 1) * cb.ELEV_TOP_KM, 0.0)
    W0 = mf.wind_all(land, None); W1 = mf.wind_all(land, mon)
    fig, ax = plt.subplots(2, 2, figsize=(9, 5.2))
    for j, m in enumerate((0, 6)):
        for i, (Wx, t) in enumerate(((W0, 'current (band only)'), (W1, tag))): quiv(ax[i, j], land, Wx[0][m], Wx[1][m], 10, '%s %s  %s' % (sp, t, mn[j]))
    plt.tight_layout(); plt.savefig(os.path.join(HERE, 'monsoon_wind_%s.png' % sp), dpi=60); plt.close()
    res = {}
    for k, mm in (('before', None), ('after', mon)):
        feats, (iy0, ix0, h, w, LAT) = mf.features(land, elev, mm); la = feats[0]['la']
        B = np.stack([mr.base((f['la'], np.full(len(f['la']), f['s'])), *mr.pb).clip(0) for f in feats]); XM = np.stack([mr.mult_design(f, np.clip(rh_design(f) @ mr.cr, 0.05, 0.99)) @ mr.cm for f in feats])
        res[k] = (mr.band_norm(B, XM, la), la, feats)
    Pb, la, fb = res['before']; Pa, _, fa = res['after']
    P('=== %s (陸 %d マス)。月降水(土台×倍率・揺らぎなし)の前後。案=%s' % (sp, len(la), name))
    P('緯度帯(陸) | 年降水 前→後 mm | 1月 前→後 | 7月 前→後 | 雨季3か月/乾季3か月 前→後')
    for a in range(-60, 60, 15):
        s = (la >= a) & (la < a + 15)
        if s.sum() < 30: continue
        wet = lambda X: (X[[5, 6, 7]][:, s].mean(1).sum() / max(X[[11, 0, 1]][:, s].mean(1).sum(), 1e-6)) if a >= 0 else (X[[11, 0, 1]][:, s].mean(1).sum() / max(X[[5, 6, 7]][:, s].mean(1).sum(), 1e-6))
        P('%4d~%3d(%5d) | %5.0f→%5.0f | %5.0f→%5.0f | %5.0f→%5.0f | %.2f→%.2f' % (a, a + 15, s.sum(), Pb[:, s].sum(0).mean(), Pa[:, s].sum(0).mean(), Pb[0, s].mean(), Pa[0, s].mean(), Pb[6, s].mean(), Pa[6, s].mean(), wet(Pb), wet(Pa)))
    chg = np.abs(Pa.sum(0) - Pb.sum(0)) / np.maximum(Pb.sum(0), 1.0); P('セル別の年降水の変化率(絶対値): 中央値%.1f%% 90%%点%.1f%% 最大%.0f%%。月降水の変化率(絶対値)の90%%点 %.0f%%' % (100 * np.median(chg), 100 * np.percentile(chg, 90), 100 * chg.max(), 100 * np.percentile(np.abs(Pa - Pb) / np.maximum(Pb, 1.0), 90)))
    for m in (0, 6): P('  %d月 風上距離(陸平均km) 前→後: %.0f→%.0f / 登った高さ(m) %.0f→%.0f' % (m + 1, fb[m]['fetch'].mean(), fa[m]['fetch'].mean(), fb[m]['up'].mean(), fa[m]['up'].mean()))
open(os.path.join(HERE, 'monsoon_world_result.txt'), 'w', encoding='utf-8').write('\n'.join(lines) + '\n')
