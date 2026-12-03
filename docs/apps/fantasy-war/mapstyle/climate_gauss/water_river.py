"""水の土台の確認(12-03): 雨(還元あり/なし)×気温(生成)→雪→流出→窪み(水面の割合・容量)を川の途中の貯水として上流から流す→川の水量。
基底流(f,k)は川の大きさ別に実測2015で選び2016で試験。低緯度・中緯度は実測なしの『壊れないか』。実行は作業dir(pwgh)で RAIN=rain_new.npy python3 -I water_river.py"""
import os, sys, json, glob, numpy as np
from scipy.signal import lfilter
sys.path.insert(0, '/home/claude/test001/docs/apps/fantasy-war/mapstyle/climate_gauss')
import water_close as wc, temp_world as tw, snow_world as sw
h, w, T = 350, 700, 365
W = wc.load_world(); land = W['land']; lat = W['lat']; A = W['A']; par = W['par']; order = W['order']; PET = W['PET']; phi = W['phi']; vol = W['vol']
rain = np.load(os.environ.get('RAIN', 'rain_new.npy')).astype(np.float32); ann = rain.sum(0)
print('気温を生成・積雪…'); Tf, ice = tw.generate(land, np.where(land, np.maximum(W['elev'], 0), 0.0), lat, 1); sn, swe, liq = sw.snow_run(rain, Tf)
ratio = np.where(land & (ann > 0), np.maximum(ann - np.minimum(ann, PET), 0) / np.maximum(ann, 1e-6), 0)
Eland, Elake, Epot, out_ann = wc.balance(W, ann)
extra = np.maximum(Elake - np.minimum(ann, PET) * phi * A, 0).ravel()
N = h * w; Af = A.ravel(); pf = (phi > 0).ravel(); volf = vol.ravel()
Ro = (liq.reshape(T, -1) * ratio.ravel()[None] * Af[None]).astype(np.float32); Qd = np.zeros((T, N), np.float32); TAU = np.zeros(N)
for p in order:
    q = Qd[:, p] + Ro[:, p]
    if pf[p]:
        Qb = q.mean() / 1000 * 1e6; tau = float(np.clip(volf[p] / max(Qb, 1e-9), 0, 3650)); TAU[p] = tau; kk = 1 - np.exp(-1 / max(tau, 1e-3))
        if tau > 0.5: q = lfilter([kk], [1, -(1 - kk)], np.concatenate([q] * 3))[T:2 * T].astype(np.float32)
        q = q * max(1 - extra[p] / max(q.sum(), 1e-9), 0.0)
    if par[p] >= 0: Qd[:, par[p]] += q
    Qd[:, p] = q
# 川の集水(上流のマス)
ch = np.argsort(par, kind='stable'); ps = par[ch]; start = np.searchsorted(ps, np.arange(N + 1)); area = Af * land.ravel()
for p in order:
    if par[p] >= 0: area[par[p]] += area[p]
def upstream(p):
    S = [np.array([p])]; fr = S[0]
    while len(fr):
        nxt = np.concatenate([ch[start[c]:start[c + 1]] for c in fr]); fr = nxt[nxt != -1]
        if len(fr): S.append(fr)
    return np.concatenate(S)
def peakmonth(y): m = np.array([y[int(k * 365 / 12):int((k + 1) * 365 / 12)].mean() for k in range(12)]); return int(np.argmax(m)) + 1, m
def route(q, a, f, k):
    kk = 1 - np.exp(-1 / k); slow = lfilter([kk], [1, -(1 - kk)], np.concatenate([q] * 3))[T:2 * T]; qq = (1 - f) * q + f * slow
    return lfilter([a], [1, -(1 - a)], np.concatenate([qq] * 3))[T:2 * T]
cls = lambda a: 0 if a < 1e4 else (1 if a < 1e5 else 2); names = ['小(1千〜1万km2)', '中(1万〜10万km2)', '大(10万km2超)']
latf = np.repeat(lat, w); lf = land.ravel(); rng = np.random.default_rng(2)
cand = np.where(lf & (latf >= 44) & (area >= 1e3) & ~pf)[0]; EDG = [1e3, 1e4, 1e5, 1e12]
pk = np.concatenate([rng.choice(c, min(40, len(c)), replace=False) for c in [cand[(area[cand] >= EDG[i]) & (area[cand] < EDG[i + 1])] for i in range(3)] if len(c)])
rivq = [(Qd[:, p] / area[p], 3 + np.sqrt(area[p]) / 86.4, area[p]) for p in pk]
# 実測(USGS北部)
d = json.load(open('../usgs/usgs_dv.json')); sites = {}
for fl in glob.glob('../usgs/site_*.txt'):
    L = [l for l in open(fl, errors='ignore') if not l.startswith('#')]; hd = L[0].rstrip('\n').split('\t')
    for l in L[2:]:
        v = dict(zip(hd, l.rstrip('\n').split('\t')))
        try: sites[v['site_no']] = (float(v['dec_lat_va']), float(v['drain_area_va']) * 2.59)
        except: pass
