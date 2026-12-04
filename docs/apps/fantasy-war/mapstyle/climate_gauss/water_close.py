"""水を閉じる部品(12-03)。世界(PWG seed31・半分の解像度350×700)の流れの向き・窪みの水位・潜在蒸発を読み、
  geometry   : 窪みのマスの水面の割合φと容量(細かい標高 1400×700 の4つの小マスのうち、水位より1m以上低い所だけが水面)
  balance    : 上流から順に 降水+流入 − 陸の蒸発 − 湖面の蒸発 を計算(水面が足りなければ小さくなる=終点の湖)
  carry      : 陸・湖の蒸発 → 水蒸気 → 風下へ距離で減りながら雨になる(質量保存)
  annual_with_recycle : 海由来の取り分κ×今の雨+還元 を、陸の平均降水が変わらないκで求める
作業dir(pwgh。rain16.npy など)で import して使う。"""
import numpy as np
from scipy.signal import lfilter
import sys; sys.path.insert(0, '/home/claude/test001/docs/apps/fantasy-war/mapstyle/climate_gauss')
from wind_base import up_table
h, w = 350, 700
N8 = [(-1, 0), (1, 0), (0, -1), (0, 1), (-1, -1), (-1, 1), (1, -1), (1, 1)]
def load_world():
    b2 = lambda a: a.reshape(h, 2, w, 2).mean((1, 3)); W = {}
    W['land'] = np.load('land.half.npy'); W['lev'] = np.load('lev.half.npy'); W['best'] = np.load('best.npy'); W['dxk'] = np.load('dxk.npy')
    ef = np.fromfile('B_eq_elev.bin', np.float32).reshape(700, 1400).astype(np.float64); W['elev_fine'] = ef; W['elev'] = b2(ef)
    W['lat'] = 90 - 180 * (np.arange(h) + .5) / h
    A_pet = np.fromfile('A_cl_pet.bin', np.float32); lat_c = np.fromfile('A_lat.bin', np.float32); lon_c = np.fromfile('A_lon.bin', np.float32)
    iy = np.clip(((90 - lat_c) / 180 * h).astype(int), 0, h - 1); ix = np.clip((((lon_c + 180) % 360) / 360 * w).astype(int), 0, w - 1); pix = iy * w + ix; cnt = np.bincount(pix, minlength=h * w)
    PET = np.where(cnt > 0, np.bincount(pix, A_pet, h * w) / np.maximum(cnt, 1), np.nan).reshape(h, w); W['PET'] = np.where(np.isfinite(PET), PET, np.nanmean(PET)).astype(np.float64)
    import os
    if os.environ.get('PETSRC', 'pwg') == 'temp' and os.environ.get('TEMPNPZ'):    # 項目4: 潜在蒸発を気温から(pet_temp.py・K=0.95は地球の陸の蒸発÷降水≒0.66に合わせた)。既定=従来のPWGの値・PETSRC=temp で気温から(ユーザー判断待ち)
        from pet_temp import pet_daily
        _T = np.load(os.environ['TEMPNPZ'])['T'].astype(np.float32); W['PET'] = pet_daily(np.moveaxis(_T, 0, -1), W['lat'][:, None] * np.ones((1, w)), np.arange(1, _T.shape[0] + 1), K=0.95).sum(-1).astype(np.float64); del _T
    dyk = 40075 / 2 / h; W['A'] = (W['dxk'] * np.ones((1, w))).astype(np.float64) * dyk                    # 各マスの面積 km2
    lf = W['land'].ravel(); bf = W['best'].ravel(); ii, jj = np.divmod(np.arange(h * w), w); par = np.full(h * w, -1)
    for k, (di, dj) in enumerate(N8):
        m = (bf == k) & lf; a = ii + di; ok = m & (a >= 0) & (a < h); q = np.where(ok, a * w + (jj + dj) % w, -1); ok &= lf[np.maximum(q, 0)]; par[ok] = q[ok]
    W['par'] = par; order = np.argsort(-np.where(lf, W['lev'].ravel(), -1e9), kind='stable'); W['order'] = order[lf[order]]
    W['upm'] = up_table(W['lat'], 850)
    W['phi'], W['vol'] = geometry(W)
    return W
