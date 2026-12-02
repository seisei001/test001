import numpy as np,xarray as xr,json
from scipy.ndimage import gaussian_filter
D='/home/claude/earthdata/'
W=np.load('w1.npz');land0=W['land'];nl=W['lat']
def load(y):
    a=xr.open_dataset(D+'p_uwnd.%d.nc'%y);b=xr.open_dataset(D+'p_vwnd.%d.nc'%y)
    return a.uwnd.sel(level=500).values,b.vwnd.sel(level=500).values,a.time.values
sel=np.where((nl>=-80)&(nl<=80))[0];lat=nl[sel];land=land0[sel];H,Wd=len(lat),144
dat={y:load(y) for y in (2015,2016)}
def prep(y):
    U,V,T=dat[y];return U[:,sel],V[:,sel],T
def design(T):
    d=(T.astype('datetime64[D]')-T.astype('datetime64[Y]').astype('datetime64[D]')).astype(int);th=2*np.pi*d/365.25
    return np.stack([np.ones_like(th),np.cos(th),np.sin(th),np.cos(2*th),np.sin(2*th)],1),(T.astype('datetime64[M]').astype(int))%12
U5,V5,T5=prep(2015);U6,V6,T6=prep(2016)
X5,m5=design(T5);X6,m6=design(T6)
band=np.clip(((lat+80)//10).astype(int),0,15)
def fit(A,X,mon):
    s=A.shape;F=A.reshape(s[0],-1);c,*_=np.linalg.lstsq(X,F,rcond=None);r=A-(X@c).reshape(s)
    # 揺らぎの幅: 帯×陸海×月
    sig=np.zeros((16,2,12))
    for b in range(16):
        for li,lm in enumerate((land,~land)):
            k=(band==b)[:,None]&lm
            for mo in range(12): sig[b,li,mo]=r[mon==mo][:,k].std()
    sig=np.array([[np.convolve(np.r_[sig[b,li,-1:],sig[b,li],sig[b,li,:1]],[.25,.5,.25],'valid') for li in range(2)] for b in range(16)])
    ac=np.corrcoef(r[:-1][:,(np.abs(lat)>=25)&(np.abs(lat)<=75)].ravel(),r[1:][:,(np.abs(lat)>=25)&(np.abs(lat)<=75)].ravel())[0,1]
    return c,sig,ac,r
cu,su,au,r5u=fit(U5,X5,m5);cv,sv,av,r5v=fit(V5,X5,m5)
print('2015で当てはめた1日相関 u%.2f v%.2f'%(au,av))
rng=np.random.default_rng(0)
def gen(c,sig,phi,X,mon,T,sigma_cells):
    n=len(T);out=np.zeros((n,H,Wd));z=rng.standard_normal((H,Wd))
    def field():
        f=gaussian_filter(rng.standard_normal((H,Wd)),sigma_cells,mode=('nearest','wrap'));return f/f.std()
    e=field()
    for t in range(n):
        e=phi*e+np.sqrt(1-phi**2)*field();
        s=np.zeros((H,Wd))
        for li,lm in enumerate((land,~land)):
            s+=np.where(lm,sig[band][:,li,mon[t]][:,None],0)
        out[t]=e*s
    return (X@c).reshape(n,H,Wd)+out,out
def stats(r,mon,tag):
    res={}
    for b in (10,12,14):
        for li,(nm,lm) in enumerate((('陸',land),('海',~land))):
            k=(band==b)[:,None]&lm&(lat>0)[:,None]
            w=r[np.isin(mon,[11,0,1])][:,k].std();s=r[np.isin(mon,[5,6,7])][:,k].std();res[(b,nm)]=(w,s)
    ks=(lat>=25)&(lat<=75)
    ac=np.corrcoef(r[:-1][:,ks].ravel(),r[1:][:,ks].ravel())[0,1];ac5=np.corrcoef(r[:-5][:,ks].ravel(),r[5:][:,ks].ravel())[0,1]
    i=np.argmin(abs(lat-45));x=r[:,i,:];x=x-x.mean(0);a=[np.mean(x*np.roll(x,-s,1))/np.mean(x*x) for s in range(40)];e=next((s for s,v in enumerate(a) if v<1/np.e),39)
    return res,ac,ac5,e*2.5*111*np.cos(np.deg2rad(45))
# 調整: 空間の広がり(フィルタσ)を実測の1/e距離に合わせる
_,_,_,Eobs=None,None,None,None
sa=stats(r5v,m5,'obs');print('実測(2015)v 北緯45度 東西1/e距離 %.0f km'%sa[3])
best=None
for sg in (1.0,1.5,2.0,2.5):
    g,n=gen(cv,sv,av,X6[:60],m6[:60],T6[:60],sg);s=stats(n,m6[:60],'g');print('  σ=%.1f セル → 1/e距離 %.0f km'%(sg,s[3]))
print('\n=== 検証: 2015で作った3部品モデルが、見ていない2016を再現するか(北半球 冬/夏の揺らぎ標準偏差 m/s 実測→生成) ===')
for nm,(c,sig,ph,A6) in {'u':(cu,su,au,U6),'v':(cv,sv,av,V6)}.items():
    sig=np.where(np.isfinite(sig),sig,np.nanmean(sig))
    g,n=gen(c,sig,ph,X6,m6,T6,2.0)
    cc,*_=np.linalg.lstsq(X6,A6.reshape(len(T6),-1),rcond=None);rr=A6-g*0  # 実測は2015の土台+波で引く
    ro=A6-(X6@c).reshape(A6.shape)
    so=stats(ro,m6,'o');sg_=stats(n,m6,'g')
    print(nm)
    for key in so[0]:
        b,nmm=key;print('  北緯%d〜%d度 %s 冬 %.1f→%.1f  夏 %.1f→%.1f'%((b-8)*10,(b-8)*10+10,nmm,so[0][key][0],sg_[0][key][0],so[0][key][1],sg_[0][key][1]))
    print('  1日相関 %.2f→%.2f  5日相関 %.2f→%.2f  東西1/e距離(45度) %.0f→%.0f km'%(so[1],sg_[1],so[2],sg_[2],so[3],sg_[3]))
    # 土台+季節の波だけで説明できる割合(2016, 2015で当てはめ)
    base=(X6@c).reshape(A6.shape);k=(lat>=25)&(lat<=75)
    print('  土台+季節の波だけで説明できる分散(2016・25〜75度) %.0f%% / 土台のみ(平均場) %.0f%%'%(100*(1-ro[:,k].var()/A6[:,k].var()),100*(1-(A6-(X6[:,:1]@c[:1]).reshape(A6.shape))[:,k].var()/A6[:,k].var())))
