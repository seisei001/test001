"""陸の毎日の雨(作り直し 11-30 ユーザー「根本を見直して」・採用中の案=確定ではない)。
旧方式は「同じ行を風上へ最大60マス探して海に当たったマスだけ結びつける」で、内陸の約3分の2(この世界地図)が未結合のまま縞になった。
新方式: 海の影響を『風下へ運ぶ』。各マスは風上の隣のマスの値を受け取り、距離で減らす。探さない・上限なし・全マスが同じ仕組み。
  ①降りやすさの場(日々): 海の場を風下へ運んで減らした値(=海の場×r。r=exp(-距離/1300km))に、そのマス自身の独立な場を sqrt(1-r²) 倍して足す(分散1のまま)。
    ※最初は運びながら自分の場も混ぜたが、隣り合う自分の場は相関しているため分散が1を超え、雨の日が増えすぎた。海の場だけを運ぶのが正しい。
 ②雨の水準(前後9日の平均): 海の雨の水準を運んで減らし、地球で出した式(land_level_coef.json)に入れる。"""
import numpy as np, json, os
from scipy.ndimage import distance_transform_edt, uniform_filter1d
from ocean_lat import ocean_daily_lat, ANCHOR, ANCHOR_LAND
from land_couple import _msmooth, COEF, L_KM, SM
from ocean_flow import coast_factor
import curtain as _cu
from planet import KM_PER_DEG   # 星の大きさ(地表の距離)
def _geom(lat, cell_deg, up=None):
    if up is None: up = np.where((np.abs(lat) >= 30) & (np.abs(lat) < 60), -1, 1)   # 風上の向き(-1=西が風上)。up を渡すと大気シミュレーターの基本風(wind_base.up_table)を使う
    km = np.maximum(KM_PER_DEG * cell_deg * np.cos(np.deg2rad(lat)), 20.0); return up, np.exp(-km / L_KM)
def _sweep(X, land, up, upd_fn):
    """風下へ1マスずつ渡す。向きごとに行をまとめ、世界は東西につながっているので2周する。up=(H,)の行ごとの向き、または(H,W)のマスごとの向き(月ごとの風の場=12-04 風の統合)。"""
    H, W = land.shape; cellwise = (np.ndim(up) == 2)
    for ud in (-1, 1):
        if not cellwise:
            rows = np.where(up == ud)[0]
            if len(rows) == 0: continue
        order = range(W) if ud == -1 else range(W - 1, -1, -1)
        for _ in range(2):
            for j in order:
                jl = (j + ud) % W
                if cellwise:
                    rr = np.where(land[:, j] & (up[:, j] == ud))[0]
                    if len(rr): X[..., rr, j] = upd_fn(X[..., rr, jl], rr, j)
                else:
                    m = land[rows, j]
                    if m.any(): X[..., rows[m], j] = upd_fn(X[..., rows[m], jl], rows[m], j)
    return X
def carry_decay(A, land, lat, cell_deg, up=None):
    """海の値Aを風下へ運び、1マスごとに d 倍に減らす(陸の値=海の値×距離の減り)。"""
    up, d = _geom(lat, cell_deg, up); X = np.where(land, 0, A).astype(np.float32)
    return _sweep(X, land, up, lambda prev, r, j: prev * d[r])
FREQ_BETA = float(__import__('os').environ.get('RAINFREQ', '0.5'))
def _freq_shift(annual, season, land, T):
    """雨の日の数も水準に合わせる(12-05): 雨の多い所・多い季節ほど雨の日が多い(地球: 雨の日の割合は降水量の約0.6乗)。
    降りやすさの場に β×log(水準の比) を足す。比=その場所の年降水÷同じ緯度の陸の平均(対数)×その日の季節の倍率。量は最後に年降水へ合わせ直すので年の合計は同じ。"""
    if FREQ_BETA <= 0 or (annual is None and season is None): return None
    la = np.zeros(land.shape, np.float32)
    if annual is not None:
        lg = np.log(np.maximum(annual, 1.0)).astype(np.float32); rmn = np.array([lg[i][land[i]].mean() if land[i].any() else 0.0 for i in range(land.shape[0])], np.float32)
        la = np.where(land, np.clip(lg - rmn[:, None], -3, 3), 0.0).astype(np.float32)
    ls = None if season is None else np.where(land[None], np.log(np.maximum(season, 1e-3)), 0.0).astype(np.float32)
    return lambda d: FREQ_BETA * (la + (0 if ls is None else ls[d % ls.shape[0]]))
