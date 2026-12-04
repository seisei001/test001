# 世界地図の一年の風(土台の表+陸ごとの季節風+ガウスの揺らぎ)。使い方: python3 -I wind_world.py <world-data.png> <出力dir> [seed]
# 出力: world_wind.npz(u・v=(12,72,144) 2.5度格子・月ごと・m/s・東向き/北向きが正・行は北→南・列は経度−180→180)と絵 wind_world.png。
# 土台の表=地球の実測(NCEP 850hPa)から作ったもの(cache/wind_gen_tab.npz)。季節風=大きな陸ごとの夏の低気圧(wind_gen.add_monsoon)。細かいところ=ガウス。雨には影響しない(雨の季節は風に依らないと測定済み)。
import sys, os, numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from wind_gen import generate, add_monsoon, grid_lat
def make_wind(land, seed=1):
    """land=(h,w)bool(世界の陸)。戻り=(wind(2,12,72,144) 2.5度格子・landc(72,144))"""
    h, w = land.shape; ci = np.arange(h) * 72 // h; cj = np.arange(w) * 144 // w; idx = (ci[:, None] * 144 + cj[None, :]).ravel(); n = np.bincount(idx, minlength=72 * 144)
    landc = (np.bincount(idx, weights=land.ravel().astype(float), minlength=72 * 144) / np.maximum(n, 1)).reshape(72, 144) >= 0.5
    tab = dict(np.load(os.path.join(HERE, 'cache', 'wind_gen_tab.npz'), allow_pickle=True)); wind = generate(tab, landc, seed); wind, gain = add_monsoon(wind, landc); return wind, landc, gain
def up_from_wind(wind, h, w):
    """風の場(2,12,72,144)→雨を運ぶ向き (12,h,w)の±1(西風=風上は西=-1・弱い風(<0.5m/s)は東風側)。世界の格子へは最近傍"""
    ci = np.arange(h) * 72 // h; cj = np.arange(w) * 144 // w; u = wind[0][:, ci][:, :, cj]; return np.where(u > 0.5, -1, 1).astype(int)
def main(path, out, seed=1):
    os.makedirs(out, exist_ok=True); R = np.array(Image.open(path))[..., 0].astype(np.float32)
    h, w = R.shape[0] // 2, R.shape[1] // 2; land = R[:h*2, :w*2].reshape(h, 2, w, 2).mean((1, 3)) >= 51
    wind, landc, gain = make_wind(land, seed)
    np.savez_compressed(os.path.join(out, 'world_wind.npz'), u=wind[0].astype(np.float16), v=wind[1].astype(np.float16), land=landc)
    import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
    plt.rcParams['font.family'] = ['Noto Sans CJK JP', 'IPAGothic', 'sans-serif']; fig, ax = plt.subplots(1, 3, figsize=(18, 4.2)); lat = grid_lat(72); lon = np.arange(144) * 2.5 - 180
    for a, m, ttl in ((ax[0], 0, '1月の風'), (ax[1], 6, '7月の風')):
        a.imshow(np.where(landc, .85, 1.), cmap='Greys', vmin=0, vmax=1.6, extent=[-180, 180, -90, 90]); s = 3; sp = np.hypot(wind[0][m], wind[1][m])
        q = a.quiver(lon[::s], lat[::s], wind[0][m][::s, ::s], wind[1][m][::s, ::s], sp[::s, ::s], cmap='viridis', scale=300, width=0.002); a.set_title(ttl + '(850hPa・m/s)'); a.axis('off')
    ax[2].imshow(np.hypot(wind[0].mean(0), wind[1].mean(0)), cmap='viridis', extent=[-180, 180, -90, 90]); ax[2].set_title('年平均の風速'); ax[2].axis('off')
    plt.tight_layout(); plt.savefig(os.path.join(out, 'wind_world.png'), dpi=70)
    print('風の平均の大きさ(m/s) 1月 %.1f・7月 %.1f / 季節風の大きさ揃え gain u %.3f v %.3f' % (np.hypot(wind[0][0], wind[1][0]).mean(), np.hypot(wind[0][6], wind[1][6]).mean(), *gain))
if __name__ == '__main__': main(sys.argv[1], sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 1)
