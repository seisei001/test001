# 季節風の項の係数を、地球の NCEP の月別地表風へ当てはめる【仮】。目標=「帯の風(陸の摩擦 kf つき/なし)」と NCEP の差(ベクトル)を、海陸の温度差の傾きの場で説明する。
# 世界平均への当てはめではなく、地球の分布を写す回帰(最小二乗・緯度の重み cos・|緯度|<50度)。係数=傾き成分2つ(傾きの向き・90度回した向き)×ぼかし幅の数。
# 検証=「経度ブロックを外した当てはめ」(外したブロックの風の一致を測る)。使い方: python3 -I monsoon_fit.py [出力json]
# (注: 最初の版は基底に帯の風そのものが混ざる誤りがあり効果が0に見えた。基底=項だけに直した版。)
import sys, os, json, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import monsoon_features as mf, monsoon_wind_eval as ev
from monsoon_ncep import load_ncep
d = np.load('/home/claude/earthdata/earth05.npz'); land = d['z'] > 0; Un, Vn = load_ncep(); LAT, LON = ev.grids()
wt = np.cos(np.deg2rad(LAT)) * (np.abs(LAT) < 50); sel_all = wt > 0; MO = list(range(12))
HEAT = dict(hc=12, hw=30)
def term_basis(mode, sig):
    U0, V0 = mf.wind_all(land, None); out = []
    for kp, kq in ((1.0, 0.0), (0.0, 1.0)):
        a, b = mf.wind_all(land, dict(mode=mode, sig=[sig], Kpar=[kp], Kperp=[kq], **(HEAT if mode == 'heat' else {}))); out.append((a - U0, b - V0))
    return out
def band(kf): return mf.wind_all(land, dict(kf=kf)) if kf != 1.0 else mf.wind_all(land, None)
def design(Bs, sel): return np.stack([np.concatenate([bu[:, sel].ravel(), bv[:, sel].ravel()]) for bu, bv in Bs], 1)
def sw_of(sel): return np.tile(wt[sel].ravel(), 12 * 2)
def wfit(X, y, sw): sw = np.sqrt(sw); return np.linalg.lstsq(X * sw[:, None], y * sw, rcond=None)[0]
blocks = {'アメリカ(-170〜-30E)': (-170, -30), 'アフリカ・欧州(-30〜60E)': (-30, 60), 'アジア(60〜150E)': (60, 150), '太平洋・豪東(150〜-170E)': (150, 190)}
def inblock(lo, hi): L = np.where(LON < -170, LON + 360, LON); return (L >= lo) & (L < hi)
def combine(U0, V0, Bs, c): return U0 + sum(c[i] * Bs[i][0] for i in range(len(Bs))), V0 + sum(c[i] * Bs[i][1] for i in range(len(Bs)))
if __name__ == '__main__':
    res = {}
    for kf in (1.0, 0.5):
        U0, V0 = band(kf); s0 = ev.stats(U0, V0, Un, Vn, sel_all, MO); sa = ev.stats(U0, V0, Un, Vn, sel_all & inblock(60, 150), MO)
        print('--- 陸の摩擦 kf=%.1f(1=なし) 基準(帯のみ): 全体 一致45 %.1f%% / RMS %.2f' % (kf, 100 * s0['m45'], s0['rms']))
        print('  項 | 全体fit: 一致45/RMS | 外しブロック4つ平均: 一致45/RMS | アジアを外したときのアジア: 一致45/RMS (帯のみのアジア %.1f%%/%.2f) | 係数' % (100 * sa['m45'], sa['rms']))
        yf = lambda sel: np.concatenate([(Un - U0)[:, sel].ravel(), (Vn - V0)[:, sel].ravel()])
        for mode in ('T', 'heat'):
            for sigs in ((6,), (12,), (24,), (12, 24)):
                Bs = sum([term_basis(mode, s) for s in sigs], [])
                c = wfit(design(Bs, sel_all), yf(sel_all), sw_of(sel_all)); U, V = combine(U0, V0, Bs, c); s = ev.stats(U, V, Un, Vn, sel_all, MO); cv45, cvr, asia = [], [], None
                for bn, (lo, hi) in blocks.items():
                    hold = inblock(lo, hi) & sel_all; tr = sel_all & ~hold
                    ct = wfit(design(Bs, tr), yf(tr), sw_of(tr)); Ut, Vt = combine(U0, V0, Bs, ct); st = ev.stats(Ut, Vt, Un, Vn, hold, MO); cv45.append(st['m45']); cvr.append(st['rms'])
                    if bn.startswith('アジア'): asia = st
                print('  %-4s σ=%-8s | %.1f%% / %.2f | %.1f%% / %.2f | %.1f%% / %.2f | %s' % (mode, sigs, 100 * s['m45'], s['rms'], 100 * np.mean(cv45), np.mean(cvr), 100 * asia['m45'], asia['rms'], np.round(c, 2)), flush=True)
                res[str((kf, mode, sigs))] = [float(x) for x in c]
    if len(sys.argv) > 1: json.dump(res, open(sys.argv[1], 'w'), ensure_ascii=False, indent=1)
