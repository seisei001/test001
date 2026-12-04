"""地球の簡易検証(12-04 ユーザー「なんで毎日作る必要がある?簡易で検証したら十分」)。
年降水の水準だけを変える変更(項目3・5など)は、毎日の雨を作らずに確かめる:
  新しい月降水(2.5度) = 基準の実行の月降水 × (新しい年降水 ÷ 基準の年降水)   ← 月の形は基準から借りる
  → ①主分類の一致 ②面積割合の差 ③夏の雨の割合の差 ⑤年降水の分位(2.5度)を出す。④日々の雨の統計は出さない(毎日を作らないため)。
使い方: python3 -I earth_quick.py <基準ラベル> <基準のannual.npy> <新しいannual.npy> [<乱数>]"""
import sys, os, json, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import koppen as K
from earth_lib import obs, lat, BANDS, CACHE
def metrics(Tm, Pg, O):
    eland = O['eland']; w = np.cos(np.deg2rad(lat))[:, None] * np.ones((1, 144)) * eland
    sim = np.where(eland, K.classify(Tm, Pg, lat), -1); ok = eland & (sim >= 0); obs_c = O['code']
    mainc = lambda c: np.where(c >= 0, np.array([ord(n[0]) for n in K.NAMES])[np.maximum(c, 0)], 0)
    sh = np.array(list(K.shares(sim, w).values())); sho = np.array(list(K.shares(obs_c, w).values()))
    L = lat[:, None] * np.ones((1, 144)); n = Pg[3:9].sum(0) / np.maximum(Pg.sum(0), 1e-6); sm = np.where(L >= 0, n, 1 - n)
    sb = np.array([sm[(np.abs(L) >= lo) & (np.abs(L) < hi) & eland].mean() for lo, hi in BANDS])
    q = [np.percentile(Pg.sum(0)[(np.abs(L) >= lo) & (np.abs(L) < hi) & eland], [25, 50, 75]).round().tolist() for lo, hi in BANDS]
    return dict(main_agree=float((w * (mainc(sim) == mainc(obs_c)) * ok).sum() / (w * ok).sum() * 100), class30_agree=float((w * (sim == obs_c) * ok).sum() / (w * ok).sum() * 100),
                share_diff=float(np.abs(sh - sho).sum()), summer_err=float(np.abs(sb - O['summer']).mean()), ann_q25=q)
def agg(a, land):
    lw_ = land.astype(float).reshape(72, 5, 144, 5).sum((1, 3)); return np.where(land, a, 0).reshape(72, 5, 144, 5).sum((1, 3)) / np.maximum(lw_, 1)
def quick(base_label, base_annual, new_annual, land):
    O = obs(); z = np.load(os.path.join(CACHE, 'runs', base_label + '.npz')); Tm = z['T'].astype(np.float32); Pb = z['P'].astype(np.float32)
    r = agg(new_annual, land) / np.maximum(agg(base_annual, land), 1e-6)
    return metrics(Tm, Pb, O), metrics(Tm, Pb * r[None], O)
if __name__ == '__main__':
    a = sys.argv[1:]; b = np.load(a[1]); n = np.load(a[2]); land = np.isfinite(b) & (b > -1)
    from PIL import Image
    land = (np.load(os.path.join(os.path.dirname(a[2]), 'land.npy')) if os.path.exists(os.path.join(os.path.dirname(a[2]), 'land.npy')) else None)
    if land is None:
        R = np.array(Image.open('/tmp/claude-0/-home-claude/1cd05bc6-9ed2-5956-b484-3fece23bc169/scratchpad/earthrun/earth-data.png'))[..., 0].astype(np.float32); h, w = R.shape[0] // 2, R.shape[1] // 2
        land = R[:h*2, :w*2].reshape(h, 2, w, 2).mean((1, 3)) >= 51
    m0, m1 = quick(a[0], b, n, land)
    for k in ('main_agree', 'class30_agree', 'share_diff', 'summer_err'): print('%-14s 基準 %.2f → 新 %.2f' % (k, m0[k], m1[k]))
    print('年降水の分位(2.5度・25/50/75%) 基準', m0['ann_q25'], '\n                         新  ', m1['ann_q25'])
