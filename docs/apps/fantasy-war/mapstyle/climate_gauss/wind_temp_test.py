"""項目6(風と気温)の測定: 気温シミュレーターが外す『場所ごとの気温のずれ』を、生成した風の風上の海の割合で説明できるか(地球・2.5度・月ごと)。
残り=地球の観測の月平均気温 − 今の本線の生成気温(cache/runs/sea-s*.npz)。説明する量=風上の海の割合(風の向きに逆らって歩き、距離で重みを減らす)。
比べる相手=風を使わない海の割合(周りの全方向)。経度の半分で学習→残り半分で試験。"""
import sys, os, numpy as np; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from earth_lib import obs, lat
S = '/tmp/claude-0/-home-claude/1cd05bc6-9ed2-5956-b484-3fece23bc169/scratchpad/earthrun'
O = obs(); Te = O['Te']; el = O['eland']; H, W = 72, 144
dxk = 111.32 * 2.5 * np.maximum(np.cos(np.deg2rad(lat)), 0.05); dyk = 111.32 * 2.5
def upsea(u, v, sea, L=1000.0, K=16):
    F = np.zeros((12, H, W)); ii, jj = np.mgrid[0:H, 0:W].astype(float)
    for m in range(12):
        sp = np.hypot(u[m], v[m]) + 1e-6; ex = -u[m] / sp; ey = v[m] / sp       # 風上へ(北=行が減る)
        y, x = ii.copy(), jj.copy(); acc = np.zeros((H, W)); ws = 0
        for k in range(1, K + 1):
            stepkm = 250.0; x = x + ex * stepkm / dxk[np.clip(y.round().astype(int), 0, H - 1)]; y = y + ey * stepkm / dyk
            yi = np.clip(y.round().astype(int), 0, H - 1); xi = x.round().astype(int) % W; wk = np.exp(-k * stepkm / L)
            acc += wk * sea[yi, xi]; ws += wk
        F[m] = acc / ws
    return F
def isosea(sea, L=1000.0):
    from scipy.ndimage import gaussian_filter
    return np.stack([gaussian_filter(sea.astype(float), sigma=(L / dyk, L / dxk.mean()), mode=['nearest', 'wrap'])] * 12)
