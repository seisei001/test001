"""水を閉じる試作(12-03 ユーザー「水蒸気は世界の地理から還元も相当大きい。入れ込まないとおかしくなる」)。
陸と湖の蒸発 → 水蒸気 → 風下へ運ばれ、距離で減りながら雨になる(質量保存)→ 雨が増える → 流出と蒸発が変わる…を数回回して落ち着かせる。
蒸発: 陸=降水と潜在蒸発の小さい方。窪みの湖・池=潜在蒸発(ただし自分の雨+上流からの流入が上限=足りなければ干上がる)。
運ぶ向き=大気シミュレーターの基本風(wind_base.up_table)。運ぶ長さLは3通りで見る(地球に合わせた調整はしない)。地球の値(陸の雨のうち陸の蒸発由来 約4割)は結果の比較にだけ使う。
実行は作業dir(pwgh)で: python3 -I vapor_close.py"""
import sys, numpy as np
from scipy.signal import lfilter
sys.path.insert(0, '/home/claude/test001/docs/apps/fantasy-war/mapstyle/climate_gauss')
from wind_base import up_table
h, w = 350, 700
rain = np.load('rain16.npy').astype(np.float32); P0 = rain.sum(0); land = np.load('land.half.npy'); lev = np.load('lev.half.npy'); best = np.load('best.npy'); dxk = np.load('dxk.npy')
b2 = lambda a: a.reshape(h, 2, w, 2).mean((1, 3)); elev = b2(np.fromfile('B_eq_elev.bin', np.float32).reshape(700, 1400)).astype(float)
lat = 90 - 180 * (np.arange(h) + .5) / h
A_pet = np.fromfile('A_cl_pet.bin', np.float32); lat_c = np.fromfile('A_lat.bin', np.float32); lon_c = np.fromfile('A_lon.bin', np.float32)
iy = np.clip(((90 - lat_c) / 180 * h).astype(int), 0, h - 1); ix = np.clip((((lon_c + 180) % 360) / 360 * w).astype(int), 0, w - 1); pix = iy * w + ix
cnt = np.bincount(pix, minlength=h * w); PET = np.where(cnt > 0, np.bincount(pix, A_pet, h * w) / np.maximum(cnt, 1), np.nan).reshape(h, w); PET = np.where(np.isfinite(PET), PET, np.nanmean(PET)).astype(np.float32)
OCE = ~land; E_ocean = np.where(OCE, 1250.0, 0)       # 海の蒸発の目安(12-01から。出典未確認)=海の降水は変えない(海は雨を固定・陸への運びだけ見る)
N8 = [(-1, 0), (1, 0), (0, -1), (0, 1), (-1, -1), (-1, 1), (1, -1), (1, 1)]; dyk = 40075 / 2 / h; cellarea = (dxk * np.ones((1, w))).astype(np.float64) * dyk
lf = land.ravel(); bf = best.ravel(); ii, jj = np.divmod(np.arange(h * w), w); par = np.full(h * w, -1)
for k, (di, dj) in enumerate(N8):
    m = (bf == k) & lf; a = ii + di; ok = m & (a >= 0) & (a < h); q = np.where(ok, a * w + (jj + dj) % w, -1); ok &= lf[np.maximum(q, 0)]; par[ok] = q[ok]
order = np.argsort(-np.where(lf, lev.ravel(), -1e9), kind='stable'); order = order[lf[order]]
import os
depth = np.where(land, np.maximum(lev - elev, 0), 0); pond = (depth > 1.0) if os.environ.get('NOLAKE') != '1' else np.zeros((h, w), bool)   # NOLAKE=1: 湖の蒸発を入れない(陸だけ)
upm = up_table(lat, 850); dirs = -upm        # (12,h): +1=東へ運ぶ(下流=東)・−1=西へ
CA = cellarea
def carry(E, Lkm):
    """陸の蒸発E(mm/年・h×w)を風下へ運び、距離でe^{-d/L}に減りながら雨になる量(mm/年)を返す。向きは月ごと(行ごとに東向き・西向きの月の割合で重みづけ)。質量保存(海へ出た分は海に落ちる=陸の雨に入らない)"""
    out = np.zeros((h, w), np.float64); V = E.astype(np.float64) * CA        # 蒸発の体積相当(mm・km2)
    wpos = (dirs > 0).mean(0); wneg = (dirs < 0).mean(0)                    # 行ごとの東向きの月の割合・西向きの月の割合
    for i in range(h):
        Lc = max(Lkm / max(float(dxk[i, 0]), 1e-3), 0.5); a = np.exp(-1 / Lc)
        for sgn, wt in ((1, wpos[i]), (-1, wneg[i])):
            if wt == 0: continue
            v = V[i] if sgn == 1 else V[i][::-1]; v3 = np.concatenate([v, v, v])
            F = lfilter([1.0], [1.0, -a], v3)                                # F[x] = 自分を含む、風上からの運ばれている量
            r = np.concatenate([[0.0], F[:-1]]) * (1 - a)                    # 次のマスで雨になる分
            rr = r[w:2 * w]; out[i] += wt * (rr if sgn == 1 else rr[::-1]) / CA[i]
    return out
