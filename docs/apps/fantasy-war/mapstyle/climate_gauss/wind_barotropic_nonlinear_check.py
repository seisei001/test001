import numpy as np
a=6.371e6
M=np.load('bt2_mtn_DJF_0.npz');F=np.load('bt2_flat_DJF_0.npz');lat=M['lat'];lon=M['lon'];ph=np.deg2rad(lat);c=np.cos(ph);dph=ph[1]-ph[0];dlam=np.deg2rad(lon[1]-lon[0])
def wind(psi):
    u=np.zeros_like(psi);u[1:-1]=-(psi[2:]-psi[:-2])/(2*dph*a);v=(np.roll(psi,-1,1)-np.roll(psi,1,1))/(2*dlam*a*c[:,None]);return u,v
def ecomp(x): 
    X=x-x.mean(1,keepdims=True);Fh=np.fft.rfft(X,axis=1);Fh[:,13:]=0;return np.fft.irfft(Fh,n=x.shape[1],axis=1)
uo=ecomp(M['u500']);vo=ecomp(M['v500'])
w=np.cos(ph)[:,None]*np.ones((1,len(lon)));
def pc(x,y,msk):
    ww=w*msk;xm=x-(x*ww).sum()/ww.sum();ym=y-(y*ww).sum()/ww.sum();return (xm*ym*ww).sum()/np.sqrt((xm**2*ww).sum()*(ym**2*ww).sum()),np.sqrt((x**2*ww).sum()/ww.sum()),np.sqrt((y**2*ww).sum()/ww.sum())
Mk=((lat>=25)&(lat<=75))[:,None]*np.ones((1,len(lon)))
um,vm=wind(M['psi']);uf,vf=wind(F['psi']);um,vm,uf,vf=[ecomp(x) for x in (um,vm,uf,vf)]
print('冬DJF 北半球25〜75度 時間平均の定常波(500hPa) 観測との相関(v/u)・振幅(モデル/観測)')
for nm,(u,v) in {'山あり':(um,vm),'山なし(平ら)':(uf,vf),'差(山あり−平ら)':(um-uf,vm-vf)}.items():
    cv=pc(v,vo,Mk);cu=pc(u,uo,Mk);print('  %-14s v 相関%.2f 振幅%.1f/%.1f   u 相関%.2f 振幅%.1f/%.1f'%(nm,cv[0],cv[1],cv[2],cu[0],cu[1],cu[2]))
# 収束(前半・後半の時間平均どうしの一致)
for nm,Z in (('山あり',M),('山なし',F)):
    u1,v1=wind(Z['p1']);u2,v2=wind(Z['p2']);v1,v2=ecomp(v1),ecomp(v2);print('  収束(前半と後半の時間平均) %s: 南北風の相関 %.2f 振幅 %.1f/%.1f'%(nm,pc(v1,v2,Mk)[0],pc(v1,v2,Mk)[1],pc(v1,v2,Mk)[2]))
# 山の効果(差)の前半・後半での再現
u1m,v1m=wind(M['p1']-F['p1']);u2m,v2m=wind(M['p2']-F['p2']);print('  山の効果(差)の前半と後半の一致: v相関 %.2f'%pc(ecomp(v1m),ecomp(v2m),Mk)[0])
# 帯平均の風の変化(山の有無)
um0=M['psi'];print('帯平均の東西風 山あり−平ら(25〜65度の最大の差 m/s):',np.round(np.abs((wind(M['psi'])[0]-wind(F['psi'])[0]).mean(1)[np.abs(lat)<=65]).max(),2))
