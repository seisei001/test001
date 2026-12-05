"""地形データ(world-data.png)から、気候と川・池・湖・雪氷のデータを作る一本の道具(12-05 ユーザー「地形データと気候シミュレーターから川等のデータを作れる仕組みを作ってね」)。
流れ: ①気温(temp_world)→ ②雨(land_world: 湿気の幕・海の蒸発・季節・風・還元・月の異常・雪の反射・日々の風)→ ③気候区分(ケッペン)→ ④群系(ケッペンから・湿地は元のまま)
      → ⑤川・池・湖・雪氷(world_water: 窪みの水位・流れ・水量・湖の広さ・川の幅と深さ・氷河の厚さ)。
入力: 2:1(経度一周×南北)の world-data.png(R=高さ×2.55 陸R≥51・G=群系・B=国)。星の大きさ --planet-km(既定8192=世界生成の確定)。
出力(出力dir): world-data.png(群系を気候から決め直した地図データ)・climate_base.npz(気候の基本値=月ごとの中心と分散)・water.npz(水の層)・map.npz(その場が何か)
      ・world_wind.npz(月ごとの風)・koppen.npz(毎日の値 world_rain/world_temp/world_wind_daily は途中で使って消す。--keep-daily で残す)・絵(koppen.png・land_world.png・world_water.png)・timing.json。
必要なファイル(リポジトリにある): cache/temp_tables.pkl・earth_quantile_tab.npz・season_rf_all.joblib・wind_gen_tab.npz・tp_anom_tab.npz・wind_daily_tab.npy・snow_fb_norm.npy。地球の観測データは要らない。
使い方: python3 -I climate_world.py <world-data.png> <出力dir> [--planet-km 8192] [--seed 1] [--elev <PWGの *_elev.bin>](元の地形の高さ: 陸の高さm・海底の深さ。無ければ R から直線で0〜7000m・海底は−200m)"""
import sys, os, json, time, subprocess, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
def run(args, env, log):
    t = time.time(); r = subprocess.run([sys.executable, '-I'] + args, cwd=HERE, env=env, capture_output=True, text=True)
    open(log, 'w', encoding='utf-8').write(r.stdout + '\n' + r.stderr)
    if r.returncode: print(r.stderr[-2000:]); raise SystemExit('失敗: ' + ' '.join(args[:1]))
    return time.time() - t, r.stdout
def koppen_step(out):
    sys.path.insert(0, HERE); import koppen as K, snow_feedback as sf
    from PIL import Image
    t = np.load(os.path.join(out, 'world_temp.npz')); r = np.load(os.path.join(out, 'world_rain.npz')); T = t['T'].astype(np.float32); land = r['land']; R = r['rain']
    h, w = land.shape; lat = 90 - 180 * (np.arange(h) + .5) / h
    if T.shape[1:] != (h, w): T = T[:, :h, :w]
    dp = os.path.join(out, 'temp_spring_delta.npy')
    if os.path.exists(dp): T = T + sf.day_weight(lat, T.shape[0])[:, :, None] * np.load(dp)[None]
    mo = np.repeat(np.arange(12), [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31])[:T.shape[0]]
    Tm = np.stack([T[mo == m].mean(0) for m in range(12)]); Pm = np.stack([np.asarray(R[mo == m], np.float32).sum(0) for m in range(12)])
    code = np.where(land, K.classify(Tm, Pm, lat), -1); np.savez_compressed(os.path.join(out, 'koppen.npz'), code=code, land=land)
    wt = np.cos(np.deg2rad(lat))[:, None] * np.ones((1, w)) * land; sh = K.shares(code, wt)
    # 絵(主分類の色)
    col = {'A': (30, 90, 220), 'B': (230, 60, 40), 'C': (60, 170, 60), 'D': (130, 80, 200), 'E': (200, 200, 200)}
    img = np.zeros((h, w, 3), np.uint8); img[:] = (60, 100, 150)
    for c, n in enumerate(K.NAMES):
        img[code == c] = col[n[0]]
    Image.fromarray(img).save(os.path.join(out, 'koppen.png'))
    return {k: round(float(v), 1) for k, v in sh.items()}
