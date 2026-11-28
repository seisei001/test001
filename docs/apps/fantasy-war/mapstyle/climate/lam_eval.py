# 倍率の強さλ(0=土台だけ・1=いまの式)を変えて、地球の陸の月降水との当たりを比べる(年降水の緯度帯・月の相関・乾季の深さ)。
# 使い方: python3 -I lam_eval.py <earth05.npz> <formula2_coef.json>
import sys, os, json, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import climate_base as cb
from climate_formula import features, rh_design
import importlib.util
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'climate_formula2.py'), encoding='utf-8').read().split("if sys.argv[1] == 'fit':")[0]
ns = {'__file__': os.path.join(os.path.dirname(os.path.abspath(__file__)), 'climate_formula2.py')}; sys.argv = [sys.argv[0], 'x'] + sys.argv[1:]; exec(compile(src, 'cf2', 'exec'), ns); base = ns['base']; mult_design = ns['mult_design']
d = np.load(sys.argv[2]); z = d['z']; P2 = d['P'].astype(np.float32); cf = json.load(open(sys.argv[3])); pb = np.array(cf['base_params']); cr = np.array(cf['rh_coef']); cm = np.array(cf['mult_coef'])
land = z > 0; elev = np.clip(z / 1000.0, 0, None); feats, (iy0, ix0, h, w, LAT) = features(land, elev)
mo = np.array([0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334, 365]); Pm = np.stack([np.nansum(np.nanmean(P2, axis=0)[mo[m]:mo[m + 1]], axis=0) for m in range(12)]); ok = ~np.isnan(P2[0, 0])[iy0, ix0]; del P2
T = np.stack([Pm[m][iy0, ix0][ok] for m in range(12)]); la = feats[0]['la'][ok]; B = []; XM = []
for m, f in enumerate(feats):
    rh = np.clip(rh_design(f) @ cr, 0.05, 0.99); B.append(base((f['la'], np.full(len(f['la']), f['s'])), *pb).clip(0)[ok]); XM.append(mult_design(f, rh)[ok] @ cm)
B = np.stack(B); XM = np.stack(XM); good = np.isfinite(T).all(0)
def amp(Pp, m): x = Pp[:, m]; return float(np.mean((x.max(0) - x.min(0)) / np.maximum(x.mean(0), 1e-6)))
print('λ | 月降水の相関 | 年降水(陸) 緯度帯 -60..-45,-45..-30,-30..-15,-15..0,0..15,15..30,30..45,45..60,60..75 | 15〜30度の季節の振れ(最大-最小)/平均 (実測=%.2f)' % amp(T, good & (np.abs(la) >= 15) & (np.abs(la) < 30)))
print('実測 |  | ' + ' '.join('%5.0f' % T[:, good & (la >= a) & (la < a + 15)].sum(0).mean() for a in range(-60, 75, 15)))
for lam in (0, 0.25, 0.5, 0.75, 1.0):
    sm = np.mean(np.exp(lam * XM)); Pp = ((B + 1) * np.exp(lam * XM) / sm - 1).clip(0)
    c = np.corrcoef(Pp[:, good].ravel(), T[:, good].ravel())[0, 1]
    print('%.2f | %.3f | ' % (lam, c) + ' '.join('%5.0f' % Pp[:, good & (la >= a) & (la < a + 15)].sum(0).mean() for a in range(-60, 75, 15)) + ' | %.2f' % amp(Pp, good & (np.abs(la) >= 15) & (np.abs(la) < 30)))
if os.environ.get('WRITE_SMEAR'):                                   # λの規格化値を係数ファイルへ書く
    lam = float(os.environ['WRITE_SMEAR']); cf['lam'] = lam; cf['smear_lam'] = float(np.mean(np.exp(lam * XM))); json.dump(cf, open(sys.argv[3], 'w', encoding='utf-8'), ensure_ascii=False, indent=1); print('smear_lam', cf['smear_lam'])
