"""陸の毎日の雨を、風上の海の雨と距離から出す(11-30 ユーザー「組み込んで」・採用中の案=確定ではない)。
考え方: 陸の「降りやすさの場」を、風上の海の場(数日前)と陸の中の場の混合にする。混ぜる割合は海からの距離で減る(約1300kmで1/e)。遅れは1日あたり約900km。
使い方: from land_couple import world_rain ; rain,info = world_rain(lat, land, T, seed)   # land=陸のTrue/False(行×列)
数字は手決め(地球の毎日のデータで結びつきを見て置いた): L_KM=1300, LAG_KM=900。陸の中の場=ocean_lat.ANCHOR_LAND。"""
import numpy as np, json, os
from scipy.ndimage import distance_transform_edt, uniform_filter1d, gaussian_filter
from ocean_lat import ocean_daily_lat, ANCHOR, ANCHOR_LAND
L_KM, LAG_KM, MAX_STEPS = 1300.0, 900.0, 60
def upwind(lat, land, cell_deg):
    """各陸マスから風上へたどって最初の海マス(列を回る)。東風(<30度・>60度)の風上=東、西風(30〜60度)の風上=西。"""
    H, W = land.shape; up_dir = np.where((np.abs(lat) >= 30) & (np.abs(lat) < 60), -1, 1)
    kmx = 111.0 * cell_deg * np.cos(np.deg2rad(lat)); ii, jj, ui, uj, dist = [], [], [], [], []
    NI, NJ = distance_transform_edt(land, return_indices=True)[1]
    for i in range(H):
        for j in np.where(land[i])[0]:
            for k in range(1, MAX_STEPS + 1):
                j2 = (j + up_dir[i] * k) % W
                if not land[i, j2]: ii.append(i); jj.append(j); ui.append(i); uj.append(j2); dist.append(k * max(kmx[i], 20.0)); break
            else:    # 風上に海が遠く見つからない内陸: 一番近い海を使い、距離は上限(結びつきはほぼ切れる)。これを落とすと内陸の行だけ補正されず横縞になる
                ii.append(i); jj.append(j); ui.append(NI[i, j]); uj.append(NJ[i, j]); dist.append(MAX_STEPS * max(kmx[i], 20.0))
    return [np.array(a) for a in (ii, jj, ui, uj, dist)]
# 陸の雨の水準(前後9日の平均)=地球の答えとデータの対応から出した簡単な式(land_level_coef.json・定数4個+切片)。
# 地球の陸で、緯度・季節・近い海の雨・風上の海の雨・海からの距離・標高を試し、効いたのはこの4項だけ(経度ブロックを外して検証 R2=0.65)。
COEF = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'land_level_coef.json')))
def _msmooth(A, mask, sig):
    """mask=Trueの所だけで重み付き平均してなめらかにする(A: (H,W)または(T,H,W))。島や海岸で値を分けない。"""
    w = gaussian_filter(mask.astype(np.float32), sig, mode=('nearest', 'wrap')); w = np.maximum(w, 1e-3)
    if A.ndim == 2: return gaussian_filter(np.where(mask, A, 0).astype(np.float32), sig, mode=('nearest', 'wrap')) / w
    return np.stack([gaussian_filter(np.where(mask, a, 0).astype(np.float32), sig, mode=('nearest', 'wrap')) / w for a in A])
SM = 3.0    # 渡す値のなめらか化(マス。約170km)
def level_target(Ro, land, ii, jj, ui, uj, dist):
    """陸の雨の水準(mm/日・前後9日の平均)を、海の雨(同じ世界の海のシミュレーター)と距離から出す。
    海の雨・距離の減りは、先に空間でなめらかにしてから渡す(行ごと・島ごとに値が飛んで横縞になるのを防ぐ)。"""
    Om = _msmooth(np.log1p(uniform_filter1d(Ro, 19, axis=0, mode='wrap')), ~land, SM)       # 海の雨の水準(対数)=海だけでなめらか
    ix = distance_transform_edt(land, return_indices=True)[1]; ni, nj = ix[0][ii, jj], ix[1][ii, jj]  # 一番近い海
    decF = np.zeros(land.shape, np.float32); decF[ii, jj] = np.exp(-np.minimum(dist, 4000.0) / L_KM)
    mk = np.zeros(land.shape, bool); mk[ii, jj] = True; decF = _msmooth(decF, mk, SM)         # 距離の減りも陸の中でなめらか
    near = Om[:, ni, nj]; up = Om[:, ui, uj]; dec = decF[ii, jj][None]
    pred = COEF['切片'] + COEF['近い海の雨'] * near + COEF['風上の海の雨×距離の減り'] * up * dec + COEF['近い海の雨×距離の減り'] * near * dec + COEF['海からの距離の減り'] * dec
    return np.expm1(np.clip(pred, 0, 4))
def world_rain(lat, land, T=365, seed=0, level=True):
    H, W = land.shape; cell = 180.0 / H
    Ro, Zo = ocean_daily_lat(lat, W, T, seed, return_latent=True)                # 海(全域): 雨と、降りやすさの場
    ii, jj, ui, uj, dist = upwind(lat, land, cell)
    rho = np.exp(-dist / L_KM); tau = np.round(dist / LAG_KM).astype(int)
    def hook(t, Z):
        Zm = Z.copy(); tt = np.maximum(t - tau, 0)
        Zm[ii, jj] = rho * Zo[tt, ui, uj] + np.sqrt(1 - rho ** 2) * Z[ii, jj]    # 平均0・標準偏差1のまま混ぜる
        return Zm
    Rl = ocean_daily_lat(lat, W, T, seed + 1, A=ANCHOR_LAND, hook=hook)           # 陸: 混ぜた場で雨の日を決める
    if level:    # 陸の雨の高さ(水準)を、式で出した値に合わせる(日々の形はそのまま)
        Tt = level_target(Ro, land, ii, jj, ui, uj, dist); cur = uniform_filter1d(Rl, 19, axis=0, mode='wrap')[:, ii, jj]
        f = np.clip(Tt / np.maximum(cur, 0.05), 0.1, 10.0)
        # 入力(海の雨・距離の減り)は level_target でなめらかにしてあるので、水準の合わせは各マスで直接行う(平滑で補正を鈍らせない)
        Rl = Rl.copy(); Rl[:, ii, jj] *= f
    return np.where(land[None], Rl, Ro).astype(np.float32), dict(ii=ii, jj=jj, ui=ui, uj=uj, dist=dist, Ro=Ro)
