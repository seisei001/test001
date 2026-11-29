# 異常係数の発生器(11-29 ユーザー「異常係数の話は簡易的に揺らぎで発生させて欲しい」「魔力はこれから。世界の異常気象の発生について」)。係数は【仮】=採用中の案(確定ではない)。魔力の影響は含めない。
# 係数 = その年・その月の降水 ÷ 平年の月降水。ガウス揺らぎ(空間になめらか・月ごとに持続+年の共通部分)を、地球(GPCP 1979-2025)の分位点で係数へ写す(ガウスコピュラ)。表は 緯度帯×陸/海×平年の降水の多さ。平年が5mm/月未満の所は係数1(乾燥地の異常は未対応)。
# 使い方:  python3 -I anomaly_gen.py test <earth05.npz> <gpcp.nc> <anomaly_coef.json>      # 地球の格子で発生させ、GPCPと同じ数え方で比べる
#          python3 -I anomaly_gen.py world <anomaly_coef.json> <world-data.png> <月降水npz(P_all か P)> [年数=30] [seed]   # 世界地図で発生させ、地球と比べる。出力 anomaly_world.npz(最初の数年の係数)
# 関数 anomaly_coef(coef, Pclim(12,h,w), land(h,w), lat(h), years, seed) → (years,12,h,w) の係数。
import sys, os, json, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from scipy import ndimage as ndi
from scipy.special import ndtr
def _rowclass(lat, LB): return np.digitize(np.abs(lat), LB[1:-1])
def coarse_z(coef, years, seed):
    """粗い格子(72×144・2.5度)の正規スコア場 (years*12,72,144)。月ごと持続rho+年の共通部分a2。緯度帯ごとに空間の広がりσ。"""
    LB = coef['lat_bins']; lat = 88.75 - 2.5 * np.arange(72); rc = _rowclass(lat, LB); rs = np.random.RandomState(seed); T = years * 12
    rho = np.clip(np.array(coef['rho'])[rc][:, None] * float(os.environ.get('ANOM_RHOK', coef.get('rho_k', 1.0))), 0, 0.97); a2 = np.clip(np.array(coef['a2'])[rc][:, None] * float(os.environ.get('ANOM_A2K', coef.get('a2_k', 1.0))), 0, 0.9); out = np.zeros((T, 72, 144), np.float32); Y = None; prev = None
    def sfield(sig_by_class):                              # 緯度帯ごとの広がりで濾した白色ノイズ→各行は自分の帯の濾し方を採る
        w = rs.randn(72, 144); f = np.zeros((72, 144)); 
        for k, sg in enumerate(sig_by_class):
            g = ndi.gaussian_filter(w, sg, mode=('nearest', 'wrap')); g = g / g.std(); f[rc == k] = g[rc == k]
        return f
    sg = coef['sigma_coarse']
    for y in range(years):
        Y = sfield(sg)
        for m in range(12):
            e = sfield(sg); prev = e if prev is None else rho * prev + np.sqrt(1 - rho ** 2) * e
            out[y * 12 + m] = np.sqrt(a2) * Y + np.sqrt(1 - a2) * prev
    return out
def to_fine(zc, lat, h, w):
    fr = np.clip((88.75 - lat) / 2.5, 0, 71); r0 = np.floor(fr).astype(int).clip(0, 70); wr = (fr - r0)[None, :, None]; lon = -180 + 360 * (np.arange(w) + 0.5) / w; fc = (lon + 180) / 2.5 - 0.5; c0 = np.floor(fc).astype(int); wc = (fc - c0)[None, None, :]; c0 %= 144; c1 = (c0 + 1) % 144
    a = zc[:, r0[:, None], c0[None]] * (1 - wc) + zc[:, r0[:, None], c1[None]] * wc; b = zc[:, (r0 + 1)[:, None], c0[None]] * (1 - wc) + zc[:, (r0 + 1)[:, None], c1[None]] * wc; z = a * (1 - wr) + b * wr
    return z / 0.97                                          # 補間でわずかに減る分散を戻す(目安)
