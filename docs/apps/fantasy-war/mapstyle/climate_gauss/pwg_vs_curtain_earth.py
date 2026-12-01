import sys, numpy as np, tifffile
from scipy.stats import spearmanr
sys.path.insert(0,'/home/claude/test001/docs/apps/fantasy-war/mapstyle/climate_gauss')
from curtain import curtain_rain
S='/tmp/claude-0/-home-claude/1cd05bc6-9ed2-5956-b484-3fece23bc169/scratchpad/'
agg=lambda a,k:np.nanmean(a.reshape(a.shape[0]//k,k,a.shape[1]//k,k),axis=(1,3))
# 地球(WorldClim)を0.5度へ
Pm=[]
for m in range(1,13):
    a=tifffile.imread(S+'wc/wc2.1_10m_prec_%02d.tif'%m).astype(np.float32); a[(a<0)|(a<-1e30)]=np.nan; Pm.append(a)
Pm=np.array(Pm); ok=np.isfinite(Pm).all(0); Pm[:,~ok]=np.nan
import warnings; warnings.filterwarnings('ignore')
P5=np.array([agg(Pm[m],3) for m in range(12)])            # (12,360,720)
ann=P5.sum(0); okc=np.isfinite(ann)
lat=90-(np.arange(360)+.5)/2; LAT=np.broadcast_to(lat[:,None],(360,720))
# PWG(地球の標高で動かした結果。10分格子)→0.5度
rd=lambda n:np.fromfile('earth_pwg_'+n+'.bin',np.float32).reshape(1080,2160)
pw={n:agg(rd(n),3) for n in ['precip','pSummer','temp','tAmp','h']}
# 幕(0.5度の地球の標高)
H=np.fromfile('earth_h5.bin',np.float32).reshape(2160,4320); h5=agg(H,6)
land=h5>0
rain,M,G=curtain_rain(land,np.where(land,h5,0),lat,0.5,c0=0.0008,a=1.0,sig_cells=1.0)
cur=np.array(rain,np.float64)
m0=land&okc
print('陸のマス',m0.sum())
def sp(a,b,mk): 
    mk=mk&np.isfinite(a)&np.isfinite(b)&(a>0)&(b>0); return spearmanr(np.log(a[mk]),np.log(b[mk]))[0], mk.sum()
print('\n緯度帯内の並びの一致(地球の年降水とのスピアマン相関。大きいほど地球の並びに近い)')
print('帯      PWG   幕   (PWGのマス数)  緯度だけ(=0)')
for lo,hi in [(0,15),(15,30),(30,45),(45,60),(60,75)]:
    mk=m0&(np.abs(LAT)>=lo)&(np.abs(LAT)<hi)
    a,n_=sp(pw['precip'],ann,mk); b,_=sp(cur,ann,mk); print('%2d-%2d  %.2f  %.2f  (%d)'%(lo,hi,a,b,n_))
mk=m0&(np.abs(LAT)<75); a,_=sp(pw['precip'],ann,mk); b,_=sp(cur,ann,mk); print('全体(参考。緯度の効きを含む) PWG %.2f 幕 %.2f'%(a,b))
# 緯度帯の平均を引いた後の並び
def resid(x):
    out=np.full_like(x,np.nan,dtype=np.float64)
    for lo in range(-75,75,5):
        mk=m0&(LAT>=lo)&(LAT<lo+5)&np.isfinite(x)&(x>0)
        if mk.sum()>5: out[mk]=np.log(x[mk])-np.log(x[mk]).mean()
    return out
ra,rp,rc=resid(ann),resid(pw['precip']),resid(cur)
mk=np.isfinite(ra)&np.isfinite(rp)&np.isfinite(rc)&(np.abs(LAT)<75)
print('5度帯の平均を引いた残りの並び(地球との相関): PWG %.2f  幕 %.2f'%(np.corrcoef(ra[mk],rp[mk])[0,1],np.corrcoef(ra[mk],rc[mk])[0,1]))
# 季節: 夏半年の割合
sm=np.array([3,4,5,6,7,8]); wm=np.array([9,10,11,0,1,2])
sP=np.where(LAT>0,P5[sm].sum(0),P5[wm].sum(0))/np.maximum(ann,1e-6)
print('\n夏半年の雨の割合 PWG(地球の標高)と地球: 緯度帯別 平均(地球/PWG)・相関・平均絶対差(平ら=0.5との差と比較)')
for lo,hi in [(0,15),(15,30),(30,45),(45,60),(60,75)]:
    mk=m0&(np.abs(LAT)>=lo)&(np.abs(LAT)<hi)&np.isfinite(pw['pSummer'])
    e=np.abs(pw['pSummer'][mk]-sP[mk]).mean(); e0=np.abs(sP[mk]-sP[mk].mean()).mean()
    print('%2d-%2d  %.2f/%.2f  相関 %.2f  PWGの平均絶対差 %.3f  (帯の平均で予想した場合 %.3f)'%(lo,hi,sP[mk].mean(),pw['pSummer'][mk].mean(),np.corrcoef(sP[mk],pw['pSummer'][mk])[0,1],e,e0))
mk=m0&(np.abs(LAT)<75)&np.isfinite(pw['precip']); print('\n年降水の水準(陸・緯度帯別の平均 mm) 地球/PWG/幕(寄せ前)')
for lo,hi in [(0,15),(15,30),(30,45),(45,60),(60,75)]:
    k=m0&(np.abs(LAT)>=lo)&(np.abs(LAT)<hi); wt=np.cos(np.deg2rad(LAT[k])); f=lambda a:(a[k]*wt).sum()/wt.sum()
    print('%2d-%2d %5.0f %5.0f %5.0f'%(lo,hi,f(ann),f(pw['precip']),f(cur)))