# 帯ごとの規格化: 土台が緯度帯の平均を決め、倍率は帯の中で乾いた所・湿った所に振り分けるだけ(帯=緯度5度。全月まとめて規格化)
edges = np.arange(-70, 75, 5)
for lam in (0.5, 1.0):
    E = np.exp(lam * XM); Pp = np.zeros_like(E)
    for a in edges[:-1]:
        mb = (la >= a) & (la < a + 5)
        if mb.sum() > 5: Pp[:, mb] = ((B[:, mb] + 1) * E[:, mb] / E[:, mb].mean() - 1).clip(0)
    c = np.corrcoef(Pp[:, good].ravel(), T[:, good].ravel())[0, 1]
    print('帯規格化 λ=%.2f | %.3f | ' % (lam, c) + ' '.join('%5.0f' % Pp[:, good & (la >= a) & (la < a + 15)].sum(0).mean() for a in range(-60, 75, 15)) + ' | %.2f' % amp(Pp, good & (np.abs(la) >= 15) & (np.abs(la) < 30)))
# 残りのばらつき(説明できない部分)の大きさと空間の広がり: 地域の揺らぎ(ガウス)の元
if os.environ.get('RESID'):
    lam = 0.5; E = np.exp(lam * XM); Pp = np.zeros_like(E)
    for a in range(-70, 70, 5):
        mb = (la >= a) & (la < a + 5)
        if mb.sum() > 5: Pp[:, mb] = ((B[:, mb] + 1) * E[:, mb] / E[:, mb].mean() - 1).clip(0)
    r = np.log1p(T) - np.log1p(Pp); r = np.where(good[None], r, np.nan); ra = np.nanmean(r, 0); rm = r - ra[None]
    print('残差(log) 標準偏差: 年平均の部分 %.2f / 月ごとの部分 %.2f / 帯内の説明された部分(倍率) %.2f' % (np.nanstd(ra), np.nanstd(rm), np.std(lam * XM[:, good])))
    G2 = np.full((h, w), np.nan); G2[iy0[ok], ix0[ok]] = ra
    for lag in (1, 2, 4, 8):
        a_, b_ = G2[:, :-lag], G2[:, lag:]; m_ = np.isfinite(a_) & np.isfinite(b_); a_, b_ = a_[m_] - np.nanmean(G2), b_[m_] - np.nanmean(G2)
        print('  年平均残差の空間相関 距離%d格子(%.0fkm): %.2f' % (lag, lag * 55.6, (a_ * b_).mean() / np.sqrt((a_ ** 2).mean() * (b_ ** 2).mean())))
    Gm = np.full((h, w), np.nan); Gm[iy0[ok], ix0[ok]] = rm[5]
    a_, b_ = Gm[:, :-2], Gm[:, 2:]; m_ = np.isfinite(a_) & np.isfinite(b_); print('  月ごとの残差(6月)の空間相関 2格子: %.2f' % np.corrcoef(a_[m_], b_[m_])[0, 1])
if os.environ.get('RESID'):
    bandoff = np.zeros(len(la))
    for a in range(-70, 70, 5):
        mb = (la >= a) & (la < a + 5)
        if mb.sum() > 5: bandoff[mb] = np.nanmean(ra[mb])
    ra2 = ra - bandoff; Ga = np.full((h, w), np.nan); Ga[iy0[ok], ix0[ok]] = ra2; print('帯平均を引いた年平均残差の標準偏差 %.2f' % np.nanstd(ra2))
    for nm, Gx in (('年平均残差(帯平均除去)', Ga), ('月ごとの残差(6月)', Gm)):
        out = []
        for lag in (1, 2, 4, 8, 16, 32):
            a_, b_ = Gx[:, :-lag], Gx[:, lag:]; m_ = np.isfinite(a_) & np.isfinite(b_)
            out.append('%d格子%.2f' % (lag, np.corrcoef(a_[m_], b_[m_])[0, 1]))
        print(nm, ' '.join(out))
    c1 = [np.corrcoef(rm[m][good], rm[(m + 1) % 12][good])[0, 1] for m in range(12)]; c3 = [np.corrcoef(rm[m][good], rm[(m + 3) % 12][good])[0, 1] for m in range(12)]; print('月ごとの残差の月間相関: 1か月ずれ %.2f / 3か月ずれ %.2f' % (np.mean(c1), np.mean(c3)))
