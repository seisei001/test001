import numpy as np,xarray as xr,warnings;warnings.filterwarnings('ignore')
D='/home/claude/earthdata/';a=6.371e6;Om=7.292e-5
U4=xr.open_dataset(D+'uwnd.mon.ltm.nc',use_cftime=True).uwnd;V4=xr.open_dataset(D+'vwnd.mon.ltm.nc',use_cftime=True).vwnd
lat=U4.lat.values;lon=U4.lon.values;nlat,nlon=len(lat),len(lon)
# 標高(2.5度)
e=xr.open_dataset(D+'etopo60.nc');z=e['z'].coarsen(lat=60,lon=60,boundary='trim').mean()
h=np.nan_to_num(np.clip(z.interp(lat=lat,lon=np.where(lon>180,lon-360,lon)).values,0,None))
def season(months,lev=500):
    u=np.mean([U4.sel(level=lev).values[m] for m in months],0);v=np.mean([V4.sel(level=lev).values[m] for m in months],0);return u,v
def solve(ubar,hh,H=8000.,r=1/(10*86400.),mmax=12,latlim=82.5,smooth=2):
    # 緯度方向 ubar(nlat)。格子は北→南の並び。内部 j: |lat|<=latlim
    ph=np.deg2rad(lat);c=np.cos(ph);f=2*Om*np.sin(ph);dph=ph[1]-ph[0]   # dphは負(北→南)
    ub=ubar.copy()
    if smooth: ub=np.convolve(np.pad(ub,smooth,mode='edge'),np.ones(2*smooth+1)/(2*smooth+1),'valid')
    zb=-np.gradient(ub*c,ph)/(a*c+1e-12);qy=2*Om*c+np.gradient(zb,ph)
    idx=np.where(np.abs(lat)<=latlim)[0];n=len(idx)
    hf=np.fft.rfft(hh,axis=1)/nlon;psi=np.zeros((nlat,nlon//2+1),complex)
    for m in range(1,mmax+1):
        A=np.zeros((n,n),complex);b=np.zeros(n,complex)
        for k,j in enumerate(idx):
            cj=c[j];cp=np.cos(ph[j]+dph/2);cm=np.cos(ph[j]-dph/2)
            d0=-(cp+cm)/(cj*dph**2)-m**2/cj**2
            up=cp/(cj*dph**2);dn=cm/(cj*dph**2)
            lam=1j*m*ub[j]/(a*cj)+r
            row=np.zeros(n,complex)
            row[k]+=lam*d0/a**2+1j*m*qy[j]/(a**2*cj)
            if k+1<n: row[k+1]+=lam*up/a**2
            if k-1>=0: row[k-1]+=lam*dn/a**2
            A[k]=row;F=f[j]*hf[j,m]/H;b[k]=-1j*m*ub[j]*F/(a*cj)
        s=np.linalg.solve(A,b);psi[idx,m]=s
    psi_x=np.fft.irfft(psi*nlon,n=nlon,axis=1)
    lam=np.deg2rad(lon);vp=np.gradient(psi_x,lam,axis=1)/(a*c[:,None]+1e-12);up_=-np.gradient(psi_x,ph,axis=0)/a
    return up_,vp
def pc(x,y,msk): 
    w=np.cos(np.deg2rad(lat))[:,None]*np.ones((1,nlon))*msk;xm=x-(x*w).sum()/w.sum();ym=y-(y*w).sum()/w.sum()
    return (xm*ym*w).sum()/np.sqrt((xm**2*w).sum()*(ym**2*w).sum()),np.sqrt((x**2*w).sum()/w.sum()),np.sqrt((y**2*w).sum()/w.sum())
for nm,months,reg in (('冬(DJF)',[11,0,1],(25,75)),('夏(JJA)',[5,6,7],(25,75))):
    u,v=season(months);ubar=u.mean(1)
    # 観測の定常波(帯平均からのずれ。波数1〜12に限定)
    def lim(x):
        F=np.fft.rfft(x-x.mean(1,keepdims=True),axis=1);F[:,13:]=0;F[:,0]=0;return np.fft.irfft(F,n=nlon,axis=1)
    uo,vo=lim(u),lim(v)
    msk=(lat>=reg[0])&(lat<=reg[1]);Mk=msk[:,None]*np.ones((1,nlon))
    print(nm,'北半球25〜75度: 山だけの順圧モデル vs 観測(500hPa)の定常波  南北風v/東西風uの パターン相関・振幅(モデル/観測 m/s)')
    for rr in (1/(5*86400.),1/(10*86400.),1/(20*86400.)):
        up_,vp=solve(ubar,h,r=rr);cv=pc(vp,vo,Mk);cu=pc(up_,uo,Mk)
        print('  減衰%2d日: v 相関%.2f 振幅 %.1f/%.1f   u 相関%.2f 振幅 %.1f/%.1f'%(round(1/rr/86400),cv[0],cv[1],cv[2],cu[0],cu[1],cu[2]))
    # 山の場所別: ロッキー(米国)・チベット・モンゴル相当の寄与
    lonw=np.where(lon>180,lon-360,lon)
    for name,(l1,l2,p1,p2) in {'ロッキー':(-125,-100,30,60),'チベット・ヒマラヤ':(70,105,25,40),'モンゴル周辺':(85,125,40,55)}.items():
        hh=np.zeros_like(h);m2=((lonw>=l1)&(lonw<=l2))[None,:]&((lat>=p1)&(lat<=p2))[:,None];hh[m2]=h[m2]
        up_,vp=solve(ubar,hh);print('   山だけ(%s): 北半球のv振幅 %.2f m/s(全部の山では %.2f)'%(name,pc(vp,vp,Mk)[1],pc(solve(ubar,h)[1],solve(ubar,h)[1],Mk)[1]))

print('--- 地域別(冬DJF・減衰10日): ロッキーのモデル応答 vs 北米付近の観測 / チベット+モンゴルの応答 vs 東アジア〜太平洋の観測')
u,v=season([11,0,1]);ubar=u.mean(1)
def lim(x):
    F=np.fft.rfft(x-x.mean(1,keepdims=True),axis=1);F[:,13:]=0;F[:,0]=0;return np.fft.irfft(F,n=nlon,axis=1)
uo,vo=lim(u),lim(v);lonw=np.where(lon>180,lon-360,lon)
def reg(l1,l2,p1,p2): return (((lonw>=l1)&(lonw<=l2))[None,:]&((lat>=p1)&(lat<=p2))[:,None]).astype(float)
for nm,(src,tgt) in {'ロッキー→北米・大西洋':((-125,-100,30,60),(-150,-20,25,70)),'チベット+モンゴル→東アジア・太平洋':((70,125,25,55),(60,230,25,70))}.items():
    hh=np.zeros_like(h);m2=reg(*src)>0;hh[m2]=h[m2];up_,vp=solve(ubar,hh);Mk=reg(*tgt) if tgt[1]<=180 else np.where(((lonw>=tgt[0])|(lonw<=tgt[1]-360))[None,:]&((lat>=tgt[2])&(lat<=tgt[3]))[:,None],1.0,0.0)
    print(nm,' v相関%.2f u相関%.2f  振幅v %.1f/%.1f'%(pc(vp,vo,Mk)[0],pc(up_,uo,Mk)[0],pc(vp,vo,Mk)[1],pc(vp,vo,Mk)[2]))
# 動作確認: 一様な西風15m/sの中緯度に山(高さ2km・東西15度・南北10度)
hh=np.zeros_like(h);G=np.exp(-((lonw[None,:]-0)/10)**2-((lat[:,None]-45)/7)**2);hh=2000*G
up_,vp=solve(np.full(nlat,15.0)*np.cos(np.deg2rad(lat))**0.5,hh,mmax=20)
row=np.argmin(abs(lat-45));vv=vp[row];print('確認 山の経度0付近: 風下(東)へ vの符号の並び(経度-60..120 15度おき)',np.round(vv[np.argsort(lonw)][::6][(np.sort(lonw)[::6]>=-60)&(np.sort(lonw)[::6]<=120)],1))
