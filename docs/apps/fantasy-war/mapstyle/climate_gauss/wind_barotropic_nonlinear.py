import sys,time,numpy as np,xarray as xr,warnings;warnings.filterwarnings('ignore')
mode=sys.argv[1];season=sys.argv[2];ndays=int(sys.argv[3]);seed=int(sys.argv[4]) if len(sys.argv)>4 else 0
D='/home/claude/earthdata/';a=6.371e6;Om=7.292e-5
U4=xr.open_dataset(D+'uwnd.mon.ltm.nc',use_cftime=True).uwnd;V4=xr.open_dataset(D+'vwnd.mon.ltm.nc',use_cftime=True).vwnd
mons={'DJF':[11,0,1],'JJA':[5,6,7]}[season]
u500=np.mean([U4.sel(level=500).values[m] for m in mons],0)[::-1];v500=np.mean([V4.sel(level=500).values[m] for m in mons],0)[::-1]   # 南→北
lat_all=U4.lat.values[::-1];lon=U4.lon.values;nlon=len(lon)
sel=np.where(np.abs(lat_all)<=80)[0];lat=lat_all[sel];nlat=len(lat);ph=np.deg2rad(lat);dph=ph[1]-ph[0];c=np.cos(ph);f=2*Om*np.sin(ph);dlam=np.deg2rad(lon[1]-lon[0])
e=xr.open_dataset(D+'etopo60.nc');z=e['z'].coarsen(lat=60,lon=60,boundary='trim').mean()
h=np.nan_to_num(np.clip(z.interp(lat=lat,lon=np.where(lon>180,lon-360,lon)).values,0,None))
if mode=='flat': h=h*0
H=8000.;q_topo=f[:,None]*h/H
ub=u500[sel].mean(1);ub=np.convolve(np.pad(ub,2,mode='edge'),np.ones(5)/5,'valid')
zb_obs=-np.gradient(ub*c,ph)/(a*c)           # 帯平均の渦度(観測の風から)
I=np.arange(1,nlat-1);n=len(I)
# ポアソン(∇²ψ=ζ, 緯度の端でψ=0)の逆行列を波数ごとに
inv=[]
for m in range(nlon//2+1):
    A=np.zeros((n,n))
    for k,j in enumerate(I):
        cp=np.cos(ph[j]+dph/2);cm=np.cos(ph[j]-dph/2);A[k,k]=(-(cp+cm)/(c[j]*dph**2)-m**2*(2-2*np.cos(m*dlam))/(2*c[j]**2*(1-np.cos(dlam))+1e-30)*0 - (2-2*np.cos(m*dlam))/(dlam**2*c[j]**2))/a**2
        if k+1<n: A[k,k+1]=cp/(c[j]*dph**2)/a**2
        if k>0: A[k,k-1]=cm/(c[j]*dph**2)/a**2
    inv.append(np.linalg.inv(A))
inv=np.array(inv)
def psi_of(zeta):
    Z=np.fft.rfft(zeta[I],axis=1);P=np.einsum('mjk,km->jm',inv,Z);psi=np.zeros((nlat,nlon));psi[I]=np.fft.irfft(P,n=nlon,axis=1);return psi
def lap(x):
    out=np.zeros_like(x);cp=np.cos(ph[1:-1]+dph/2)[:,None];cm=np.cos(ph[1:-1]-dph/2)[:,None];cj=c[1:-1][:,None]
    out[1:-1]=(cp*(x[2:]-x[1:-1])-cm*(x[1:-1]-x[:-2]))/(cj*dph**2*a**2)+(np.roll(x[1:-1],-1,1)-2*x[1:-1]+np.roll(x[1:-1],1,1))/(dlam**2*cj**2*a**2);return out
r=1/(10*86400.);tau=10*86400.;nu4=1e14;kh=1.0
def tend(zeta):
    psi=psi_of(zeta);u=np.zeros_like(psi);v=np.zeros_like(psi)
    u[1:-1]=-(psi[2:]-psi[:-2])/(2*dph*a);v=(np.roll(psi,-1,1)-np.roll(psi,1,1))/(2*dlam*a*c[:,None]);
    q=zeta+f[:,None]+kh*q_topo
    qlam=(np.roll(q,-1,1)-np.roll(q,1,1))/(2*dlam);qph=np.zeros_like(q);qph[1:-1]=(q[2:]-q[:-2])/(2*dph)
    dz=-(u*qlam/(a*c[:,None])+v*qph/a)
    zm=zeta.mean(1,keepdims=True);dz+=-r*(zeta-zm)-(zm-zb_obs[:,None])/tau-nu4*lap(lap(zeta))
    dz[0]=0;dz[-1]=0;return dz
rng=np.random.default_rng(seed)
zeta=np.tile(zb_obs[:,None],(1,nlon))+1e-6*np.fft.irfft(np.where(np.arange(nlon//2+1)[None,:]%1==0,(rng.standard_normal((nlat,nlon//2+1))+1j*rng.standard_normal((nlat,nlon//2+1)))*((np.arange(nlon//2+1)>=3)&(np.arange(nlon//2+1)<=10))[None,:],0),n=nlon,axis=1)
zeta[0]=0;zeta[-1]=0
dt=600.;spin=60;steps_day=int(86400/dt);acc=np.zeros((nlat,nlon));cnt=0;halves=[np.zeros((nlat,nlon)),np.zeros((nlat,nlon))];hc=[0,0];t0=time.time()
for d in range(ndays):
    for s in range(steps_day):
        k1=tend(zeta);k2=tend(zeta+.5*dt*k1);k3=tend(zeta+.5*dt*k2);k4=tend(zeta+dt*k3);zeta=zeta+dt/6*(k1+2*k2+2*k3+k4)
    if d>=spin:
        psi=psi_of(zeta);acc+=psi;cnt+=1;hi=0 if d<spin+(ndays-spin)//2 else 1;halves[hi]+=psi;hc[hi]+=1
    if d%20==0: print(mode,season,'日',d,'経過%.0fs'%(time.time()-t0),'最大風%.0f'%np.abs(-(psi_of(zeta)[2:]-psi_of(zeta)[:-2])/(2*dph*a)).max(),flush=True)
np.savez('bt2_%s_%s_%d.npz'%(mode,season,seed),psi=acc/cnt,p1=halves[0]/hc[0],p2=halves[1]/hc[1],lat=lat,lon=lon,u500=u500[sel],v500=v500[sel],h=h)
print('完了',time.time()-t0)
