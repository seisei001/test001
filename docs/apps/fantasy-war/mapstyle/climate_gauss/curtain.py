"""湿気の幕(試作・案 12-01 ユーザー発案)。幕の総量だけを持ち、山を登るたびに登った高さに応じて削り、削った分を雨にする。削られた残りは下へ降りて先へ進む(厚みは持たない)。
 海から各マスへ、「平らな距離の減り c0 × 距離(km)」+「登った高さ(km)× a」の合計が最小の道(全方向)を選ぶ。下りは何も削らない。
 幕の残り M = exp(−その合計)。そのマスで削られた量 = 道の1つ前のM − そのマスのM。 雨(年)= 供給(緯度)× 削られた量 ÷ 平らな陸で1マス進む時に削られる量。
 砂漠は、幕を使い切った所に必然的にできる。"""
import numpy as np
from scipy.ndimage import gaussian_filter
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra
SUP_LAT = ([7.5, 15, 22.5, 30, 38, 50, 65, 75], [1550, 1050, 480, 650, 1100, 1100, 450, 330])   # 海の年降水(手で置いた値)
def curtain_rain(land, h_m, lat, cell_deg, c0=0.0008, a=0.5, sig_cells=1.0):
    H, W = land.shape; N = H * W; cell_km = 111.0 * cell_deg
    G = gaussian_filter(np.where(land, h_m, 0) / 1000.0, sig_cells, mode=('nearest', 'wrap')) if sig_cells > 0 else np.where(land, h_m, 0) / 1000.0
    ii, jj = np.mgrid[0:H, 0:W]; kmx = np.maximum(111.0 * cell_deg * np.cos(np.deg2rad(lat)), 5.0)
    rows, cols, wts = [], [], []
    for di, dj in ((-1, -1), (-1, 0), (-1, 1), (0, -1), (0, 1), (1, -1), (1, 0), (1, 1)):
        i2 = ii + di; j2 = (jj + dj) % W; ok = (i2 >= 0) & (i2 < H) & land[np.clip(i2, 0, H - 1), j2]        # 行き先は陸だけ
        i2c = np.clip(i2, 0, H - 1); dist = np.sqrt((di * cell_km) ** 2 + (dj * kmx[ii]) ** 2)
        w = c0 * dist + a * np.maximum(G[i2c, j2] - G, 0)
        rows.append((ii * W + jj)[ok]); cols.append((i2c * W + j2)[ok]); wts.append(w[ok])
    ocean = np.where(~land.ravel())[0]
    rows.append(np.full(len(ocean), N)); cols.append(ocean); wts.append(np.full(len(ocean), 1e-12))        # 全部の海を出発点にする
    g = coo_matrix((np.concatenate(wts) + 1e-15, (np.concatenate(rows), np.concatenate(cols))), shape=(N + 1, N + 1)).tocsr()
    D, pred = dijkstra(g, directed=True, indices=N, return_predecessors=True)
    D = D[:N]; pred = pred[:N]; M = np.exp(-np.where(np.isfinite(D), D, 50.0))
    Mp = np.where(pred >= 0, np.exp(-np.where(np.isfinite(D[np.clip(pred, 0, N - 1)]) & (pred < N), D[np.clip(pred, 0, N - 1)], 0.0)), 1.0)
    taken = np.maximum(Mp - M, 0).reshape(H, W); ref = 1.0 - np.exp(-c0 * cell_km)
    S = np.interp(np.abs(lat), *SUP_LAT)[:, None]
    return np.where(land, S * taken / ref, 0.0), M.reshape(H, W), G
