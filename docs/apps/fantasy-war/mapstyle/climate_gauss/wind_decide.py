"""風を『ちゃんと作る』べきかの判断。A=風そのものの予測(帯平均の表 vs 地形からの統計 vs 物理的な熱の風(不採用の試作))。B=雨の季節の予測に、月ごとの『風上の海の割合』を足すと、ケッペンの一致がどう変わるか(風なし/帯平均の風/地球の実測の風=上限/統計で予測した風)。経度ブロック交差の試験側。"""
import sys,os,numpy as np
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE)
import koppen as K
from season_from_terrain import *
from wind_thermal import load_earth
from sklearn.ensemble import RandomForestRegressor
o=np.load(os.path.join(HERE,'cache','obs.npz')); P=o['Pm'].astype(float); Te=o['Te'].astype(float); eland=o['eland']; H,W=eland.shape; lat=90-2.5*(np.arange(H)+.5)
z=np.load('/home/claude/earthdata/earth05.npz')['z'].astype(float).reshape(72,5,144,5).mean((1,3))
T73,u73,v73,lat73=load_earth(850)
def reg(a): # 73行→72行
    return np.stack([np.stack([np.interp(-lat,-lat73,a[m][:,j]) for j in range(W)],1) for m in range(12)])
U=np.roll(reg(u73),-72,axis=2);V=np.roll(reg(v73),-72,axis=2)   # NCEPは経度0起点・陸と標高は−180起点なので揃える
Gl=local_summer(12*P/np.maximum(P.sum(0,keepdims=True),1e-6),lat); Y=harmonics(Gl)
names,X=features(eland,z,lat,Te,2.5*111.); ok=eland&(P.sum(0)>20)
col=np.where(ok)[1]; blocks=col//36; w=(np.cos(np.deg2rad(lat))[:,None]*np.ones((1,W)))[ok]; obs_c=o['code'][ok]
# ---- A: 風の予測(850hPa月平均) 帯平均の表 vs 統計
zm=lambda A: A.mean(2,keepdims=True)*np.ones_like(A)
Ua=U-zm(U); Va=V-zm(V)
def wfeat(m):
    Tm=Te[m]; return [X[i] for i in range(9)]  # 月に依らない地形
mon=(np.arange(12)+.5)/12*2*np.pi
def Xmonth(m):
    base=[X[i] for i in range(9)]+[Te[m],Te[m]-Te.mean(0),np.cos(mon[m])*np.ones((H,W)),np.sin(mon[m])*np.ones((H,W))]
    return np.stack(base)
idx=np.where(ok)  # 陸
Xw=np.concatenate([Xmonth(m)[:,ok].T for m in range(12)]); Yw=np.concatenate([np.stack([Ua[m][ok],Va[m][ok]],1) for m in range(12)]); bw=np.tile(blocks,12)
pred=np.zeros_like(Yw)
for b in range(4):
    tr=bw!=b; te=bw==b
    rf=RandomForestRegressor(60,min_samples_leaf=8,random_state=0,n_jobs=2).fit(Xw[tr][::3],Yw[tr][::3]); pred[te]=rf.predict(Xw[te])
r2=1-((Yw-pred)**2).sum(0)/(Yw**2).sum(0)
print('A 風の偏差(帯平均を引いた残り・陸・850hPa月平均)を地形+気温から統計で予測 試験の説明率 u %.2f v %.2f (帯平均の風だけ=0)'%tuple(r2))
Up=np.zeros((12,H,W));Vp=np.zeros((12,H,W)); k=0
for m in range(12):
    n=ok.sum(); Up[m][ok]=pred[k:k+n,0]; Vp[m][ok]=pred[k:k+n,1]; k+=n
# ---- B: 風上の海の割合
land=eland.astype(float)
def upwind_sea(Um,Vm):
    sp=np.hypot(Um,Vm)+1e-6; dx=-Um/sp; dy=Vm/sp  # 風上へ(行は北が0なので北向き風v>0→風上は南=行が増える側)
    ii,jj=np.mgrid[0:H,0:W]; acc=np.zeros((H,W))
    for kk in range(1,7):
        i2=np.clip(np.round(ii+dy*kk).astype(int),0,H-1); j2=(np.round(jj+dx*kk).astype(int))%W; acc+=1-land[i2,j2]
    return acc/6
def feats(Us,Vs):
    S=np.stack([upwind_sea(Us[m],Vs[m]) for m in range(12)]); Sl=local_summer(S,lat)
    a=(2/12)*(Sl*np.cos(mon[:,None,None])).sum(0); b=(2/12)*(Sl*np.sin(mon[:,None,None])).sum(0)
    return np.stack([Sl.mean(0),a,b,Sl[5:8].mean(0)-np.concatenate([Sl[:2],Sl[-1:]]).mean(0)*np.ones((H,W))*0+0]) [:3]
Uz=zm(U); Vz=zm(V)
sets={'風なし':None,'帯平均の風(今のモデル)':feats(Uz,Vz),'統計で予測した風':feats(Uz+Up,Vz+Vp),'地球の実測の風(上限)':feats(U,V)}
Ys=Y[:,ok].T; Xs=X[:,ok].T
def agree(h_flat):
    h=np.zeros((4,H,W)); h[:,ok]=h_flat.T; Gp=unlocal(recon(h),lat); Gp[:,~ok]=1
    return K.classify(Te,Gp*P.sum(0,keepdims=True)/12,lat)[ok]
print('B 雨の季節の予測に風上の海の特徴を足したときのケッペン一致(試験・30クラス / 主分類)')
mainc=lambda c: np.where(c>=0,np.array([ord(n[0]) for n in K.NAMES])[np.maximum(c,0)],0)
for nm,F in sets.items():
    Xf=Xs if F is None else np.concatenate([Xs,F[:,ok].T],1); pr=np.zeros_like(Ys)
    for b in range(4):
        tr=blocks!=b; te=blocks==b
        pr[te]=RandomForestRegressor(100,min_samples_leaf=4,random_state=0,n_jobs=2).fit(Xf[tr],Ys[tr]).predict(Xf[te])
    c=agree(pr); print('  %-22s 30クラス %.1f%%  主分類 %.1f%%'%(nm,100*(w*(c==obs_c)).sum()/w.sum(),100*(w*(mainc(c)==mainc(obs_c))).sum()/w.sum()))
