# 海の降水(簡易)の共通部品。担当=海の雨(サブエージェント 11-29)。係数はすべて仮。確定ではない。
# 概念: 海の月降水 = 緯度のガウスの土台(収束帯・中緯度の嵐・亜熱帯高圧)× 倍率(海岸からの距離・東の陸/西の陸までの距離(=海盆の東側か西側か)×緯度帯)。
#       倍率は緯度5度帯ごとに平均1へ規格化(土台が帯の平均を決め、倍率は帯の中の振り分け)。世界平均に合わせる当てはめはしない。
# 陸の式(climate_formula2.py)とは別ファイル。地球でも世界地図でも入力は同じ(陸海・緯度だけ)。
import os
import numpy as np
from scipy import ndimage as ndi
KM = 55.6                      # 1マス≒地球0.5度(climate_formula.py と同じ約束)
MINPIX = 400                   # これより小さい水域(カスピ海・黒海など)は「海」に数えない(陸扱い)
CAPKM = 8000.0                 # 東西の陸までの距離の上限
G = lambda x, mu, sd: np.exp(-0.5 * ((x - mu) / sd) ** 2)
BANDS = [-70, -35, -12, 0, 12, 35, 70]            # 倍率の緯度帯(6帯)
LSCALE = 2500.0                                    # 東西の陸への近さの尺度(km)【仮】
SMOOTH = 4.0                                       # なめらかにする幅(マス。約2度)【仮】
LCOAST = 250.0                                     # 海岸の近さの尺度(km)【仮】

def ocean_of(land):
    """陸bool → 海bool(小さな水域は除く)"""
    wat = ~land; lab, n = ndi.label(wat)
    if n == 0: return wat
    sz = ndi.sum(wat, lab, index=np.arange(1, n + 1)); keep = np.concatenate([[False], sz >= MINPIX])
    return keep[lab]

def feats_of(ocean, lat):
    """海マス上の特徴: dmin=最寄りの陸までの距離km, dE=東へ進んで陸に当たるまでkm, dW=西へ。pe/pw=その近さ(exp(-d/LSCALE))を海の上でなめらかにしたもの。陸扱い=海でないマス。"""
    h, w = ocean.shape
    dmin = ndi.distance_transform_edt(ocean, sampling=(KM, KM * np.cos(np.deg2rad(40))))
    landx = ~ocean; big = 10 * w
    def nxt(L):          # 各マスから東へ最初の陸マスまでのマス数(周期)
        L3 = np.concatenate([L, L, L], 1); J = np.arange(3 * w)[None, :] * np.ones((h, 1), int)
        idx = np.where(L3, J, big * 3); idx = np.minimum.accumulate(idx[:, ::-1], axis=1)[:, ::-1]
        return (idx - J)[:, w:2 * w]
    e = nxt(landx).astype(float); wv = nxt(landx[:, ::-1])[:, ::-1].astype(float)      # 西へ=左右反転して東へ
    e = np.where(e > w, w, e); wv = np.where(wv > w, w, wv)
    kmcell = (360.0 / w) * 111.2 * np.cos(np.deg2rad(lat))[:, None]
    dE = np.minimum(e * kmcell, CAPKM); dW = np.minimum(wv * kmcell, CAPKM)
    ofl = ocean.astype(float); den = np.maximum(ndi.gaussian_filter(ofl, SMOOTH, mode=('nearest', 'wrap')), 1e-3)        # 行ごとの跳びで縞にならないよう、陸への近さを海上でなめらかに(海だけで平均)
    sm = lambda a: ndi.gaussian_filter(np.where(ocean, a, 0.0), SMOOTH, mode=('nearest', 'wrap')) / den
    return {'dmin': dmin, 'dE': dE, 'dW': dW, 'pe': sm(np.exp(-dE / LSCALE)), 'pw': sm(np.exp(-dW / LSCALE))}

def design(F, la):
    """倍率の説明項(海マスの1次元配列に対して)。F=特徴の辞書(1次元) la=緯度(1次元)"""
    pe = F['pe']; pw = F['pw']; cols = [np.ones_like(la), np.exp(-F['dmin'] / LCOAST)]
    for a, b in zip(BANDS[:-1], BANDS[1:]):
        m = ((la >= a) & (la < b)).astype(float); cols += [m * pe, m * pw]
    return np.stack(cols, 1)
NAMES = ['定数', '海岸の近さ(250km)'] + [f'{a}〜{b}度 {t}' for a, b in zip(BANDS[:-1], BANDS[1:]) for t in ('東の陸に近い', '西の陸に近い')]

def base(X, b0, AN, cN, dN, wN, kn, AS, cS, dS, wS, ks, A2, mu2, w2, k2, A3, mu3, w3, k3):
    """緯度のガウスの土台。北の収束帯(ほぼ北半球に居座り季節で少し動く)+南の収束帯(夏半球へ大きく動く)+中緯度の嵐(冬半球に強い)+亜熱帯高圧(負の山)。s=季節(-1冬〜+1夏、北半球基準)"""
    la, s = X; sh = np.sign(la) * s
    return (b0 + AN * (1 + kn * s) * G(la, cN + dN * s, wN) + AS * (1 - ks * s) * G(la, -cS + dS * s, wS)
            + A2 * G(np.abs(la), mu2, w2) * (1 - k2 * sh) + A3 * (1 + k3 * np.sign(la)) * G(np.abs(la), mu3, w3))
