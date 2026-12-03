"""雪解けを川の水量へ: 雨(rain16.npy・確定土台)×気温シミュレーター(temp_world.generate)→積雪・雪解け→上流で足して川の水量→最大月の分布を米国の実測(USGS北部)と比べる。
実行は作業dir(pwgh。rain16.npy など)で: python3 -I snow_river.py  (旧い雪=気温が年周期の波だけ の試作 water_snow_proto.py と同じ方法で比較)"""
import sys, json, glob, numpy as np
from scipy.signal import lfilter
sys.path.insert(0, '/home/claude/test001/docs/apps/fantasy-war/mapstyle/climate_gauss')
import temp_world as tw, snow_world as sw
h, w, T = 350, 700, 365
import os
rain = np.load(os.environ.get('RAIN', 'rain16.npy')).astype(np.float32); ratio = np.load('ratio.npy'); best = np.load('best.npy'); land = np.load('land.half.npy'); lev = np.load('lev.half.npy'); dxk = np.load('dxk.npy')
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
if os.environ.get('RAIN'):      # 雨を差し替えたら、流出割合(降水と潜在蒸発の小さい方を蒸発とする)も作り直す
    A_pet = np.fromfile('A_cl_pet.bin', np.float32); lat_c = np.fromfile('A_lat.bin', np.float32); lon_c = np.fromfile('A_lon.bin', np.float32)
    iy = np.clip(((90 - lat_c) / 180 * h).astype(int), 0, h - 1); ix = np.clip((((lon_c + 180) % 360) / 360 * w).astype(int), 0, w - 1); pix = iy * w + ix; cnt = np.bincount(pix, minlength=h * w)
    PET = np.where(cnt > 0, np.bincount(pix, A_pet, h * w) / np.maximum(cnt, 1), np.nan).reshape(h, w); PET = np.where(np.isfinite(PET), PET, np.nanmean(PET)); ann = rain.sum(0)
    ratio = np.where(land & (ann > 0), np.maximum(ann - np.minimum(ann, PET), 0) / np.maximum(ann, 1e-6), 0).astype(np.float32); rt = ratio.ravel()
hm = np.where(land, np.maximum(elev, 0), 0.0)
print('気温を生成(この世界の陸海・標高)…'); Tf, ice = tw.generate(land, hm, lat, 1)
print('積雪・雪解け…'); sn, swe, liq = sw.snow_run(rain, Tf)
LF = liq.reshape(T, -1); RF = rain.reshape(T, -1); rt = ratio.ravel()
def peakmonth(y): m = np.array([y[int(k * 365 / 12):int((k + 1) * 365 / 12)].mean() for k in range(12)]); return int(np.argmax(m)) + 1, m
cand = np.where(lf & (np.repeat(lat, w) >= 44) & (area >= 1e3))[0]; rng = np.random.default_rng(2); EDG = [1e3, 1e4, 1e5, 1e12]; pk = np.concatenate([rng.choice(c, min(40, len(c)), replace=False) for c in [cand[(area[cand] >= EDG[i]) & (area[cand] < EDG[i + 1])] for i in range(3)] if len(c)])
H0 = np.zeros(12); H1 = np.zeros(12); Rr = []; CACHE = []
for p in pk:
    S = upstream(p); A = area[p]; tau = 3 + np.sqrt(A) / 86.4; a = 1 - np.exp(-1 / tau)
    for X, H in ((RF, H0), (LF, H1)):
        ro = (X[:, S] * rt[S][None] * cellarea[S][None]).sum(1) / cellarea[S].sum()
        y = lfilter([a], [1, -(1 - a)], np.concatenate([ro] * 3))[T:2 * T]; pm, m = peakmonth(y); H[pm - 1] += 1
        if X is LF: CACHE.append((ro, a, S))
        if X is LF and m.max() > 0: Rr.append(m.max() / max(m.min(), 0.02 * m.max()))
d = json.load(open('../usgs/usgs_dv.json')); sites = {}
for f in glob.glob('../usgs/site_*.txt'):
    L = [l for l in open(f, errors='ignore') if not l.startswith('#')]; hd = L[0].rstrip('\n').split('\t')
    for l in L[2:]:
        v = dict(zip(hd, l.rstrip('\n').split('\t')))
        try: sites[v['site_no']] = (float(v['dec_lat_va']), float(v['drain_area_va']) * 2.59)
        except: pass
