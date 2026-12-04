"""一年の風(土台の表+季節風+ガウス)を地球の陸で作り、地球の実測と並べて見る(合成の確認・探索なし)。"""
import sys,os,numpy as np
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE)
from wind_gen import *
from wind_thermal import load_earth
o=np.load(os.path.join(HERE,'cache','obs.npz')); land=o['eland']; H,W=land.shape; lat=grid_lat(H); lonw=(np.arange(W)*2.5+180)%360
z=np.load('/home/claude/earthdata/earth05.npz')['z'].astype(float).reshape(72,5,144,5).mean((1,3))
T,u73,v73,lat73=load_earth(850); reg=lambda a: np.stack([np.stack([np.interp(-lat,-lat73,a[m][:,j]) for j in range(W)],1) for m in range(12)])
U=np.roll(reg(u73),-72,axis=2);V=np.roll(reg(v73),-72,axis=2)
tab=train(U,V,land,z,np.arange(W)); Wd=generate(tab,land,0); Wm,g=add_monsoon(Wd,land)
def rm(A,la,lb,lo,hi,ms): ii=(lat>=la)&(lat<=lb); jj=(lonw>=lo)&(lonw<=hi); return A[ms][:,ii][:,:,jj].mean()
print('季節風の合成(大きさの揃え gain u %.2f v %.2f)'%tuple(g))
R={'南アジア u(5〜30N・60〜100E)':(5,30,60,100,0),'東アジア v(20〜40N・100〜140E)':(20,40,100,140,1),'北米南西 v(25〜35N・240〜260E)':(25,35,240,260,1),'オーストラリア北部 u(−20〜−10N・120〜150E)':(-20,-10,120,150,0),'西アフリカ v(5〜15N・0〜20E)':(5,15,0,20,1)}
print('地域の風(m/s) 夏(6-8月)/冬(12-2月):  観測 | 土台+ガウスだけ | +季節風')
for nm,(la,lb,lo,hi,k) in R.items():
    O=(U,V)[k]; print('  %-34s 観測 %5.1f/%5.1f | %5.1f/%5.1f | %5.1f/%5.1f'%(nm,rm(O,la,lb,lo,hi,[5,6,7]),rm(O,la,lb,lo,hi,[11,0,1]),rm(Wd[k],la,lb,lo,hi,[5,6,7]),rm(Wd[k],la,lb,lo,hi,[11,0,1]),rm(Wm[k],la,lb,lo,hi,[5,6,7]),rm(Wm[k],la,lb,lo,hi,[11,0,1])))
np.save(os.path.join(HERE,'cache','wind_gen_monsoon_gain.npy'),g)
