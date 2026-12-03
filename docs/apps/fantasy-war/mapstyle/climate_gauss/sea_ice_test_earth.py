import numpy as np,xarray as xr
from scipy.ndimage import uniform_filter1d
D='/home/claude/earthdata/'
W=np.load('w1.npz');land=W['land'];lat=W['lat'];H,Wd=land.shape
def ice(y):
    d=xr.open_dataset(D+'icec.day.%d.nc'%y);a=d.icec.values   # t,720,1440 S→N
    a=np.nan_to_num(a,nan=0.0)
    a=a.reshape(a.shape[0],72,10,144,10).mean((2,4))      # 2.5度 (-90..90, S→N 72行)
    a=a[:,::-1]                                           # N→S 72行
    # 72行→73行(NCEP 90〜-90)へ: 端を補間
    out=np.zeros((a.shape[0],73,144));out[:,1:-1]=0.5*(a[:,:-1]+a[:,1:]);out[:,0]=a[:,0];out[:,-1]=a[:,-1];return out
def air(y):
    return xr.open_dataset(D+'air.sig995.%d.nc'%y).air.values-273.15
I5,I6=ice(2015),ice(2016)[:365];A5,A6=air(2015),air(2016)[:365]
sea=~land
def score(A,I,win,thr,hem):
    m=(lat>0)[:,None]&sea if hem>0 else (lat<0)[:,None]&sea
    m&=(np.abs(lat)>=45)[:,None]
    Ts=uniform_filter1d(A,win,axis=0,mode='nearest') if win>1 else A
    P=(Ts<=thr)[:,m];O=(I>=.15)[:,m]
    tp=(P&O).sum();fp=(P&~O).sum();fn=(~P&O).sum();tn=(~P&~O).sum()
    return (tp+tn)/(tp+tn+fp+fn),tp/max(tp+fp+fn,1),O.mean()
print('海氷の有無(15%以上)を、海マスの地表付近気温(日平均を窓で平滑)がしきい値以下かで当てる。2015で最良のしきい値を選び2016で試験(緯度45度以上の海)')
for hem,nm in ((1,'北半球'),(-1,'南半球')):
    for win in (1,15,31,61):
        best=max(((score(A5,I5,win,t,hem)[1],t) for t in np.arange(-25,6,1.0)))
        acc,jac,base=score(A6,I6,win,best[1],hem)
        print('  %s 窓%2d日: しきい値 %.0f℃ → 2016 正解率%.3f 一致度(IoU)%.3f (氷のある割合%.3f)'%(nm,win,best[1],acc,jac,base))
print('\n--- 季節海氷域(年のうち氷のある割合が5〜95%の海マス)だけで評価。基準=2015の同じ日付の氷の有無(気候値)')
O5=(I5>=.15);O6=(I6>=.15)
for hem,nm in ((1,'北半球'),(-1,'南半球')):
    hm=((lat>0) if hem>0 else (lat<0))[:,None]&sea&(np.abs(lat)>=45)[:,None]
    fr=O6.mean(0);zone=hm&(fr>0.05)&(fr<0.95)
    O=O6[:,zone]
    def sc(P):
        tp=(P&O).sum();fp=(P&~O).sum();fn=(~P&O).sum();tn=(~P&~O).sum();return (tp+tn)/O.size,tp/max(tp+fp+fn,1)
    print(' %s 季節海氷域 n=%d マス 氷のある割合%.2f'%(nm,zone.sum(),O.mean()))
    print('   基準: 2015の同じ日の氷(別の年) 正解率%.3f IoU%.3f'%sc(O5[:,zone]))
    for win in (1,31):
        Ts5=uniform_filter1d(A5,win,axis=0,mode='nearest') if win>1 else A5;Ts6=uniform_filter1d(A6,win,axis=0,mode='nearest') if win>1 else A6
        z5=hm&(O5.mean(0)>0.05)&(O5.mean(0)<0.95)
        best=max(((((Ts5<=t)[:,z5]&O5[:,z5]).sum()/max(((Ts5<=t)[:,z5]|O5[:,z5]).sum(),1),t) for t in np.arange(-25,10,0.5)))
        a,j=sc((Ts6<=best[1])[:,zone]);print('   気温しきい値(窓%d日) %.1f℃: 正解率%.3f IoU%.3f'%(win,best[1],a,j))
    # 緯度×月だけ(氷の南限の緯度を月ごとの表に)=気温を使わず
    print('   (参考)氷の南限・北限: 2016の各月の氷縁の緯度(経度平均)=%s'%[round(float(np.mean([lat[(O6[(np.arange(366)//31)[:365] == m][:,i]).any(0)&hm[i]].size if False else 0 for i in range(1)])),1) for m in range(1)] if False else '省略')
print('\n--- 凍る度日の積み上げ(気温がしきい値より低い日は氷が育ち、高い日は融ける)で当てる')
def run(A,thr,m,s0,spin=None):
    S=np.zeros(A.shape[1:]) if spin is None else spin.copy();out=np.zeros(A.shape,bool)
    for t in range(A.shape[0]):
        d=thr-A[t];S=np.maximum(0,S+np.where(d>0,d,d*m));out[t]=S>s0
    return out,S
for hem,nm in ((1,'北半球'),(-1,'南半球')):
    hm=((lat>0) if hem>0 else (lat<0))[:,None]&sea&(np.abs(lat)>=45)[:,None]
    z5=hm&(O5.mean(0)>0.05)&(O5.mean(0)<0.95);z6=hm&(O6.mean(0)>0.05)&(O6.mean(0)<0.95)
    # 夏の終わりから開始するため、2015を2周して2周目を使う
    best=(0,)
    for thr in (-2,-1,0,1,2):
        for m in (0.3,0.6,1.0,1.5):
            _,S=run(A5,thr,m,0);P5,_=run(A5,thr,m,0,S)
            for s0 in (0,5,10,20,40,80):
                P=P5[:,z5]&True;P=(run(A5,thr,m,s0,S)[0])[:,z5];O=O5[:,z5]
                j=(P&O).sum()/max((P|O).sum(),1)
                if j>best[0]:best=(j,thr,m,s0,S)
    j5,thr,m,s0,S5=best
    _,S6=run(A5,thr,m,0,S5)           # 2015末の状態から2016へ
    P6=run(A6,thr,m,s0,S6)[0][:,z6];O=O6[:,z6]
    print('  %s: 2015で選んだ(しきい値%.0f℃・融け率%.1f倍・氷とみなす積み上げ%d℃日) 2015のIoU %.3f → 2016 正解率%.3f IoU%.3f'%(nm,thr,m,s0,j5,(P6==O).mean(),(P6&O).sum()/max((P6|O).sum(),1)))
