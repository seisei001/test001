"""ケッペン分類を、(1)地球(NCEP気温+CPC降水・2.5度・2015-16)と(2)世界地図sp31(生成した気温+雨)に当てて比べる。使い方: python3 -I koppen_run.py <出力dir>"""
import sys, os, numpy as np, xarray as xr
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import koppen as K
out = sys.argv[1]; os.makedirs(out, exist_ok=True); S = '/tmp/claude-0/-home-claude/1cd05bc6-9ed2-5956-b484-3fece23bc169/scratchpad/'
mo = lambda D: np.minimum((np.arange(D) / 30.42).astype(int), 11)
# 地球
d = np.load('/home/claude/earthdata/earth05.npz'); Pd = d['P']; valid = ~np.isnan(Pd[0, 0])
Pm = np.zeros((12, 72, 144)); lv = np.zeros((72, 144))
for y in range(2):
    P = np.nan_to_num(Pd[y][:365]); mm = mo(365)
    for m in range(12): Pm[m] += P[mm == m].sum(0).reshape(72, 5, 144, 5).mean((1, 3)) / 2
lv = valid.reshape(72, 5, 144, 5).mean((1, 3)); eland = lv > 0.5
ds = xr.open_dataset('/home/claude/earthdata/air.mon.mean.nc'); A = ds.air.values; yr = ds.time.values.astype('datetime64[Y]').astype(int) + 1970; mon = ds.time.values.astype('datetime64[M]').astype(int) % 12
Tc = np.stack([A[(yr >= 1991) & (yr <= 2020) & (mon == m)].mean(0) for m in range(12)]); Te = np.roll(0.5 * (Tc[:, :72] + Tc[:, 1:73]), -72, axis=2)   # 【訂正 12-04 18:5x】NCEP(経度0起点)を降水・陸(−180起点)へ揃える
elat = 90 - 2.5 * (np.arange(72) + 0.5); ecode = K.classify(Te, Pm, elat); ecode = np.where(eland, ecode, -1)
ew = np.cos(np.deg2rad(elat))[:, None] * np.ones((1, 144)) * eland
# 世界地図
r = np.load(os.environ.get('RAINNPZ', S + 'lw/atm/world_rain.npz')); t = np.load(os.environ.get('TEMPNPZ', S + 'tw/world_temp.npz')); land = t['land']; Rr = r['rain'].astype(np.float32); Tt = t['T'].astype(np.float32); mm = mo(365)
_rp = os.environ.get('RAINNPZ', S + 'lw/atm/world_rain.npz'); _dp = os.path.join(os.path.dirname(_rp), 'temp_spring_delta.npy')
if os.path.exists(_dp):   # 項目7: 雪の反射による春の気温のずれ
    import snow_feedback as sf; _wl = 90 - 180 * (np.arange(land.shape[0]) + .5) / land.shape[0]; Tt = Tt + sf.day_weight(_wl, Tt.shape[0])[:, :, None] * np.load(_dp)[None]; print('春の気温のずれを足した')
Pw = np.stack([Rr[mm == m].sum(0) for m in range(12)]); Tw = np.stack([Tt[mm == m].mean(0) for m in range(12)]); h, w = land.shape
wlat = 90 - 180 * (np.arange(h) + .5) / h; wcode = K.classify(Tw, Pw, wlat); wcode = np.where(land, wcode, -1); ww = np.cos(np.deg2rad(wlat))[:, None] * np.ones((1, w)) * land
print('主分類の面積割合(陸・%)  A熱帯/B乾燥/C温帯/D冷帯/E極')
for nm, cd, ar in (('地球(2.5度・2015-16の雨・NCEP気温。南極なし)', ecode, ew), ('世界地図sp31(生成)', wcode, ww)):
    g = K.shares(cd, ar); print(nm, ' / '.join('%s %.1f' % (k, v) for k, v in g.items()))
print('(参考: Peelら2007の地球 B30.2・D24.6・A19.0・C13.4・E12.8)')
for nm, cd, ar, lt in (('地球', ecode, ew, elat), ('sp31', wcode, ww, wlat)):
    print(nm, '緯度帯(絶対値)ごとの主分類の割合% [A/B/C/D/E]')
    for lo, hi in ((0, 15), (15, 30), (30, 45), (45, 60), (60, 75), (75, 91)):
        k = ((np.abs(lt) >= lo) & (np.abs(lt) < hi))[:, None] * np.ones((1, cd.shape[1]), bool) & (cd >= 0)
        if (ar * k).sum() == 0: continue
        g = K.shares(cd, ar, k); print('  %d〜%d度: ' % (lo, hi) + ' '.join('%s%3.0f' % (kk, v) for kk, v in g.items()))
print('sp31 の上位クラス(陸の面積%): ' + ', '.join('%s%s %.1f' % (K.NAMES[i], '', v) for i, v in sorted(((i, (ww * (wcode == i)).sum() / ww.sum() * 100) for i in range(len(K.NAMES))), key=lambda x: -x[1])[:10]))
np.savez_compressed(os.path.join(out, 'koppen_sp31.npz'), code=wcode, land=land)
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
from matplotlib.colors import ListedColormap
plt.rcParams['font.family'] = ['Noto Sans CJK JP', 'IPAGothic', 'sans-serif']
col = {'Af':'#0000ff','Am':'#0078ff','Aw':'#46a9fa','BWh':'#ff0000','BWk':'#ff9696','BSh':'#f5a500','BSk':'#ffdc64','Csa':'#ffff00','Csb':'#c8c800','Csc':'#969600','Cwa':'#96ff96','Cwb':'#64c864','Cwc':'#329632','Cfa':'#c8ff50','Cfb':'#64ff50','Cfc':'#32c800','Dsa':'#ff00ff','Dsb':'#c800c8','Dsc':'#963296','Dsd':'#966496','Dwa':'#abb1ff','Dwb':'#5a78dc','Dwc':'#4b50b4','Dwd':'#320087','Dfa':'#00ffff','Dfb':'#37c8ff','Dfc':'#007d7d','Dfd':'#00465f','ET':'#b2b2b2','EF':'#666666'}
cm = ListedColormap(['#ffffff'] + [col[n] for n in K.NAMES])
fig, ax = plt.subplots(1, 2, figsize=(18, 5.2))
ax[0].imshow(ecode + 1, cmap=cm, vmin=0, vmax=len(K.NAMES), interpolation='nearest'); ax[0].set_title('地球(ケッペン・同じ方法。2.5度・南極は雨データなし)')
ax[1].imshow(wcode + 1, cmap=cm, vmin=0, vmax=len(K.NAMES), interpolation='nearest'); ax[1].set_title('世界地図sp31(生成した気温と雨から)')
for x in ax: x.axis('off')
import matplotlib.patches as mp; used = sorted(set(np.unique(wcode)) - {-1})
fig.legend(handles=[mp.Patch(color=col[K.NAMES[i]], label='%s %s' % (K.NAMES[i], K.JA[K.NAMES[i]])) for i in used], loc='lower center', ncol=8, fontsize=8)
plt.tight_layout(rect=(0, 0.1, 1, 1)); plt.savefig(os.path.join(out, 'koppen_sp31.png'), dpi=70)
