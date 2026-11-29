# 雨量の連動 c0(近くでの相関の頭打ち=ナゲット)を、夏度・雨の確率・緯度で回帰する(ALT=1 の集計を入力)。 使い方: ALT=1 python3 -I coupling_amt_c0.py <stats_alt.npz>
import sys, os, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import coupling_analyze as ca
DM = ca.DM.astype(float); A = ca.A; sa = A['sa'].sum((5, 6, 7, 4)); na = A['na'].sum((5, 6, 7, 4))
LATC = np.array([5, 15, 25, 35, 45, 55, 65.]); PC = np.array([.06, .15, .27, .45]); SEAS = np.array([0, .5, 1, .5]); LL = [234, 233, 227, 248, 270, 291, 300]; rows = []
for l in range(7):
    for s in range(4):
        for q in range(4):
            n = na[:, l, s, q]; r = sa[:, l, s, q] / np.maximum(n, 1)
            if n.sum() < 40000: continue
            ok = n > 500; e = np.exp(-DM[ok] / LL[l]); c0 = (r[ok] * n[ok] * e).sum() / (n[ok] * e ** 2).sum(); rows.append((c0, SEAS[s], np.log10(PC[q] / .06), LATC[l], n.sum()))
R = np.array(rows); X = np.stack([np.ones(len(R)), R[:, 1], R[:, 2], R[:, 3] / 60], 1); w = np.sqrt(R[:, 4]); co = np.linalg.lstsq(X * w[:, None], R[:, 0] * w, rcond=None)[0]; pred = X @ co
print('c0 = %.2f + %.2f*夏度 + %.2f*log10(p/0.06) + %.2f*(|緯度|/60)' % tuple(co)); print('クラス数', len(R), ' 加重R2 %.2f' % (1 - (w ** 2 * (R[:, 0] - pred) ** 2).sum() / (w ** 2 * (R[:, 0] - np.average(R[:, 0], weights=w ** 2)) ** 2).sum()))
