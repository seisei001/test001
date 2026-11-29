# 世界地図の海に毎日の雨を降らせる(ocean_lat.py の使用例)。使い方: python3 -I ocean_world.py <world-data.png> <出力dir> [seed]
import sys, os, numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ocean_lat import ocean_daily_lat
def main(path, out, seed=1):
    os.makedirs(out, exist_ok=True); a = np.array(Image.open(path)).astype(np.float32); R = a[..., 0]
    h, w = R.shape[0] // 2, R.shape[1] // 2; land = (R[:h*2, :w*2].reshape(h, 2, w, 2).mean((1, 3)) >= 51)
    lat = 90 - 180 * (np.arange(h) + 0.5) / h; rain = ocean_daily_lat(lat, w, 365, seed)      # 1マス≒0.51度なので塊の大きさは約2倍の見え方(要調整)
    rain[:, land] = np.nan; np.savez_compressed(os.path.join(out, 'ocean_rain.npz'), rain=rain.astype(np.float16), land=land)
    import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
    plt.rcParams['font.family'] = ['Noto Sans CJK JP', 'IPAGothic', 'sans-serif']
    fig, ax = plt.subplots(1, 3, figsize=(18, 4.6)); cm = plt.get_cmap('YlGnBu').copy(); cm.set_bad('#c9b88a')
    ax[0].imshow(np.nansum(rain, 0), cmap=cm, vmin=0, vmax=2500); ax[0].set_title('海の年降水(mm)・茶=陸')
    ax[1].imshow(rain[100], cmap=cm, vmin=0, vmax=40); ax[1].set_title('海の日々の雨 4月11日(mm)'); ax[2].imshow(rain[280], cmap=cm, vmin=0, vmax=40); ax[2].set_title('海の日々の雨 10月8日(mm)')
    for x in ax: x.axis('off')
    plt.tight_layout(); plt.savefig(os.path.join(out, 'ocean_rain.png'), dpi=75)
    print('海の年降水(緯度帯別 mm) / 雨の日%')
    al = np.abs(lat)
    for lo, hi in ((0, 15), (15, 30), (30, 45), (45, 60), (60, 75)):
        m = ((al >= lo) & (al < hi))[:, None] & ~land; print(f'  {lo}〜{hi}度  {np.nansum(rain[:, m], 0).mean():5.0f}mm  {100*(rain[:, m] >= 1).mean():4.1f}%')
if __name__ == '__main__': main(sys.argv[1], sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 1)
