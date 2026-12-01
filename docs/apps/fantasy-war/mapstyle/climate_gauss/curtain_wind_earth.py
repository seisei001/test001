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

def sp(a,b,mk):
    mk=mk&np.isfinite(a)&np.isfinite(b)&(a>0)&(b>0); return spearmanr(np.log(a[mk]),np.log(b[mk]))[0], mk.sum()
def resid(x,m0):
    out=np.full_like(x,np.nan,dtype=np.float64)
    for lo in range(-75,75,5):
        mk=m0&(LAT>=lo)&(LAT<lo+5)&np.isfinite(x)&(x>0)
        if mk.sum()>5: out[mk]=np.log(x[mk])-np.log(x[mk]).mean()
    return out
m0=land&okc; ra=resid(ann,m0)
print('風の効かせ方(0=風なし)  帯内の並びの一致(0〜15/15〜30/30〜45/45〜60/60〜75度)  5度帯の平均を引いた残りの相関')
for k in [0.0,0.3,0.6,0.9]:
    rain,M,G=curtain_rain(land,np.where(land,h5,0),lat,0.5,c0=0.0008,a=1.0,sig_cells=1.0,wind_k=k)
    r=[]
    for lo,hi in [(0,15),(15,30),(30,45),(45,60),(60,75)]:
        mk=m0&(np.abs(LAT)>=lo)&(np.abs(LAT)<hi); r.append(sp(np.array(rain,np.float64),ann,mk)[0])
    rc=resid(np.array(rain,np.float64),m0); mk=np.isfinite(ra)&np.isfinite(rc)&(np.abs(LAT)<75)
    print('k=%.1f   '%k+' '.join('%.2f'%x for x in r)+'   %.3f'%np.corrcoef(ra[mk],rc[mk])[0,1])
