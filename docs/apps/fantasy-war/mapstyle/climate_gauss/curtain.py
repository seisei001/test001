"""湿気の幕(試作・案 12-01 ユーザー発案)。幕の総量だけを持ち、山を登るたびに登った高さに応じて削り、削った分を雨にする。削られた残りは下へ降りて先へ進む(厚みは持たない)。
 海から各マスへ、「平らな距離の減り c0 × 距離(km)」+「登った高さ(km)× a」の合計が最小の道(全方向)を選ぶ。下りは何も削らない。
 幕の残り M = exp(−その合計)。そのマスで削られた量 = 道の1つ前のM − そのマスのM。 雨(年)= 供給(緯度)× 削られた量 ÷ 平らな陸で1マス進む時に削られる量。
 砂漠は、幕を使い切った所に必然的にできる。"""
import numpy as np
from scipy.ndimage import gaussian_filter
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra
from planet import KM_PER_DEG   # 星の大きさ(地表の距離)
SUP_LAT = ([7.5, 15, 22.5, 30, 38, 50, 65, 75], [1550, 1050, 480, 650, 1100, 1100, 450, 330])   # 海の年降水(手で置いた値)
def wind_toward(lat):
    """緯度の帯の風向き(吹いていく向き。東=+x・北=+y)。0〜30度=北東風(貿易風)・30〜60度=南西風(偏西風)・60度以上=東風。南半球は南北を反転。帯の境は±5度でなめらか。PWG説明書(MIT)の帯の考え方と同じ。"""
    a = np.abs(lat); sg = np.where(lat >= 0, 1.0, -1.0)
    def sm(x, c): return np.clip((x - (c - 5)) / 10.0, 0, 1)
    t1, t2 = sm(a, 30), sm(a, 60)
    ux = -0.90 * (1 - t1) + 0.93 * t1 * (1 - t2) + -0.90 * t2
    vy = (-0.43 * (1 - t1) + 0.36 * t1 * (1 - t2) + -0.43 * t2) * sg
    n = np.maximum(np.hypot(ux, vy), 0.3); return ux / np.hypot(ux, vy), vy / np.hypot(ux, vy), n
def curtain_rain(land, h_m, lat, cell_deg, c0=0.0008, a=0.5, sig_cells=1.0, wind_k=0.0, wind=None, vapor=None, sea_src=None):
    # sea_src: 海の各マスの湿気の元の強さ(0〜1・最大の海=1との比。海面水温と海氷から=項目3 12-04)。None=全部の海が同じ強さ(従来)
    # vapor: 陸の各マスの水蒸気の元の強さ(0〜1。海=1との比。湖・蒸発する土地)。None=従来(海だけが元)
    H, W = land.shape; N = H * W; cell_km = KM_PER_DEG * cell_deg
    G = gaussian_filter(np.where(land, h_m, 0) / 1000.0, sig_cells, mode=('nearest', 'wrap')) if sig_cells > 0 else np.where(land, h_m, 0) / 1000.0
    ii, jj = np.mgrid[0:H, 0:W]; kmx = np.maximum(KM_PER_DEG * cell_deg * np.cos(np.deg2rad(lat)), 5.0)
    rows, cols, wts = [], [], []
    for di, dj in ((-1, -1), (-1, 0), (-1, 1), (0, -1), (0, 1), (1, -1), (1, 0), (1, 1)):
        i2 = ii + di; j2 = (jj + dj) % W; ok = (i2 >= 0) & (i2 < H) & land[np.clip(i2, 0, H - 1), j2]        # 行き先は陸だけ
        i2c = np.clip(i2, 0, H - 1); dist = np.sqrt((di * cell_km) ** 2 + (dj * kmx[ii]) ** 2)
        if wind_k:
            if wind is None: wx, wy, _ = wind_toward(lat); wxg, wyg = wx[ii], wy[ii]
            else: wxg, wyg = wind                                                      # 各マスの風(地球の実測など。単位=向きのみ or 強さ込み)
            ex = dj * kmx[ii]; ey = -di * cell_km        # 進む向き(東・北)
            cosv = (ex * wxg + ey * wyg) / np.maximum(dist, 1e-9)                      # +1=風下へ進む
            fac = np.clip(1.0 - wind_k * cosv, 0.15, 3.0)
        else: fac = 1.0
        w = c0 * dist * fac + a * np.maximum(G[i2c, j2] - G, 0)
        rows.append((ii * W + jj)[ok]); cols.append((i2c * W + j2)[ok]); wts.append(w[ok])
    ocean = np.where(~land.ravel())[0]
    rows.append(np.full(len(ocean), N)); cols.append(ocean); wts.append(np.full(len(ocean), 1e-12) if sea_src is None else -np.log(np.clip(np.asarray(sea_src, float).ravel()[ocean], 1e-3, 1.0)) + 1e-12)        # 全部の海を出発点にする(強さsなら出発の距離 -ln(s))
    vsrc = np.zeros(N, bool)
    if vapor is not None:                                                                  # 陸の水蒸気の元: 強さsなら、出発点からの距離 -ln(s) で参加(海からの湿気がsを下回る内陸では、この元が優先される)
        v = np.clip(np.asarray(vapor, float).ravel(), 0, 1) * land.ravel(); idx = np.where(v > 0.02)[0]; vsrc[idx] = True
        rows.append(np.full(len(idx), N)); cols.append(idx); wts.append(-np.log(v[idx]) + 1e-12)
    g = coo_matrix((np.concatenate(wts) + 1e-15, (np.concatenate(rows), np.concatenate(cols))), shape=(N + 1, N + 1)).tocsr()
    D, pred = dijkstra(g, directed=True, indices=N, return_predecessors=True)
    D = D[:N]; pred = pred[:N]; M = np.exp(-np.where(np.isfinite(D), D, 50.0))
    Mp = np.where(pred >= 0, np.exp(-np.where(np.isfinite(D[np.clip(pred, 0, N - 1)]) & (pred < N), D[np.clip(pred, 0, N - 1)], 0.0)), 1.0)
    taken = np.maximum(Mp - M, 0); taken[vsrc & (pred == N)] = 0.0; taken = taken.reshape(H, W); ref = 1.0 - np.exp(-c0 * cell_km)
    S = np.interp(np.abs(lat), *SUP_LAT)[:, None]
    return np.where(land, S * taken / ref, 0.0), M.reshape(H, W), G