P0 = [-58.6, 141, 7.25, 2.75, 3.8, 0.29, 121, 3.0, 5.1, 9.9, 0.15, 171, 46, 25, 0.02, -10.3, 35, 15, -1.0]
LO = [-100, 0, 2, 0, 2, -1, 0, 3, 0, 2, -1, 0, 30, 5, -1, -300, 10, 3, -1]; HI = [300, 400, 15, 8, 15, 1, 300, 20, 10, 15, 1, 300, 65, 25, 1, 0, 35, 15, 1]   # 当てはめの範囲(仮)
def sval(m): return np.sin(2 * np.pi * (m - 3) / 12.0)      # 月m(0始まり)。7月で+1

def predict(coef, ocean, F, lat, lam=None, seed=None):
    """海の月降水 (12,h,w) mm/月(海マス以外は0)。F=feats_of の結果(2次元)"""
    h, w = ocean.shape; pb = np.array(coef['base_params']); cm = np.array(coef['mult_coef']); lam = coef.get('lam', 1.0) if lam is None else lam
    iy, ix = np.nonzero(ocean & (np.abs(lat)[:, None] * np.ones((1, w)) < 80)); la = lat[iy]
    Fv = {k: v[iy, ix] for k, v in F.items()}; X = design(Fv, la); Em = np.exp(lam * (X @ cm))
    Bm = np.stack([base((la, np.full(len(la), sval(m))), *pb).clip(0) for m in range(12)])
    nz = coef.get('noise')
    if nz and seed is not None:                          # 海の地域の揺らぎ(11-29 統合): 陸と同じ考え。年の部分=ガウス場を地球(GPCP)の緯度帯別の分位点で写す(ガウスコピュラ)+月ごとの部分(月→翌月の持続rho)。ocean_noise.py で測定。【仮】
        from scipy.special import ndtr
        rs = np.random.RandomState(int(seed) + 7); fld = lambda sg: (lambda g: g / g.std())(ndi.gaussian_filter(rs.randn(h, w), sg, mode=('nearest', 'wrap')))
        Na = fld(nz['sig_year']); prev = None; Nm = []
        for m in range(12): g = fld(nz['sig_month']); prev = g if prev is None else nz['rho'] * prev + np.sqrt(1 - nz['rho'] ** 2) * g; Nm.append(prev / prev.std())
        yq = nz['year_q']; pcs = np.array(yq['p']); Qt = np.array(yq['q']); al = np.abs(la); u = np.clip(ndtr(Na[iy, ix]), pcs[0], pcs[-1])
        Qp = np.stack([np.interp(al, yq['cents'], Qt[:, k]) for k in range(len(pcs))], 0); k1 = np.clip(np.searchsorted(pcs, u) - 1, 0, len(pcs) - 2); wk = (u - pcs[k1]) / (pcs[k1 + 1] - pcs[k1]); ny = Qp[k1, np.arange(len(u))] * (1 - wk) + Qp[k1 + 1, np.arange(len(u))] * wk
        dck = float(os.environ.get('COAST_DAMP_KM', nz.get('coast_damp_km', 0))); kc = (1 - np.exp(-Fv['dmin'] / dck)) if dck > 0 else 1.0      # 陸側と同じ: 海岸に近い海は揺らぎを弱め、つなぎ目をなめらかにする
        Em = np.exp(lam * (X @ cm))[None] * np.exp((ny[None] + nz['std_month'] * np.stack([Nm[m][iy, ix] for m in range(12)])) * kc)      # 12,N
        sm = np.ones((12, len(la)))
        for a in range(-80, 80, 5):                       # 緯度5度帯ごとに全月まとめて平均1へ(陸の band_norm と同じ)
            mb = (la >= a) & (la < a + 5)
            if mb.sum() > 5: sm[:, mb] = Em[:, mb].mean()
            elif mb.any(): sm[:, mb] = Em.mean()
        P = np.zeros((12, h, w), np.float32)
        for m in range(12): P[m][iy, ix] = ((Bm[m] + 1) * Em[m] / sm[m] - 1).clip(0)
        return P
    sm = np.ones(len(la))
    for a in range(-80, 80, 5):                       # 緯度5度帯ごとに倍率の平均を1へ(倍率は帯の中の振り分けだけ)
        mb = (la >= a) & (la < a + 5)
        if mb.sum() > 5: sm[mb] = Em[mb].mean()
        elif mb.any(): sm[mb] = Em.mean()
    P = np.zeros((12, h, w), np.float32)
    for m in range(12): P[m][iy, ix] = ((Bm[m] + 1) * Em / sm - 1).clip(0)
    return P
