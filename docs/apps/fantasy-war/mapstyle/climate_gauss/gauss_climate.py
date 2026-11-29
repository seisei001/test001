# 気候(雨)の簡易版・やり直し(11-30 ユーザー指示「全てをやり直し。計算で近似させるのではなく、近似する正規分布からガウスを使ってそれらしさを出す。似ていればいい」)。
# 方針: 地球に合わせ込まない。手で決めた少数の正規分布(山)と乱数(ガウス)だけで「それらしい」雨を作る。数字は目分量の【仮】=採用中の案(確定ではない)。旧の複雑な版は ../climate/ に残してある(使わない)。
# 使い方: python3 -I gauss_climate.py <world-data.png> <出力dir> [seed]   → rain_year.png(絵) と gauss_rain.npz(月降水・1年分の日々の雨)
import sys, os, json, numpy as np
from PIL import Image
from scipy import ndimage as ndi
from scipy.special import ndtr, ndtri

# ───── ここが全部。手で決めた数(目分量) ─────
ITCZ_AMP, ITCZ_SHIFT, ITCZ_W = 180.0, 8.0, 10.0
STORM_AMP, STORM_LAT, STORM_W = 90.0, 45.0, 14.0
BASE = 25.0
INLAND_KM, INLAND_MIN = 1200.0, 0.35                 # 海から遠いほど乾く(1200kmで約1/e・最低35%)
BIOME_MULT = {1: 0.15, 2: 0.35, 3: 0.9, 4: 0.7, 5: 1.2, 6: 1.0, 7: 1.6, 8: 1.5, 9: 0.9, 10: 0.6, 11: 0.5, 12: 1.2}   # 群系ごとの乾き・湿り(暑い砂漠は雨が少ない…)
MOUNT = 0.6                                          # 山の風上は増え、風下は減る強さ
FLUCT_SIG, FLUCT_STD = 10.0, 0.5                     # 地域の揺らぎ: 広がり10マス・対数の標準偏差0.5
DAY_SIG, DAY_RHO = 5.0, 0.5                          # 日々の雨: 空間の広がり5マス(約300km)・前日との相関0.5
WET_HALF = 200.0                                     # 月降水がこの値で雨の日が半分(p=月降水/(月降水+200))
ANOM_STD = (0.3, 0.15)                               # 年ごとの異常(干ばつ・多雨): 緯度30度未満0.3・以上0.15(対数の標準偏差)。魔力は含めない
# ─────────────────────────────────────────────

def smooth(rs, shape, sig, extra=()):                  # 空間になめらかなガウス乱数(標準偏差1)。経度は端がつながる
    g = rs.randn(*extra, *shape); ax = (0,) * len(extra) + (sig, sig); g = ndi.gaussian_filter(g, ax, mode=('nearest',) * len(extra) + ('nearest', 'wrap')); return g / g.std()
