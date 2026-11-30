# 世界地図に山の雨を足す。使い方: python3 -I oro_world.py <world-data.png> <world_rain.npz> <出力dir>
# 強さは手で決める(B=0.2)。地球全体の回帰は雑音で薄まり傾き0.026と弱かったが、カスケードとアンデスの横断では向き・位置が合ったため。
import sys, os, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from oro_rain import oro_dev
EARTH = '/home/claude/earthdata/earth05.npz'
B = 0.2
def hp(a, land, s):
    num = gaussian_filter(np.where(land, a, 0), s, mode='wrap'); den = gaussian_filter(land.astype(float), s, mode='wrap'); return a - num / np.maximum(den, 1e-6)
def earth_slope():
    d = np.load(EARTH); z = d['z']; P = d['P'].astype(np.float32); lat = 90 - (np.arange(360) + .5) * .5
    land = ~np.isnan(P[0, 0]); h = np.where(land, np.maximum(z, 0), 0); y = np.log1p(np.nansum(P, axis=1).mean(0))
    dev = oro_dev(h, lat, 55.6); yl = hp(y, land, 6); dl = hp(dev, land, 6); m = land & (np.abs(lat)[:, None] < 65)
    return (yl[m] * dl[m]).sum() / (dl[m] ** 2).sum()
def main(path, rainfile, out):
    os.makedirs(out, exist_ok=True)
    R0 = np.array(Image.open(path))[..., 0].astype(np.float32); h, w = R0.shape[0] // 2, R0.shape[1] // 2
    R = R0[:h*2, :w*2].reshape(h, 2, w, 2).mean((1, 3)); land = R >= 51
    hm = np.where(land, (R - 51) / 204 * 7000, 0); lat = 90 - 180 * (np.arange(h) + .5) / h
    dev = oro_dev(hm, lat, 40000 / w); b = B
    f = np.clip(np.exp(b * dev), 0.25, 2.5); f = np.where(land, f, 1.0)
    d = np.load(rainfile); rain = d['rain'].astype(np.float32); new = rain * f[None]
    np.savez_compressed(os.path.join(out, 'world_rain_oro.npz'), rain=new.astype(np.float16), land=land, factor=f.astype(np.float16))
    import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
    plt.rcParams['font.family'] = ['Noto Sans CJK JP', 'IPAGothic', 'sans-serif']
    fig, ax = plt.subplots(2, 2, figsize=(16, 9.5)); cm = plt.get_cmap('YlGnBu')
    ax[0, 0].imshow(np.where(land, hm, np.nan), cmap='terrain'); ax[0, 0].set_title('標高(m)')
    ax[0, 1].imshow(np.where(land, f, np.nan), cmap='BrBG', norm=__import__('matplotlib.colors',fromlist=['x']).TwoSlopeNorm(1.0, .25, 2.5)); ax[0, 1].set_title('山の雨の倍率(茶=減る・緑=増える)')
    ax[1, 0].imshow(rain.sum(0), cmap=cm, vmin=0, vmax=2500); ax[1, 0].set_title('年降水 山の雨なし')
    ax[1, 1].imshow(new.sum(0), cmap=cm, vmin=0, vmax=2500); ax[1, 1].set_title('年降水 山の雨あり')
    for x in ax.ravel(): x.axis('off')
    plt.tight_layout(); plt.savefig(os.path.join(out, 'oro_world.png'), dpi=70)
    al = np.abs(lat); print('陸の年降水(緯度帯別) なし→あり')
    for lo, hi in ((0, 15), (15, 30), (30, 45), (45, 60), (60, 75)):
        m = ((al >= lo) & (al < hi))[:, None] & land; print('  %d〜%d度  %4.0f → %4.0f mm' % (lo, hi, rain.sum(0)[m].mean(), new.sum(0)[m].mean()))
if __name__ == '__main__': main(*sys.argv[1:4])