def balance(Ptot):
    """陸の降水Ptot(mm/年)から、蒸発・流出・干上がる湖を出す。窪みのマスは上流の流入を受けて、潜在蒸発まで蒸発"""
    Ql = np.zeros(h * w); E = np.where(land, np.minimum(Ptot, PET), 0.0).ravel().astype(np.float64); Pf = Ptot.ravel().astype(np.float64); Af = CA.ravel(); pf = pond.ravel()
    Ein = np.zeros(h * w)           # 流入(mm・km2)
    Elake = np.zeros(h * w)
    for p in order:
        avail = Pf[p] * Af[p] + Ein[p]                       # この窪みで使える水
        if pf[p]: e = min(PET.ravel()[p] * Af[p], avail); E[p] = e / Af[p]; Elake[p] = e
        else: e = E[p] * Af[p]
        out = max(avail - e, 0.0)
        q = par[p]
        if q >= 0: Ein[q] += out
    return E.reshape(h, w), Elake.reshape(h, w)
def run(Lkm, iters=5):
    Pt = P0.copy(); E, El = balance(Pt)
    for it in range(iters):
        Er = carry(E * land, Lkm); Pn = P0 + Er * land        # 元の雨(海から運ばれた分)+陸の蒸発由来の雨
        d = np.abs(Pn - Pt)[land].mean(); Pt = Pn; E, El = balance(Pt)
    rec = (Er * land)
    return Pt, E, El, rec, d
bands = [(0, 15), (15, 30), (30, 45), (45, 60), (60, 75)]
def rep(Pt, E, El, rec):
    A = CA * land; tot = lambda x: (x * A).sum()
    lakes_E = (El.sum()); lake_cells = pond.sum(); alive = (pond & (El > 0) & (El >= 0.98 * (PET * CA))).sum(); wet = (pond & (np.abs(El - PET * CA) < 1e-6 * PET * CA + 1e-9)).sum()
    print('  陸の雨 元 %.0f→入れた後 %.0f mm/年(+%.0f%%)・陸の雨のうち陸の蒸発由来 %.0f%%・陸の蒸発÷降水 %.2f・流出÷降水 %.2f' % (tot(P0) / A.sum(), tot(Pt) / A.sum(), (tot(Pt) / tot(P0) - 1) * 100, tot(rec) / tot(Pt) * 100, tot(E) / tot(Pt), 1 - tot(E) / tot(Pt)))
    print('  窪みのマス %d のうち、潜在蒸発の分だけ水がある(=水面が保てる)のは %d(%.0f%%)・干上がる(水が足りない)のは %d(%.0f%%)' % (lake_cells, wet, wet / lake_cells * 100, lake_cells - wet, (lake_cells - wet) / lake_cells * 100))
    for lo, hi in bands:
        k = ((np.abs(lat) >= lo) & (np.abs(lat) < hi))[:, None] & land
        if k.any(): print('    %d〜%d度 陸の雨 %.0f→%.0f・陸の蒸発由来 %.0f%%' % (lo, hi, P0[k].mean(), Pt[k].mean(), rec[k].sum() / max(Pt[k].sum(), 1e-9) * 100))
# ---- 総量を保つ版: 陸の雨 = κ×(海から運ばれた分=今の雨P0の形) + 陸の蒸発由来(質量保存)。今のP0は地球の分布へ寄せてあり、すでに陸の蒸発由来を含むはずなので、
# κ(海由来の取り分)を、陸の平均降水が変わらない値に求める(=水蒸気を入れて総量を二重に数えない)。
from scipy.stats import spearmanr
def run_k(Lkm, kap, iters=6):
    Pt = P0.copy(); E, El = balance(Pt)
    for it in range(iters):
        Er = carry(E * land, Lkm); Pn = kap * P0 + Er * land; Pt = Pn; E, El = balance(Pt)
    return Pt, E, El, Er * land
A_ = CA * land; mean = lambda x: (x * A_).sum() / A_.sum()
for Lkm in (500, 1000, 2000):
    lo, hi = 0.2, 1.0
    for _ in range(9):
        k = (lo + hi) / 2; Pt, E, El, rec = run_k(Lkm, k)
        if mean(Pt) > mean(P0): hi = k
        else: lo = k
    k = (lo + hi) / 2; Pt, E, El, rec = run_k(Lkm, k)
    np.save('Pt_L%d.npy' % Lkm, Pt.astype(np.float32)); pond_n = pond.sum(); wet = (pond & (El >= 0.98 * PET * CA)).sum()
    print('運ぶ長さ %d km: 海由来の取り分κ=%.2f・陸の蒸発由来 %.0f%%(陸の雨の平均 %.0f=元 %.0f)・陸の蒸発÷降水 %.2f' % (Lkm, k, rec.sum() / max(Pt[land].sum(), 1e-9) * 100, mean(Pt), mean(P0), mean(E * land) / mean(Pt)))
    print('  水面が保てる窪み %.0f%%・干上がる %.0f%%' % (wet / pond_n * 100, (1 - wet / pond_n) * 100))
    for lo_, hi_ in bands:
        kk = ((np.abs(lat) >= lo_) & (np.abs(lat) < hi_))[:, None] & land
        if kk.any(): print('    %d〜%d度 雨 %.0f→%.0f・陸の蒸発由来 %.0f%%・元との並びの相関(順位) %.2f' % (lo_, hi_, P0[kk].mean(), Pt[kk].mean(), rec[kk].sum() / max(Pt[kk].sum(), 1e-9) * 100, spearmanr(P0[kk], Pt[kk])[0]))
    ch = np.abs(Pt / np.maximum(P0, 1) - 1)[land]; print('  元から2割以上変わるマス %.0f%%' % ((ch > 0.2).mean() * 100))
