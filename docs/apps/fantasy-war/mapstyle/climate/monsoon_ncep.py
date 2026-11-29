# 季節風(モンスーン)の検証用: 地球の月別の地表風(NCEP sig995、2.5度)を、気候シミュレーターと同じ0.5度の格子(360×720。北が先頭・経度-180始まり)へ写して返す。
# 係数の当てはめ・検証用(世界地図の計算には使わない)。使い方: from monsoon_ncep import load_ncep; U,V = load_ncep()  (m/s、東向き・北向きが正、形(12,360,720))
import os, numpy as np
from scipy import ndimage as ndi
ED = '/home/claude/earthdata'
CACHE = '/tmp/claude-0/-home-claude/1cd05bc6-9ed2-5956-b484-3fece23bc169/scratchpad/monsoon/ncep05.npz'
def load_ncep():
    if os.path.exists(CACHE):
        d = np.load(CACHE); return d['U'], d['V']
    import xarray as xr
    h, w = 360, 720
    lat = 90 - 180 * (np.arange(h) + 0.5) / h
    ly = np.interp(lat, np.linspace(90, -90, 73)[::-1], np.arange(73)[::-1])
    lon = -180 + 0.5 * (np.arange(w) + 0.5); lx = (lon % 360.0) / 2.5
    yy, xx = np.meshgrid(ly, lx, indexing='ij'); out = []
    for nm in ('uwnd', 'vwnd'):
        v = xr.open_dataset(f'{ED}/{nm}.nc', decode_times=False)[nm].values.astype(np.float32)
        out.append(np.stack([ndi.map_coordinates(v[m], [yy, xx], order=1, mode='grid-wrap') for m in range(12)]))
    os.makedirs(os.path.dirname(CACHE), exist_ok=True); np.savez_compressed(CACHE, U=out[0], V=out[1]); return out[0], out[1]
if __name__ == '__main__':
    U, V = load_ncep(); print(U.shape, float(U.mean()), float(np.hypot(U, V).mean()))
