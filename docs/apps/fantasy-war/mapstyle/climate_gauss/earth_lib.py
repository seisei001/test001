"""地球の標高で回した結果の評価(共通部品)。観測側は cache/obs.npz に1回だけ作って使い回す。走らせた結果は2.5度・月ごとに集約して cache/runs/<ラベル>.npz に保存し、指標は cache/runs.json に追記する(同じラベルはスキップ)。"""
import sys, os, json, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); CACHE = os.path.join(HERE, 'cache'); sys.path.insert(0, HERE)
import koppen as K
mo = lambda D: np.minimum((np.arange(D) / 30.42).astype(int), 11)
BANDS = ((0, 15), (15, 30), (30, 45), (45, 60))
lat = 90 - 2.5 * (np.arange(72) + 0.5); lat5 = 90 - 180 * (np.arange(360) + .5) / 360; L = lat5[:, None] * np.ones((1, 720))
def _summer(Pyr):
    mmx = np.stack([Pyr[mo(365) == i].sum(0) for i in range(12)]); n = mmx[3:9].sum(0) / np.maximum(mmx.sum(0), 1e-6); s = (mmx[9:].sum(0) + mmx[:3].sum(0)) / np.maximum(mmx.sum(0), 1e-6); return np.where(L >= 0, n, s)
def obs():
    f = os.path.join(CACHE, 'obs.npz')
    if os.path.exists(f): return dict(np.load(f))
    import xarray as xr
    d = np.load('/home/claude/earthdata/earth05.npz'); Pd = d['P']; valid = ~np.isnan(Pd[0, 0]); Pm = np.zeros((12, 72, 144))
    for y in range(2):
        P = np.nan_to_num(Pd[y][:365])
        for m in range(12): Pm[m] += P[mo(365) == m].sum(0).reshape(72, 5, 144, 5).mean((1, 3)) / 2
    eland = valid.reshape(72, 5, 144, 5).mean((1, 3)) > 0.5
    ds = xr.open_dataset('/home/claude/earthdata/air.mon.mean.nc'); A = ds.air.values; yr = ds.time.values.astype('datetime64[Y]').astype(int) + 1970; mon = ds.time.values.astype('datetime64[M]').astype(int) % 12
    Tc = np.stack([A[(yr >= 1991) & (yr <= 2020) & (mon == m)].mean(0) for m in range(12)]); Te = np.roll(0.5 * (Tc[:, :72] + Tc[:, 1:73]), -72, axis=2)   # 【訂正 12-04 18:5x】NCEPは経度0起点・降水と陸は−180起点=−72列回して揃える(以前は180度ずれていた)
    code = np.where(eland, K.classify(Te, Pm, lat), -1); so = _summer(np.nan_to_num(Pd[0][:365]))
    o = dict(Pm=Pm.astype(np.float32), Te=Te.astype(np.float32), eland=eland, code=code, valid=valid, summer=np.array([so[(np.abs(L) >= lo) & (np.abs(L) < hi) & valid].mean() for lo, hi in BANDS]))
    os.makedirs(CACHE, exist_ok=True); np.savez_compressed(f, **o); return o