U = np.zeros(12); n = 0; Rus = []; OBS = []
for sid, v in d['data'].items():
    if sid not in sites or sites[sid][0] < 44 or sites[sid][1] < 1e3: continue
    for yr in ('2015', '2016'):
        x = [(int(t[5:7]), q) for t, q in v if t.startswith(yr)]
        if len(x) < 360: continue
        m = np.array([np.mean([q for k, q in x if k == mm]) for mm in range(1, 13)]); U[np.argmax(m)] += 1; n += 1; Rus.append(m.max() / max(m.min(), 1e-6)); OBS.append((sites[sid][1], yr, m.max() / max(m.min(), 1e-6), np.argmax(m) + 1))
print('北の川 %d本から%d本' % (len(cand), len(pk))); print('最大月の分布(1〜12月・%)')
for nm, H in (('雪なし   ', H0), ('雪あり(新・気温生成)', H1), ('USGS実測 ', U)): print(nm, (H / H.sum() * 100).round(0).astype(int))
sp = lambda H: H[3:6].sum() / H.sum() * 100
print('4〜6月が最大の川の割合: 雪なし %.0f%%・雪あり %.0f%%・実測 %.0f%%' % (sp(H0), sp(H1), sp(U))); print('月最大÷最小(中央値) 雪あり %.1f / 実測 %.1f' % (np.median(Rr), np.median(Rus)))

# ---- 基底流(地下水・湖のゆっくりの流れ)を川の大きさ別に。流出の一部fを、時定数k日の1段の貯水を通してから川へ(年の合計は変えない)。
# 指標は2つ(月最大÷最小の中央値・4〜6月が最大の川の割合)。fとkは実測の2015年で選び、見ていない2016年の実測で試験する(大きさ3段ごと)。
def route(ro, a, f, k):
    kk = 1 - np.exp(-1 / k); slow = lfilter([kk], [1, -(1 - kk)], np.concatenate([ro] * 3))[T:2 * T] if f > 0 else 0
    q = (1 - f) * ro + f * slow; return lfilter([a], [1, -(1 - a)], np.concatenate([q] * 3))[T:2 * T]
cls = lambda A: 0 if A < 1e4 else (1 if A < 1e5 else 2)
rivA = [area[p] for p in pk]
def sim(c, f, k):
    R = []; P46 = []
    for (ro, a, _S), A in zip(CACHE, rivA):
        if cls(A) != c: continue
        y = route(ro, a, f, k); pm, m = peakmonth(y); P46.append(3 <= pm - 1 <= 5)
        if m.max() > 0: R.append(m.max() / max(m.min(), 1e-6 * m.max()))
    return np.median(R), np.mean(P46) * 100, len(R)
def obs(c, yr):
    o = [(r, pm) for A, y, r, pm in OBS if cls(A) == c and y == yr]
    return np.median([r for r, _ in o]), np.mean([3 <= pm - 1 <= 5 for _, pm in o]) * 100, len(o)
names = ['小(1千〜1万km2)', '中(1万〜10万km2)', '大(10万km2超)']; FS = (0.0, 0.2, 0.4, 0.6, 0.8); KS = (15, 30, 60, 120, 240, 480)
print('\n基底流を大きさ別に(2015の実測で選び2016で試験)')
for c in range(3):
    o15 = obs(c, '2015'); o16 = obs(c, '2016'); best = None
    for f in FS:
        for k in KS:
            r, p, n = sim(c, f, k)
            e = abs(np.log(max(r, 1e-3) / o15[0])) + abs(p - o15[1]) / 100
            if best is None or e < best[0]: best = (e, f, k, r, p, n)
    _, f, k, r, p, n = best
    print(names[c], '生成%d本・実測2015 %d地点/2016 %d地点' % (n, o15[2], o16[2]), '| 選んだ f=%.1f k=%d' % (f, k), '| 月最大÷最小 生成%.1f 実測2015 %.1f→2016 %.1f' % (r, o15[0], o16[0]), '| 4〜6月最大%% 生成%.0f 実測2015 %.0f→2016 %.0f' % (p, o15[1], o16[1]), '| 探索の端: %s' % ('はい' if f in (FS[0], FS[-1]) or k in (KS[0], KS[-1]) else 'いいえ'))

