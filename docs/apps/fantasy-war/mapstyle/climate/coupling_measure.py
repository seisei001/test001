# 雨の連動の測定(地球と式で全く同じ数え方)。coupling_stats.py と同じ定義(標準化した雨の有無のずれの積の平均→潜在の正規相関、雨量は両点が雨の日だけ順位→正規スコアの積の平均)。
# 使い方: python3 -I coupling_measure.py earth <earth05.npz> <out.npz>  /  python3 -I coupling_measure.py gen <SAVE_FULLのnpz> <out.npz>  /  python3 -I coupling_measure.py compare <earth.npz> <gen.npz> [<gen2.npz> ...]
import sys, numpy as np
from scipy.stats import multivariate_normal as mvn, norm
from scipy.special import ndtri
KM = 55.6; D_EDGES = np.array([0, 70, 110, 170, 250, 350, 500, 700, 1000, 1500]); DM = np.array([48, 90, 140, 210, 300, 425, 600, 850, 1250]); ND = 9
LG = [(0, 15), (15, 30), (30, 45), (45, 70)]; NLG = 4; NSE = 4
MO = np.array([0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334, 365])
SHIFTS = [(0, k) for k in (1, 2, 3, 4, 6, 8, 12, 16, 20)] + [(k, 0) for k in (1, 2, 3, 4, 6, 8, 12, 16, 20)] + [(k, k) for k in (2, 4, 8, 14)] + [(k, -k) for k in (2, 4, 8, 14)]
def measure(P, land, lat):
    T, h, w = P.shape; ny = T // 365; mon = np.concatenate([np.repeat(np.arange(12), np.diff(MO))] * ny)
    LAT = lat[:, None] * np.ones((1, w)); land = land & (np.abs(LAT) < 70)
    wet = (P >= 1) & land[None]; pm = np.stack([wet[mon == m].mean(0) for m in range(12)]); okm = (pm > 0.03) & (pm < 0.97) & land[None]
    zocc = np.zeros((T, h, w), np.float16)
    for m in range(12):
        sel = np.nonzero(mon == m)[0]; sd = np.sqrt(np.clip(pm[m] * (1 - pm[m]), 1e-6, None)); zocc[sel] = np.where(okm[m][None], (wet[sel] - pm[m][None]) / sd[None], 0.0)
    zamt = np.zeros((T, h, w), np.float16)
    for r0 in range(0, h, 30):
        a = np.where(wet[:, r0:r0 + 30], P[:, r0:r0 + 30].astype(np.float32), np.nan); n = np.isfinite(a).sum(0)
        rk = np.argsort(np.argsort(np.where(np.isnan(a), np.inf, a), axis=0), axis=0).astype(np.float32); zz = ndtri(np.clip((rk + 0.5) / np.maximum(n, 1)[None], 1e-4, 1 - 1e-4))
        zamt[:, r0:r0 + 30] = np.where(np.isfinite(a) & (n[None] >= 20), zz, 0.0)
    wetf = wet & (zamt != 0); del wet
    shape = (ND, NLG, NSE); NC = ND * NLG * NSE; acc = {k: np.zeros(NC) for k in ('so', 'no', 'spm', 'sa', 'na')}
    for (dy, dx) in SHIFTS:
        r0 = max(0, -dy); r1 = min(h, h - dy); rj = lambda a: np.roll(a[..., r0 + dy:r1 + dy, :], -dx, axis=-1)
        lm = land[r0:r1] & rj(land); latm = 0.5 * (LAT[r0:r1] + rj(LAT)); cm = np.cos(np.deg2rad(latm)); sl = np.hypot(dx * KM * cm, dy * KM)
        dcls = np.clip(np.searchsorted(D_EDGES, sl, side='right') - 1, 0, ND - 1); la = np.abs(LAT[r0:r1]); lcls = np.zeros(la.shape, int)
        for gi, (a, b) in enumerate(LG): lcls[(la >= a) & (la < b)] = gi
        for m in range(12):
            sel = np.nonzero(mon == m)[0]
            zi = zocc[sel][:, r0:r1].astype(np.float32); zj = rj(zocc[sel]).astype(np.float32); so = (zi * zj).sum(0)
            okp = okm[m][r0:r1] & rj(okm[m]) & lm; nd = len(sel) * okp.astype(np.float64)
            ai = zamt[sel][:, r0:r1].astype(np.float32); aj = rj(zamt[sel]).astype(np.float32); wb = (wetf[sel][:, r0:r1] & rj(wetf[sel])).astype(np.float32)
            sa = (ai * aj * wb).sum(0); na = wb.sum(0) * lm; pmm = 0.5 * (pm[m][r0:r1] + rj(pm[m]))
            s0 = ((m + 1) // 3) % 4; seas = np.where(LAT[r0:r1] >= 0, s0, (s0 + 2) % 4); idx = np.ravel_multi_index((dcls, lcls, seas), shape)
            for k, v in (('so', so * okp), ('no', nd), ('spm', nd * pmm), ('sa', sa * lm), ('na', na)): acc[k] += np.bincount(idx.ravel(), weights=np.asarray(v, np.float64).ravel(), minlength=NC)
    return {k: v.reshape(shape) for k, v in acc.items()}
_ps = np.array([.03, .06, .1, .15, .2, .3, .4, .5, .7]); _rho = np.linspace(-0.2, 0.99, 61)
def _phi(p, r):
    t = norm.ppf(1 - p); pb = 1 - 2 * norm.cdf(t) + mvn.cdf([t, t], mean=[0, 0], cov=[[1, r], [r, 1]]); return (pb - p * p) / (p * (1 - p))
_tab = None
def rho_of(phi, p):
    global _tab
    if _tab is None: _tab = np.array([[_phi(q, r) for r in _rho] for q in _ps])
    i = np.clip(np.interp(p, _ps, np.arange(len(_ps))), 0, len(_ps) - 1); i0 = int(i); i1 = min(i0 + 1, len(_ps) - 1); f = i - i0; return float(np.interp(phi, _tab[i0] * (1 - f) + _tab[i1] * f, _rho))
def curves(S, ax_keep):
    ax = {'all': (1, 2), 'lat': (2,), 'season': (1,)}[ax_keep]; r = {k: S[k].sum(ax) for k in S}; out = {}
    for idx in np.ndindex(*r['no'].shape[1:]):
        o = []; a = []
        for di in range(ND):
            n = r['no'][(di,) + idx]; na = r['na'][(di,) + idx]
            o.append(rho_of(r['so'][(di,) + idx] / n, r['spm'][(di,) + idx] / n) if n > 2000 else np.nan); a.append(r['sa'][(di,) + idx] / na if na > 2000 else np.nan)
        out[idx[0] if idx else 0] = (np.array(o), np.array(a))
    return out
if __name__ == '__main__':
    mode = sys.argv[1]
    if mode == 'earth':
        d = np.load(sys.argv[2]); z = d['z']; P = d['P'].reshape(730, 360, 720); land = (z > 0) & ~np.isnan(P[0]); lat = 90 - 0.5 * (np.arange(360) + 0.5)
        np.savez(sys.argv[3], **measure(P, land, lat))
    elif mode == 'gen':
        g = np.load(sys.argv[2]); R = g['R']; iy = g['iy']; ix = g['ix']; land = g['land']; h, w = land.shape; P = np.zeros((365, h, w), np.float16); P[:, iy, ix] = R; lat = 90 - 180 * (np.arange(h) + 0.5) / h
        np.savez(sys.argv[3], **measure(P, land, lat))
    else:
        files = sys.argv[2:]; names = ['地球'] + ['式%d' % i for i in range(1, len(files))]; Ss = [dict(np.load(f)) for f in files]
        print('距離km:     ', ' '.join('%5d' % x for x in DM), '   (有無=潜在相関 / 量=順位正規スコア相関)')
        for ax_keep, lab in (('all', '全体'), ('lat', '緯度帯'), ('season', '季節(0冬 1春 2夏 3秋)')):
            cs = [curves(S, ax_keep) for S in Ss]; print('---', lab)
            for key in cs[0]:
                nm = {'all': '全体', 'lat': '%d-%d度' % LG[key] if key < NLG else '', 'season': '季節%d' % key}[ax_keep]
                for ci, c in enumerate(cs):
                    if key in c: print('%-8s %-4s 有無' % (nm, names[ci]), ' '.join('%5.2f' % x for x in c[key][0]), ' | 量', ' '.join('%5.2f' % x for x in c[key][1]))
