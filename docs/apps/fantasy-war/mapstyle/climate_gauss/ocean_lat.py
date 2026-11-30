"""海の毎日の雨(緯度つき版・11-30 ユーザー「最初から緯度を要素として入れたらできるんじゃないの」「それでいいので実装して」)。
確定した中緯度の作り方(ocean_blob.py)を土台に、数字を緯度でなめらかに変える。数字はすべて手決め(下のANCHOR)。地球データは読まない。
使い方: from ocean_lat import ocean_daily_lat ; R = ocean_daily_lat(lat, W, T, seed, ann_map=None)   # lat=各行の緯度(度)・R[t,行,列] mm/日
ann_map=None のときは緯度ごとの年降水(下のann)。地域差を足すときは (行×列) の年降水mmを渡す。"""
import numpy as np
from scipy.ndimage import gaussian_filter
from scipy.stats import norm
# 緯度(|度|)ごとの手決めの数。間は直線でつなぐ(7.5=熱帯・22.5=亜熱帯・50=中緯度・75=極に近い所)
ANCHOR = dict(
    lat=[7.5, 15.0, 22.5, 30.0, 38.0, 50.0, 65.0, 75.0],
    wet=[0.42, 0.28, 0.15, 0.20, 0.46, 0.48, 0.32, 0.245],          # 雨の日(1mm以上)の割合
    ann=[1550.0, 1050.0, 480.0, 650.0, 1100.0, 1100.0, 450.0, 330.0],  # 年降水(mm)
    sig=[4.0, 4.0, 4.0, 5.0, 6.0, 6.0, 9.0, 11.0],                  # 日々の雨の塊の大きさ(マス=約100km)
    rho=[0.6, 0.55, 0.5, 0.4, 0.3, 0.3, 0.35, 0.4],                 # 前日を引き継ぐ割合
    a=[1.4, 1.2, 1.0, 0.6, 0.0, 0.0, 0.4, 0.5],                     # ゆっくりの変動で降りやすさが変わる強さ
    b=[0.7, 1.0, 1.6, 1.0, 0.0, 0.0, 0.4, 0.5],                     # ゆっくりの変動で量が変わる強さ(大雨への集中)
    drift=[-5.0, -4.0, -3.0, 0.0, 4.0, 5.0, 5.0, 5.0],              # 1日に流れるマス数(負=西向き・貿易風、正=東向き・西風)
)
# 陸用の手決めの数(11-30。地球の陸CPC 2015年の緯度帯を見て手で置いた。海より塊が小さく、降る日が少なく、乾いている)
ANCHOR_LAND = dict(
    lat=[7.5, 22.5, 37.5, 52.5, 67.5],
    wet=[0.37, 0.18, 0.21, 0.31, 0.22],
    ann=[1220.0, 580.0, 555.0, 540.0, 340.0],
    sig=[2.5, 2.5, 3.0, 3.0, 6.0],
    rho=[0.45, 0.5, 0.5, 0.5, 0.5],
    a=[0.8, 0.8, 0.7, 0.6, 0.4],
    b=[0.9, 1.8, 1.2, 0.7, 0.8],
    drift=[-5.0, -3.0, 4.0, 5.0, 5.0],
)
SIGS = [2.0, 3.0, 4.0, 6.0, 9.0, 12.0]; SLOW_SIG = 30.0
def _interp(al, key, A=ANCHOR): return np.interp(al, A['lat'], A[key])
def ocean_daily_lat(lat, W=360, T=365, seed=0, ann_map=None, A=ANCHOR, hook=None, return_latent=False):
    lat = np.asarray(lat, float); H = len(lat); al = np.abs(lat)[:, None]; rng = np.random.default_rng(seed)
    P = {k: _interp(al[:, 0], k, A)[:, None] for k in ('wet', 'ann', 'sig', 'rho', 'a', 'b', 'drift')}
    def sm(s):
        e = gaussian_filter(rng.standard_normal((H, W)), s, mode=('nearest', 'wrap')); return e / e.std()
    # 塊の大きさを緯度でなめらかに変える: 3つの大きさの場を、行ごとの重み(二乗和=1)で混ぜる
    sg = P['sig']; wts = np.array([np.interp(sg, SIGS, np.eye(len(SIGS))[k]) for k in range(len(SIGS))]); wts = wts / np.sqrt((wts ** 2).sum(0))
    cols = np.arange(W)[None, :]
    def shift(F, d): return np.take_along_axis(F, (cols - np.round(d).astype(int)) % W, axis=1)
    rho = P['rho']; Zs = [sm(s) for s in SIGS]; Z2 = sm(3.0); S = sm(SLOW_SIG); lat_series = []; wet = P['wet']; thr0 = norm.ppf(1 - wet)
    m = P['ann'] / (365 * wet) - 1.0; rs = 0.95; out = []
    for t in range(T + 60):
        Zs = [rho * shift(Z, P['drift']) + np.sqrt(1 - rho ** 2) * sm(s) for Z, s in zip(Zs, SIGS)]
        Z = sum(w * z for w, z in zip(wts, Zs))
        if hook is not None: Z = hook(t, Z)          # 陸: 風上の海の場と混ぜる(land_couple.py)
        lat_series.append(Z.astype(np.float32)) if return_latent else None
        Z2 = 0.5 * shift(Z2, P['drift']) + np.sqrt(0.75) * sm(3.0)
        S = rs * shift(S, P['drift']) + np.sqrt(1 - rs ** 2) * sm(SLOW_SIG)
        thr = thr0 - P['a'] * S
        amt = 1 + m * np.exp(P['b'] * S) * (-np.log(np.maximum(1 - norm.cdf(Z2), 1e-6)))
        out.append(np.where(Z > thr, amt, 0.0))
    R = np.array(out[60:], dtype=np.float32)
    target = P['ann'] if ann_map is None else ann_map
    row_mean = R.sum(0).mean(1, keepdims=True)                       # 行ごとの年降水(列平均)を目標に合わせる
    R *= (np.broadcast_to(P['ann'], (H, 1)) / np.maximum(row_mean, 1e-6))[None]
    if ann_map is not None:
        R *= (ann_map / np.maximum(ann_map.mean(1, keepdims=True), 1e-6))[None]   # 地域差(列ごとの違い)を乗せる
    return (R, np.array(lat_series)) if return_latent else R