# ---- 湖(地理から自然に): 窪みの水位(lev)と地面(elev)の差=水が溜まる深さ。上流の窪みの総容量 ÷ 平均の流入 = 湖を通る滞在日数。
# 湖は『平均の水位(つり合い)の上下に動く貯水』で、出口の高さ(lev)で頭打ち=容量まで。各川の流入を、この滞在日数の1段の貯水を通してから川へ。置き値の割合は無い。
print('\n標高の単位の確認: 陸の標高 最大 %.0f・中央値 %.0f' % (elev[land].max(), np.median(elev[land])))
depth = np.where(land, np.maximum(lev - elev, 0), 0).ravel(); pond = depth > 1.0      # 深さ1m超の窪み=湖・池(1mは数値の誤差を除く最小限)
vol_cell = depth * pond * cellarea * 1e6 / 1.0     # m3(深さm × 面積km2→m2)
print('湖・池のマス %d(陸の %.1f%%)・深さの中央値 %.0fm' % (pond.sum(), pond.sum() / lf.sum() * 100, np.median(depth[pond])))
def lake_route(ro, a, S):
    Vup = vol_cell[S].sum(); Q = ro.mean() / 1000 * 1e6 * cellarea[S].sum()      # 平均流入(m3/日)
    tau = float(np.clip(Vup / max(Q, 1e-9), 0, 3650)); kk = 1 - np.exp(-1 / max(tau, 1e-3))
    q = lfilter([kk], [1, -(1 - kk)], np.concatenate([ro] * 3))[T:2 * T] if tau > 0.5 else ro
    return lfilter([a], [1, -(1 - a)], np.concatenate([q] * 3))[T:2 * T], tau
print('\n湖の貯水だけ(基底流なし・割合の調整なし)。生成/実測2015→2016')
for c in range(3):
    R = []; P46 = []; TT = []
    for (ro, a, S), A in zip(CACHE, rivA):
        if cls(A) != c: continue
        y, tau = lake_route(ro, a, S); pm, m = peakmonth(y); P46.append(3 <= pm - 1 <= 5); TT.append(tau)
        if m.max() > 0: R.append(m.max() / max(m.min(), 1e-6 * m.max()))
    o15 = obs(c, '2015'); o16 = obs(c, '2016')
    print(names[c], '| 滞在日数(中央値) %.0f日 | 月最大÷最小 %.1f / 実測 %.1f→%.1f | 4〜6月最大%% %.0f / 実測 %.0f→%.0f' % (np.median(TT), np.median(R), o15[0], o16[0], np.mean(P46) * 100, o15[1], o16[1]))

# ---- 2本立て: 湖の貯水(地理・滞在日数)+基底流(割合f・時定数k=川の大きさ別に選んだ値の中間 f0.6・k240。この比較では動かさない)。冬に枯れる川の割合も見る
def both(ro, a, S, f=0.6, k=240):
    Vup = vol_cell[S].sum(); Q = ro.mean() / 1000 * 1e6 * cellarea[S].sum(); tau = float(np.clip(Vup / max(Q, 1e-9), 0, 3650)); kk = 1 - np.exp(-1 / max(tau, 1e-3))
    q = lfilter([kk], [1, -(1 - kk)], np.concatenate([ro] * 3))[T:2 * T] if tau > 0.5 else ro
    return route(q, a, f, k)
print('\n湖の貯水+基底流(f0.6・k240)の2本立て。川の大きさ別 生成/実測2015→2016')
for c in range(3):
    R = []; P46 = []; dry = []
    for (ro, a, S), A in zip(CACHE, rivA):
        if cls(A) != c: continue
        y = both(ro, a, S); pm, m = peakmonth(y); P46.append(3 <= pm - 1 <= 5); dry.append(m.min() < 0.02 * m.mean())
        if m.max() > 0: R.append(m.max() / max(m.min(), 1e-6 * m.max()))
    o15 = obs(c, '2015'); o16 = obs(c, '2016')
    print(names[c], '| 月最大÷最小 %.1f / 実測 %.1f→%.1f | 4〜6月最大%% %.0f / 実測 %.0f→%.0f | 冬などに枯れる(最小月が平均の2%%未満)川 %.0f%%' % (np.median(R), o15[0], o16[0], np.mean(P46) * 100, o15[1], o16[1], np.mean(dry) * 100))

