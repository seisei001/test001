import numpy as np, tifffile, warnings; warnings.filterwarnings('ignore')
exec(open('a3.py').read().split("def sp(a,b,mk)")[0].replace("rain,M,G=curtain_rain","rain,M,G=curtain_rain"))
from scipy.ndimage import distance_transform_edt
T_=np.load('../t/t_fit.npz'); pa=T_['pa']
# 地球の気温(0.5度)
Tm=[]
for m in range(1,13):
    b=tifffile.imread(S+'wc/tavg/wc2.1_10m_tavg_%02d.tif'%m).astype(np.float32); b[b<-1e30]=np.nan; Tm.append(b)
Tm=np.array(Tm); T5=agg(np.nanmean(Tm,0),3); A5=agg((np.nanmax(Tm,0)-np.nanmin(Tm,0))/2,3)
m0=land&okc&(np.abs(LAT)<75)
def band_std(X,Y,mk,bw=5):   # 緯度5度帯の平均だけで予想した差の標準偏差
    out=np.full(X.shape,np.nan)
    for lo in range(-75,75,bw):
        k=mk&(LAT>=lo)&(LAT<lo+bw)
        if k.sum()>3: out[k]=X[k].mean()
    return np.nanstd((X-out)[mk])
# ---- A 年降水の並び
def sp(a,b,mk):
    mk=mk&np.isfinite(a)&np.isfinite(b)&(a>0)&(b>0); return spearmanr(np.log(a[mk]),np.log(b[mk]))[0]
rain,M,G=curtain_rain(land,np.where(land,h5,0),lat,0.5,c0=0.0008,a=1.0,sig_cells=1.0); cur=np.array(rain,np.float64)
pwp=pw['precip']
def bandrank(x,mk):  # 5度帯の中の順位(0〜1)
    out=np.full(x.shape,np.nan)
    for lo in range(-75,75,5):
        k=mk&(LAT>=lo)&(LAT<lo+5)&np.isfinite(x)&(x>0)
        if k.sum()>5: out[k]=(np.argsort(np.argsort(x[k]))+.5)/k.sum()
    return out
rc,rp=bandrank(cur,m0),bandrank(pwp,m0); hyb=(rc+rp)/2
bands=[(0,15),(15,30),(30,45),(45,60),(60,75)]
print('A 年降水の並び(帯内の順位相関 0〜15/15〜30/30〜45/45〜60/60〜75度 と 全体の残り相関)')
def resid(x):
    out=np.full_like(x,np.nan,dtype=np.float64)
    for lo in range(-75,75,5):
        k=m0&(LAT>=lo)&(LAT<lo+5)&np.isfinite(x)
        if k.sum()>5: out[k]=x[k]-x[k].mean()
    return out
ra=resid(bandrank(ann,m0))
for nm,x in [('幕',rc),('PWG',rp),('順位の平均(ハイブリッド)',hyb)]:
    r=[sp(x+1,ann,m0&(np.abs(LAT)>=lo)&(np.abs(LAT)<hi)) for lo,hi in bands]; rr=resid(x); mk=np.isfinite(ra)&np.isfinite(rr)
    print('%-22s'%nm+' '.join('%.2f'%v for v in r)+'   %.3f'%np.corrcoef(ra[mk],rr[mk])[0,1])
# ---- B 月の配分
sm=np.array([3,4,5,6,7,8]); wm=np.array([9,10,11,0,1,2])
share=P5/np.maximum(ann,1e-6)                                       # (12,360,720)
sP=np.where(LAT>0,P5[sm].sum(0),P5[wm].sum(0))/np.maximum(ann,1e-6)
isS=np.zeros((12,360,720),bool); isS[sm]=(LAT>0)[None].repeat(6,0)&True; isS[wm]=(LAT<=0)[None].repeat(6,0)&True
isS=np.where(LAT[None]>0,np.isin(np.arange(12),sm)[:,None,None],np.isin(np.arange(12),wm)[:,None,None])
def prof(ps): return np.where(isS,ps[None]/6,(1-ps[None])/6)
ps_pwg=pw['pSummer']
ps_band=np.full(LAT.shape,np.nan)
for lo in range(-75,75,5):
    k=m0&(LAT>=lo)&(LAT<lo+5)&np.isfinite(sP)
    if k.sum()>3: ps_band[(LAT>=lo)&(LAT<lo+5)]=sP[k].mean()
ps_hyb=np.where(np.abs(LAT)<60,ps_pwg,ps_band)
def err(ps,mk): return np.abs(share-prof(ps))[:,mk].sum(0).mean()/2
print('\nB 月の配分のずれ(0=一致): 帯  平ら / PWG / 緯度帯の平均の夏割合 / ハイブリッド(60度未満PWG・以上は帯平均)')
for lo,hi in bands:
    mk=m0&(np.abs(LAT)>=lo)&(np.abs(LAT)<hi)&np.isfinite(ps_pwg)
    print('%2d-%2d  %.3f  %.3f  %.3f  %.3f'%(lo,hi,np.abs(share-1/12)[:,mk].sum(0).mean()/2,err(ps_pwg,mk),err(ps_band,mk),err(ps_hyb,mk)))
# ---- C 気温
pt,pam=pw['temp'],pw['tAmp']; dist=distance_transform_edt(land)*55.6*np.maximum(np.cos(np.deg2rad(LAT)),.2)
Ao=(pa[0]*np.sin(np.deg2rad(np.abs(LAT)))+pa[1]*np.sin(np.deg2rad(np.abs(LAT)))**2); Aown=Ao*(1+pa[2]*(1-np.exp(-dist/pa[3])))
mk=m0&np.isfinite(A5)&np.isfinite(pam)
print('\nC 気温の年較差(半幅)の差の標準偏差℃: 緯度帯の平均だけ %.2f / PWG %.2f / 自前の式(緯度+海からの距離。temp_wave_fit) %.2f'%(band_std(A5,A5,mk),np.std((pam-A5)[mk]),np.std((Aown-A5)[mk])))
mk=m0&np.isfinite(T5)&np.isfinite(pt)
print('  気温の年平均の差の標準偏差℃: 緯度帯の平均だけ %.2f / PWG %.2f'%(band_std(T5,T5,mk),np.std((pt-T5)[mk])))