def koppen_base(out):
    """気候の基本値(climate_base.npz・月ごと)から気候区分(雪の反射は T_mean に込み)"""
    sys.path.insert(0, HERE); import koppen as K
    from PIL import Image
    B = np.load(os.path.join(out, 'climate_base.npz')); Tm = B['T_mean'].astype(np.float32); Pm = B['P_sum'].astype(np.float32); land = B['land']
    h, w = land.shape; lat = 90 - 180 * (np.arange(h) + .5) / h
    code = np.where(land, K.classify(Tm, Pm, lat), -1); np.savez_compressed(os.path.join(out, 'koppen.npz'), code=code, land=land)
    wt = np.cos(np.deg2rad(lat))[:, None] * np.ones((1, w)) * land; sh = K.shares(code, wt)
    col = {'A': (30, 90, 220), 'B': (230, 60, 40), 'C': (60, 170, 60), 'D': (130, 80, 200), 'E': (200, 200, 200)}
    img = np.zeros((h, w, 3), np.uint8); img[:] = (60, 100, 150)
    for c, n in enumerate(K.NAMES): img[code == c] = col[n[0]]
    Image.fromarray(img).save(os.path.join(out, 'koppen.png'))
    return {k: round(float(v), 1) for k, v in sh.items()}
def climate_base(out):
    """月ごとの中心(平均気温・雨量・風)と分散(日々の気温のばらつき・雨の日の割合・雨の続きやすさ・雨の日の量のばらつき)を climate_base.npz に保存する。"""
    t = np.load(os.path.join(out, 'world_temp.npz')); r = np.load(os.path.join(out, 'world_rain.npz')); wnd = np.load(os.path.join(out, 'world_wind.npz'))
    T = t['T'].astype(np.float32); R = r['rain'].astype(np.float32); nd = min(T.shape[0], R.shape[0]); T, R = T[:nd], R[:nd]
    mo = np.repeat(np.arange(12), [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31])[:nd]; wet = R >= 1.0
    T_mean = np.stack([T[mo == m].mean(0) for m in range(12)]); T_sd = np.stack([T[mo == m].std(0) for m in range(12)])
    P_sum = np.stack([R[mo == m].sum(0) for m in range(12)]); P_wet = np.stack([wet[mo == m].mean(0) for m in range(12)])
    pers = []; cv = []
    for m in range(12):
        d = np.nonzero(mo == m)[0]; a_, b_ = wet[d[:-1]], wet[d[1:]]; pers.append((a_ & b_).sum(0) / np.maximum(a_.sum(0), 1))
        x = np.where(wet[d], R[d], np.nan); mu = np.nanmean(x, 0); cv.append(np.nan_to_num(np.nanstd(x, 0) / np.maximum(mu, 1e-6)))
    ice = t['ice'] if 'ice' in t.files else None
    sea_ice = np.stack([ice[:nd][mo == m].mean(0) for m in range(12)]) if ice is not None else np.zeros_like(T_mean)
    f16 = lambda x: np.asarray(x, np.float16)
    np.savez_compressed(os.path.join(out, 'climate_base.npz'), T_mean=f16(T_mean), T_sd=f16(T_sd), P_sum=f16(P_sum), P_wet=f16(P_wet), P_persist=f16(np.stack(pers)), P_cv=f16(np.stack(cv)),
                        sea_ice=f16(sea_ice), wind_u=wnd['u'], wind_v=wnd['v'], land=r['land'],
                        note='気候の基本値(月ごと)。中心=T_mean(℃)・P_sum(mm/月)・wind_u/v(m/秒・粗い格子・浮島の気流も読む)。分散=T_sd(日々の気温のばらつき℃)・P_wet(雨の日1mm以上の割合)・P_persist(雨の翌日も雨の割合)・P_cv(雨の日の量のばらつき÷平均)。毎ターンはこれにガウスの膜を足す')
    return {'陸の年平均気温': round(float(T_mean.mean(0)[r['land']].mean()), 1), '陸の年雨量の中央値': round(float(np.median(P_sum.sum(0)[r['land']])), 0)}