# ---- 水を減らす(12-03 ユーザー「水を減らしなよ」): ①湖面は潜在蒸発まで蒸発する(陸の蒸発=降水と潜在蒸発の小さい方 より大きい分)を川の水から引く ②自分の雨+上流の流入で潜在蒸発をまかなえない窪みは干上がる=貯水に数えない。置き値の割合は使わない。
if os.environ.get('RAIN'):
    ann_ = rain.sum(0).ravel().astype(np.float64); PETf = PET.ravel().astype(np.float64); Ein = np.zeros(h * w); extra = np.zeros(h * w); wet = np.zeros(h * w, bool); pf = pond.ravel()
    for p in order:
        avail = ann_[p] * cellarea[p] + Ein[p]; e_land = min(ann_[p], PETf[p]) * cellarea[p]
        if pf[p]:
            e = min(PETf[p] * cellarea[p], avail); wet[p] = e >= 0.98 * PETf[p] * cellarea[p]; extra[p] = max(e - e_land, 0)   # 湖面が陸より余分に蒸発する量(mm・km2/年)
        else: e = e_land
        out = max(avail - e, 0.0)
        if par[p] >= 0: Ein[par[p]] += out
    print('\n窪み %d のうち水面が保てる %.0f%%・干上がる %.0f%%' % (pf.sum(), wet[pf].mean() * 100, (1 - wet[pf].mean()) * 100))
    vol_wet = vol_cell * wet
    def reduced(ro, a, S, f=0.6, k=240):
        mean_in = (ro * ratio.ravel()[S][None] * cellarea[S][None]).sum(1).mean() if False else None
        ex = extra[S].sum() / 365.0                                                     # 1日あたりの余分な蒸発(mm・km2/日)
        base = (ro).mean() * cellarea[S].sum()                                           # 上流の1日あたりの平均の雨(同じ単位)
        q = ro * max(1 - ex / max(base * ratio.ravel()[S].mean(), 1e-9), 0.05)           # 流量の形は保ち、蒸発の分だけ水量を減らす
        Vup = vol_wet[S].sum(); Q = q.mean() / 1000 * 1e6 * cellarea[S].sum(); tau = float(np.clip(Vup / max(Q, 1e-9), 0, 3650)); kk = 1 - np.exp(-1 / max(tau, 1e-3))
        q2 = lfilter([kk], [1, -(1 - kk)], np.concatenate([q] * 3))[T:2 * T] if tau > 0.5 else q
        return route(q2, a, f, k), tau
    print('水を減らした2本立て(湖面の蒸発を引く・干上がる窪みは貯水から外す)。川の大きさ別 生成/実測2015→2016')
    for c in range(3):
        R = []; P46 = []; dry = []; TT = []
        for (ro, a, S), A in zip(CACHE, rivA):
            if cls(A) != c: continue
            y, tau = reduced(ro, a, S); pm, m = peakmonth(y); P46.append(3 <= pm - 1 <= 5); dry.append(m.min() < 0.02 * m.mean()); TT.append(tau)
            if m.max() > 0: R.append(m.max() / max(m.min(), 1e-6 * m.max()))
        o15 = obs(c, '2015'); o16 = obs(c, '2016')
        print(names[c], '| 滞在日数(中央値) %.0f | 月最大÷最小 %.1f / 実測 %.1f→%.1f | 4〜6月最大%% %.0f / 実測 %.0f→%.0f | 枯れる川 %.0f%%' % (np.median(TT), np.median(R), o15[0], o16[0], np.mean(P46) * 100, o15[1], o16[1], np.mean(dry) * 100))

