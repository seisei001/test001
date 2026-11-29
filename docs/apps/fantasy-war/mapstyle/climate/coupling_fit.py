# 連動の長さ(雨の有無・量)を、クラスごと→全次元の同時の対数線形回帰(各次元の効果を、他を固定して見る)。 使い方: [ALT=1] python3 -I coupling_fit.py <stats.npz> <出力json>
import sys, os, json, numpy as np
from scipy.optimize import minimize_scalar
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import coupling_analyze as ca
from scipy.interpolate import RegularGridInterpolator as RGI
A = ca.A; shape = ca.shape; DM = ca.DM.astype(float)
_rho = ca._rho; _ps = ca._ps; phig = np.linspace(-0.2, 1.0, 241); T = np.empty((len(_ps), len(phig)))
for i in range(len(_ps)): T[i] = np.interp(phig, ca._tab[i], _rho, left=np.nan, right=np.nan)
for i in range(len(_ps)):
    m = np.isnan(T[i]); T[i][m] = np.where(phig[m] < 0, -0.2, 0.99)
rg = RGI((_ps, phig), T, bounds_error=False, fill_value=None)
no = A['no']; so = A['so']; pm = np.where(no > 0, A['spm'] / np.maximum(no, 1), 0.2); phi = so / np.maximum(no, 1)
rho_o = rg(np.stack([np.clip(pm, .03, .7).ravel(), np.clip(phi, -.2, 1).ravel()], 1)).reshape(no.shape)
na = A['na']; rho_a = A['sa'] / np.maximum(na, 1)
def curve(d, L, a, c0=1.0): return c0 * np.exp(-(d / L) ** a)
ax7 = (1, 2, 3, 4, 5, 6, 7); r_all = (rho_o * no).sum(ax7) / no.sum(ax7); ra_all = (rho_a * na).sum(ax7) / na.sum(ax7)
print('全体 有無', np.round(r_all, 3), '\n全体 量', np.round(ra_all, 3))
for a in (1.0, 1.2, 1.3, 1.4, 1.6, 2.0):
    f = minimize_scalar(lambda L: ((curve(DM, L, a) - r_all) ** 2).sum(), bounds=(100, 3000), method='bounded'); print('有無 形a=%.1f L=%.0f 誤差%.4f' % (a, f.x, f.fun))
for a in (1.0, 1.3, 2.0):
    fs = []
    for c0 in (0.8, 0.9, 1.0):
        f = minimize_scalar(lambda L: ((curve(DM, L, a, c0) - ra_all) ** 2).sum(), bounds=(50, 3000), method='bounded'); fs.append((f.fun, c0, f.x))
    print('量 a=%.1f 最良(誤差,c0,L)=' % a, min(fs))
def rate(rho, n, a, lo=0.04, hi=0.96):
    ok = (rho > lo) & (rho < hi) & (n > 150); y = np.where(ok, (-np.log(np.clip(rho, lo, hi))) ** (1 / a), 0); w = np.where(ok, n, 0.0)
    Dd = DM[:, None, None, None, None, None, None, None]; return (w * y * Dd).sum(0) / np.maximum((w * Dd ** 2).sum(0), 1e-9), w.sum(0)
out = {}
for nm, rho, n, a in (('有無', rho_o, no, 1.4), ('量', rho_a, na, 1.0)):
    r, w = rate(rho, n, a); ok = (w > 1500) & (r > 0); lab = [np.indices(shape[1:])[i][ok] for i in range(7)]; y = -np.log(r[ok]); ww = w[ok]
    cols = [np.ones(ok.sum())]; names = ['定数']; dn = ca.NAMES[1:]
    for k in range(7):
        for lv in range(1, shape[k + 1]):
            cols.append((lab[k] == lv).astype(float)); names.append('%s=%d' % (dn[k], lv))
    keep = [i for i, c in enumerate(cols) if c.sum() > 0]; cols = [cols[i] for i in keep]; names = [names[i] for i in keep]
    X = np.stack(cols, 1); sw = np.sqrt(ww); co, *_ = np.linalg.lstsq(X * sw[:, None], y * sw, rcond=None)
    res = y - X @ co; r2 = 1 - (ww * res ** 2).sum() / (ww * (y - np.average(y, weights=ww)) ** 2).sum()
    s2 = (ww * res ** 2).sum() / (ww.sum() - len(co)); cov = np.linalg.inv((X * ww[:, None]).T @ X) * s2 * ww.mean(); se = np.sqrt(np.diag(cov))
    print('\n##', nm, '(a=%.1f) クラス数%d 説明率(対数L)%.3f  基準クラスのL=%.0fkm (標準誤差は近隣の相関を無視した粗い値)' % (a, ok.sum(), r2, np.exp(co[0])))
    for n_, c_, s_ in zip(names, co, se): print('  %-14s 倍率 %.2f (対数 %+.2f ±%.2f)' % (n_, np.exp(c_), c_, s_))
    out[nm] = {'a': a, 'names': names, 'coef': co.tolist(), 'se_rough': se.tolist(), 'r2': float(r2)}
json.dump(out, open(sys.argv[2], 'w'), ensure_ascii=False, indent=1)
