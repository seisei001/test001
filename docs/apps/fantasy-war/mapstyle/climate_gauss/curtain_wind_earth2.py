import numpy as np, xarray as xr
from scipy.ndimage import map_coordinates
exec(open('a3.py').read().split("print('風の効かせ方")[0])
U=xr.open_dataset('/home/claude/earthdata/uwnd.nc',decode_times=False).uwnd.values; V=xr.open_dataset('/home/claude/earthdata/vwnd.nc',decode_times=False).vwnd.values
nl=xr.open_dataset('/home/claude/earthdata/uwnd.nc',decode_times=False).lat.values; print('NCEP緯度の向き',nl[0],nl[-1])
def to05(F):   # (73,144) → (360,720) 経度-180..180
    ly=np.interp(lat,nl[::-1] if nl[0]>nl[-1] else nl, np.arange(73)[::-1] if nl[0]>nl[-1] else np.arange(73))
    lx=(((np.arange(720)+.5)/2)%360)/2.5
    yy,xx=np.meshgrid(ly,lx,indexing='ij'); return map_coordinates(F,[yy,xx],order=1,mode='grid-wrap')
Ua=to05(U.mean(0)); Va=to05(V.mean(0)); sp_=np.hypot(Ua,Va)
print('年平均の風 緯度帯ごとの平均(東向き,北向き,m/s): ',[(lo,round(float(Ua[(np.abs(LAT)>=lo)&(np.abs(LAT)<lo+15)].mean()),1),round(float(Va[(np.abs(LAT)>=lo)&(np.abs(LAT)<lo+15)].mean()),1)) for lo in (0,15,30,45,60)])
def resid(x,m0):
    out=np.full_like(x,np.nan,dtype=np.float64)
    for lo in range(-75,75,5):
        mk=m0&(LAT>=lo)&(LAT<lo+5)&np.isfinite(x)&(x>0)
        if mk.sum()>5: out[mk]=np.log(x[mk])-np.log(x[mk]).mean()
    return out
def sp(a,b,mk):
    mk=mk&np.isfinite(a)&np.isfinite(b)&(a>0)&(b>0); return spearmanr(np.log(a[mk]),np.log(b[mk]))[0]
m0=land&okc; ra=resid(ann,m0)

Um=[to05(U[m]) for m in range(12)]; Vm=[to05(V[m]) for m in range(12)]
def run(k,mode):
    if mode=='annual':
        sp0=np.hypot(Ua,Va); w=(Ua/np.maximum(sp0,1e-6)*np.clip(sp0/6,0,1),Va/np.maximum(sp0,1e-6)*np.clip(sp0/6,0,1)); return np.array(curtain_rain(land,np.where(land,h5,0),lat,0.5,c0=0.0008,a=1.0,sig_cells=1.0,wind_k=k,wind=w)[0],np.float64)
    tot=0
    for m in range(12):
        s0=np.hypot(Um[m],Vm[m]); w=(Um[m]/np.maximum(s0,1e-6)*np.clip(s0/6,0,1),Vm[m]/np.maximum(s0,1e-6)*np.clip(s0/6,0,1))
        tot=tot+np.array(curtain_rain(land,np.where(land,h5,0),lat,0.5,c0=0.0008,a=1.0,sig_cells=1.0,wind_k=k,wind=w)[0],np.float64)/12
    return tot
m0=land&okc; ra=resid(ann,m0)
print('設定                 帯内の並び(0〜15/15〜30/30〜45/45〜60/60〜75度)   帯の平均を引いた残りの相関')
for nm,k,mode in [('風なし',0,'annual'),('年平均の風 k=1.0',1.0,'annual'),('月ごとの風 k=1.0',1.0,'month'),('月ごとの風 k=1.5',1.5,'month'),('月ごとの風 k=2.0',2.0,'month')]:
    rain=run(k,mode)
    r=[sp(rain,ann,m0&(np.abs(LAT)>=lo)&(np.abs(LAT)<hi)) for lo,hi in [(0,15),(15,30),(30,45),(45,60),(60,75)]]
    rc=resid(rain,m0); mk=np.isfinite(ra)&np.isfinite(rc)&(np.abs(LAT)<75)
    print('%-18s'%nm+' '.join('%.2f'%x for x in r)+'     %.3f'%np.corrcoef(ra[mk],rc[mk])[0,1])