def map_coef(coef, z, clim, land, lat):
    """正規スコアz (T',h,w) → 係数。clim=(12,h,w)平年の月降水 mm。T'は12の倍数(月は0始まり)。"""
    LB = coef['lat_bins']; CB = coef['clim_bins']; pc = np.array(coef['p']); h, w = land.shape; Tn = z.shape[0]; rc = _rowclass(lat, LB)[:, None] * np.ones((1, w), int); cbi = np.digitize(clim, CB[1:-1]); out = np.ones(z.shape, np.float32); u = ndtr(z).clip(pc[0], pc[-1])
    for li in range(4):
        for ld in (0, 1):
            for ci in range(4):
                key = f'{li},{ld},{ci}'
                if key not in coef['tables']: continue
                q = np.array(coef['tables'][key]); m = (rc == li) & (land == bool(ld))[None] & (cbi == ci) & (clim >= CB[0]) & (np.abs(lat)[None, :, None] < LB[-1])      # (12,h,w)
                mt = np.tile(m, (Tn // 12, 1, 1)); out[mt] = np.interp(u[mt], pc, q)
    return out
def anomaly_coef(coef, Pclim, land, lat, years, seed=1):
    h, w = land.shape
    if (h, w) == (72, 144): z = coarse_z(coef, years, seed)
    else: z = to_fine(coarse_z(coef, years, seed), lat, h, w)
    return map_coef(coef, z, Pclim, land, lat).reshape(years, 12, h, w)
def summarize(C, clim, land, lat, tag):
    """C=(年,12,h,w)係数。緯度帯別: 月係数の標準偏差・5%/95%点・年合計の係数の標準偏差と5%/95%点(平年5mm/月以上のマスだけ)・月→翌月の相関・面積(下位10%の年)"""
    LB = [0, 15, 30, 50, 70]; AL = np.abs(lat)[:, None] * np.ones((1, land.shape[1])); y, _, h, w = C.shape; ok = clim >= 5; print(f'  [{tag}] 緯度帯 : 月係数の標準偏差 / 5%・95%点 / 年合計の係数の標準偏差 / 年の5%・95%点 / 月→翌月の相関(係数の対数)')
    out = []
    for lo, hi in zip(LB[:-1], LB[1:]):
        mm = (AL >= lo) & (AL < hi); mk = ok & mm[None]; x = C[:, mk]; cm = x.ravel(); an = (C * clim[None]).sum(1)[:, mm] / np.maximum(clim.sum(0)[mm], 1e-9)[None]; lz = np.log(np.clip(C, 0.02, None)).reshape(y * 12, h, w); a = lz[:-1][:, mm]; b = lz[1:][:, mm]; r1 = float(np.corrcoef(a.ravel(), b.ravel())[0, 1])
        out.append((cm.std(), np.quantile(cm, .05), np.quantile(cm, .95), an.std(), np.quantile(an, .05), np.quantile(an, .95), r1)); print(f'     {lo:>2}〜{hi:>2}度: {cm.std():.2f} / {np.quantile(cm, .05):.2f}・{np.quantile(cm, .95):.2f} / {an.std():.3f} / {np.quantile(an, .05):.2f}・{np.quantile(an, .95):.2f} / {r1:.2f}')
    return out
if __name__ == '__main__':
    mode = sys.argv[1]
    if mode == 'test':
        import xarray as xr
        d = np.load(sys.argv[2]); land05 = d['z'] > 0; coef = json.load(open(sys.argv[4])); ds = xr.open_dataset(sys.argv[3], decode_times=False); pr = ds['precip'].values.astype(np.float64); n = pr.shape[0] // 12; pr = pr[:n * 12].reshape(n, 12, 72, 144)
        dim = np.array([31, 28.25, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31])[None, :, None, None]; P = np.roll((pr * dim)[:, :, ::-1, :], -72, axis=3); clim = P.mean(0); lf = land05.reshape(72, 5, 144, 5).mean((1, 3)); isl = lf >= 0.5; lat = 88.75 - 2.5 * np.arange(72)
        print(f'地球の格子(2.5度・{n}年)。地球=GPCP実測 / 式=発生器(乱数{n}年分)'); Ce = P / np.maximum(clim[None], 1e-9); se = summarize(Ce, clim, isl, lat, '地球 GPCP')
        Cg = anomaly_coef(coef, clim.astype(np.float32), isl, lat, n, 1); sg = summarize(Cg, clim, isl, lat, '式で発生')
    else:
        import climate_base as cb
        coef = json.load(open(sys.argv[2])); land, _ = cb.load(sys.argv[3]); Z = np.load(sys.argv[4]); Pc = (Z['P_all'] if 'P_all' in Z.files else Z['P']).astype(np.float32); yrs = int(sys.argv[5]) if len(sys.argv) > 5 else 30; seed = int(sys.argv[6]) if len(sys.argv) > 6 else 1
        h, w = land.shape; lat = cb.lat_rows(h); import time; t0 = time.time(); C = anomaly_coef(coef, Pc, land, lat, yrs, seed); print(f'世界地図 {h}×{w} で {yrs}年分を発生 {time.time() - t0:.0f}秒')
        summarize(C, Pc, land, lat, '世界地図(式)'); np.savez_compressed(os.path.join(os.path.dirname(sys.argv[4]) or '.', 'anomaly_world.npz'), C=C[:5].astype(np.float16))
