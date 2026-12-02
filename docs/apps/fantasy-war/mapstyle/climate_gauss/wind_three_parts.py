import numpy as np,xarray as xr,json
D='/home/claude/earthdata/'
W=np.load('w1.npz');land=W['land'];nl=W['lat']
U=[];V=[];T=[]
for y in (2015,2016):
    U.append(xr.open_dataset(D+'p_uwnd.%d.nc'%y).uwnd.sel(level=500).values);V.append(xr.open_dataset(D+'p_vwnd.%d.nc'%y).vwnd.sel(level=500).values);T.append(xr.open_dataset(D+'p_uwnd.%d.nc'%y).time.values)
U=np.concatenate(U);V=np.concatenate(V);T=np.concatenate(T)
sel=np.where((nl>=-80)&(nl<=80))[0];U=U[:,sel];V=V[:,sel];lat=nl[sel];land=land[sel]
doy=(T.astype('datetime64[D]')-T.astype('datetime64[Y]').astype('datetime64[D]')).astype(int)
th=2*np.pi*doy/365.25
X=np.stack([np.ones_like(th),np.cos(th),np.sin(th),np.cos(2*th),np.sin(2*th)],1)   # 平均+年周期+半年周期
def split(A):
    s=A.shape;F=A.reshape(s[0],-1);c,*_=np.linalg.lstsq(X,F,rcond=None)
    base=c[0].reshape(s[1:]);seas=(X[:,1:]@c[1:]).reshape(s);res=A-base-seas;return base,seas,res
res={}
for nm,A in (('u',U),('v',V)):
    b,s,r=split(A);res[nm]=(b,s,r)
out=[]
print('北半球 帯×陸海: 季節の波の振れ(標準偏差)/ 揺らぎの標準偏差(全体・冬・夏)/ 揺らぎ÷季節の波 [m/s]  u | v')
for lo in range(20,80,10):
    m=(lat>=lo)&(lat<lo+10)
    for tag,lm in (('陸',land),('海',~land)):
        k=m[:,None]&lm;row={'緯度':[lo,lo+10],'面':tag}
        txt=''
        for nm in 'uv':
            b,s,r=res[nm];ss=s[:,k].std();fa=r[:,k].std()
            win=np.isin(((T.astype('datetime64[M]').astype(int))%12),[11,0,1]);sm=np.isin(((T.astype('datetime64[M]').astype(int))%12),[5,6,7])
            fw=r[win][:,k].std();fs=r[sm][:,k].std()
            # 揺らぎのlag1
            x0=r[:-1][:,k];x1=r[1:][:,k];ac=np.corrcoef(x0.ravel(),x1.ravel())[0,1]
            row[nm]={'季節の波':round(float(ss),1),'揺らぎ':round(float(fa),1),'冬':round(float(fw),1),'夏':round(float(fs),1),'1日相関':round(float(ac),2)}
            txt+=' %s 季節%.1f 揺らぎ%.1f(冬%.1f/夏%.1f) 相関%.2f |'%(nm,ss,fa,fw,fs,ac)
        print(lo,tag,txt);out.append(row)
# 土台(時間平均)の場所による違い=帯平均からの偏差
for nm in 'uv':
    b=res[nm][0];dev=b-b.mean(1,keepdims=True);k=(lat>=25)&(lat<=75)
    print(nm,'土台の経度方向のばらつき(25〜75度) %.1f m/s'%dev[k].std())
# 25-75度の分散の内訳
k=((lat>=25)&(lat<=75))
for nm in 'uv':
    b,s,r=res[nm];Atot=(b[None]+s+r)
    vz=(b.mean(1,keepdims=True)*np.ones_like(b))[k].std()**2;vd=(b-b.mean(1,keepdims=True))[k].std()**2;vs=s[:,k].var();vr=r[:,k].var()
    t=vz+vd+vs+vr;print(nm,'分散の内訳 帯平均の土台%.0f%% 場所の土台%.0f%% 季節の波%.0f%% 揺らぎ%.0f%%'%(100*vz/t,100*vd/t,100*vs/t,100*vr/t))
json.dump(out,open('var2.json','w'),ensure_ascii=False)
