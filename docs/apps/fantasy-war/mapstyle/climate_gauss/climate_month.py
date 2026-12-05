"""気候の基本値を、毎日を作らずに月ごとの中心と分散から直接作る(12-06 ユーザー「毎日の雨は道具・必要な時だけ作る・そう作り直そう」)。
今までの作り方(365日分の雨と気温を生成して月へ集める・約150秒)と同じ仕組みの『期待値』を、確率(正規分布)の計算で直接出す:
  気温   = 土台+季節の波(平年)。日々の揺らぎ・月の異常は標準偏差として持つ(temp_world.generate_month)。
  年の雨 = 湿気の幕→地球の分布へ写す→陸の蒸発の還元→もう一度写す(今までと同じ・速い部分)。
  月の雨 = 年の雨 × 月の割合。月の割合=雨の季節の表(地形と気温)× 月ごとの風で運ばれる海の湿気(κ=0.6)× 雨の日の割合 × 雨の日の量。
  雨の日の割合・続きやすさ・量のばらつき = 毎日の雨の作り方(ocean_lat の降りやすさの場が線を越える確率)を、正規分布の確率で直接出す。
  雪・雪どけ・潜在蒸発 = 日々の気温が正規分布(中心=月平均・幅=日々の標準偏差)に従うとして、その期待値。
外したもの(意図的・記録): 月の気温の異常と、それに連動する雨の月の異常(項目8)・日々の風(項目9)は『膜』=毎ターンに足す側へ移した(基本値は平年)。
使い方: python3 -I climate_month.py <world-data.png> <出力dir> [seed]  → climate_base.npz・world_wind.npz・temp_spring_delta.npy・annual_*.npy"""
import os, sys, numpy as np
from PIL import Image
from scipy.stats import norm
from scipy.special import owens_t
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from stage_cache import cached
MD = np.array([31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31], np.float32); MID = np.cumsum(MD) - MD / 2   # 月の日数・月の真ん中の日
GH_X, GH_W = np.polynomial.hermite_e.hermegauss(16); GH_W = GH_W / GH_W.sum()   # 正規分布の期待値を16点で(重み付きの平均)
def gauss_mean(fn, mu, sd):
    """日々の値が正規分布(中心mu・幅sd)に従うときの fn の期待値"""
    return sum(w * fn(mu + x * sd) for x, w in zip(GH_X, GH_W))
def wet_stats(lat, land, dZ):
    """毎日の雨の作り方(ocean_lat.ocean_daily_lat・陸の数字 ANCHOR_LAND)で、降りやすさの場 Z+a×S が線(thr0−dZ)を越える確率から、
    雨の日の割合・翌日も雨の割合・雨の日の量のばらつき(÷平均)・雨の日の量の平均(相対)を返す。dZ=(12,h,w) 雨の日の数の季節と場所のずれ"""
    from ocean_lat import ANCHOR_LAND as A, _interp, SIGS, SLOW_SIG
    al = np.abs(lat); P = {k: _interp(al, k, A)[None, :, None] for k in ('wet', 'ann', 'sig', 'rho', 'a', 'b', 'drift')}
    thr0 = norm.ppf(1 - P['wet']); a = P['a']; s = np.sqrt(1 + a ** 2); k = (thr0 - dZ) / s   # 線の高さ(標準化)
    wet = 1 - norm.cdf(k)
    sg = _interp(al, 'sig', A); wts = np.array([np.interp(sg, SIGS, np.eye(len(SIGS))[i]) for i in range(len(SIGS))]); wts = wts / np.sqrt((wts ** 2).sum(0))
    d = _interp(al, 'drift', A); rz = _interp(al, 'rho', A) * sum(wts[i] ** 2 * np.exp(-d ** 2 / (4 * SIGS[i] ** 2)) for i in range(len(SIGS)))   # 場が流れるので同じ場所の翌日の似かた=持続×流れた距離での似かた
    rS = 0.95 * np.exp(-d ** 2 / (4 * SLOW_SIG ** 2)); rho = ((rz[None, :, None] + a ** 2 * rS[None, :, None]) / s ** 2)
    both = 1 - norm.cdf(k) - 2 * owens_t(k, np.sqrt((1 - rho) / (1 + rho)))   # 2日続けて線を越える確率
    pers = np.clip(both / np.maximum(wet, 1e-6), 0, 1)
    m = P['ann'] / (365 * P['wet']) - 1.0; b = P['b']; E1 = 0; E2 = 0; Wt = 0
    for x, w in zip(GH_X, GH_W):                                    # 遅い場 S で重みを付けて、雨の日の量(1+m×e^(bS)×指数分布)の平均と二乗の平均
        pw = 1 - norm.cdf(thr0 - dZ - a * x); X = np.exp(b * x)
        E1 = E1 + w * pw * (1 + m * X); E2 = E2 + w * pw * (1 + 2 * m * X + 2 * (m * X) ** 2); Wt = Wt + w * pw
    E1 = E1 / np.maximum(Wt, 1e-9); E2 = E2 / np.maximum(Wt, 1e-9)
    def ge1(scale):   # 雨の日のうち1mm以上の割合(地球の『雨の日』の定義に合わせる)。scale=量の単位(mm)
        q = 0
        for x, w in zip(GH_X, GH_W):
            pw = 1 - norm.cdf(thr0 - dZ - a * x); X = np.exp(b * x); q = q + w * pw * np.exp(-np.maximum((1 / np.maximum(scale, 1e-6) - 1) / np.maximum(m * X, 1e-6), 0))
        return q / np.maximum(Wt, 1e-9)
    return wet, pers, np.sqrt(np.maximum(E2 - E1 ** 2, 0)) / E1, E1, ge1
