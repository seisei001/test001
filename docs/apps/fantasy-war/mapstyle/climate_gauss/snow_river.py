"""雪解けを川の水量へ: 雨(rain16.npy・確定土台)×気温シミュレーター(temp_world.generate)→積雪・雪解け→上流で足して川の水量→最大月の分布を米国の実測(USGS北部)と比べる。
実行は作業dir(pwgh。rain16.npy など)で: python3 -I snow_river.py  (旧い雪=気温が年周期の波だけ の試作 water_snow_proto.py と同じ方法で比較)"""
import sys, json, glob, numpy as np
from scipy.signal import lfilter
sys.path.insert(0, '/home/claude/test001/docs/apps/fantasy-war/mapstyle/climate_gauss')
import temp_world as tw, snow_world as sw
h, w, T = 350, 700, 365
rain = np.load('rain16.npy').astype(np.float32); ratio = np.load('ratio.npy'); best = np.load('best.npy'); land = np.load('land.half.npy'); lev = np.load('lev.half.npy'); dxk = np.load('dxk.npy')
b2 = lambda a: a.reshape(h, 2, w, 2).mean((1, 3)); elev = b2(np.fromfile('B_eq_elev.bin', np.float32).reshape(700, 1400)).astype(float)
lat = 90 - 180 * (np.arange(h) + .5) / h
N8 = [(-1, 0), (1, 0), (0, -1), (0, 1), (-1, -1), (-1, 1), (1, -1), (1, 1)]
dyk = 40075 / 2 / h; cellarea = (dxk * np.ones((1, w)) * dyk).ravel(); lf = land.ravel(); bf = best.ravel()
ii, jj = np.divmod(np.arange(h * w), w); par = np.full(h * w, -1)
for k, (di, dj) in enumerate(N8):
    m = (bf == k) & lf; a = ii + di; ok = m & (a >= 0) & (a < h); q = np.where(ok, a * w + (jj + dj) % w, -1); ok &= lf[np.maximum(q, 0)]; par[ok] = q[ok]
order = np.argsort(-np.where(lf, lev.ravel(), -1e9), kind='stable'); order = order[lf[order]]
area = cellarea * lf
for p in order:
    q = par[p]
    if q >= 0: area[q] += area[p]
ch = np.argsort(par, kind='stable'); ps = par[ch]; start = np.searchsorted(ps, np.arange(h * w + 1))
def upstream(p):
    S = [np.array([p])]; fr = S[0]
    while len(fr):
        nxt = np.concatenate([ch[start[c]:start[c + 1]] for c in fr]); fr = nxt[nxt != -1]
        if len(fr): S.append(fr)
    return np.concatenate(S)
hm = np.where(land, np.maximum(elev, 0), 0.0)
print('気温を生成(この世界の陸海・標高)…'); Tf, ice = tw.generate(land, hm, lat, 1)
print('積雪・雪解け…'); sn, swe, liq = sw.snow_run(rain, Tf)
LF = liq.reshape(T, -1); RF = rain.reshape(T, -1); rt = ratio.ravel()
def peakmonth(y): m = np.array([y[int(k * 365 / 12):int((k + 1) * 365 / 12)].mean() for k in range(12)]); return int(np.argmax(m)) + 1, m
cand = np.where(lf & (np.repeat(lat, w) >= 44) & (area >= 1e3))[0]; rng = np.random.default_rng(2); pk = rng.choice(cand, min(80, len(cand)), replace=False)
H0 = np.zeros(12); H1 = np.zeros(12); Rr = []; CACHE = []
for p in pk:
    S = upstream(p); A = area[p]; tau = 3 + np.sqrt(A) / 86.4; a = 1 - np.exp(-1 / tau)
    for X, H in ((RF, H0), (LF, H1)):
        ro = (X[:, S] * rt[S][None] * cellarea[S][None]).sum(1) / cellarea[S].sum()
        y = lfilter([a], [1, -(1 - a)], np.concatenate([ro] * 3))[T:2 * T]; pm, m = peakmonth(y); H[pm - 1] += 1
        if X is LF: CACHE.append((ro, a))
        if X is LF and m.max() > 0: Rr.append(m.max() / max(m.min(), 0.02 * m.max()))