def main():
    a = sys.argv[1:]; wpath, out = os.path.abspath(a[0]), os.path.abspath(a[1]); pkm = '8192'; seed = '1'
    if '--planet-km' in a: pkm = a[a.index('--planet-km') + 1]
    if '--seed' in a: seed = a[a.index('--seed') + 1]
    os.makedirs(out, exist_ok=True); env = dict(os.environ, PLANET_KM=pkm, LEVEL='curtain', TEMPNPZ=os.path.join(out, 'world_temp.npz')); env.pop('TERRAIN_OOF', None)
    if '--terrain' in a:   # 段1 地形(terrain.npz: 変換の時に同じ切れ目で保存した実標高 m・ぼかし済み)。位置合わせの推測は不要(12-05 詳細設計)
        e = np.load(a[a.index('--terrain') + 1])['elev_m'].astype(np.float32)
        np.save(os.path.join(out, 'elev_m.npy'), e); env['ELEVNPY'] = os.path.join(out, 'elev_m.npy')
        print('元の地形の高さ(terrain.npz): 陸の最高 %.0fm・海底の最深 %.0fm' % (e.max(), e.min()))
    elif '--elev' in a:   # 元の地形の高さ(PWGの生データ *_elev.bin・m・陸は正・海底は負)。経度を地図データに合わせて回す
        from PIL import Image
        R = np.array(Image.open(wpath))[..., 0].astype(int); land = R >= 51; H, W = R.shape
        e = np.fromfile(a[a.index('--elev') + 1], np.float32).reshape(H, W)
        sc = [((np.roll(e > 0, s_, 1) == land).mean(), s_) for s_ in range(W)]; ok, s_ = max(sc); e = np.roll(e, s_, 1)
        from scipy.ndimage import gaussian_filter; e = gaussian_filter(e, 0.8, mode=['nearest', 'wrap'])   # 地図データへ変換したときと同じ軽いぼかし(生データの細かい窪みが小さな池だらけになるのを防ぐ・12-05 試験: ぼかし無しは湖5.2%+池3.8%・有りは3.1%+1.1%)
        np.save(os.path.join(out, 'elev_m.npy'), e.astype(np.float32)); env['ELEVNPY'] = os.path.join(out, 'elev_m.npy')
        print('元の地形の高さ: 経度を%d画素回して陸海の一致 %.4f・陸の最高 %.0fm・海底の最深 %.0fm' % (s_, ok, e.max(), e.min()))
    tm = {}; t0 = time.time()
    if '--daily' not in a:   # 既定(12-06): 毎日を作らず、月ごとの中心と分散から直接(climate_month.py)
        tm['気温と雨(月ごと)'], so = run(['climate_month.py', wpath, out, seed], env, os.path.join(out, 'log_climate.txt'))
        t = time.time(); sh = koppen_base(out); tm['気候区分'] = time.time() - t
        tm['群系'], _ = run(['biome_from_koppen.py', wpath, os.path.join(out, 'koppen.npz'), out], env, os.path.join(out, 'log_biome.txt'))
        tm['水と雪氷'], wo = run(['world_water.py', wpath, os.path.join(out, 'climate_base.npz'), '-', os.path.join(out, 'world-data.png'), out], env, os.path.join(out, 'log_water.txt'))
    else:                    # 旧(地球の検証・比べる用): 365日分を作って月へ集める
        tm['気温'], _ = run(['temp_world.py', wpath, out, seed], env, os.path.join(out, 'log_temp.txt'))
        tm['雨'], so = run(['land_world.py', wpath, out, seed], env, os.path.join(out, 'log_rain.txt'))
        t = time.time(); sh = koppen_step(out); tm['気候区分'] = time.time() - t
        tm['群系'], _ = run(['biome_from_koppen.py', wpath, os.path.join(out, 'koppen.npz'), out], env, os.path.join(out, 'log_biome.txt'))
        tm['水と雪氷'], wo = run(['world_water.py', wpath, os.path.join(out, 'world_rain.npz'), os.path.join(out, 'world_temp.npz'), os.path.join(out, 'world-data.png'), out], env, os.path.join(out, 'log_water.txt'))
        t = time.time(); climate_base(out); tm['基本値'] = time.time() - t
        if '--keep-daily' not in a:
            for f in ('world_rain.npz', 'world_temp.npz', 'world_wind_daily.npz'):
                if os.path.exists(os.path.join(out, f)): os.remove(os.path.join(out, f))
    tm['合計'] = time.time() - t0
    json.dump({k: round(v, 1) for k, v in tm.items()} | {'planet_km': float(pkm), 'seed': int(seed), 'koppen_main_share': sh}, open(os.path.join(out, 'timing.json'), 'w'), ensure_ascii=False, indent=1)
    print('時間(秒)', {k: round(v, 1) for k, v in tm.items()}); print('気候区分の陸の面積%', sh)
    for l in wo.splitlines():
        if l.startswith(('湖', '川(', '氷河')): print(l)
if __name__ == '__main__': main()