def cv(R, X, mask):
    """帯(15度)×季節(冬3か月/夏3か月/他)ごとに傾きを学習(経度の半分)→残り半分で試験。戻り=試験の説明率"""
    seas = np.array([0, 0, 2, 2, 2, 1, 1, 1, 2, 2, 2, 0]); band = (np.abs(lat) // 15).astype(int); hemi = lat >= 0
    win = np.where(hemi[None, :], seas[:, None], np.where(seas[:, None] == 0, 1, np.where(seas[:, None] == 1, 0, 2)))   # 南半球は季節を入れ替える
    pred = np.zeros_like(R); half = (np.arange(W) < W // 2)
    for tr in (half, ~half):
        te = ~tr
        for b in range(6):
            for s in range(3):
                k = mask & (band[None, :, None] == b) & (win[:, :, None] == s)
                ktr = k & tr[None, None, :]; kte = k & te[None, None, :]
                if ktr.sum() < 30 or kte.sum() == 0: continue
                x = X[ktr] - X[ktr].mean(); y = R[ktr] - R[ktr].mean(); c = (x * y).sum() / max((x * x).sum(), 1e-9)
                pred[kte] = R[ktr].mean() + c * (X[kte] - X[ktr].mean())
    r = R[mask]; return 1 - ((r - pred[mask]) ** 2).sum() / ((r - r.mean()) ** 2).sum()
for s in (1, 2, 3):
    z = np.load('cache/runs/sea-s%d.npz' % s); Tb = z['T'].astype(np.float32); wz = np.load(S + '/sea%d/lw/world_wind.npz' % s); u, v, l2 = wz['u'].astype(float), wz['v'].astype(float), wz['land']
    sea = ~l2; R = Te - Tb; mask = np.broadcast_to(el, R.shape) & np.isfinite(R) & (np.abs(lat) < 75)[None, :, None]
    F = upsea(u, v, sea); G = isosea(sea)
    win = np.isin(np.arange(12), [0, 1, 11])
    print('乱数%d 残り(観測−生成)の標準偏差 %.2f℃ | 試験の説明率: 風上の海 %.3f・周りの海(風なし) %.3f・平均だけ %.3f' % (s, R[mask].std(), cv(R, F, mask), cv(R, G, mask), cv(R, np.zeros_like(F), mask)))
    # 北半球の冬の陸(30〜65度)の相関
    k = mask & win[:, None, None] & ((lat > 30) & (lat < 65))[None, :, None]
    print('   北の冬(30〜65度) 残りと風上の海の相関 %.2f・周りの海との相関 %.2f' % (np.corrcoef(R[k], F[k])[0, 1], np.corrcoef(R[k], G[k])[0, 1]))
# ── 観測そのものの『場所ごとのずれ』(帯×月の陸の平均からの差)を風上の海で説明できるか(経度の半分で学習→試験)
print('\n観測の場所ごとのずれ(同じ帯・同じ月の陸の平均との差)を説明する割合(試験)')
band = (np.abs(lat) // 15).astype(int); D = np.zeros_like(Te)
for m in range(12):
    for b in range(6):
        k = el & (band == b)[:, None]
        if k.any(): D[m][k] = Te[m][k] - Te[m][k].mean()
for s in (1, 2, 3):
    wz = np.load(S + '/sea%d/lw/world_wind.npz' % s); u, v, l2 = wz['u'].astype(float), wz['v'].astype(float), wz['land']
    F = upsea(u, v, ~l2); G = isosea(~l2); mask = np.broadcast_to(el, D.shape) & (np.abs(lat) < 75)[None, :, None]
    print('乱数%d の風: 全体 風上の海 %.3f・周りの海 %.3f' % (s, cv(D, F, mask), cv(D, G, mask)), end='')
    for nm, mm in (('冬', [0, 1, 11]), ('夏', [5, 6, 7])):
        mk = mask & np.isin(np.arange(12), mm)[:, None, None] & ((lat > 30) & (lat < 65))[None, :, None]
        print(' | 北30〜65度の%s 風上 %.3f・周り %.3f' % (nm, cv(D, F, mk), cv(D, G, mk)), end='')
    print()
def cv2(R, Xs, mask):
    seas = np.array([0, 0, 2, 2, 2, 1, 1, 1, 2, 2, 2, 0]); band = (np.abs(lat) // 15).astype(int); hemi = lat >= 0
    win = np.where(hemi[None, :], seas[:, None], np.where(seas[:, None] == 0, 1, np.where(seas[:, None] == 1, 0, 2)))
    pred = np.zeros_like(R); half = (np.arange(W) < W // 2)
    for tr in (half, ~half):
        te = ~tr
        for b in range(6):
            for s in range(3):
                k = mask & (band[None, :, None] == b) & (win[:, :, None] == s); ktr = k & tr[None, None, :]; kte = k & te[None, None, :]
                if ktr.sum() < 30 or kte.sum() == 0: continue
                A = np.stack([np.ones(ktr.sum())] + [X[ktr] for X in Xs], 1); c = np.linalg.lstsq(A, R[ktr], rcond=None)[0]
                pred[kte] = np.stack([np.ones(kte.sum())] + [X[kte] for X in Xs], 1) @ c
    r = R[mask]; return 1 - ((r - pred[mask]) ** 2).sum() / ((r - r.mean()) ** 2).sum()
print('\n周りの海+風上の海(2つ合わせて)の説明率(試験)')
for s in (1, 2, 3):
    wz = np.load(S + '/sea%d/lw/world_wind.npz' % s); u, v, l2 = wz['u'].astype(float), wz['v'].astype(float), wz['land']
    F = upsea(u, v, ~l2); G = isosea(~l2); mask = np.broadcast_to(el, D.shape) & (np.abs(lat) < 75)[None, :, None]
    mk = mask & np.isin(np.arange(12), [0, 1, 11])[:, None, None] & ((lat > 30) & (lat < 65))[None, :, None]
    print('乱数%d 全体 周りだけ %.3f → +風上 %.3f | 北の冬 周りだけ %.3f → +風上 %.3f' % (s, cv2(D, [G], mask), cv2(D, [G, F], mask), cv2(D, [G], mk), cv2(D, [G, F], mk)))
# 観測の風(NCEP 850hPa 月平年)での上限
import xarray as xr
U = xr.open_dataset('/home/claude/earthdata/uwnd.mon.ltm.nc', use_cftime=True); V = xr.open_dataset('/home/claude/earthdata/vwnd.mon.ltm.nc', use_cftime=True)
def lv(ds, nm): a = ds[nm].sel(level=850).values; a = 0.5 * (a[:, :72] + a[:, 1:73]); return np.roll(a, -72, axis=2)
uo, vo = lv(U, 'uwnd'), lv(V, 'vwnd'); seao = ~el
Fo = upsea(uo, vo, seao); Go = isosea(seao); mask = np.broadcast_to(el, D.shape) & (np.abs(lat) < 75)[None, :, None]
mk = mask & np.isin(np.arange(12), [0, 1, 11])[:, None, None] & ((lat > 30) & (lat < 65))[None, :, None]
print('観測の風(上限) 全体 周りだけ %.3f → +風上 %.3f | 北の冬 周りだけ %.3f → +風上 %.3f' % (cv2(D, [Go], mask), cv2(D, [Go, Fo], mask), cv2(D, [Go], mk), cv2(D, [Go, Fo], mk)))