def run(S, O):
    """S=run dir(tw/world_temp.npz と lw/world_rain.npz)。戻り=(指標dict, 2.5度月ごとのT・P)"""
    t = np.load(S + '/tw/world_temp.npz'); r = np.load(S + '/lw/world_rain.npz'); land = t['land']; Tt = t['T'].astype(np.float32); Rr = r['rain'].astype(np.float32)
    if os.path.exists(S + '/lw/temp_spring_delta.npy'):   # 項目7: 雪の反射による春の気温のずれを足す
        import snow_feedback as sf; _lat = 90 - 180 * (np.arange(land.shape[0]) + .5) / land.shape[0]; Tt = Tt + sf.day_weight(_lat, Tt.shape[0])[:, :, None] * np.load(S + '/lw/temp_spring_delta.npy')[None]
    eland = O['eland']; w = np.cos(np.deg2rad(lat))[:, None] * np.ones((1, 144)) * eland; lw_ = land.astype(float).reshape(72, 5, 144, 5).sum((1, 3))
    Tm = np.stack([Tt[mo(365) == i].mean(0) for i in range(12)]); Pg = np.stack([Rr[mo(365) == i].sum(0) for i in range(12)])
    agg = lambda X: np.where(land, X, 0).reshape(12, 72, 5, 144, 5).sum((2, 4)) / np.maximum(lw_, 1)
    Ts, Ps = agg(Tm), agg(Pg); sim = np.where(eland, K.classify(Ts, Ps, lat), -1); ok = eland & (sim >= 0); obs_c = O['code']
    mainc = lambda c: np.where(c >= 0, np.array([ord(n[0]) for n in K.NAMES])[np.maximum(c, 0)], 0)
    sh = np.array(list(K.shares(sim, w).values())); sho = np.array(list(K.shares(obs_c, w).values()))
    mm = O['valid'] & land; sm = _summer(Rr); sb = np.array([sm[(np.abs(L) >= lo) & (np.abs(L) < hi) & mm].mean() for lo, hi in BANDS])
    rd, top, lag, q = [], [], [], []
    for lo, hi in BANDS:
        k = (np.abs(L) >= lo) & (np.abs(L) < hi) & mm; X = Rr[:, k]; X = X[:, :: max(1, X.shape[1] // 3000)]
        rd.append((X >= 1).mean() * 100); top.append(np.sort(X, axis=0)[::-1][:37].sum() / max(X.sum(), 1e-6) * 100); lag.append(np.corrcoef(X[:-1].ravel(), X[1:].ravel())[0, 1])
        q.append(np.percentile(Rr.sum(0)[k], [25, 50, 75]).round().tolist())
    M = dict(main_agree=float((w * (mainc(sim) == mainc(obs_c)) * ok).sum() / (w * ok).sum() * 100), class30_agree=float((w * (sim == obs_c) * ok).sum() / (w * ok).sum() * 100),
             shares=sh.round(1).tolist(), share_diff=float(np.abs(sh - sho).sum()), summer=sb.round(3).tolist(), summer_err=float(np.abs(sb - O['summer']).mean()),
             rain_day=np.round(rd, 1).tolist(), top37=np.round(top, 1).tolist(), lag1=np.round(lag, 2).tolist(), ann_q=q)
    return M, Ts.astype(np.float16), Ps.astype(np.float16)
def record(label, change, seed, S, force=False):
    jf = os.path.join(CACHE, 'runs.json'); J = json.load(open(jf, encoding='utf-8')) if os.path.exists(jf) else dict(obs=None, runs=[])
    if any(r['label'] == label for r in J['runs']) and not force: print('スキップ(記録済み):', label); return
    O = obs(); M, Ts, Ps = run(S, O); os.makedirs(os.path.join(CACHE, 'runs'), exist_ok=True); np.savez_compressed(os.path.join(CACHE, 'runs', label + '.npz'), T=Ts, P=Ps)
    import datetime; J['obs'] = dict(shares=np.array(list(K.shares(O['code'], np.cos(np.deg2rad(lat))[:, None] * np.ones((1, 144)) * O['eland']).values())).round(1).tolist(), summer=O['summer'].round(3).tolist())
    J['runs'] = [r for r in J['runs'] if r['label'] != label] + [dict(label=label, change=change, seed=seed, date=datetime.date.today().isoformat(), **M)]
    json.dump(J, open(jf, 'w', encoding='utf-8'), ensure_ascii=False, indent=1); print('記録:', label, '主分類一致 %.1f 面積差 %.1f 夏の雨の差 %.3f' % (M['main_agree'], M['share_diff'], M['summer_err']))
if __name__ == '__main__':
    a = sys.argv[1:]; record(a[0], a[1], int(a[2]), a[3], force='--force' in a)
