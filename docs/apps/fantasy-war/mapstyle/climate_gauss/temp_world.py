"""世界地図(sp31)への気温+海氷の生成。使い方: python3 -I temp_world.py <world-data.png> <出力dir> [seed]
粗い格子(地球と同じ2.5度)で temp_sim.simulate を動かし、細かい格子(約0.51度)へ補間。海氷は細かい陸海で判定し直す。"""
import os, sys, numpy as np
from PIL import Image
from scipy.ndimage import zoom, uniform_filter, uniform_filter1d
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import temp_sim as ts
S = '/tmp/claude-0/-home-claude/1cd05bc6-9ed2-5956-b484-3fece23bc169/scratchpad/wind/'
def generate(land, hm, lat, seed=1):
    """陸海(land)・標高m(hm)・緯度から、365日の気温(日,H,W)と海氷を返す"""
    h, w = land.shape
    _tp = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'cache', 'temp_tables.pkl')   # 表は地球から(保存済みを使う・無ければ地球のデータから作る)
    if os.path.exists(_tp): import pickle; T = pickle.load(open(_tp, 'rb'))
    else: W = np.load(S + 'w1.npz'); Z = np.load(S + 'temp1.npz'); T = ts.build_tables(W['land'], Z['h'], W['lat'])
    Hc, Wc = 73, 144; lc = 90 - np.arange(Hc) * 2.5                                                          # 粗い格子(地球と同じ)
    f = h // Hc if h % Hc == 0 else None
    ry = np.minimum((np.arange(Hc) * 2.5 + 1.25) / 180 * h, h - 1).astype(int); rx = (np.arange(Wc) * 2.5 + 1.25) / 360 * w
    # 粗い格子のマスごとに、細かいマスの平均(陸の割合≥0.5を陸・標高は陸の平均)
    yb = np.clip(np.round((90 - lc) / 180 * h - 0.5).astype(int), 0, h - 1)
    def blk(a):
        o = np.zeros((Hc, Wc), np.float32)
        for i in range(Hc):
            y0 = max(yb[i] - 2, 0); y1 = min(yb[i] + 3, h)
            for j in range(Wc):
                x0 = int(j * w / Wc); x1 = max(int((j + 1) * w / Wc), x0 + 1); o[i, j] = a[y0:y1, x0:x1].mean()
        return o
    lcoarse = blk(land.astype(np.float32)) >= 0.5; hcoarse = np.where(lcoarse, blk(hm * land) / np.maximum(blk(land.astype(np.float32)), 1e-3), 0.0)
    Tm, _ = ts.simulate(T, lcoarse, hcoarse, lc, 365, seed)
    # 細かい格子へ補間(緯度・経度の直線・経度は周期)
    Tp = np.concatenate([Tm[..., -1:], Tm, Tm[..., :1]], 2)
    yy = (90 - lat) / 2.5; xx = (np.arange(w) + 0.5) / w * Wc + 0.5 - 0.5; xx = (np.arange(w) + 0.5) * Wc / w - 0.5 + 1
    from scipy.ndimage import map_coordinates
    Y, X = np.meshgrid(np.clip(yy, 0, Hc - 1), xx, indexing='ij')
    Tf = np.stack([map_coordinates(Tp[d], [Y, X], order=1, mode='nearest') for d in range(365)]).astype(np.float32)
    Hup = np.stack([map_coordinates(np.concatenate([hcoarse[:, -1:], hcoarse, hcoarse[:, :1]], 1), [Y, X], order=1, mode='nearest')]).astype(np.float32)[0]
    Tf += ts.LAPSE * (hm - Hup)[None] / 1000 * land[None]            # 細かい標高の差を補正
    lf = uniform_filter(land.astype(float), size=(12, 12), mode=('nearest', 'wrap'))         # 周り約±6度(2.5度の5×5と同じ広がり)
    Ts = uniform_filter1d(Tf, 31, axis=0, mode='wrap')
    ice = (Ts <= (-1.0 + 10.0 * lf)[None]) & (~land)[None] & (np.abs(lat) >= 45)[None, :, None]
    Ap = np.concatenate([ts.LAST_AZ[:12, :, -1:], ts.LAST_AZ[:12], ts.LAST_AZ[:12, :, :1]], 2)   # 月ごとの気温の異常(標準化)を細かい格子へ(項目8)
    generate.last_az = np.stack([map_coordinates(Ap[m], [Y, X], order=1, mode='nearest') for m in range(12)]).astype(np.float32)
    return Tf, ice
