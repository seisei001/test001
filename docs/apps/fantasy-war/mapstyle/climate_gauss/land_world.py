# 世界地図の雨(海+陸・陸は風上の海と結合)。使い方: python3 -I land_world.py <world-data.png> <出力dir> [seed]
# 出力: 年降水の絵 land_world.png と、確認の表(緯度帯別の統計・風上の海との結びつき)
import sys, os, numpy as np
from PIL import Image
from scipy.ndimage import uniform_filter1d
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from land_couple import upwind
from land_carry import world_rain
from stage_cache import cached
def main(path, out, seed=1):
    os.makedirs(out, exist_ok=True); R = np.array(Image.open(path))[..., 0].astype(np.float32)
    h, w = R.shape[0] // 2, R.shape[1] // 2; land = R[:h*2, :w*2].reshape(h, 2, w, 2).mean((1, 3)) >= 51
    lat = 90 - 180 * (np.arange(h) + 0.5) / h; annual = None; requant = None
    if os.environ.get('LEVEL') == 'curtain':    # 雨の水準=湿気の幕(地形から)を地球の年降水の分布へ寄せたもの
        import curtain as cu
        Rm = R[:h*2, :w*2].reshape(h, 2, w, 2).mean((1, 3)); from planet import height_m; hm = np.where(land, np.maximum(height_m(R, R >= 51, (h, w)), 0), 0)   # 高さm(元の地形があればそれ)
        ssrc = None
        if os.environ.get('SEASRC', 'temp') == 'temp' and os.environ.get('TEMPNPZ'):   # 項目3: 海の湿気の元の強さ=海面水温(空気が含める水蒸気の量は1℃で約7%増える)×(1−海氷)。最も暖かい海=1。気温=TEMPNPZ
            Ta, ice = cached('t_mean', [os.environ['TEMPNPZ']], lambda: (lambda _z: (_z['T'].astype(np.float32).mean(0), _z['ice'].astype(np.float32).mean(0) if 'ice' in _z.files else np.zeros(_z['T'].shape[1:], np.float32)))(np.load(os.environ['TEMPNPZ'])))
            ssrc = np.exp(0.07 * (Ta - np.percentile(Ta[~land], 99))) * np.clip(1.0 - ice, 0.02, 1.0)
        rc = cached('curtain', [path, os.environ.get('SEASRC', 'temp'), os.environ.get('TEMPNPZ', ''), 'c0=0.0008,a=1.0,sig=1.0', cu.__file__], lambda: cu.curtain_rain(land, hm, lat, 180 / h, c0=0.0008, a=1.0, sig_cells=1.0, sea_src=ssrc)[0])
        _qt = np.load(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'cache', 'earth_quantile_tab.npz'))['q']   # 地球の年降水の分位点の表(12-05 地図 earth_ref から置き換え)
        requant = lambda x: cu.to_earth_quantiles_tab(x, land, lat, _qt)   # 最後に地球の年降水の分布へ寄せる(順位はそのまま)
        annual = requant(rc)
        np.save(os.path.join(out, 'annual_curtain.npy'), annual)
    upm = None
    if os.environ.get('WIND', 'gen') == 'gen':     # 運ぶ向き=気候シミュレーターが作る月ごとの風の場(土台+季節風+ガウス・wind_world.make_wind)。マスごと・月ごと
        from wind_world import make_wind, up_from_wind
        _u, _v, _lc, upm = cached('wind', [path, seed, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'wind_world.py'), os.path.join(os.path.dirname(os.path.abspath(__file__)), 'wind_gen.py'), os.path.join(os.path.dirname(os.path.abspath(__file__)), 'cache', 'wind_gen_tab.npz')], lambda: (lambda r: (r[0][0], r[0][1], r[1], up_from_wind(r[0], h, w)))(make_wind(land, seed)))
        np.savez_compressed(os.path.join(out, 'world_wind.npz'), u=_u.astype(np.float16), v=_v.astype(np.float16), land=_lc)
    elif os.environ.get('WIND') == 'atm':     # 運ぶ向き=大気シミュレーターの基本風(月ごと)
        from wind_base import up_table; upm = up_table(lat, int(os.environ.get('WLEV', 850)))
    if annual is not None and os.environ.get('RECYCLE', 'on') == 'on' and os.environ.get('TEMPNPZ') and upm is not None:   # 項目5: 陸の蒸発(潜在蒸発=気温から)を月ごとの風の向きに運んで雨に戻す。RECYCLE=off で従来
        from recycle_land import recycle; from pet_temp import pet_daily
        _pet = cached('pet', [os.environ['TEMPNPZ'], 'K=0.95', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'pet_temp.py')], lambda: (lambda _T: pet_daily(np.moveaxis(_T, 0, -1), lat[:, None] * np.ones((1, w)), np.arange(1, _T.shape[0] + 1), K=0.95).sum(-1).astype(np.float64))(np.load(os.environ['TEMPNPZ'])['T'].astype(np.float32)))
        annual, _k, _inf = recycle(annual.astype(np.float64), land, lat, upm, _pet, share=(None if os.environ.get('RECSHARE', '0.4') in ('', 'fit') else float(os.environ.get('RECSHARE', '0.4')))); print('蒸発の還元: 海由来の取り分κ %.2f・陸の蒸発÷降水 %.2f・還元が陸の雨に占める割合 %.2f・潜在蒸発の陸平均 %.0fmm' % (_k, _inf['E_over_P'], _inf['rec_share'], _inf['PET_mean']))
        if requant is not None and os.environ.get('RECQ', 'on') == 'on': annual = requant(annual)   # 還元で変わるのは『どこが湿るか』の並びだけ・年降水の分布は地球のまま(幕の水準と同じ規則)
        np.save(os.path.join(out, 'annual_recycled.npy'), annual)
    if os.environ.get('ANNUAL_ONLY') == '1':   # 簡易の検証用: 年降水の水準だけ作って終わる(毎日の雨は作らない・earth_quick.py で月の形は基準の実行から借りる)
        np.save(os.path.join(out, 'annual_final.npy'), annual); return
    season = None
    if os.environ.get('SEASON', 'table') in ('terrain', 'table'):   # 雨の月ごとの水準=地形と気温の季節から統計で。既定=簡易な表(season_table.py・12-05 確定「アプリは簡易な表だけ」)。terrain=学習済みの森(地球の検証用)
        assert os.environ.get('TEMPNPZ')
        if os.environ.get('SEASON', 'table') == 'table': from season_table import daily_season
        else: from season_terrain import daily_season
        from planet import height_m; hm0 = np.where(land, np.maximum(height_m(R, R >= 51, (h, w)), 0), 0); Tg = np.load(os.environ['TEMPNPZ'])['T'].astype(np.float32)
        season = daily_season(land, hm0, lat, Tg); del Tg
    elif os.environ.get('SEASON', 'table') == 'temp':   # 雨の月ごとの水準を気温に連動(空気が含める水蒸気の量は1℃で約7%増える)。気温=TEMPNPZ(temp_world の出力)。日々の天気の暖かさとは連動させず、31日平均の季節だけ(意図的に外す=記録済み)
        assert os.environ.get('TEMPNPZ'), '雨の月の水準は気温に連動する: TEMPNPZ=<temp_world の world_temp.npz> を渡す(連動を外すなら SEASON=off)'
        Tg = np.load(os.environ['TEMPNPZ'])['T'].astype(np.float32); Ts = uniform_filter1d(Tg, 31, axis=0, mode='wrap'); del Tg
        season = np.exp(0.07 * (Ts - Ts.mean(0, keepdims=True))); season /= season.mean(0, keepdims=True); del Ts
    _wa = os.environ.get('WINDAMT', '0.6'); wa = None if _wa in ('', 'off') else float(_wa)   # 風→雨の量(項目2・既定=統合済み 12-04): 海由来の取り分κ=0.6。WINDAMT=off で連動なし・WIND=atm で従来の帯平均の風
    _azp = os.path.join(os.path.dirname(os.environ.get('TEMPNPZ', '')), 'world_temp_az.npy')
    if os.environ.get('RAINANOM', 'on') == 'on' and os.environ.get('TEMPNPZ') and os.path.exists(_azp):   # 項目8: 気温の月の異常→雨の月の異常(夏の陸は暖かい月ほど乾く等・地球の表)
        import rain_anom as ra
        _F = ra.monthly_factor(np.load(_azp).astype(np.float32), land, lat, seed); _Fd = ra.daily_from_monthly(_F, 365).astype(np.float32)
        season = _Fd if season is None else season * _Fd; del _Fd
        print('雨の月の異常: 倍率の標準偏差(陸) %.2f' % np.log(_F[:, land]).std())
    rain, info = world_rain(lat, land, 365, seed, annual=annual, up_month=upm, season=season, wind_amount=wa)
    np.savez_compressed(os.path.join(out, 'world_rain.npz'), rain=rain.astype(np.float16), land=land)
    if os.environ.get('WINDDAILY', 'on') == 'on' and os.environ.get('WIND', 'gen') == 'gen':   # 項目9: 日々の風の揺らぎ(月ごとの風+ガウス・雨の日々の揺らぎとわずかに連動)→ world_wind_daily.npz(2.5度)
        import wind_daily as wdl
        _r2 = np.asarray(rain, np.float32)[:, :h // 72 * 72, :w // 144 * 144].reshape(rain.shape[0], 72, h // 72, 144, w // 144).mean((2, 4)) if h % 72 == 0 and w % 144 == 0 else None
        if _r2 is None:
            from scipy.ndimage import zoom as _zoom; _r2 = np.stack([_zoom(np.asarray(rain[d], np.float32), (72 / h, 144 / w), order=1) for d in range(rain.shape[0])])
        _ud, _vd = wdl.generate(_u.astype(np.float32), _v.astype(np.float32), _r2, seed)
        np.savez_compressed(os.path.join(out, 'world_wind_daily.npz'), u=_ud.astype(np.float16), v=_vd.astype(np.float16)); del _r2, _ud, _vd
        print('日々の風: 保存 world_wind_daily.npz (365,72,144)')
    if os.environ.get('SNOWFB', 'on') == 'on' and os.environ.get('TEMPNPZ'):   # 項目7: 冬の雪(冬の降水)が多い所ほど春が寒い(雪の反射)。春の気温のずれの地図を保存=気温を使う側が足す(earth_lib・ケッペン)
        import snow_feedback as sf
        mo = np.repeat(np.arange(12), [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31])[:rain.shape[0]]; _T = np.load(os.environ['TEMPNPZ'])['T'].astype(np.float32)
        Tm = np.stack([_T[mo == m].mean(0) for m in range(12)]); Pm_ = np.stack([np.asarray(rain[mo == m], np.float32).sum(0) for m in range(12)]); del _T
        dmap = sf.delta_map(Tm, Pm_, lat, land); np.save(os.path.join(out, 'temp_spring_delta.npy'), dmap.astype(np.float32))
        print('雪の反射: 春の気温のずれ(陸) 平均 %.2f・範囲 %.1f〜%.1f℃・対象の陸 %.0f%%' % (dmap[land].mean(), dmap.min(), dmap.max(), 100 * (dmap[land] != 0).mean()))
    import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
    plt.rcParams['font.family'] = ['Noto Sans CJK JP', 'IPAGothic', 'sans-serif']
    fig, ax = plt.subplots(1, 3, figsize=(18, 4.6)); cm = plt.get_cmap('YlGnBu')
    ax[0].imshow(rain.sum(0), cmap=cm, vmin=0, vmax=2500); ax[0].set_title('年降水(mm)・海+陸'); ax[1].imshow(rain[100], cmap=cm, vmin=0, vmax=40); ax[1].set_title('日々の雨 4月11日'); ax[2].imshow(rain[280], cmap=cm, vmin=0, vmax=40); ax[2].set_title('日々の雨 10月8日')
    for x in ax: x.axis('off')
    plt.tight_layout(); plt.savefig(os.path.join(out, 'land_world.png'), dpi=75)
    al = np.abs(lat); print('陸の緯度帯別: 年降水mm / 雨の日% / 上位10日% (地球の陸CPC: 0〜15 1222/34/34・15〜30 579/17/56・30〜45 554/20/44・45〜60 541/28/31・60〜75 337/20/36)')
    for lo, hi in ((0, 15), (15, 30), (30, 45), (45, 60), (60, 75)):
        m = ((al >= lo) & (al < hi))[:, None] & land; X = rain[:, m]; top = np.mean(np.sort(X[:, ::max(1, X.shape[1] // 800)], 0)[-10:].sum(0) / np.maximum(X[:, ::max(1, X.shape[1] // 800)].sum(0), 1e-6))
        print(f'  {lo}〜{hi}度  {X.sum(0).mean():5.0f}mm  {100*(X >= 1).mean():4.1f}%  {100*top:4.1f}%')
    # 風上の海との結びつき(5×5ブロックの平均=約2.5度で地球の表と比べる)
    b = 5; Hb, Wb = h // b, w // b; blk = rain[:, :Hb*b, :Wb*b].reshape(365, Hb, b, Wb, b).mean((2, 4)); lf = land[:Hb*b, :Wb*b].reshape(Hb, b, Wb, b).mean((1, 3)); lb = lat[:Hb*b].reshape(Hb, b).mean(1)
    L = np.log1p(blk); L = L - uniform_filter1d(L, 31, axis=0, mode='wrap'); lnd = lf >= 0.8; ocn = lf <= 0.1
    ii, jj, ui, uj, dist = upwind(lb, np.where(lnd, True, np.where(ocn, False, True)) & ~(~lnd & ~ocn), 180.0 / Hb)
    keep = lnd[ii, jj] & ocn[ui, uj]; ii, jj, ui, uj, dist = ii[keep], jj[keep], ui[keep], uj[keep], dist[keep]
    def cc(a, bb): a = a - a.mean(0); bb = bb - bb.mean(0); return ((a * bb).sum(0) / np.sqrt((a**2).sum(0) * (bb**2).sum(0) + 1e-9))
    print('\n陸の毎日の雨と、風上の海の雨(最大の遅れ0〜3日)の相関  生成 (地球2014/15・2.5度: 熱帯 0.81/0.44/0.13・中緯度 0.65/0.44/0.24)')
    for zone, (lo, hi) in {'熱帯0〜25度': (0, 25), '中緯度30〜60度': (30, 60)}.items():
        m = (np.abs(lb[ii]) >= lo) & (np.abs(lb[ii]) < hi); row = []
        for dl, dh in ((0, 500), (500, 1000), (1000, 1800)):
            s = m & (dist >= dl) & (dist < dh)
            row.append('%.2f(n=%d)' % (max(cc(L[t:][:, ii[s], jj[s]], L[:365-t][:, ui[s], uj[s]]).mean() for t in range(4)) if s.sum() > 5 else float('nan'), s.sum()))
        print('  %-12s' % zone, ' / '.join(row))
if __name__ == '__main__': main(sys.argv[1], sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 1)