# ---- 地球の値へ寄せる(ユーザー方針 12-01「定数は最後には地球の値に無理矢理寄せる」)
def to_earth_quantiles_tab(rain, land, lat, tab, win_deg=7.5):
    """to_earth_quantiles と同じ写し方を、地球の地図でなく分位点の表(緯度の絶対値1度ごと×101点)で行う(12-05 確定: アプリは簡易な表だけ持つ)。"""
    H, W = rain.shape; out = np.zeros_like(rain); qs = np.linspace(0, 100, tab.shape[1])
    for i in range(H):
        a = abs(lat[i]); lo, hi = max(a - win_deg, 0), a + win_deg
        mw = (np.abs(lat) >= lo) & (np.abs(lat) <= hi); vals = rain[mw][land[mw]]
        if len(vals) < 10: out[i] = rain[i]; continue
        k = min(int(round(a)), tab.shape[0] - 1); sv = np.sort(vals); r = np.searchsorted(sv, rain[i], side='right') / len(sv) * 100.0
        out[i] = np.interp(r, qs, tab[k])
    return np.where(land, out, 0.0)
def to_earth_quantiles(rain, land, lat, earth_annual, earth_lat, earth_land, win_deg=7.5, nq=101):
    """各緯度で、±win_deg の窓の中の陸の順位を、地球の同じ緯度窓(南北を合わせる)の年降水の分位点へ写す。順位(どこが相対的に多雨か)は幕の結果のまま。"""
    H, W = rain.shape; out = np.zeros_like(rain); qs = np.linspace(0, 100, nq); al_e = np.abs(earth_lat)[:, None] * np.ones_like(earth_annual)
    for i in range(H):
        a = abs(lat[i]); lo, hi = max(a - win_deg, 0), a + win_deg
        mw = (np.abs(lat) >= lo) & (np.abs(lat) <= hi); vals = rain[mw][land[mw]]
        me = earth_land & (al_e >= lo) & (al_e <= hi) & np.isfinite(earth_annual); ev = earth_annual[me]
        if len(vals) < 10 or len(ev) < 10: out[i] = rain[i]; continue
        sv = np.sort(vals); r = np.searchsorted(sv, rain[i], side='right') / len(sv) * 100.0
        out[i] = np.interp(r, qs, np.percentile(ev, qs))
    return np.where(land, out, 0.0)
