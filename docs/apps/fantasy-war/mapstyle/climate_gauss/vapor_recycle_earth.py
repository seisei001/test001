exec(open('a3.py').read().split("def sp(a,b,mk)")[0])
from scipy.ndimage import gaussian_filter
from curtain import to_earth_quantiles
PH='../pwgh/'
# 蒸発の潜在量=温度の関数(世界地図sp31のPWG出力の中央値曲線を学習。手置きの式ではない)
t31=np.fromfile(PH+'A_cl_temp.bin',np.float32);e31=np.fromfile(PH+'A_cl_pet.bin',np.float32);h31=np.fromfile(PH+'A_refine_h.bin',np.float32)
m=h31>0;bins=np.linspace(-25,32,40);ix=np.digitize(t31[m],bins);tc=[];pc=[]
for b in range(1,len(bins)):
    k=ix==b
    if k.sum()>200: tc.append(t31[m][k].mean());pc.append(np.median(e31[m][k]))
pc=np.maximum.accumulate(pc); f=lambda T:np.interp(T,tc,pc)
T=pw['temp'];PET=f(T)
okm=land&okc&(np.abs(LAT)<75)
rain,M,G=curtain_rain(land,np.where(land,h5,0),lat,0.5,c0=0.0008,a=1.0,sig_cells=1.0)
elat=lat; earth_land=okc
P0=to_earth_quantiles(rain,land,lat,np.where(okc,ann,np.nan),lat,okc,win_deg=7.5)
P0=np.where(land,P0,0)
w=np.cos(np.deg2rad(LAT))
def resid_rank(x,mk):
    from scipy.stats import rankdata
    out=np.full(x.shape,np.nan)
    for lo in range(-75,75,5):
        k=mk&(LAT>=lo)&(LAT<lo+5)&np.isfinite(x)
        if k.sum()>5: out[k]=rankdata(x[k])/k.sum()-0.5
    return out
ra=resid_rank(ann,okm)
def score(x):
    r=resid_rank(x,okm);k=np.isfinite(ra)&np.isfinite(r);return np.corrcoef(ra[k],r[k])[0,1]
print('P0(幕のみ・地球の分位へ)の帯内の並びの相関 %.3f'%score(P0))
def recycle(ET,Lkm):
    src=np.where(land,ET*w,0.0);out=np.zeros_like(src)
    for lo in range(-90,90,10):
        c=np.cos(np.deg2rad(lo+5));sy=Lkm/55.6;sx=Lkm/(55.6*max(c,0.15))
        g=gaussian_filter(src,(sy,sx),mode=('nearest','wrap'));rows=(LAT>=lo)&(LAT<lo+10);out[rows]=g[rows]
    return np.where(land,out/np.maximum(w,0.05),0)
ET=np.where(land,np.minimum(P0,PET),0)
print('蒸発へ戻る割合(PETは温度から) %.3f (地球0.66)'%(np.sum((ET*w)[okm])/np.sum((P0*w)[okm])))
for L in (300,600,1000,2000):
    R=recycle(ET,L); R=R/np.sum((R*w)[okm])*np.sum((P0*w)[okm])
    for rho in (0.2,0.4):
        Pn=(1-rho)*P0+rho*R
        print('L=%4dkm 再循環比%.1f: 並びの相関 %.3f  (幕のみ %.3f)'%(L,rho,score(Pn),score(P0)))