OBS = []
for sid, v in d['data'].items():
    if sid not in sites or sites[sid][0] < 44 or sites[sid][1] < 1e3: continue
    for yr in ('2015', '2016'):
        x = [(int(t[5:7]), q) for t, q in v if t.startswith(yr)]
        if len(x) < 360: continue
        m = np.array([np.mean([q for k, q in x if k == mm]) for mm in range(1, 13)]); OBS.append((sites[sid][1], yr, m.max() / max(m.min(), 1e-6), np.argmax(m) + 1))
def obs(c, yr):
    o = [(r, pm) for a, y, r, pm in OBS if cls(a) == c and y == yr]; return np.median([r for r, _ in o]), np.mean([3 <= pm - 1 <= 5 for _, pm in o]) * 100, len(o)
def sim(c, f, k):
    R = []; P46 = []
    for (q, a_, A_) in rivq:
        if cls(A_) != c: continue
        y = route(q, 1 - np.exp(-1 / a_), f, k); pm, m = peakmonth(y); P46.append(3 <= pm - 1 <= 5)
        if m.max() > 0: R.append(m.max() / max(m.min(), 1e-6 * m.max()))
    return np.median(R), np.mean(P46) * 100, len(R)
print('窪み %d(陸の%.1f%%)・水面は陸の %.1f%%・容量の合計 %.1e m3・滞在日数(窪みの中央値) %.0f日' % (pf.sum(), pf.sum() / lf.sum() * 100, (phi * A)[land].sum() / A[land].sum() * 100, vol.sum(), np.median(TAU[pf])))
FS = (0.0, 0.2, 0.4, 0.6, 0.8, 0.9); KS = (30, 60, 120, 240, 480, 960); FIT = {}
print('\n基底流を川の大きさ別に(2015の実測で選び2016で試験)')
for c in range(3):
    o15 = obs(c, '2015'); o16 = obs(c, '2016'); best = None
    for f in FS:
        for k in KS:
            r, p, n = sim(c, f, k); e = abs(np.log(max(r, 1e-3) / o15[0])) + abs(p - o15[1]) / 100
            if best is None or e < best[0]: best = (e, f, k, r, p, n)
    _, f, k, r, p, n = best; FIT[c] = (f, k)
    print(names[c], '%d本' % n, '| 選んだ f=%.1f k=%d' % (f, k), '| 月最大÷最小 生成%.1f 実測2015 %.1f→2016 %.1f' % (r, o15[0], o16[0]), '| 4〜6月最大%% 生成%.0f 実測 %.0f→%.0f' % (p, o15[1], o16[1]), '| 探索の端: %s' % ('はい' if f in (FS[0], FS[-1]) or k in (KS[0], KS[-1]) else 'いいえ'))
print('\n緯度帯別の川(南北とも・各40本・川の大きさ別に選んだ基底流を使用・実測なし)')
rng2 = np.random.default_rng(5)
for lo, hi in ((0, 15), (15, 30), (30, 44)):
    cd = np.where(lf & (np.abs(latf) >= lo) & (np.abs(latf) < hi) & (area >= 1e3) & ~pf)[0]
    if len(cd) == 0: continue
    pk2 = rng2.choice(cd, min(40, len(cd)), replace=False); R = []; dry = []; lag = []; rr = []
    for p in pk2:
        S = upstream(p); f, k = FIT[cls(area[p])]; a = 1 - np.exp(-1 / (3 + np.sqrt(area[p]) / 86.4)); q = Qd[:, p] / area[p]
        y = route(q, a, f, k); pm, m = peakmonth(y); dry.append(m.min() < 0.02 * max(m.mean(), 1e-12))
        if m.max() > 0: R.append(m.max() / max(m.min(), 1e-6 * m.max()))
        rain_up = (rain.reshape(T, -1)[:, S] * Af[S][None]).sum(1); rpm, _ = peakmonth(rain_up); lag.append((pm - rpm + 6) % 12 - 6); rr.append(Qd[:, p].sum() / max(rain_up.sum(), 1e-9))
    print('%d〜%d度 (%d本) 枯れる川 %.0f%%・月最大÷最小 中央値 %.1f(四分位 %.1f〜%.1f)・川の最大月−雨の最大月 中央値 %+.0fか月・上流の雨のうち川に出る割合 中央値 %.2f' % (lo, hi, len(pk2), np.mean(dry) * 100, np.median(R), *np.percentile(R, [25, 75]), np.median(lag), np.median(rr)))
