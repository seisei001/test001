"""海流(環流)と海水温のずれ → 海の雨の地域差。採用中の案・手で決めた簡易版(確定ではない)11-30/12-01。
入力は陸海の並びと緯度だけ(気候の観測値は使わない)。
 ①環流の流れ関数: 緯度の型 sin(π·緯度/60)(亜熱帯で最大・赤道と60度で0)を、岸に近づくほど0へ絞る。西の岸は狭く強く(西岸強化)・東の岸は広く弱く。
   流れ: 東西=-∂ψ/∂y、南北=∂ψ/∂x。→ 北半球で時計回り・南半球で反時計回りの環流、西側で極向きの暖流、東側で赤道向きの寒流になる。
 ②海水温のずれ=極向きの流れ(暖流)で正・赤道向き(寒流)で負。
 ③海の雨の地域差=exp(k·ずれ×緯度の重み)。 浮島の気流(koutyuuzu)と同じ考え方(環流・西岸強化)で、同じ流れを共有する前提。"""
import numpy as np
from scipy.ndimage import distance_transform_edt, gaussian_filter
def _row_dist(land, direction):
    """各マスから、direction(+1=東,-1=西)へ進んで陸に当たるまでのマス数(当たらなければ大きな値)。"""
    H, W = land.shape; out = np.full((H, W), 9999.0)
    for i in range(H):
        row = land[i]
        if not row.any(): continue
        idx = np.where(row)[0]
        for j in range(W):
            d = (idx - j) % W if direction > 0 else (j - idx) % W
            d = d[d > 0]
            if len(d): out[i, j] = d.min()
    return out
def gyre(land, lat, cell_deg):
    H, W = land.shape; kmx = np.maximum(111 * cell_deg * np.cos(np.deg2rad(lat)), 20.0)[:, None]; ky = 111 * cell_deg
    psi_t = np.sin(np.pi * lat / 60.0) * (np.abs(lat) < 60)
    dE = _row_dist(land, +1) * kmx; dW = _row_dist(land, -1) * kmx
    d2 = distance_transform_edt(~land) * ky                                   # 2次元の岸までの距離(km)
    shape = (1 - np.exp(-dW / 400.0)) * (1 - np.exp(-dE / 1200.0)) * (1 - np.exp(-d2 / 600.0))
    psi = gaussian_filter(psi_t[:, None] * shape, 1.0, mode=('nearest', 'wrap')); psi[land] = 0
    dpsi_dy = np.gradient(psi, -ky, axis=0)                                   # 北向きが正(行は北→南)
    dpsi_dx = (np.roll(psi, -1, 1) - np.roll(psi, 1, 1)) / (2 * kmx)
    return psi, -dpsi_dy, dpsi_dx                                             # psi, u(東向き), v(北向き)
def sst_anomaly(land, lat, cell_deg):
    """極向きの流れ(暖流)で正、赤道向き(寒流)で負。大きさは海の標準偏差で割る(無次元)。"""
    psi, u, v = gyre(land, lat, cell_deg)
    a = v * np.sign(lat)[:, None]; a = gaussian_filter(a, 1.5, mode=('nearest', 'wrap'))
    s = a[~land].std(); return np.where(land, 0, a / max(s, 1e-9)), psi, u, v
def rain_factor(land, lat, cell_deg, k=0.25):
    an, psi, u, v = sst_anomaly(land, lat, cell_deg)
    w = np.exp(-(np.abs(lat) / 40.0) ** 2)[:, None]                          # 熱帯〜亜熱帯で効く
    f = np.exp(k * an * w); return np.where(land, 1.0, f), an, psi, u, v

# ---- 11-30/12-01 検証の結果、環流→海水温のずれ→雨は地球の海の雨の地域差と合わなかった(相関 -0.15〜0.05)ので採用しない(上の gyre 系は試作の記録)。
# 代わりに「陸の岸に近い海ほど雨が多い」が地球で効いた(相関 0.26/0.27/0.16/0.06、0〜15/15〜30/30〜45/45〜60度)。陸海の並びだけで作れる。
def coast_factor(land, lat, cell_deg):
    prox = np.exp(-distance_transform_edt(~land) * 111 * cell_deg / 800.0)
    b = np.interp(np.abs(lat), [0, 30, 40, 50, 60], [0.56, 0.57, 0.2, 0.05, 0.0])[:, None]   # 地球で測った傾き(対数/近さ)
    return np.where(land, 1.0, np.exp(b * prox)).astype(np.float32)
