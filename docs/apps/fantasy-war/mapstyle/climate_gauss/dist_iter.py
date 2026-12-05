"""検証②の続き(12-05 ユーザー「今の答えを加算して次を回す」): 段を重ねる。
段0=地形から雨の分布を予測。段k=今の答え(行列)を、周りから集めた特徴(なめらかにした今の答え: 広がり約560/1400/2800km)にして、残り(観測−今の答え)を予測し、答えに足す。
試験は厳密: 外の経度ブロックごとに、学習側だけで段を回す(学習側の今の答えは内側の3分割の外れ値予測・試験側は学習側の全部で作ったモデル)。"""
import sys, os, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from dist_data import *
from scipy.ndimage import gaussian_filter
from sklearn.ensemble import RandomForestRegressor
RF = lambda: RandomForestRegressor(100, min_samples_leaf=3, random_state=0, n_jobs=2)
base_cols = list(range(Xf.shape[1]))
def ctx(cur):
    """今の答え(n×33)→周りから集めた特徴: 年降水(対数)・夏の割合・雨の日の確率の平均 を3つの広がりでなめらかに(陸だけで平均)"""
    p_, w_, q7, r1, r2 = unpack(cur); Pm = p_ * w_ * dm[:, None]; ann = np.log1p(Pm.sum(0)); su = np.where(lat[cells[0]] >= 0, Pm[5:8].sum(0), Pm[[11, 0, 1]].sum(0)) / np.maximum(Pm.sum(0), 1e-6); pw = p_.mean(0)
    out = []
    for ch in (ann, su, pw):
        G = np.zeros((72, 144)); M = np.zeros((72, 144)); G[cells] = ch; M[cells] = 1
        for s in (2, 5, 10):
            num = gaussian_filter(G, s, mode=['nearest', 'wrap']); den = gaussian_filter(M, s, mode=['nearest', 'wrap']); out.append((num / np.maximum(den, 1e-6))[cells])
    return np.stack(out, 1)
R = int(os.environ.get('STAGES', '6')); ETA = float(os.environ.get('ETA', '0.5'))   # 割引(ユーザー 12-05「結果は割り引いて出さなきゃダメ」): 各段で足す答え×ETA
cur_te = np.zeros((R + 1,) + Y.shape)
for bk in range(4):
    tr = np.where(blocks != bk)[0]; te = np.where(blocks == bk)[0]
    inner = np.arange(len(tr)) % 3   # 内側の3分割(行の並び=緯度順に混ざる)
    inner = (cells[1][tr] // 12) % 3                                                   # 経度の帯で3分割
    cur = np.zeros_like(Y)
    # 段0
    oof = np.zeros((len(tr), Y.shape[1]))
    for f in range(3): oof[inner == f] = RF().fit(Xf[tr][inner != f], Y[tr][inner != f]).predict(Xf[tr][inner == f])
    cur[tr] = oof; cur[te] = RF().fit(Xf[tr], Y[tr]).predict(Xf[te]); cur_te[0][te] = cur[te]
    for k in range(1, R + 1):
        C = ctx(cur); Z = np.concatenate([Xf, C, cur], 1); res = Y   # 各段は答えそのものを予測し、今の答えと割合で混ぜる(重みの合計=1: 前の答え×(1−割引)+新しい答え×割引)
        oof = np.zeros((len(tr), Y.shape[1]))
        for f in range(3): oof[inner == f] = RF().fit(Z[tr][inner != f], res[tr][inner != f]).predict(Z[tr][inner == f])
        nxt = cur.copy(); nxt[tr] = (1 - ETA) * cur[tr] + ETA * oof; nxt[te] = (1 - ETA) * cur[te] + ETA * RF().fit(Z[tr], res[tr]).predict(Z[te]); cur = nxt; cur_te[k][te] = cur[te]
r2 = lambda pr: [1 - ((Y[:, s] - pr[:, s]) ** 2).sum() / ((Y[:, s] - Y[:, s].mean(0)) ** 2).sum() for s in (slice(0, 12), slice(12, 24), slice(24, 31), slice(31, 32), slice(32, 33))]
import koppen as K
w2 = np.cos(np.deg2rad(lat))[:, None] * np.ones((1, 144)) * eland
mainc = lambda c: np.where(c >= 0, np.array([ord(nm[0]) for nm in K.NAMES])[np.maximum(c, 0)], 0)
def kop(Pm12):
    Pg = np.zeros((12, 72, 144)); Pg[:, cells[0], cells[1]] = Pm12; sim = np.where(land, K.classify(Te, Pg, lat), -1); ok = land & (sim >= 0)
    sh = np.array(list(K.shares(np.where(land, sim, -1), w2 * land).values())); sho = np.array(list(K.shares(np.where(land, code, -1), w2 * land).values()))
    return (w2 * (mainc(sim) == mainc(code)) * ok).sum() / (w2 * ok).sum() * 100, (w2 * (sim == code) * ok).sum() / (w2 * ok).sum() * 100, np.abs(sh - sho).sum()
oa = np.log1p((pm * mw * dm[:, None]).sum(0))
for k in range(R + 1):
    p_, w_, q7, r1, r2_ = unpack(cur_te[k]); Pm12 = p_ * w_ * dm[:, None] * fullQ(q7).mean(0)[None]
    cr = [np.corrcoef(oa[b_], np.log1p(Pm12.sum(0))[b_])[0, 1] for b_ in [(np.abs(lat[cells[0]]) >= lo) & (np.abs(lat[cells[0]]) < hi) for lo, hi in ((0, 15), (15, 30), (30, 45), (45, 60))]]
    print('割引%.2f 段%d 説明率(雨の日の確率/平均量/量の形/降るかのつながり/量のつながり) %s | 年降水の帯の中の相関 %s | ケッペン 主分類 %.1f・30クラス %.1f・面積割合の差 %.1f' % ((ETA, k, ' '.join('%.2f' % v for v in r2(cur_te[k])), ' '.join('%.2f' % v for v in cr)) + kop(Pm12)))