def geometry(W, min_depth=1.0):
    """窪みのマスの水面の割合φ(0〜1)と容量(m3)。マスの水位(lev)より、細かい標高の4つの小マスが min_depth(m)以上低い所が水面。"""
    ef = W['elev_fine']; sub = ef.reshape(h, 2, w, 2).transpose(0, 2, 1, 3).reshape(h, w, 4); lev = W['lev'][..., None]
    dep = (W['land'] & ((W['lev'] - W['elev']) > min_depth))[..., None]               # 窪み=水位がマスの平均標高より1m超高いマスだけ(平らな所の小さな凹凸は湖にしない)
    d = np.where(dep, np.maximum(lev - sub, 0), 0); fl = d > 0
    phi = fl.mean(-1); vol = (np.where(fl, d, 0).sum(-1) / 4) * W['A'] * 1e6      # 深さm×面積(km2→m2)
    return phi, vol
def balance(W, P):
    """降水P(mm/年・h×w)から上流の順に水を閉じる。戻り: 陸の蒸発(mm・km2/年)・湖面の蒸発・湖面の蒸発の潜在量・流出(出ていく水)・水面の広さの比(実際/潜在)"""
    N = h * w; A = W['A'].ravel(); PET = W['PET'].ravel(); Pf = P.ravel().astype(np.float64); phi = W['phi'].ravel(); par = W['par']
    Eland = np.zeros(N); Elake = np.zeros(N); Epot = PET * A * phi; Qin = np.zeros(N); out = np.zeros(N)
    for p in W['order']:
        avail = Pf[p] * A[p] + Qin[p]; el = min(Pf[p], PET[p]) * A[p] * (1 - phi[p]); Eland[p] = el
        lk = min(Epot[p], max(avail - el, 0.0)); Elake[p] = lk; o = max(avail - el - lk, 0.0); out[p] = o
        if par[p] >= 0: Qin[par[p]] += o
    return Eland.reshape(h, w), Elake.reshape(h, w), Epot.reshape(h, w), out.reshape(h, w)
def carry(W, E, Lkm):
    """蒸発E(mm/年)を風下へ運び、e^(-d/L)に減りながら雨になる量(mm/年)。向きは月ごとの割合(行ごと)。質量保存(海へ出た分は陸の雨に入らない)"""
    A = W['A']; dxk = W['dxk']; dirs = -W['upm']; out = np.zeros((h, w)); V = E.astype(np.float64) * A
    wpos = (dirs > 0).mean(0); wneg = (dirs < 0).mean(0)
    for i in range(h):
        Lc = max(Lkm / max(float(dxk[i, 0]), 1e-3), 0.5); a = np.exp(-1 / Lc)
        for sgn, wt in ((1, wpos[i]), (-1, wneg[i])):
            if wt == 0: continue
            v = V[i] if sgn == 1 else V[i][::-1]; F = lfilter([1.0], [1.0, -a], np.concatenate([v, v, v])); r = np.concatenate([[0.0], F[:-1]]) * (1 - a)
            rr = r[w:2 * w]; out[i] += wt * (rr if sgn == 1 else rr[::-1]) / A[i]
    return out
def annual_with_recycle(W, P0, Lkm=1000, iters=6):
    """海由来(今の雨の形)×κ + 陸・湖の蒸発の還元。κは陸の平均降水が変わらない値。戻り=(新しい年降水, κ, 還元の雨, 水の収支の辞書)"""
    land = W['land']; A = W['A'] * land; mean = lambda x: (x * A).sum() / A.sum()
    def run(k):
        Pt = P0.copy()
        for _ in range(iters):
            El, Lk, Ep, out = balance(W, Pt); E = (El + Lk) / np.maximum(W['A'], 1e-9); rec = carry(W, E * land, Lkm) * land; Pt = k * P0 + rec
        return Pt, rec
    lo, hi = 0.2, 1.0
    for _ in range(9):
        k = (lo + hi) / 2; Pt, rec = run(k)
        if mean(Pt) > mean(P0): hi = k
        else: lo = k
    k = (lo + hi) / 2; Pt, rec = run(k); El, Lk, Ep, out = balance(W, Pt)
    return Pt, k, rec, dict(Eland=El, Elake=Lk, Epot=Ep, out=out)
