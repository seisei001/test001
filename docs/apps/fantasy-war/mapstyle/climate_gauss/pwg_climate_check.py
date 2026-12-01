import numpy as np, tifffile
from PIL import Image
S='/tmp/claude-0/-home-claude/1cd05bc6-9ed2-5956-b484-3fece23bc169/scratchpad/'
rd=lambda n:np.fromfile('s31_'+n+'.bin',np.float32).reshape(700,1400)
el,T,P,Ta,Ps,Mr=[rd(n) for n in ['elev','temp','precip','tAmp','pSummer','marine']]
w=np.array(Image.open('/home/claude/test001/docs/apps/fantasy-war/mapstyle/pwgsphere/sp31/world-data.png'))
land_w=w[...,0]>=51; land_p=el>0
best=max(range(1400),key=lambda s:(np.roll(land_p,s,1)==land_w).mean()); print('一致する横ずれ',best,'陸の一致率 %.3f'%(np.roll(land_p,best,1)==land_w).mean())
sh=lambda a:np.roll(a,best,1)
T,P,Ta,Ps,Mr,el=[sh(a) for a in (T,P,Ta,Ps,Mr,el)]; land=land_w&(sh(land_p))
lat=90-(np.arange(700)+.5)*180/700; LAT=np.broadcast_to(lat[:,None],(700,1400))
# 世界地図の幕(年の水準・地球に寄せた後)
cur0=np.load(S+'g/lw13/annual_curtain.npy'); print('幕',cur0.shape)
cur=np.repeat(np.repeat(cur0,2,0),2,1).astype(np.float64)[:700,:1400]; cur=np.where(land_w,cur,np.nan)
# 地球(WorldClim 10分格子)
E=np.zeros((1080,2160));
Pm=[];Tm=[]
for m in range(1,13):
    a=tifffile.imread(S+'wc/wc2.1_10m_prec_%02d.tif'%m).astype(np.float32); a[(a<0)|(a<-1e30)]=np.nan; Pm.append(a)
    b=tifffile.imread(S+'wc/tavg/wc2.1_10m_tavg_%02d.tif'%m).astype(np.float32); b[b<-1e30]=np.nan; Tm.append(b)
Pm=np.array(Pm);Tm=np.array(Tm); ok=np.isfinite(Pm).all(0)&np.isfinite(Tm).all(0)
elat=90-(np.arange(1080)+.5)/6; EL=np.broadcast_to(elat[:,None],(1080,2160))
annP=Pm.sum(0); annT=Tm.mean(0); ampT=(Tm.max(0)-Tm.min(0))/2
# 夏半年(北4〜9月・南10〜3月)の割合
sm=np.array([3,4,5,6,7,8]); wm=np.array([9,10,11,0,1,2])
sP=np.where(EL>0,Pm[sm].sum(0),Pm[wm].sum(0))/np.maximum(annP,1e-6)
def band(a,Lt,mk,lo,hi):
    m=mk&(np.abs(Lt)>=lo)&(np.abs(Lt)<hi)&np.isfinite(a); wt=np.cos(np.deg2rad(Lt[m])); return (a[m]*wt).sum()/wt.sum() if m.sum()>50 else np.nan
print('\n緯度帯(北南合わせ・陸) 年降水mm: 地球 / PWG / 世界地図の幕(寄せ後)   気温℃: 地球/PWG(標高込み)   年較差(半幅)℃: 地球/PWG   夏半年の雨の割合: 地球/PWG')
for lo,hi in [(0,15),(15,30),(30,45),(45,60),(60,75)]:
    f=lambda a,Lt,mk:band(a,Lt,mk,lo,hi)
    print('%2d-%2d  %5.0f %5.0f %5.0f   %5.1f %5.1f   %4.1f %4.1f   %.2f %.2f'%(lo,hi,f(annP,EL,ok),f(P,LAT,land),f(cur*1.0,LAT,land),f(annT,EL,ok),f(T,LAT,land),f(ampT,EL,ok),f(Ta,LAT,land),f(sP,EL,ok),f(Ps,LAT,land)))
# 点ごとのばらつき(帯の中の標準偏差) 夏の割合
print('\n夏割合の帯内ばらつき(標準偏差) 地球/PWG')
for lo,hi in [(0,15),(15,30),(30,45),(45,60)]:
    a=sP[ok&(np.abs(EL)>=lo)&(np.abs(EL)<hi)]; b=Ps[land&(np.abs(LAT)>=lo)&(np.abs(LAT)<hi)]; print(lo,hi,'%.2f %.2f'%(np.nanstd(a),np.nanstd(b)))
# 世界地図の幕(寄せ後)との整合: 陸で緯度帯内の相関(対数)
print('\nPWGの年降水と幕の年降水の相関(対数・緯度帯内の陸)')
for lo,hi in [(0,15),(15,30),(30,45),(45,60),(60,75)]:
    m=land&(np.abs(LAT)>=lo)&(np.abs(LAT)<hi)&np.isfinite(cur)&(cur>0); print(lo,hi,'%.2f'%np.corrcoef(np.log1p(P[m]),np.log1p(cur[m]))[0,1],' 比(PWG/幕)の中央値 %.2f'%np.median(P[m]/cur[m]))
np.savez('pwg_aligned.npz',T=T,P=P,Ta=Ta,Ps=Ps,Mr=Mr,el=el,land=land,best=best)
