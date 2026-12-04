import sys; sys.path.insert(0,'/home/claude/test001/docs/apps/fantasy-war/mapstyle/climate_gauss')
import numpy as np, wind_thermal as W
z=np.load('/home/claude/earthdata/earth05.npz')['z'].astype(float); zc=z.reshape(72,5,144,5).mean((1,3)); zc=np.vstack([zc,zc[-1:]])
Pd=np.load('/home/claude/earthdata/earth05.npz')['P']; v0=~np.isnan(Pd[0,0]); land=np.vstack([v0.reshape(72,5,144,5).mean((1,3))>0.5]*1); land=np.vstack([land,land[-1:]])
T,u,v,la=W.load_earth(925); ua=u-u.mean(2,keepdims=True); va=v-v.mean(2,keepdims=True); ok=(zc<1000)
def efold(A,axis):
    # A=(12,H,W)の偏差。ラグ1..10の自己相関(平均)を求め、1/eになる距離(セル数)を補間
    c=[]
    for k in range(1,11):
        a=A; b=np.roll(A,-k,axis=axis); c.append((a*b).mean()/ (A*A).mean())
    c=np.array(c); i=np.where(c<np.exp(-1))[0]
    if len(i)==0: return 10.0
    i=i[0]; 
    if i==0: return 1.0*(1/ (1-c[0])*(1-np.exp(-1))) if False else 1.0+ (c[0]-np.exp(-1))/max(1-c[0],1e-6)*0
    return i+(c[i-1]-np.exp(-1))/(c[i-1]-c[i])
print('風の偏差(同じ緯度の平均との差・925hPa・地面1000m未満)の、帯×季節×陸海ごとの標準偏差と周りとの関連の広がり(1/eの距離・km)')
for lo,hi in W.BANDS[:3]:
    for sn,ms in (('冬DJF',(11,0,1)),('夏JJA',(5,6,7))):
        for ln,lm in (('陸',True),('海',False)):
            li=(np.abs(la)>=lo)&(np.abs(la)<hi); m=np.zeros_like(u,bool); m[np.ix_(ms,np.where(li)[0],np.arange(144))]=True; sel=np.broadcast_to(((land==lm)&ok)[None],u.shape)&m
            if sel.sum()<200: continue
            su,sv=ua[sel].std(),va[sel].std()
            # 関連の広がり: 帯の行・選んだ月だけの偏差を使い、陸海を区別せずその帯の偏差場の自己相関(陸海別は標本が小さいので帯全体)
            A=np.where(m,ua,np.nan)
            sub=ua[np.ix_(ms,np.where(li)[0],np.arange(144))]; subv=va[np.ix_(ms,np.where(li)[0],np.arange(144))]
            ex=efold(sub,2)*2.5*111*np.cos(np.deg2rad((lo+hi)/2 if lo<60 else 45)); ey=efold(subv,1)*2.5*111
            print('  %d〜%d度 %s %s: 標準偏差 u %.1f v %.1f m/s(標本%d)・東西の広がり %.0f km・南北の広がり %.0f km'%(lo,hi,sn,ln,su,sv,sel.sum(),ex,ey))