def main(path, out, seed=1):
    os.makedirs(out, exist_ok=True); rs = np.random.RandomState(seed); a = np.array(Image.open(path)).astype(np.float32); R, G = a[..., 0], a[..., 1]
    h, w = R.shape[0] // 2, R.shape[1] // 2; blk = lambda x: x[:h * 2, :w * 2].reshape(h, 2, w, 2).mean((1, 3)); land = blk(R >= 51) > 0.5; Hm = blk(R) / 2.55; bi = np.round(blk(G)).astype(int)
    lat = 90 - 180 * (np.arange(h) + 0.5) / h; LAT = lat[:, None] * np.ones((1, w)); al = np.abs(LAT)
    dsea = ndi.distance_transform_edt(land) * 57.0                                  # 海までの距離(km。1マス≒57km)
    inland = INLAND_MIN + (1 - INLAND_MIN) * np.exp(-dsea / INLAND_KM); inland = np.where(land, inland, 1.0)
    biome = np.where(land, np.vectorize(lambda b: BIOME_MULT.get(b, 1.0))(bi), 1.0)
    wind = np.where(al < 30, -1, np.where(al < 60, 1, -1)) * np.sign(LAT + 1e-9) * 0 + np.where(al < 30, -1, np.where(al < 60, 1, -1))   # 風の向き(+1=西風=西から東へ、-1=東風)。貿易風=東風・中緯度=西風
    up = np.zeros((h, w)); sh = 3                                                  # 風上3マスとの高さの差(風上より高ければ風上斜面)
    for wd in (1, -1):
        m = wind == wd; Hup = np.roll(Hm, wd * sh, axis=1); up = np.where(m, (Hm - Hup) / 15.0, up)                 # 高さ15で1
    mount = np.exp(MOUNT * np.clip(up, -1.5, 1.5)); mount = np.where(land, mount, 1.0)
    F = np.exp(FLUCT_STD * smooth(rs, (h, w), FLUCT_SIG) - FLUCT_STD ** 2 / 2)           # 地域の揺らぎ(年の平均の分布)
    A = np.exp(np.where(al < 30, ANOM_STD[0], ANOM_STD[1]) * smooth(rs, (h, w), 8) - 0.05)                 # この年の異常係数(干ばつ・多雨)
    P = np.zeros((12, h, w), np.float32)
    for m in range(12):
        cen = ITCZ_SHIFT * np.sin(2 * np.pi * (m + 0.5 - 4) / 12); storm_lat = STORM_LAT - 3 * np.sign(LAT) * np.sin(2 * np.pi * (m + 0.5 - 4) / 12)
        zon = BASE + ITCZ_AMP * np.exp(-0.5 * ((LAT - cen) / ITCZ_W) ** 2) + STORM_AMP * np.exp(-0.5 * ((al - storm_lat) / STORM_W) ** 2)
        Mf = np.exp(0.25 * smooth(rs, (h, w), 6) - 0.03)                                      # 月ごとの小さな揺らぎ
        P[m] = zon * inland * biome * mount * F * A * Mf
    # 毎日の雨: 月降水→雨の日の確率→日々のガウス場(空間になめらか・前日と少し相関)を確率で切る→量=指数分布
    day = np.arange(365) + 0.5; mid = np.array([15.2, 45.5, 74.5, 105, 135.5, 166, 196.5, 227.5, 258, 288.5, 319, 349.5]); idx = np.searchsorted(mid, day) % 12; i0 = (idx - 1) % 12; d0 = (mid[i0] - day) % 365; d1 = (mid[idx] - day) % 365; wg = (d1 / (d0 + d1))[:, None, None]
    Pd = P[i0] * wg + P[idx] * (1 - wg); p = np.clip(Pd / (Pd + WET_HALF), 0.02, 0.92); mean_wet = (Pd / 30.4) / p
    z = np.zeros((365, h, w), np.float32); e = smooth(rs, (h, w), DAY_SIG, (365,)); z[0] = e[0]
    for t in range(1, 365): z[t] = DAY_RHO * z[t - 1] + np.sqrt(1 - DAY_RHO ** 2) * e[t]
    z /= z.std(); wet = ndtr(z) > (1 - p); amt = -np.log(np.clip(1 - ndtr(smooth(rs, (h, w), 3, (365,))), 1e-6, 1)); rain = np.where(wet, 1.0 + amt * np.maximum(mean_wet - 1.0, 0.2), 0.0).astype(np.float16)
    np.savez_compressed(os.path.join(out, 'gauss_rain.npz'), P_month=P, rain_daily=rain, land=land)
    ann = P.sum(0); print('年降水mm(陸と海の緯度帯別平均)/雨の日%(日々の雨 1mm以上)')
    for lo, hi in ((0, 15), (15, 30), (30, 45), (45, 60), (60, 75)):
        mm = (al >= lo) & (al < hi); wl = mm & land; wo = mm & ~land; print(f'  {lo:>2}〜{hi}度  陸 {ann[wl].mean():5.0f}  海 {ann[wo].mean():5.0f}   雨の日 陸 {100 * (rain[:, wl] >= 1).mean():4.1f}%  海 {100 * (rain[:, wo] >= 1).mean():4.1f}%')
    print(f'陸の平均 {ann[land].mean():.0f}mm・海の平均 {ann[~land].mean():.0f}mm')
    import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
    fig, ax = plt.subplots(2, 3, figsize=(18, 8.5)); sh_ = lambda a_, t, c, vm: (ax[a_ // 3, a_ % 3].imshow(np.where(True, c, 0), cmap='YlGnBu', vmin=0, vmax=vm), ax[a_ // 3, a_ % 3].set_title(t), ax[a_ // 3, a_ % 3].axis('off'))
    sh_(0, '年降水(mm)', ann, 2500); sh_(1, '1月の降水(mm)', P[0], 400); sh_(2, '7月の降水(mm)', P[6], 400); sh_(3, '日々の雨 4月10日(mm)', rain[99].astype(float), 40); sh_(4, '日々の雨 7月19日(mm)', rain[199].astype(float), 40)
    ts = ax[1, 2]; 
    for la_, c_ in ((5, 'tab:blue'), (25, 'tab:orange'), (50, 'tab:green')):
        j = np.argmin(np.abs(lat - la_)); ii = np.where(land[j])[0]; i_ = ii[len(ii) // 2] if len(ii) else w // 2; ts.bar(np.arange(120) + {5: 0, 25: 0.0, 50: 0.0}[la_] * 0, rain[:120, j, i_].astype(float), color=c_, alpha=0.6, label=f'緯度{la_}度の1地点(最初の120日)')
    ts.legend(); ts.set_title('1地点の日々の雨(mm)')
    plt.rcParams['font.family'] = ['Noto Sans CJK JP', 'IPAGothic', 'sans-serif']; plt.tight_layout(); plt.savefig(os.path.join(out, 'rain_year.png'), dpi=70)
if __name__ == '__main__': main(sys.argv[1], sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 1)