def build(path, out, seed=1):
    os.makedirs(out, exist_ok=True); R = np.array(Image.open(path))[..., 0].astype(np.float32)
    h, w = R.shape[0] // 2, R.shape[1] // 2; land = R[:h*2, :w*2].reshape(h, 2, w, 2).mean((1, 3)) >= 51; lat = 90 - 180 * (np.arange(h) + 0.5) / h
    from planet import height_m; hm = np.where(land, np.maximum(height_m(R, R >= 51, (h, w)), 0), 0.0)
    # ① 気温(平年と分散)
    import temp_world as tw
    TT = cached('t_month', [path, seed, tw.__file__, os.path.join(HERE, 'temp_sim.py')], lambda: tw.generate_month(land, hm, lat, seed))
    Tm, Tsd = TT['T_mean'], TT['T_sd_day']; ice = TT['sea_ice']
    # ② 年の雨(湿気の幕→地球の分布→陸の蒸発の還元→地球の分布)
    import curtain as cu
    Ta = Tm.mean(0); ssrc = np.exp(0.07 * (Ta - np.percentile(Ta[~land], 99))) * np.clip(1.0 - ice.mean(0), 0.02, 1.0)
    rc = cached('curtain_m', [path, seed, 'c0=0.0008,a=1.0,sig=1.0', cu.__file__, tw.__file__], lambda: cu.curtain_rain(land, hm, lat, 180 / h, c0=0.0008, a=1.0, sig_cells=1.0, sea_src=ssrc)[0])
    qt = np.load(os.path.join(HERE, 'cache', 'earth_quantile_tab.npz'))['q']; requant = lambda x: cu.to_earth_quantiles_tab(x, land, lat, qt)
    annual = requant(rc); np.save(os.path.join(out, 'annual_curtain.npy'), annual)
    from wind_world import make_wind, up_from_wind
    _u, _v, _lc, upm = cached('wind', [path, seed, os.path.join(HERE, 'wind_world.py'), os.path.join(HERE, 'wind_gen.py'), os.path.join(HERE, 'cache', 'wind_gen_tab.npz')], lambda: (lambda r: (r[0][0], r[0][1], r[1], up_from_wind(r[0], h, w)))(make_wind(land, seed)))
    np.savez_compressed(os.path.join(out, 'world_wind.npz'), u=_u.astype(np.float16), v=_v.astype(np.float16), land=_lc)
    from pet_temp import pet_daily
    pet_m = lambda T, m: pet_daily(T[..., None], lat[:, None] * np.ones((1, w)), np.array([MID[m]]), K=0.95)[..., 0]   # 1日の潜在蒸発(mm)
    PETm = np.stack([MD[m] * gauss_mean(lambda T: pet_m(T, m), Tm[m], Tsd[m]) for m in range(12)]).astype(np.float32)
    from recycle_land import recycle
    annual, _k, inf = recycle(annual.astype(np.float64), land, lat, upm, PETm.sum(0).astype(np.float64), share=0.4); annual = requant(annual)
    np.save(os.path.join(out, 'annual_recycled.npy'), annual)
    # ③ 月の割合: 雨の季節の表 × 月ごとの風で運ばれる海の湿気
    from season_table import monthly_season
    seas = monthly_season(land, hm, lat, Tm)                                                # (12,h,w) 年平均1
    from land_carry import carry_decay, FREQ_BETA
    rm = np.stack([np.where(land, carry_decay(np.ones((h, w), np.float32), land, lat, 180 / h, upm[m]), 1.0) for m in range(12)])
    WM = np.where(rm.mean(0) > 1e-3, 0.4 + 0.6 * rm / np.maximum(rm.mean(0), 1e-3), 1.0)       # κ=0.6(項目2)
    S = seas * WM; S = S / np.maximum((S * MD[:, None, None]).sum(0) / 365, 1e-6)
    lg = np.log(np.maximum(annual, 1.0)); rmn = np.array([lg[i][land[i]].mean() if land[i].any() else 0.0 for i in range(h)])
    la = np.where(land, np.clip(lg - rmn[:, None], -3, 3), 0.0)
    dZ = FREQ_BETA * (la[None] + np.log(np.maximum(S, 1e-3))) * land[None]                   # 雨の多い所・季節ほど雨の日が多い(12-05)
    wet, pers, cv, Eamt, ge1 = wet_stats(lat, land, dZ)
    share = wet * Eamt * S ** (1 - 0.6 * (FREQ_BETA > 0)) * MD[:, None, None]                 # 月の雨の期待値の割合(毎日の作り方と同じ: 季節の約6割は雨の日の数・残りは量)
    Pm = (annual[None] * share / np.maximum(share.sum(0, keepdims=True), 1e-9)).astype(np.float32)
    q = ge1((Pm / MD[:, None, None]) / np.maximum(wet * Eamt, 1e-9))     # 1mm以上の雨の日だけを『雨の日』と数える(地球の観測と同じ定義)
    wet, pers = wet * q, pers * q                                       # 翌日も雨=2日とも1mm以上(量は日ごとに独立とみなす)
    # ④ 雪の反射(春の気温のずれ・項目7)
    import snow_feedback as sf
    dmap = sf.delta_map(Tm, Pm, lat, land); np.save(os.path.join(out, 'temp_spring_delta.npy'), dmap.astype(np.float32))
    dw = sf.day_weight(lat, 365); mo = np.repeat(np.arange(12), MD.astype(int)); Tm_k = Tm + np.stack([dw[mo == m].mean(0) for m in range(12)])[:, :, None] * dmap[None]
    # ⑤ 雪(日々の気温が正規分布として): 雪になる割合・解ける量の期待値 → 月ごとの雪のたまり・地面に届く水
    from snow_world import DDF, CAP
    fs = np.stack([gauss_mean(lambda T: np.clip((2 - T) / 4, 0, 1), Tm_k[m], Tsd[m]) for m in range(12)])
    mp = np.stack([MD[m] * DDF * gauss_mean(lambda T: np.maximum(T, 0), Tm_k[m], Tsd[m]) for m in range(12)])
    Sw = np.zeros((h, w), np.float32); swe = np.zeros((12, h, w), np.float32); liq = np.zeros((12, h, w), np.float32)
    for _ in range(3):
        for m in range(12):
            Sw = Sw + Pm[m] * fs[m]; me = np.minimum(Sw, mp[m]); Sw = Sw - me; liq[m] = Pm[m] * (1 - fs[m]) + me; Sw = np.minimum(Sw, CAP); swe[m] = Sw
    PETk = np.stack([MD[m] * gauss_mean(lambda T: pet_m(T, m), Tm_k[m], Tsd[m]) for m in range(12)]).astype(np.float32)
    f16 = lambda x: np.asarray(x, np.float16)
    np.savez_compressed(os.path.join(out, 'climate_base.npz'), T_mean=f16(Tm_k), T_sd_day=f16(Tsd), T_sd_mon=f16(TT['T_sd_mon']), T_rho_mon=f16(TT['T_rho_mon']),
                        P_sum=f16(Pm), P_wet=f16(wet * land[None]), P_persist=f16(pers * land[None]), P_cv=f16(cv * land[None]), PET=f16(PETk), liquid=f16(liq), snow_swe=f16(swe),
                        sea_ice=ice, wind_u=_u.astype(np.float16), wind_v=_v.astype(np.float16), land=land,
                        note='気候の基本値(平年・月ごと・毎日は作らない 12-06)。中心=T_mean(℃・雪の反射込み)・P_sum(mm/月)・wind_u/v(粗い格子)。分散=T_sd_day(日々)・T_sd_mon(月の異常)・T_rho_mon(月→翌月)・'
                             'P_wet(雨の日の割合)・P_persist(翌日も雨)・P_cv(雨の日の量のばらつき÷平均)。水=PET(潜在蒸発mm/月)・liquid(地面に届く水=雨+雪どけ mm/月)・snow_swe(月末の雪のたまり mm)・sea_ice(海氷)')
    al = np.abs(lat); print('陸の緯度帯別: 年降水mm / 雨の日% (地球の陸CPC: 0〜15 1222/34・15〜30 579/17・30〜45 554/20・45〜60 541/28)')
    for lo in (0, 15, 30, 45, 60):
        k = (al >= lo) & (al < lo + 15); mk = k[:, None] & land
        if mk.any(): print('  %d〜%d度 %6.0fmm %5.1f%%' % (lo, lo + 15, Pm.sum(0)[mk].mean(), 100 * ((wet * MD[:, None, None]).sum(0) / 365)[mk].mean()))
    print('蒸発の還元: 陸の蒸発÷降水 %.2f・潜在蒸発の陸平均 %.0fmm・雪の反射の対象の陸 %.0f%%' % (inf['E_over_P'], inf['PET_mean'], 100 * (dmap[land] != 0).mean()))
    return dict(land=land, lat=lat, Tm=Tm_k, Pm=Pm)
if __name__ == '__main__':
    a = sys.argv[1:]; build(a[0], a[1], int(a[2]) if len(a) > 2 else 1)