def world_rain(lat, land, T=365, seed=0, level=True, annual=None, up_month=None, season=None, wind_amount=None):
    """annual: (H,W)の年降水(mm)を渡すと、雨の水準はそれに従う(幕の方式)。None なら地球で当てた式(海の雨+距離)。"""
    H, W = land.shape; cell = 180.0 / H
    Ro, Zo = ocean_daily_lat(lat, W, T, seed, ann_map=coast_factor(land, lat, cell), return_latent=True)   # 岸に近い海ほど雨が多い(地球で測った)
    if up_month is None:
        r = carry_decay(np.ones((H, W), np.float32), land, lat, cell); r = np.where(land, r, 1.0)     # 海の場が残る割合
        Zc = carry_decay(Zo, land, lat, cell)                                                          # 風下へ運んだ海の場(減らし済み)
        Rl = ocean_daily_lat(lat, W, T, seed + 1, A=ANCHOR_LAND, hook=lambda t, Z: Zc[t] + np.sqrt(np.maximum(1 - r ** 2, 0)) * Z)
    else:        # 月ごとに運ぶ向きが違う(大気シミュレーターの基本風)
        mo = np.array([int(((t - 60) % 365) // 30.5) % 12 for t in range(Zo.shape[0])])
        rm = [np.where(land, carry_decay(np.ones((H, W), np.float32), land, lat, cell, up_month[m]), 1.0) for m in range(12)]
        Zc = np.zeros_like(Zo)
        for m in range(12):
            ix = np.where(mo == m)[0]
            if len(ix): Zc[ix] = carry_decay(Zo[ix], land, lat, cell, up_month[m])
        r = rm[0]
        if wind_amount is not None:   # 月ごとの風で、海から運ばれる雨の量が変わる(wind_amount=雨のうち海由来の取り分κ。残り1−κは陸の蒸発の還元で風向きに依らない)
            RM = np.stack(rm); mean = RM.mean(0, keepdims=True); WM = np.where(mean > 1e-3, (1 - wind_amount) + wind_amount * RM / np.maximum(mean, 1e-3), 1.0).astype(np.float32)
            md = np.array([int((d % 365) // 30.5) % 12 for d in range(T)]); wd = WM[md]
            season = wd if season is None else season * wd
            season = season / np.maximum(season.mean(0, keepdims=True), 1e-6)
        dZ = _freq_shift(annual, season, land, T)
        Rl = ocean_daily_lat(lat, W, T, seed + 1, A=ANCHOR_LAND, hook=lambda t, Z: Zc[t] + np.sqrt(np.maximum(1 - rm[mo[t]] ** 2, 0)) * Z + (0 if dZ is None else dZ((t - 60) % T)))
    if level:
        if annual is not None:     # 雨の水準=年降水(幕の方式)÷365。時間では一定(季節は未実装)
            Tt = (annual / 365.0).astype(np.float32)[None]
        else:
            Om = _msmooth(np.log1p(uniform_filter1d(Ro, 19, axis=0, mode='wrap')), ~land, SM)          # 海の雨の水準(対数)
            upd = _msmooth(carry_decay(Om, land, lat, cell), land, SM)                                  # 風下へ運んだ海の雨×距離の減り
            dec = _msmooth(carry_decay(np.ones((H, W), np.float32), land, lat, cell), land, SM)
            ix = distance_transform_edt(land, return_indices=True)[1]; near = _msmooth(Om[:, ix[0], ix[1]], land, 2 * SM)       # 一番近い海(区画ごとに一定になる境目を消すため、陸の中でなめらかに)
            pred = COEF['切片'] + COEF['近い海の雨'] * near + COEF['風上の海の雨×距離の減り'] * upd + COEF['近い海の雨×距離の減り'] * near * dec[None] + COEF['海からの距離の減り'] * dec[None]
            Tt = np.expm1(np.clip(pred, 0, 4))
        if annual is not None and season is not None:     # 月ごとの水準(気温から: 空気が含める水蒸気の量)。season=(T,H,W)の倍率・年平均1(年の合計は保つ)
            Rl = np.where(land[None], Rl * (season ** (1 - 0.6 * (FREQ_BETA > 0)) if FREQ_BETA > 0 else season), Rl)   # 季節の一部(約6割)は雨の日の数で出る=量は残りだけ
        if annual is not None:     # 年の平均を目標に合わせる(19日ごとに合わせると、乾いた所で目標に届かず雨の日も減る)
            f = np.clip(Tt[0] / np.maximum(Rl.mean(0), 0.01), 0.02, 50.0).astype(np.float32)[None]
        else:
            cur = uniform_filter1d(Rl, 19, axis=0, mode='wrap')
            f = np.clip(Tt / np.maximum(cur, 0.05), 0.1, 10.0).astype(np.float32)
        Rl = np.where(land[None], Rl * f, Rl)
    return np.where(land[None], Rl, Ro).astype(np.float32), dict(Ro=Ro)