d = json.load(open('../usgs/usgs_dv.json')); sites = {}
for f in glob.glob('../usgs/site_*.txt'):
    L = [l for l in open(f, errors='ignore') if not l.startswith('#')]; hd = L[0].rstrip('\n').split('\t')
    for l in L[2:]:
        v = dict(zip(hd, l.rstrip('\n').split('\t')))
        try: sites[v['site_no']] = (float(v['dec_lat_va']), float(v['drain_area_va']) * 2.59)
        except: pass
U = np.zeros(12); n = 0; Rus = []
for sid, v in d['data'].items():
    if sid not in sites or sites[sid][0] < 44 or sites[sid][1] < 1e3: continue
    for yr in ('2015', '2016'):
        x = [(int(t[5:7]), q) for t, q in v if t.startswith(yr)]
        if len(x) < 360: continue
        m = np.array([np.mean([q for k, q in x if k == mm]) for mm in range(1, 13)]); U[np.argmax(m)] += 1; n += 1; Rus.append(m.max() / max(m.min(), 1e-6))
print('北の川 %d本から%d本' % (len(cand), len(pk))); print('最大月の分布(1〜12月・%)')
for nm, H in (('雪なし   ', H0), ('雪あり(新・気温生成)', H1), ('USGS実測 ', U)): print(nm, (H / H.sum() * 100).round(0).astype(int))
sp = lambda H: H[3:6].sum() / H.sum() * 100
print('4〜6月が最大の川の割合: 雪なし %.0f%%・雪あり %.0f%%・実測 %.0f%%' % (sp(H0), sp(H1), sp(U))); print('月最大÷最小(中央値) 雪あり %.1f / 実測 %.1f' % (np.median(Rr), np.median(Rus)))

# ---- 基底流(地下水・湖のゆっくりの流れ): 流出の一部fを、時定数k日の1段の貯め(線形の貯水)を通してから川へ。年の合計は変えない。
# f・kは実測(USGS北部の月最大÷最小の中央値)に合わせて選ぶ(目安の置き値にしない)。選んだ後、最大月の分布が壊れないかを見る。
def route(ro, a, f, k):
    kk = 1 - np.exp(-1 / k); slow = lfilter([kk], [1, -(1 - kk)], np.concatenate([ro] * 3))[T:2 * T] if f > 0 else 0
    q = (1 - f) * ro + f * slow; return lfilter([a], [1, -(1 - a)], np.concatenate([q] * 3))[T:2 * T]
def stats(f, k):
    H = np.zeros(12); R = []
    for ro, a in CACHE:
        y = route(ro, a, f, k); pm, m = peakmonth(y); H[pm - 1] += 1
        if m.max() > 0: R.append(m.max() / max(m.min(), 1e-6 * m.max()))
    return H, np.median(R), np.percentile(R, [25, 75])
print('\n基底流の探索(f=ゆっくり側の割合・k=時定数日)。実測の月最大÷最小(中央値) %.1f' % np.median(Rus))
res = []
for f in (0.2, 0.4, 0.6, 0.8):
    for k in (30, 60, 120, 240):
        H, r, q = stats(f, k); res.append((abs(np.log(r / np.median(Rus))), f, k, r, q, sp(H))); print('  f=%.1f k=%3d 月最大÷最小 %5.1f(四分位 %.1f〜%.1f) 4〜6月最大の割合 %.0f%%' % (f, k, r, q[0], q[1], sp(H)))
_, f, k, r, q, s46 = min(res); H, r, q = stats(f, k)
print('選んだ: f=%.1f k=%d → 月最大÷最小 %.1f(実測 %.1f・四分位 実測 %.1f〜%.1f)' % (f, k, r, np.median(Rus), *np.percentile(Rus, [25, 75])))
print('最大月の分布(%)', (H / H.sum() * 100).round(0).astype(int), ' 実測', (U / U.sum() * 100).round(0).astype(int))
