# 地域の揺らぎの「年平均の部分」を、地球の分布(緯度帯ごとの年降水の log比 の分位点)に合わせる表を作り、係数ファイルに書く。
# 比 = log(1+年降水) − log(1+土台の年降水)。ガウス場を分位点で写す=「ガウスの揺らぎ+地球の周辺分布」(ガウスコピュラ)。
# 使い方: python3 -I noise_quantiles.py <earth05.npz> <formula2_coef.json>   (係数ファイルの noise に year_q を追記)
import sys, os, json, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import climate_base as cb
from climate_formula import features
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'climate_formula2.py'), encoding='utf-8').read().split("if sys.argv[1] == 'fit':")[0]
ns = {'__file__': os.path.join(os.path.dirname(os.path.abspath(__file__)), 'climate_formula2.py')}; a0 = sys.argv[:]; sys.argv = [a0[0], 'x'] + a0[1:]; exec(compile(src, 'cf2', 'exec'), ns); base = ns['base']
d = np.load(a0[1]); z = d['z']; P2 = d['P'].astype(np.float32); cf = json.load(open(a0[2])); pb = np.array(cf['base_params'])
land = z > 0; elev = np.clip(z / 1000.0, 0, None); feats, (iy0, ix0, h, w, LAT) = features(land, elev)
mo = np.array([0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334, 365]); Pm = np.stack([np.nansum(np.nanmean(P2, axis=0)[mo[m]:mo[m + 1]], axis=0) for m in range(12)]); ok = ~np.isnan(P2[0, 0])[iy0, ix0]; del P2
T = np.stack([Pm[m][iy0, ix0][ok] for m in range(12)]); la = np.abs(feats[0]['la'][ok]); B = np.stack([base((f['la'], np.full(len(f['la']), f['s'])), *pb).clip(0)[ok] for f in feats])
y = np.log1p(T.sum(0)) - np.log1p(B.sum(0)); good = np.isfinite(y); pc = np.array([1, 3, 5, 10, 15, 20, 30, 40, 50, 60, 70, 80, 85, 90, 95, 97, 99]) / 100.0; cents = [5, 15, 25, 35, 45, 55, 65]; Q = []
for c in cents:
    m = good & (la >= c - 5) & (la < c + 5); Q.append(np.quantile(y[m], pc).tolist()); print('|緯度| %d〜%d度 画素%d 中央値 %.2f 10%%点 %.2f 90%%点 %.2f 標準偏差 %.2f' % (c - 5, c + 5, m.sum(), np.median(y[m]), np.quantile(y[m], .1), np.quantile(y[m], .9), y[m].std()))
cf['noise']['year_q'] = {'cents': cents, 'p': pc.tolist(), 'q': Q, 'メモ': '年平均の部分=ガウス場を地球の分位点で写す(11-29)'}
json.dump(cf, open(a0[2], 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
