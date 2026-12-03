import numpy as np
exec(open('ice1.py').read().split("print('海氷の有無")[0])
from scipy.ndimage import uniform_filter
O5=(I5>=.15);O6=(I6>=.15)
lf=uniform_filter(land.astype(float),size=(5,5),mode=('nearest','wrap'))    # 周り約±5度(約1100km)の陸の割合
Ts5=uniform_filter1d(A5,31,axis=0,mode='nearest');Ts6=uniform_filter1d(A6,31,axis=0,mode='nearest')
def zones(O):
    z={}
    for hem in (1,-1):
        hm=((lat>0) if hem>0 else (lat<0))[:,None]&sea&(np.abs(lat)>=45)[:,None];z[hem]=hm
    return z
H5=zones(O5);H6=zones(O6)
def ev(Ts,O,hm,thr,k,seasonal):
    z=hm&((O.mean(0)>0.05)&(O.mean(0)<0.95) if seasonal else True)
    P=(Ts<=thr+k*lf[None])[:,z];Ob=O[:,z]
    return (P==Ob).mean(),(P&Ob).sum()/max((P|Ob).sum(),1)
print('1) 半球ごとにしきい値を選ぶ(前回)と、2) 世界で1つのしきい値+周りの陸の割合の項 を、2015で選び2016で試験(窓31日・季節海氷域)')
# 1) 半球別
res1={}
for hem in (1,-1):
    best=max(((ev(Ts5,O5,H5[hem],t,0,True)[1],t) for t in np.arange(-10,8,0.5)));res1[hem]=best[1]
    print('  半球別 %s: しきい値%.1f℃ → 2016 正解率%.3f IoU%.3f'%('北' if hem>0 else '南',best[1],*ev(Ts6,O6,H6[hem],best[1],0,True)))
# 2) 世界1つ(thr,k)
best=max(((np.mean([ev(Ts5,O5,H5[h],t,k,True)[1] for h in (1,-1)]),t,k) for t in np.arange(-6,6,0.5) for k in np.arange(-10,10.1,1.0)))
print('  世界で1つ(しきい値%.1f℃・周りの陸の割合の項 %.0f℃/全面): '%(best[1],best[2]),end='')
for hem in (1,-1):print('%s 正解率%.3f IoU%.3f '%('北' if hem>0 else '南',*ev(Ts6,O6,H6[hem],best[1],best[2],True)),end='')
print()
# 3) 世界で1つ・陸の項なし
b0=max(((np.mean([ev(Ts5,O5,H5[h],t,0,True)[1] for h in (1,-1)]),t) for t in np.arange(-6,6,0.5)))
print('  世界で1つ・陸の項なし(しきい値%.1f℃): '%b0[1],end='')
for hem in (1,-1):print('%s 正解率%.3f IoU%.3f '%('北' if hem>0 else '南',*ev(Ts6,O6,H6[hem],b0[1],0,True)),end='')
print()
print('  周りの陸の割合(約1100km四方) 季節海氷域の平均: 北%.2f 南%.2f'%tuple(lf[H6[h]&((O6.mean(0)>0.05)&(O6.mean(0)<0.95))].mean() for h in (1,-1)))
