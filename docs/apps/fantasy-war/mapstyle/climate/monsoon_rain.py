# 風を差し替えたとき、月降水(土台×倍率・帯規格化 λ=0.5=採用中の案)が地球の陸の月降水(CPC)とどれだけ合うか。lam_eval.py と同じやり方(特徴=monsoon_features.features。風だけ違う)。
# 比べる=①月降水の相関 ②緯度帯別の年降水 ③15〜30度の季節の振れ ④モンスーン域(箱)の12か月曲線の相関・雨季/乾季比・箱内セル×月の相関。
# 係数は formula2_coef.json のまま(風だけ差し替え)。REFIT=1 だと倍率の係数を新しい風の特徴で最小二乗し直した場合(同じ地球での当て直し=内側の検証)。
import sys, os, json, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import climate_base as cb, monsoon_features as mf, monsoon_wind_eval as ev
from climate_formula import rh_design, G
HERE = os.path.dirname(os.path.abspath(__file__))
def base(X, b0, A1, c0, c1, w1, A2, mu2, w2, k2, A3):
    la, s = X; sh = np.sign(la) * s
    return b0 + A1 * G(la, c0 + c1 * s, w1) + A2 * G(np.abs(la), mu2, w2) * (1 - k2 * sh) + A3 * G(np.abs(la), 25.0, 7.0)
def mult_design(f, rh):
    return np.stack([np.ones_like(rh), np.exp(-f['dist'] / 300.0), np.exp(-f['dist'] / 1500.0), np.exp(-f['fetch'] / 300.0), np.exp(-f['fetch'] / 1500.0), f['up'] / 1000.0, f['elev'], rh, np.log1p(f['wind'])], 1)
cf = json.load(open(os.path.join(HERE, 'formula2_coef.json'))); pb = np.array(cf['base_params']); cr = np.array(cf['rh_coef']); cm = np.array(cf['mult_coef'])
if __name__ == '__main__' or os.environ.get('MONSOON_EARTH', '1') == '1':
    d = np.load('/home/claude/earthdata/earth05.npz'); z = d['z']; P2 = d['P'].astype(np.float32); land = z > 0; elev = np.clip(z / 1000.0, 0, None)
    mo = np.array([0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334, 365]); Pm = np.stack([np.nansum(np.nanmean(P2, axis=0)[mo[m]:mo[m + 1]], axis=0) for m in range(12)]); have = ~np.isnan(P2[0, 0]); del P2
LATg, LONg = ev.grids()
def band_norm(B, XM, la):
    E = np.exp(0.5 * XM); Pp = np.zeros_like(E)
    for a in range(-70, 70, 5):
        mb = (la >= a) & (la < a + 5)
        if mb.sum() > 5: Pp[:, mb] = ((B[:, mb] + 1) * E[:, mb] / E[:, mb].mean() - 1).clip(0)
    return Pp
def predict(mon, refit=False):
    feats, (iy0, ix0, h, w, LAT) = mf.features(land, elev, mon); ok = have[iy0, ix0]; la = feats[0]['la']
    B = np.stack([base((f['la'], np.full(len(f['la']), f['s'])), *pb).clip(0) for f in feats])
    XD = [mult_design(f, np.clip(rh_design(f) @ cr, 0.05, 0.99)) for f in feats]; T = np.stack([Pm[m][iy0, ix0] for m in range(12)]); c = cm
    if refit:
        Xm = np.concatenate([XD[m][ok] for m in range(12)]); ym = np.concatenate([np.log1p(T[m][ok]) - np.log1p(B[m][ok]) for m in range(12)]); g = np.isfinite(ym); c = np.linalg.lstsq(Xm[g], ym[g], rcond=None)[0]
    return band_norm(B, np.stack([XD[m] @ c for m in range(12)]), la), T, ok, la, iy0, ix0
def evaluate(name, mon, refit=False):
    Pp, T, ok, la, iy0, ix0 = predict(mon, refit); good = np.isfinite(T).all(0) & ok; Pp = Pp[:, good]; T = T[:, good]; la = la[good]; iy = iy0[good]; ix = ix0[good]
    r = dict(name=name, corr=float(np.corrcoef(Pp.ravel(), T.ravel())[0, 1]))
    r['band'] = [(a, float(T[:, (la >= a) & (la < a + 15)].sum(0).mean()), float(Pp[:, (la >= a) & (la < a + 15)].sum(0).mean())) for a in range(-60, 75, 15)]
    amp = lambda X, m: float(np.mean((X[:, m].max(0) - X[:, m].min(0)) / np.maximum(X[:, m].mean(0), 1e-6))); m1530 = (np.abs(la) >= 15) & (np.abs(la) < 30); r['amp1530'] = (amp(T, m1530), amp(Pp, m1530))
    box = {}
    for bn, b in ev.BOXES.items():
        sel = (la >= b[0]) & (la < b[1]) & (LONg[iy, ix] >= b[2]) & (LONg[iy, ix] < b[3])
        if sel.sum() < 30: continue
        ct, cp = T[:, sel].mean(1), Pp[:, sel].mean(1)
        wd = lambda c: (c[[5, 6, 7]].sum() / max(c[[11, 0, 1]].sum(), 1e-6)) if b[0] >= 0 else (c[[11, 0, 1]].sum() / max(c[[5, 6, 7]].sum(), 1e-6))
        box[bn] = dict(n=int(sel.sum()), curve_corr=float(np.corrcoef(ct, cp)[0, 1]), cell_corr=float(np.corrcoef(T[:, sel].ravel(), Pp[:, sel].ravel())[0, 1]), ann_obs=float(ct.sum()), ann_mod=float(cp.sum()), wet_over_dry_obs=float(wd(ct)), wet_over_dry_mod=float(wd(cp)))
    r['box'] = box; return r
if __name__ == '__main__':
    V = json.load(open(os.path.join(HERE, 'monsoon_coef.json'), encoding='utf-8'))['variants']; refit = bool(os.environ.get('REFIT'))
    for k, v in V.items():
        R = evaluate(k, v, refit); print('==', k, '月降水の相関 %.3f' % R['corr'], '15〜30度の振れ 実測%.2f/式%.2f' % R['amp1530'], flush=True)
        print('  緯度帯別年降水 実測/式:', ' '.join('%d:%.0f/%.0f' % b for b in R['band']))
        for bn, b in R['box'].items(): print('  %-26s n=%4d 年降水 実測%5.0f/式%5.0f | 12か月曲線の相関 %.2f | 箱内セル×月の相関 %.2f | 雨季3か月/乾季3か月 実測%.1f/式%.1f' % (bn, b['n'], b['ann_obs'], b['ann_mod'], b['curve_corr'], b['cell_corr'], b['wet_over_dry_obs'], b['wet_over_dry_mod']))