# ---- 湖を川の途中の1つずつの貯水として流す(上流から順に。12-03 ユーザー「水を減らしなよ」への答えの続き):
# 前の『上流の湖の総容量÷全体の流量』は、湖を通らない支流の水も一緒に平らにしていた(通らない水=速い水が残るはず)。
# 窪みのマスごとに、そのマスに来る水(自分の流出+上流から流れてくる水)を、そのマスの滞在日数(容量÷平均流入)の貯水に通し、湖面の蒸発を引いてから下流へ。
if os.environ.get('RAIN'):
    N = h * w; Qd = np.zeros((T, N), np.float32); Ro = (LF * rt[None] * cellarea[None]).astype(np.float32)        # 流出(mm・km2/日)
    for p in order:
        q = Qd[:, p] + Ro[:, p]
        if pf[p] and wet[p]:
            Qb = q.mean() / 1000 * 1e6; tau = float(np.clip(vol_cell[p] / max(Qb, 1e-9), 0, 3650)); kk = 1 - np.exp(-1 / max(tau, 1e-3))
            if tau > 0.5: q = lfilter([kk], [1, -(1 - kk)], np.concatenate([q] * 3))[T:2 * T].astype(np.float32)
            q = q * max(1 - extra[p] / max(q.sum(), 1e-9), 0.0)
        elif pf[p] and not wet[p]: q = q * 0.0       # 干上がる窪み=流れが出ていかない
        if par[p] >= 0: Qd[:, par[p]] += q
        Qd[:, p] = q
    print('\n湖を1つずつの貯水として上流から流した場合(基底流 f0.6・k240)。川の大きさ別 生成/実測2015→2016')
    for c in range(3):
        R = []; P46 = []; dry = []; nn = 0
        for (ro_, a, S), A in zip(CACHE, rivA):
            if cls(A) != c: continue
            p = S[0]
            if pf[p]: continue          # 川の観測点は湖・池の上でなく川の上
            q = Qd[:, p] / cellarea[S].sum()
            nn += 1; y = route(q, a, 0.6, 240); pm, m = peakmonth(y); P46.append(3 <= pm - 1 <= 5); dry.append(m.min() < 0.02 * max(m.mean(), 1e-12))
            if m.max() > 0: R.append(m.max() / max(m.min(), 1e-6 * m.max()))
        o15 = obs(c, '2015'); o16 = obs(c, '2016')
        print(names[c], '| 月最大÷最小 %.1f / 実測 %.1f→%.1f | 4〜6月最大%% %.0f / 実測 %.0f→%.0f | 枯れる川 %.0f%%' % (np.median(R), o15[0], o16[0], np.mean(P46) * 100, o15[1], o16[1], np.mean(dry) * 100))

# ---- 低緯度・中緯度の川の確認(実測は米国北部のみなので、実測なしの『壊れないか』の確認): 川の大きさ1千km2超・湖の上を除く・緯度帯(南北とも)各40本
#  枯れる川の割合(最小月が平均の2%未満) / 月最大÷最小(中央値と四分位) / 川の最大月が上流の雨の最大月からずれる月数(中央値・雪の影響のある30度以上は参考)
if os.environ.get('RAIN'):
    print('\n緯度帯別の川(南北とも・各40本)。実測なしの確認。f0.6・k240')
    rng2 = np.random.default_rng(5)
    for lo, hi in ((0, 15), (15, 30), (30, 44)):
        cd = np.where(lf & (np.abs(np.repeat(lat, w)) >= lo) & (np.abs(np.repeat(lat, w)) < hi) & (area >= 1e3) & ~pf)[0]
        if len(cd) == 0: continue
        pk2 = rng2.choice(cd, min(40, len(cd)), replace=False); R = []; dry = []; lag = []; rr = []
        for p in pk2:
            S = upstream(p); A = area[p]; tau_ = 3 + np.sqrt(A) / 86.4; a = 1 - np.exp(-1 / tau_); q = Qd[:, p] / cellarea[S].sum()
            y = route(q, a, 0.6, 240); pm, m = peakmonth(y); dry.append(m.min() < 0.02 * max(m.mean(), 1e-12))
            if m.max() > 0: R.append(m.max() / max(m.min(), 1e-6 * m.max()))
            rain_up = (RF[:, S] * cellarea[S][None]).sum(1); rpm, _ = peakmonth(rain_up); d_ = (pm - rpm + 6) % 12 - 6; lag.append(d_)
            rr.append(Qd[:, p].sum() / max((RF[:, S] * cellarea[S][None]).sum(), 1e-9))
        print('%d〜%d度 (%d本) 枯れる川 %.0f%%・月最大÷最小 中央値 %.1f(四分位 %.1f〜%.1f)・川の最大月−雨の最大月 中央値 %+.0fか月・上流の雨のうち川に出る割合 中央値 %.2f' % (lo, hi, len(pk2), np.mean(dry) * 100, np.median(R), *np.percentile(R, [25, 75]), np.median(lag), np.median(rr)))
