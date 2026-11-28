# 季節の振れ(乾季の深さ)を地球に近づける項の試験。倍率の回帰に「季節×地形」の項を足し、月降水の相関・季節の振れ・年降水を比べる。
# 使い方: python3 -I season_eval.py <earth05.npz> <formula2_coef.json>
import sys, os, json, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import climate_base as cb
from climate_formula import features, rh_design
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'climate_formula2.py'), encoding='utf-8').read().split("if sys.argv[1] == 'fit':")[0]
ns = {'__file__': os.path.join(os.path.dirname(os.path.abspath(__file__)), 'climate_formula2.py')}; a0 = sys.argv[:]; sys.argv = [a0[0], 'x'] + a0[1:]; exec(compile(src, 'cf2', 'exec'), ns); base = ns['base']; mult_design = ns['mult_design']
d = np.load(a0[1]); z = d['z']; P2 = d['P'].astype(np.float32); cf = json.load(open(a0[2])); pb = np.array(cf['base_params']); cr = np.array(cf['rh_coef'])
land = z > 0; elev = np.clip(z / 1000.0, 0, None); feats, (iy0, ix0, h, w, LAT) = features(land, elev)
mo = np.array([0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334, 365]); Pm = np.stack([np.nansum(np.nanmean(P2, axis=0)[mo[m]:mo[m + 1]], axis=0) for m in range(12)]); ok = ~np.isnan(P2[0, 0])[iy0, ix0]; del P2
T = np.stack([Pm[m][iy0, ix0][ok] for m in range(12)]); la = feats[0]['la'][ok]; good = np.isfinite(T).all(0)
B = np.stack([base((f['la'], np.full(len(f['la']), f['s'])), *pb).clip(0)[ok] for f in feats])
def design(kind):
    cols = []
    for m, f in enumerate(feats):
        rh = np.clip(rh_design(f) @ cr, 0.05, 0.99); X = mult_design(f, rh)[ok]; sh = (np.sign(f['la']) * f['s'])[ok]; dd = f['dist'][ok]; cont = 1 - np.exp(-dd / 600.0); ex = []
        if kind >= 1: ex += [sh, sh * cont, sh * rh[ok], sh * f['up'][ok] / 1000.0]        # 夏は多く冬は少ない(内陸ほど・湿度が高いほど)
        if kind >= 2: ex += [(np.sign(f['la']) * f['s'])[ok] ** 2, cont * (np.abs(f['la'][ok]) / 30.0) * (sh ** 2), np.abs(f['la'][ok]) / 30.0 * sh]   # 緯度との組み合わせ・夏冬の対称項
        cols.append(np.column_stack([X] + ex) if ex else X)
    return np.stack(cols)
def amp(Pp, m): x = Pp[:, m]; return float(np.mean((x.max(0) - x.min(0)) / np.maximum(x.mean(0), 1e-6)))
sub = good & (np.abs(la) >= 15) & (np.abs(la) < 30); y = np.log1p(T) - np.log1p(B); rng = np.random.RandomState(0); idx = np.nonzero(good)[0]; tr = rng.rand(len(idx)) < 0.5; itr = idx[tr]; ite = idx[~tr]
print('実測の15〜30度の季節の振れ %.2f / 緯度帯別の年降水: ' % amp(T, sub) + ' '.join('%5.0f' % T[:, good & (la >= a) & (la < a + 15)].sum(0).mean() for a in range(-60, 75, 15)))
for kind in (0, 1, 2):
    X = design(kind)
    for lam in ((0.25, 1.0) if kind == 0 else (1.0,)):
        c = np.linalg.lstsq(X[:, itr].reshape(-1, X.shape[2]), y[:, itr].ravel(), rcond=None)[0]       # 画素の半分で当て、残り半分で検証
        e = lam * (X @ c); sm = np.mean(np.exp(e[:, itr])); Pp = ((B + 1) * np.exp(e) / sm - 1).clip(0)
        cc = np.corrcoef(Pp[:, ite].ravel(), T[:, ite].ravel())[0, 1]; sb = np.zeros(len(good), bool); sb[ite] = True
        print('項=%d λ=%.2f 検証画素の相関 %.3f 15〜30度の季節の振れ(検証画素) %.2f | 年降水(検証画素)緯度帯: ' % (kind, lam, cc, amp(Pp, sub & sb)) + ' '.join('%5.0f' % Pp[:, sb & (la >= a) & (la < a + 15)].sum(0).mean() for a in range(-60, 75, 15)))
