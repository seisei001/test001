# 連動の長さ(雨の有無)の対数を説明する項を1グループずつ足して、説明率の増え方を見る(「何を持ってくると らしさが増すか」)。 使い方: [ALT=1] python3 -I coupling_ablate.py <stats.npz>
import sys, os, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import coupling_fit as cf   # 注意: import 時に coupling_fit の本体が走る(出力json先 argv[2] が必要)
ca = cf.ca; shape = ca.shape
r, w = cf.rate(cf.rho_o, cf.no, 1.4); ok = (w > 1500) & (r > 0); lab = [np.indices(shape[1:])[i][ok] for i in range(7)]; y = -np.log(r[ok]); ww = w[ok]; sw = np.sqrt(ww)
names = ca.NAMES[1:]
def r2(groups):
    cols = [np.ones(ok.sum())]
    for g in groups:
        k = names.index(g)
        for lv in range(1, shape[k + 1]):
            c = (lab[k] == lv).astype(float)
            if c.sum() > 0: cols.append(c)
    X = np.stack(cols, 1); co = np.linalg.lstsq(X * sw[:, None], y * sw, rcond=None)[0]; res = y - X @ co
    return 1 - (ww * res ** 2).sum() / (ww * (y - np.average(y, weights=ww)) ** 2).sum()
print('対数L(雨の有無)の説明率: 項のグループを足していく')
for gs in (['lat'], ['season'], ['lat', 'season'], ['lat', 'season', names[2]], ['lat', 'season', 'wind'], ['lat', 'season', 'sea_dir'], ['lat', 'season', 'dz'], ['lat', 'season', names[5]], ['lat', 'season', names[2], 'wind', 'sea_dir', 'dz', names[5]]):
    print('  %-48s R2=%.3f' % ('+'.join(gs), r2(gs)))
