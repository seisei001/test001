"""雨量シミュレーターの日々の降水 × 気温シミュレーターの日々の気温 → 雪の量(積雪・雪解け)。
雨雪の振り分け: 気温−2℃以下で全部雪・+2℃以上で全部雨・間は割合(目安)。雪解け: 度日法 4mm/℃/日(目安)。氷河の上限 3000mm(水換算)。
使い方: python3 -I snow_world.py <雨のworld_rain.npz> <気温のworld_temp.npz> <出力dir>   / 地球での感度試験: python3 -I snow_world.py earth"""
import sys, os, numpy as np
DDF = 4.0; CAP = 3000.0
def snow_run(P, T, years=3):
    """P,T: (日,H,W)。戻り=(降雪の年合計, 積雪水量(日,H,W), 融けて流れる水(日,H,W)) ・初期の積雪は年を繰り返して落ち着かせる"""
    D = P.shape[0]; S = np.zeros(P.shape[1:], np.float32); fs = np.clip((2 - T) / 4, 0, 1)
    swe = np.zeros(P.shape, np.float32); liq = np.zeros(P.shape, np.float32)
    for y in range(years):
        for d in range(D):
            S += P[d] * fs[d]; m = np.minimum(S, DDF * np.maximum(T[d], 0)); S -= m; liq[d] = P[d] * (1 - fs[d]) + m; S = np.minimum(S, CAP); swe[d] = S
    return (P * fs).sum(0), swe, liq
def bands(lat, land, fn):
    return ' '.join('%d〜%d度 %s' % (lo, lo + 15, fn(((np.abs(lat) >= lo) & (np.abs(lat) < lo + 15))[:, None] & land)) for lo in (30, 45, 60, 75))
def earth():
    import xarray as xr
    P = np.load('/home/claude/earthdata/earth05.npz')['P'][1].astype(np.float32); P = np.nan_to_num(P)[:365]
    P = P[:, :360].reshape(365, 72, 5, 144, 5).mean((2, 4)); okc = np.load('/home/claude/earthdata/earth05.npz')['P'][1, 0, :, :]
    land = (~np.isnan(okc)).reshape(72, 5, 144, 5).mean((1, 3)) > 0.5
    A = (xr.open_dataset('/home/claude/earthdata/air.sig995.2016.nc').air.values[:365] - 273.15).astype(np.float32); T = 0.5 * (A[:, :72] + A[:, 1:73])
    lat = 90 - 2.5 * (np.arange(72) + 0.5)
    res = {}
    for nm, sh in (('同じ日どうし(実際の組み合わせ)', 0), ('雨を15日ずらす(雨と寒さの関係を切る)', 15), ('雨を60日ずらす', 60)):
        Pr = np.roll(P, sh, 0); sn, swe, _ = snow_run(Pr, T)
        res[nm] = (sn, swe)
        print(nm); print('  降雪÷降水(陸)', bands(lat, land, lambda k: '%.2f' % (sn[k].sum() / max(Pr.sum(0)[k].sum(), 1e-6)))); print('  積雪の最大(水換算mm・陸の中央値)', bands(lat, land, lambda k: '%.0f' % np.median(swe.max(0)[k])))
    print('  積雪の最大の月(陸の中央値の月)', {nm: bands(lat, land, lambda k: '%d' % (np.median(np.argmax(v[1], 0)[k]) // 30.4 + 1)) for nm, v in res.items()})
def world(rp, tp, out):
    os.makedirs(out, exist_ok=True); P = np.load(rp)['rain'].astype(np.float32); Z = np.load(tp); T = Z['T'].astype(np.float32); land = Z['land']
    h = land.shape[0]; lat = 90 - 180 * (np.arange(h) + .5) / h
    sn, swe, liq = snow_run(P, T); mon = (np.arange(365) // 30.4).astype(int).clip(0, 11)
    np.savez_compressed(os.path.join(out, 'world_snow.npz'), swe=swe.astype(np.float16), snowfall=sn.astype(np.float16), land=land)
    print('降雪÷降水(陸)', bands(lat, land, lambda k: '%.2f' % (sn[k].sum() / max(P.sum(0)[k].sum(), 1e-6))))
    print('積雪の最大(水換算mm・陸の中央値)', bands(lat, land, lambda k: '%.0f' % np.median(swe.max(0)[k])))
    print('積雪の最大の月', bands(lat, land, lambda k: '%d' % (np.median(np.argmax(swe, 0)[k]) // 30.4 + 1)))
    print('雪が1か月以上残る陸の割合', bands(lat, land, lambda k: '%.2f' % ((swe > 10).sum(0)[k] >= 30).mean()))
    import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
    plt.rcParams['font.family'] = ['Noto Sans CJK JP', 'IPAGothic', 'sans-serif']
    fig, ax = plt.subplots(2, 3, figsize=(18, 7.6)); cm = plt.get_cmap('Blues')
    for k, (d, nm) in enumerate(((15, '1月16日'), (105, '4月16日'), (196, '7月16日'))):
        ax[0, k].imshow(np.where(land, np.minimum(swe[d], 600), np.nan), cmap=cm, vmin=0, vmax=600); ax[0, k].set_title('積雪(水換算mm・青が濃いほど多い) ' + nm)
    ax[1, 0].imshow(np.where(land, sn, np.nan), cmap=cm, vmin=0, vmax=800); ax[1, 0].set_title('年の降雪(水換算mm)')
    ax[1, 1].imshow(np.where(land, sn / np.maximum(P.sum(0), 1), np.nan), cmap='PuBu', vmin=0, vmax=1); ax[1, 1].set_title('降水のうち雪の割合')
    ax[1, 2].imshow(np.where(land, np.argmax(swe, 0) / 30.4 + 1, np.nan), cmap='twilight', vmin=1, vmax=13); ax[1, 2].set_title('積雪が最大の月(1〜12)')
    for x in ax.ravel(): x.axis('off')
    plt.tight_layout(); plt.savefig(os.path.join(out, 'snow_world.png'), dpi=70)
if __name__ == '__main__':
    earth() if sys.argv[1] == 'earth' else world(*sys.argv[1:4])
