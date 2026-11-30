"""陸の毎日の雨を、風上の海の雨と距離から出す(11-30 ユーザー「組み込んで」・採用中の案=確定ではない)。
考え方: 陸の「降りやすさの場」を、風上の海の場(数日前)と陸の中の場の混合にする。混ぜる割合は海からの距離で減る(約1300kmで1/e)。遅れは1日あたり約900km。
使い方: from land_couple import world_rain ; rain,info = world_rain(lat, land, T, seed)   # land=陸のTrue/False(行×列)
数字は手決め(地球の毎日のデータで結びつきを見て置いた): L_KM=1300, LAG_KM=900。陸の中の場=ocean_lat.ANCHOR_LAND。"""
import numpy as np
from ocean_lat import ocean_daily_lat, ANCHOR, ANCHOR_LAND
L_KM, LAG_KM, MAX_STEPS = 1300.0, 900.0, 60
def upwind(lat, land, cell_deg):
    """各陸マスから風上へたどって最初の海マス(列を回る)。東風(<30度・>60度)の風上=東、西風(30〜60度)の風上=西。"""
    H, W = land.shape; up_dir = np.where((np.abs(lat) >= 30) & (np.abs(lat) < 60), -1, 1)
    kmx = 111.0 * cell_deg * np.cos(np.deg2rad(lat)); ii, jj, ui, uj, dist = [], [], [], [], []
    for i in range(H):
        for j in np.where(land[i])[0]:
            for k in range(1, MAX_STEPS + 1):
                j2 = (j + up_dir[i] * k) % W
                if not land[i, j2]: ii.append(i); jj.append(j); ui.append(i); uj.append(j2); dist.append(k * max(kmx[i], 20.0)); break
    return [np.array(a) for a in (ii, jj, ui, uj, dist)]
def world_rain(lat, land, T=365, seed=0):
    H, W = land.shape; cell = 180.0 / H
    Ro, Zo = ocean_daily_lat(lat, W, T, seed, return_latent=True)                # 海(全域): 雨と、降りやすさの場
    ii, jj, ui, uj, dist = upwind(lat, land, cell)
    rho = np.exp(-dist / L_KM); tau = np.round(dist / LAG_KM).astype(int)
    def hook(t, Z):
        Zm = Z.copy(); tt = np.maximum(t - tau, 0)
        Zm[ii, jj] = rho * Zo[tt, ui, uj] + np.sqrt(1 - rho ** 2) * Z[ii, jj]    # 平均0・標準偏差1のまま混ぜる
        return Zm
    Rl = ocean_daily_lat(lat, W, T, seed + 1, A=ANCHOR_LAND, hook=hook)           # 陸: 混ぜた場で雨の日を決める
    return np.where(land[None], Rl, Ro).astype(np.float32), dict(ii=ii, jj=jj, ui=ui, uj=uj, dist=dist, Ro=Ro)
