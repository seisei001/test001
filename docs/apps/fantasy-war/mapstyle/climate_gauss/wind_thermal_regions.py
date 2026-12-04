import sys; sys.path.insert(0,'/home/claude/test001/docs/apps/fantasy-war/mapstyle/climate_gauss')
import numpy as np, wind_thermal as W
z=np.load('/home/claude/earthdata/earth05.npz')['z'].astype(float); zc=np.vstack([z.reshape(72,5,144,5).mean((1,3))]*1); zc=np.vstack([zc,zc[-1:]])
T,u,v,la=W.load_earth(925); cell=2.5*111.0; ua=u-u.mean(2,keepdims=True); va=v-v.mean(2,keepdims=True); low=(zc<1000)[None]*np.ones_like(u,bool)
sig=250; gx,gy,s=W.features(T,la,cell,sig); coef=[]
for lo,hi in W.BANDS:
    lm=((np.abs(la)>=lo)&(np.abs(la)<hi))[None,:,None]*np.ones_like(gx,bool); coef.append(W.fit_band(gx,gy,s,ua,va,lm&low))
pu,pv=W.predict(T,la,cell,coef,sig)
lon=np.arange(144)*2.5
boxes={'南アジア 0〜30N 60〜100E':(0,30,60,100),'東アジア 20〜45N 100〜145E':(20,45,100,145),'西アフリカ 0〜20N -20〜20E':(0,20,-20,20),'北米南西 20〜40N 235〜260E':(20,40,235,260)}
for nm,(a,b,c,d) in boxes.items():
    li=(la>=a)&(la<=b); lo=((lon>=c%360)&(lon<=d%360)) if c>=0 else ((lon>=c%360)|(lon<=d)); 
    for mn,ms in (('夏JJA',(5,6,7)),('冬DJF',(11,0,1))):
        if b<0 or True:
            m=np.zeros_like(u,bool); m[np.ix_(ms,li,lo)]=True; m&=low
            if m.sum()<5: continue
            r=np.corrcoef(np.r_[pu[m],pv[m]],np.r_[ua[m],va[m]])[0,1]
            print('%s %s: 相関 %.2f(観測の偏差の大きさ %.1f m/s・予測 %.1f m/s)'%(nm,mn,r,np.sqrt((ua[m]**2+va[m]**2).mean()),np.sqrt((pu[m]**2+pv[m]**2).mean())))
