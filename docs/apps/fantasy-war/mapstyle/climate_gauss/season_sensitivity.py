"""どの地形の要素が変わると雨の季節(ケッペン)が大きく変わるか。season_from_terrain の予測器で、要素の群ごとに値を入れ替え(別のマスの値に置換)、ケッペンの30クラスがどれだけ動くかを測る。経度ブロック交差の試験側だけ。"""
import sys, os, numpy as np
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE)
import koppen as K
from season_from_terrain import *
from sklearn.ensemble import RandomForestRegressor
o=np.load(os.path.join(HERE,'cache','obs.npz')); P=o['Pm'].astype(float); Te=o['Te'].astype(float); eland=o['eland']; H,W=eland.shape; lat=90-2.5*(np.arange(H)+.5)
z=np.load('/home/claude/earthdata/earth05.npz')['z'].astype(float).reshape(72,5,144,5).mean((1,3))
Gl=local_summer(12*P/np.maximum(P.sum(0,keepdims=True),1e-6),lat); Y=harmonics(Gl)
names,X=features(eland,z,lat,Te,2.5*111.); ok=eland&(P.sum(0)>20)
Xs=X[:,ok].T; Ys=Y[:,ok].T; col=np.where(ok)[1]; blocks=col//36
groups={'緯度(位置)':[0,1],'海までの距離(全方向)':[2],'東西南北の海までの距離':[3,4,5,6],'陸の東西の幅':[7],'標高':[8],'気温の季節の波':[9,10,11]}
w=(np.cos(np.deg2rad(lat))[:,None]*np.ones((1,W)))[ok]; obs_c=o['code'][ok]
rng=np.random.default_rng(0)
def agree(h_flat):
    h=np.zeros((4,H,W)); h[:,ok]=h_flat.T; Gp=unlocal(recon(h),lat); Gp[:,~ok]=1
    Pm=Gp*P.sum(0,keepdims=True)/12; c=K.classify(Te,Pm,lat)[ok]; return c
res={g:[] for g in groups}; res['何も変えない']=[]
for b in range(4):
    tr=blocks!=b; te=np.where(blocks==b)[0]
    rf=RandomForestRegressor(100,min_samples_leaf=4,random_state=0,n_jobs=2).fit(Xs[tr],Ys[tr])
    base=np.zeros_like(Ys); base[te]=rf.predict(Xs[te]); c0=agree(base)
    for g,idx in groups.items():
        Xp=Xs.copy(); perm=rng.permutation(te); Xp[np.ix_(te,idx)]=Xs[np.ix_(perm,idx)]
        pr=np.zeros_like(Ys); pr[te]=rf.predict(Xp[te]); c=agree(pr)
        res[g].append(((c[te]!=c0[te])*w[te]).sum()/w[te].sum())
        # 変えたら観測からどれだけ遠ざかるか
        res.setdefault(g+'_obs',[]).append(((c[te]==obs_c[te])*w[te]).sum()/w[te].sum()-((c0[te]==obs_c[te])*w[te]).sum()/w[te].sum())
print('地形の要素の群を別のマスの値に入れ替えたとき(試験側):  30クラスが変わるマスの割合 / 観測との一致の変化(ポイント)')
for g in groups: print('  %-14s 変わる %4.1f%%  一致 %+.1f' % (g,100*np.mean(res[g]),100*np.mean(res[g+'_obs'])))