def generate_month(land, hm, lat, seed=1):
    """generate と同じ格子の作り方で、月ごとの中心と分散だけを返す(毎日は作らない・12-06)。
    戻り dict: T_mean(12,h,w)・T_sd_day(12,h,w)・T_sd_mon(12,h,w)・T_rho_mon(h,w)・sea_ice(12,h,w)"""
    h, w = land.shape
    import pickle; T = pickle.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'cache', 'temp_tables.pkl'), 'rb'))
    Hc, Wc = 73, 144; lc = 90 - np.arange(Hc) * 2.5
    yb = np.clip(np.round((90 - lc) / 180 * h - 0.5).astype(int), 0, h - 1)
    def blk(a):
        o = np.zeros((Hc, Wc), np.float32)
        for i in range(Hc):
            y0 = max(yb[i] - 2, 0); y1 = min(yb[i] + 3, h)
            for j in range(Wc):
                x0 = int(j * w / Wc); x1 = max(int((j + 1) * w / Wc), x0 + 1); o[i, j] = a[y0:y1, x0:x1].mean()
        return o
    lcoarse = blk(land.astype(np.float32)) >= 0.5; hcoarse = np.where(lcoarse, blk(hm * land) / np.maximum(blk(land.astype(np.float32)), 1e-3), 0.0)
    C, DS, MS, MR = ts.monthly(T, lcoarse, hcoarse, lc, seed)
    from scipy.ndimage import map_coordinates
    yy = (90 - lat) / 2.5; xx = (np.arange(w) + 0.5) * Wc / w - 0.5 + 1
    Y, X = np.meshgrid(np.clip(yy, 0, Hc - 1), xx, indexing='ij')
    pad = lambda a: np.concatenate([a[..., -1:], a, a[..., :1]], -1)
    up = lambda a: map_coordinates(pad(a), [Y, X], order=1, mode='nearest')
    Tm = np.stack([up(C[m]) for m in range(12)]); Hup = up(hcoarse)
    Tm += ts.LAPSE * (hm - Hup)[None] / 1000 * land[None]
    lf = uniform_filter(land.astype(float), size=(12, 12), mode=('nearest', 'wrap'))
    ice = (Tm <= (-1.0 + 10.0 * lf)[None]) & (~land)[None] & (np.abs(lat) >= 45)[None, :, None]   # 海の凍結(31日平均の代わりに月平均)
    return dict(T_mean=Tm.astype(np.float32), T_sd_day=np.stack([up(DS[m]) for m in range(12)]).astype(np.float32), T_sd_mon=np.stack([up(MS[m]) for m in range(12)]).astype(np.float32),
                T_rho_mon=up(MR).astype(np.float32), sea_ice=ice)
def main(path, out, seed=1):
    os.makedirs(out, exist_ok=True); R = np.array(Image.open(path))[..., 0].astype(np.float32)
    h, w = R.shape[0] // 2, R.shape[1] // 2; Rm = R[:h*2, :w*2].reshape(h, 2, w, 2).mean((1, 3)); land = Rm >= 51
    from planet import height_m; hm = np.where(land, np.maximum(height_m(R, R >= 51, land.shape), 0), 0.0); lat = 90 - 180 * (np.arange(h) + 0.5) / h
    Tf, ice = generate(land, hm, lat, seed)
    np.savez_compressed(os.path.join(out, 'world_temp.npz'), T=Tf.astype(np.float16), ice=ice, land=land); np.save(os.path.join(out, 'world_temp_az.npy'), generate.last_az.astype(np.float16))
    import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
    plt.rcParams['font.family'] = ['Noto Sans CJK JP', 'IPAGothic', 'sans-serif']
    fig, ax = plt.subplots(2, 3, figsize=(18, 7.6))
    ax[0, 0].imshow(Tf.mean(0), cmap='RdYlBu_r', vmin=-30, vmax=30); ax[0, 0].set_title('年平均気温(℃)')
    for k, (d, nm) in enumerate(((15, '1月16日'), (196, '7月16日'))):
        ax[0, k + 1].imshow(Tf[d], cmap='RdYlBu_r', vmin=-40, vmax=40); ax[0, k + 1].set_title('日平均気温 ' + nm)
    for k, (d, nm) in enumerate(((15, '1月16日'), (196, '7月16日'))):
        img = np.where(ice[d], 2, np.where(land, 1, 0)); ax[1, k].imshow(img, cmap=matplotlib.colors.ListedColormap(['#3b6fa8', '#b8a77a', '#ffffff']), vmin=0, vmax=2, interpolation='nearest'); ax[1, k].set_title('海氷(白)・陸(灰) ' + nm)
    ax[1, 2].imshow(Tf[100] - Tf[99], cmap='coolwarm', vmin=-8, vmax=8); ax[1, 2].set_title('前日との差 4月10→11日(日々の揺らぎ)')
    for x in ax.ravel(): x.axis('off')
    plt.tight_layout(); plt.savefig(os.path.join(out, 'temp_world.png'), dpi=70)
    sea = ~land; mon = (np.arange(365) // 30.4).astype(int).clip(0, 11)
    print('年平均気温 緯度帯(陸/海): ' + ' '.join('%d〜%d度 %s/%s' % (lo, lo + 15, ('%.1f' % Tf.mean(0)[((lat >= lo) & (lat < lo + 15))[:, None] & land].mean()) if (((lat >= lo) & (lat < lo + 15))[:, None] & land).any() else '-', '%.1f' % Tf.mean(0)[((lat >= lo) & (lat < lo + 15))[:, None] & sea].mean()) for lo in (0, 15, 30, 45, 60, 75)))
    for hem, nm in ((1, '北'), (-1, '南')):
        for lo, hi in ((45, 60), (60, 75), (75, 91)):
            k = (((lat * hem) >= lo) & ((lat * hem) < hi))[:, None] & sea
            if k.any(): print('海氷 %s %d〜%d度 1月 %.2f 7月 %.2f' % (nm, lo, hi, ice[mon == 0][:, k].mean(), ice[mon == 6][:, k].mean()))
    print('時間・最大気温 %.1f 最小 %.1f' % (Tf.max(), Tf.min()))
if __name__ == '__main__': main(sys.argv[1], sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 1)
