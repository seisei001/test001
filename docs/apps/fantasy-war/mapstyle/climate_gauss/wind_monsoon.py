"""季節風(陸海の大きな流れ)を『らしく』出すための項を地球から学ぶ試験。特徴=陸の割合と標高をなめらかにした場(複数の広がり)の傾きと、その向きを回した成分 × 季節(その半球の夏を基準の年周期)。地形だけで決まる=地形を変えれば追随する。試験=経度半分ずつ+大陸ごとに外す。"""
import sys,os,numpy as np
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE)
from wind_gen import *
from wind_thermal import load_earth
o=np.load(os.path.join(HERE,'cache','obs.npz')); land=o['eland']; H,W=land.shape; lat=grid_lat(H); lon=((np.arange(W)*2.5+180)%360)/2.5   # 列→実際の経度(2.5度単位)
z=np.load('/home/claude/earthdata/earth05.npz')['z'].astype(float).reshape(72,5,144,5).mean((1,3))
T,u73,v73,lat73=load_earth(850)
reg=lambda a: np.stack([np.stack([np.interp(-lat,-lat73,a[m][:,j]) for j in range(W)],1) for m in range(12)])
U=np.roll(reg(u73),-72,axis=2);V=np.roll(reg(v73),-72,axis=2)   # NCEPは経度0起点・陸と標高は−180起点なので揃える
SC=(1500.,3000.,5500.)
def smooth_field(f,sig_km):
    out=np.zeros_like(f,dtype=float)
    for i in range(H):
        s=max(sig_km/(CELL*max(np.cos(np.deg2rad(lat[i])),.2)),.5); out[i]=gaussian_filter(f[i].astype(float),s,mode='wrap')
    return gaussian_filter(out,[sig_km/CELL,0],mode='nearest')
feat_g=[]   # (gx,gy)
_sc=[float(x) for x in os.environ.get('SCALES','1500,3000,5500').split(',') if x]; _el=[float(x) for x in os.environ.get('ELEV','1500,3000').split(',') if x]
for s in _sc: feat_g.append(grads(smooth_field(land,s)))
for s in _el: feat_g.append(grads(smooth_field(np.minimum(z,4500)/1000,s)))   # 標高(高原の加熱)
mon=(np.arange(12)+.5)/12*2*np.pi
def design(mth,sh):
    ph=mon[mth]+(np.pi if sh else 0); cols=[]
    for gx,gy in feat_g:
        for g in (gx,gy):   # 傾き(東向き・北向き)
            cols+= [g, g*np.cos(ph), g*np.sin(ph)]
    return cols
def fit_predict(tab,tr_mask,te_mask,ridge=1e-3):
    B=tab['B']; A=np.stack([U,V])-B; ok_all=(z<1500)
    pred=np.zeros((2,12,H,W))
    regions=[(sh,lo) for sh in (0,1) for lo in (0,1)]   # 半球×(低緯度0-30/それ以外)
    for sh,lo in regions:
        rows=((lat<0)==bool(sh))&((np.abs(lat)<30) if lo else (np.abs(lat)>=30))&(np.abs(lat)<80)
        Xs=[];Ys=[[],[]];Xp=[]
        for mth in range(12):
            d=np.stack(design(mth,sh),-1)   # (H,W,K)
            mtr=rows[:,None]&tr_mask[None,:]&ok_all
            Xs.append(d[mtr]); Ys[0].append(A[0,mth][mtr]); Ys[1].append(A[1,mth][mtr])
        X=np.concatenate(Xs); mu=X.mean(0); sd=X.std(0)+1e-9; Xn=(X-mu)/sd
        for k in range(2):
            y=np.concatenate(Ys[k]); w=np.linalg.solve(Xn.T@Xn+ridge*len(y)*np.eye(Xn.shape[1]),Xn.T@(y-y.mean()))
            for mth in range(12):
                d=np.stack(design(mth,sh),-1); pred[k,mth][rows[:,None]&np.ones((H,W),bool)]=(((d-mu)/sd)@w+y.mean())[rows[:,None]&np.ones((H,W),bool)]
    return pred
def regmean(A,la,lb,lo,hi,months,mask=None):
    ii=(lat>=la)&(lat<=lb); jj=(lon*2.5>=lo)&(lon*2.5<=hi); return A[months][:,ii][:,:,jj].mean()
regions={'南アジア夏u(5〜30N・60〜100E)':(5,30,60,100,0,[5,6,7]),'南アジア冬u':(5,30,60,100,0,[11,0,1]),'東アジア夏v(20〜40N・100〜140E)':(20,40,100,140,1,[5,6,7]),'東アジア冬v':(20,40,100,140,1,[11,0,1]),'西アフリカ夏v(5〜15N・-20〜20E)':(5,15,340,380,1,[5,6,7]),'北米南西夏v(25〜35N・240〜260E)':(25,35,240,260,1,[5,6,7])}
def report(name,tr,te):
    tab=train(U,V,land,z,np.where(tr)[0]); pr=fit_predict(tab,tr,te); ok=(z<1500)&(np.abs(lat)<75)[:,None]&te[None,:]
    A=np.stack([U,V])-tab['B']; print('==',name)
    for k,nm in ((0,'東西風u'),(1,'南北風v')):
        r2=1-((A[k][:,ok]-pr[k][:,ok])**2).sum()/(A[k][:,ok]**2).sum(); print('  %s 帯平均の表を引いた残りの説明率(試験側) %.3f'%(nm,r2))
    for nm,(la,lb,lo,hi,k,ms) in regions.items():
        jj=(lon*2.5>=lo%360)&(lon*2.5<=(hi if hi<=360 else 360)); 
        if not te[jj].any() and True: 
            continue
        print('  %-28s 観測 %5.1f・土台だけ %5.1f・土台+季節風の項 %5.1f m/s'%(nm,regmean(U if k==0 else V,la,lb,lo%360,min(hi,360),ms),regmean(tab['B'][k],la,lb,lo%360,min(hi,360),ms),regmean(tab['B'][k]+pr[k],la,lb,lo%360,min(hi,360),ms)))
    return tab,pr
if __name__=='__main__':
    if os.environ.get('INSAMPLE'):
        report('全経度で学習→全経度(合うように作った=学習内の確認・未知の世界での検証ではない)',lon>=0,lon>=0); sys.exit()
    report('東(180〜360E)で学習→西(0〜180E)で試験(ユーラシア・アフリカは未見)',lon>=72,lon<72)
    report('西(0〜180E)で学習→東で試験(アメリカは未見)',lon<72,lon>=72)
    cont={'ユーラシア東(60〜150E)':(lon*2.5>=60)&(lon*2.5<=150)}
    for nm,te in cont.items(): report(nm+'だけ外して学習→その経度で試験',~te,te)
