"""川・池・湖・雪氷を地形と気候から作り、地図データの層にする(12-05 ユーザー「川、池、湖は地形と気候から最初に地図データに影響を与える」「水は地面と水面の二つが必要。雪や氷もそう」)。
層: 地面の高さ(m)・水面の高さ(m)・水の種類(0なし/1海/2湖/3池/4川)・川の水量(年平均 m3/秒)・雪氷の厚さ(m)・海氷(年の割合)・群系(気候から)。
作り方(簡易・1回だけ):
  ①地面の高さ=地図データのR(陸 R≥51 を 0〜7000m・海は不明なので −200m の一定値)
  ②水を流す: 窪みを出口の高さまで満たした面(水位)を海から広げて求め、各マスは水位の一番低い隣へ流す
  ③年の流れ出し=年降水−蒸発(年降水と潜在蒸発の小さい方・潜在蒸発は気温から)。上流から足して川の水量
  ④湖: 窪み(水位が地面より1m超高い所)ごとに、流れ込む水と湖面の蒸発(潜在蒸発−降水)がつり合う広さまで、低い所から水を張る(足りなければ縮む=出口のない湖)。満ちれば出口の高さ=水面
  ⑤池=小さな湖(100km2未満)・川=年平均の水量が 10m3/秒 以上
  ⑥雪氷: 一年中雪が残る所=氷河(厚さ=積雪の最大の水量÷0.9)・季節の雪の最大の積雪(水量)・海氷=気温から(年のうち凍る割合)
地図の大きさ: 1画素=周長8192km÷1400≒5.85km(赤道・世界生成の確定)。
使い方: python3 -I world_water.py <world-data.png> <world_rain.npz> <world_temp.npz> <群系のworld-data.png(気候から)> <出力dir>"""
import sys, os, heapq, time, numpy as np
from PIL import Image
from scipy.ndimage import label, zoom
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pet_temp import pet_daily
from snow_world import snow_run
def main(wpath, rpath, tpath, bpath, out):
    t0 = time.time(); os.makedirs(out, exist_ok=True)
    A = np.array(Image.open(wpath)).astype(np.int32); R = A[..., 0]; H, W = R.shape; land = R >= 51
    from planet import height_m; _e = height_m(R, land); ground = np.where(land, np.maximum(_e, 0.0), np.where(_e < 0, _e, -200.0)).astype(np.float32)   # 陸=高さm・海=海底(元の地形があれば・無ければ−200m)
    lat = 90 - 180 * (np.arange(H) + .5) / H; km = float(os.environ.get('PLANET_KM', '8192')) / W; area = (km * km * np.cos(np.deg2rad(lat)))[:, None] * np.ones((1, W))   # km2
    # ── 気候(半分の解像度)→ 年降水・潜在蒸発・雪
    if rpath.endswith('climate_base.npz'):   # 気候の基本値(月ごと・毎日なし 12-06)から
        B = np.load(rpath); Pm = B['P_sum'].astype(np.float32); PETm = B['PET'].astype(np.float32); Im = B['liquid'].astype(np.float32); swe = B['snow_swe'].astype(np.float32)
        h, w = Pm.shape[1:]; Pa = Pm.sum(0); PET = PETm.sum(0); swe_max = swe.max(0); swe_min = swe.min(0); swe_month = swe; seaice = B['sea_ice'].astype(np.float32).mean(0)
        rm = np.maximum(Im - PETm, 0.0)
    else:
        Pm = None
    if Pm is None:
      P = np.load(rpath)['rain'].astype(np.float32); Z = np.load(tpath); T = Z['T'].astype(np.float32); ice = Z['ice'] if 'ice' in Z.files else None
      h, w = P.shape[1:]; lh = 90 - 180 * (np.arange(h) + .5) / h
      Pa = P.sum(0); PET = pet_daily(np.moveaxis(T, 0, -1), lh[:, None] * np.ones((1, w)), np.arange(1, T.shape[0] + 1), K=0.95).sum(-1)
      sn, swe, liq = snow_run(P, T, years=2); swe_max = swe.max(0); swe_min = swe.min(0); seaice = ice.mean(0) if ice is not None else np.zeros((h, w))
      # 月ごと(12-05 詳細設計 段3「月ごとの流量」): 地面に届く水=雨+雪どけ(解けた月に流れる)。流れ出し=届く水−潜在蒸発(負は0)。年の合計は年の流れ出しに合わせる
      nd = P.shape[0]; mo = np.repeat(np.arange(12), [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31])[:nd]
      PETd = pet_daily(np.moveaxis(T, 0, -1), lh[:, None] * np.ones((1, w)), np.arange(1, nd + 1), K=0.95)
      Pm = np.stack([P[mo == m].sum(0) for m in range(12)]); PETm = np.stack([PETd[..., mo == m].sum(-1) for m in range(12)]); del PETd
      Im = np.stack([liq[mo == m].sum(0) for m in range(12)]); rm = np.maximum(Im - PETm, 0.0); del liq   # 地面に届く水=雨+雪どけ(snow_run の日ごとの値。たまりの上限を超えた雪=氷河へは含めない)
      swe_month = np.stack([swe[mo == m].mean(0) for m in range(12)])
      del P, T, swe
    up = lambda a: zoom(a, (H / h, W / w), order=1)
    Pa, PET, swe_max, swe_min, seaice = [up(x).astype(np.float32) for x in (Pa, PET, swe_max, swe_min, seaice.astype(np.float32))]
    runoff = np.where(land, np.maximum(Pa - np.minimum(Pa, PET), 0.0), 0.0)          # mm/年
    rm = np.stack([up(x) for x in rm]).astype(np.float32); Im = np.stack([up(x) for x in Im]).astype(np.float32); swe_month = np.stack([up(x) for x in swe_month]).astype(np.float32)
    srm = rm.sum(0); sIm = Im.sum(0)
    share = np.where(srm > 0, rm / np.maximum(srm, 1e-9), np.where(sIm > 0, Im / np.maximum(sIm, 1e-9), 1.0 / 12))   # 年の流れ出しを月へ配る割合
    runoff_m = share * runoff[None]                                                    # mm/月(合計=年)
    # 流れの遅れ(地下にしみて少しずつ出る水と、川を下る時間): 各マスに水のたまりを1つ置き、毎月その半分を流す(たまり型の遅れ・係数0.5/月は目安=要確認)。
    # 年を3回繰り返して落ち着かせる(年の合計は変わらない)。これが無いと雪どけの月に一度に流れ、翌月はほぼ0になる(12-05 sp31 の最大の川で 12月17774・1月183 m3/秒)
    KREL = 0.5; S_ = np.zeros_like(runoff_m[0]); out_m = np.zeros_like(runoff_m)
    for _ in range(3):
        for m in range(12): S_ = S_ + runoff_m[m]; out_m[m] = KREL * S_; S_ = S_ - out_m[m]
    runoff_m = out_m
    # ── 窪みを満たした水位(海から広げる)と流れの向き
    lev = np.full((H, W), np.inf, np.float32); done = np.zeros((H, W), bool); order = []; rec = -np.ones((H, W, 2), np.int32); hp = []
    sea = ~land
    for i, j in zip(*np.where(sea)): lev[i, j] = ground[i, j]; done[i, j] = True
    # 海に接する陸から始める
    from scipy.ndimage import binary_dilation
    edge = land & binary_dilation(sea, structure=np.ones((3, 3)))
    for i, j in zip(*np.where(edge)):
        heapq.heappush(hp, (float(ground[i, j]), i, j)); lev[i, j] = ground[i, j]; done[i, j] = True
        # 一番低い海の隣へ
        best = None
        for di in (-1, 0, 1):
            for dj in (-1, 0, 1):
                a, b = i + di, (j + dj) % W
                if 0 <= a < H and sea[a, b]: best = (a, b); break
            if best: break
        rec[i, j] = best
    nb = [(-1, -1), (-1, 0), (-1, 1), (0, -1), (0, 1), (1, -1), (1, 0), (1, 1)]
    while hp:
        z, i, j = heapq.heappop(hp); order.append((i, j))
        for di, dj in nb:
            a, b = i + di, (j + dj) % W
            if 0 <= a < H and not done[a, b]:
                done[a, b] = True; lev[a, b] = max(ground[a, b], z + 1e-3); rec[a, b] = (i, j); heapq.heappush(hp, (float(lev[a, b]), a, b))
    print('水位の計算 %.1f秒' % (time.time() - t0), flush=True)
    # ── 上流から足す(水位の高い順=広げた順の逆)
    qm = (runoff_m * area[None] / 1000.0).reshape(12, -1).T.copy()                     # 百万m3/月(マス×12か月)
    acc12 = qm; lin = rec[..., 0] * W + rec[..., 1]
    for i, j in reversed(order):                                                       # 上流から足す(12か月まとめて)
        a, b = rec[i, j]
        if a >= 0 and land[a, b]: acc12[a * W + b] += acc12[i * W + j]
    dm = np.array([31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31], np.float32)
    Q12 = acc12 * 1e6 / (dm[None] * 86400); acc = acc12.sum(1).reshape(H, W)          # 月ごとの流量 m3/秒・年の量(百万m3/年)
    Q = acc * 1e6 / (365 * 86400)                                                      # m3/秒(年平均)
    # ── 湖: 窪みごとに水を張る広さを決める
    dep = land & (lev - ground > 1.0); lab, n = label(dep, structure=np.ones((3, 3))); kind = np.where(land, 0, 1).astype(np.uint8); wsurf = np.where(land, ground, 0.0).astype(np.float32)
    lakes = []; lakelab = np.zeros((H, W), np.int32)
    if n:
        idx = np.argsort(lab.ravel(), kind='stable'); labs = lab.ravel()[idx]; starts = np.searchsorted(labs, np.arange(1, n + 1)); ends = np.searchsorted(labs, np.arange(1, n + 1), side='right')
        for k in range(n):
            cells = idx[starts[k]:ends[k]]; ci, cj = np.unravel_index(cells, (H, W))
            inflow = acc[ci, cj].max() + 0.0                                            # 窪みに入る水(百万m3/年・窪みの中で一番多い所=出口の手前)
            netev = np.maximum(PET[ci, cj] - Pa[ci, cj], 1.0) * area[ci, cj] / 1000.0  # 湖面にしたときの蒸発の余り(百万m3/年)
            o = np.argsort(ground[ci, cj]); cum = np.cumsum(netev[o]); nfill = int(np.searchsorted(cum, inflow)) + 1; nfill = min(nfill, len(o))
            sel = o[:nfill]; full = nfill >= len(o)
            levk = float(lev[ci, cj].max()) if full else float(ground[ci[sel], cj[sel]].max())
            a_km = float(area[ci[sel], cj[sel]].sum())
            kind[ci[sel], cj[sel]] = 2 if a_km >= 100 else 3; wsurf[ci[sel], cj[sel]] = levk
            lakes.append((a_km, full, levk)); lakelab[ci[sel], cj[sel]] = len(lakes)
    river = land & (kind == 0) & (Q >= 10.0); kind[river] = 4
    # 川の幅と深さ(12-05 ユーザー「交通シミュレーターの関係から幅、深さが必要」): 水量から簡単な経験則で(川幅は水量の0.5乗・深さは約0.4乗に比例して大きくなる。
    # 係数は地球の川の全体の当てはめの目安 幅≒7.2×水量^0.5 m・深さ≒0.27×水量^0.39 m(Andreadis ら 2013 の形・係数は記憶による=要確認))。
    # 1m3/秒以上の流れ(小川を含む)に持たせる。川の底=水面(=もとの地面)−深さ。画素(約5.85km)の中の細い溝として数値で持つ(画素の地面は下げない)
    flow = land & (kind != 2) & (kind != 3) & (Q >= 1.0)
    rwidth = np.where(flow, 7.2 * np.sqrt(np.maximum(Q, 0)), 0.0).astype(np.float32); rdepth = np.where(flow, 0.27 * np.maximum(Q, 0) ** 0.39, 0.0).astype(np.float32)
    rbed = np.where(flow, ground - rdepth, np.nan).astype(np.float32)
    # ── 雪氷
    glacier = land & (swe_min > 10.0)
    # 氷河の厚さ(12-05 微調整): 氷は自分の重さで流れて広がるので、縁からの距離の平方根に比例して厚くなる(氷床の簡単な形・Nyeの塑性の近似: 厚さ≒√(22.7m×縁からの距離))。
    # 縁からの距離は地図の大きさで測る(横は高緯度の縮みを0.5として近似)。雪の量はつり合った氷床の面をのせる場所を決めるだけ
    from scipy.ndimage import distance_transform_edt
    dm = distance_transform_edt(np.concatenate([glacier] * 3, 1), sampling=(km * 1000.0, km * 1000.0 * 0.5))[:, W:2 * W]
    snow_ice = np.where(glacier, np.sqrt(22.7 * dm), 0.0).astype(np.float32)
    seasonal_snow = np.where(land & ~glacier, swe_max / 1000.0, 0.0).astype(np.float32)                         # 季節の雪の最大(水量 m)
    # ── 保存(12-05 確定A: 水は地図と別に持つ)。water.npz=水の層(動かない流れの網+月ごとの基本値)。map.npz=地図に戻す「その場が何か」だけ
    flow_to = np.where(rec[..., 0] >= 0, rec[..., 0] * W + rec[..., 1], -1).astype(np.int32)
    ups = np.array([i * W + j for i, j in reversed(order)], np.int64); ridx = ups[flow.ravel()[ups]]   # 川の点(1m3/秒以上・湖を除く)を上流から下流の順に
    la0 = np.array(lakes, np.float32).reshape(-1, 3)
    np.savez_compressed(os.path.join(out, 'water.npz'), shape=np.array([H, W]), km_per_px=np.float32(km), flow_to=flow_to,
                        river_idx=ridx.astype(np.int32), river_down=flow_to.ravel()[ridx], river_q_year=Q.ravel()[ridx].astype(np.float32), river_q_month=Q12[ridx].astype(np.float32),
                        lake_label=lakelab, lake_area_km2=la0[:, 0], lake_full=la0[:, 1].astype(bool), lake_level_m=la0[:, 2],
                        ice_m=snow_ice, snow_swe_month_m=(swe_month / 1000.0).astype(np.float16), sea_ice=np.clip(seaice, 0, 1).astype(np.float16),
                        note='水の層(地図と別・確定12-05A)。川の幅・深さ・流れの速さは river_state() で流量から出す(持たない)。湖の水位は年の値(月ごとの水位は未実装)')
    mk = kind.copy(); mk[glacier & (kind == 0)] = 5
    np.savez_compressed(os.path.join(out, 'map.npz'), kind=mk, note='その場が何か: 0陸 1海 2湖 3池 4川 5氷河')
    la = np.array(lakes) if lakes else np.zeros((0, 3))
    tot = area[land].sum()
    fr = flow; print('川(1m3/秒以上) 幅(m) 中央値 %.0f・90%%点 %.0f・最大 %.0f | 深さ(m) 中央値 %.2f・90%%点 %.2f・最大 %.1f | 歩いて渡れそうな浅さ(深さ1m未満)の割合 %.0f%%' % (np.median(rwidth[fr]), np.percentile(rwidth[fr], 90), rwidth.max(), np.median(rdepth[fr]), np.percentile(rdepth[fr], 90), rdepth.max(), (rdepth[fr] < 1).mean() * 100))
    print('氷河の厚さ(m) 中央値 %.0f・最大 %.0f' % (np.median(snow_ice[glacier]) if glacier.any() else 0, snow_ice.max()))
    print('湖 %d個(面積 %.1f%%・出口のない湖 %d個)・池 %d個(%.2f%%)・川のマス %.1f%%(陸)・最大の川 %.0f m3/秒・氷河 %.1f%%(陸)・合計 %.1f秒' % (
        (la[:, 0] >= 100).sum(), area[kind == 2].sum() / tot * 100, ((la[:, 0] >= 100) & (la[:, 1] == 0)).sum(), (la[:, 0] < 100).sum(), area[kind == 3].sum() / tot * 100,
        area[kind == 4].sum() / tot * 100, Q[land].max(), area[glacier].sum() / tot * 100, time.time() - t0))
    # ── 確認の絵: 地面の陰影の上に 海・湖・池・川(太さ=水量)・氷河
    import cv2
    hs = np.clip(0.6 + 0.4 * np.gradient(ground, axis=1) / 300.0, 0.3, 1.0); img = np.dstack([hs * 200, hs * 190, hs * 160]).astype(np.uint8)
    img[kind == 1] = (70, 110, 160); img[glacier] = (240, 245, 250); img[kind == 2] = (40, 90, 200); img[kind == 3] = (90, 150, 230)
    rv = (kind == 4); s = np.clip(np.log10(np.maximum(Q, 1)) / 4, 0, 1); img[rv] = (np.array([30, 80, 220])[None] * (0.5 + 0.5 * s[rv][:, None])).astype(np.uint8)
    Image.fromarray(img).save(os.path.join(out, 'world_water.png'))
def river_state(z, month=None, q=None):
    """川の点ごとの幅(m)・深さ(m)・流れの速さ(m/秒)を流量から出す(持たない・毎回計算)。month=0〜11(省略=年平均)。q を渡せば膜を足した流量で出す。
    幅≒7.2×流量^0.5・深さ≒0.27×流量^0.39(地球の川の全体の当てはめの目安・係数は要確認)。速さ=流量÷(幅×深さ)。"""
    if q is None: q = z['river_q_year'] if month is None else z['river_q_month'][:, month]
    q = np.maximum(np.asarray(q, np.float32), 0); wd = 7.2 * np.sqrt(q); dp = 0.27 * q ** 0.39
    return wd, dp, q / np.maximum(wd * dp, 1e-6)
if __name__ == '__main__':
    main(*sys.argv[1:6])
