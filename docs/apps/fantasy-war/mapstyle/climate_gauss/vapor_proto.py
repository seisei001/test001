import sys,numpy as np
sys.path.insert(0,'/home/claude/test001/docs/apps/fantasy-war/mapstyle/climate_gauss')
from curtain import curtain_rain
lat=np.fromfile('A_lat.bin',np.float32);lon=np.fromfile('A_lon.bin',np.float32);h=np.fromfile('A_refine_h.bin',np.float32)
pet=np.fromfile('A_cl_pet.bin',np.float32);hq=np.fromfile('h_precip.bin',np.float32)
iy=np.clip(((90-lat)/0.5).astype(int),0,359);ix=np.clip((((lon+180)%360)/0.5).astype(int),0,719);pix=iy*720+ix
cnt=np.bincount(pix,minlength=259200).astype(float)
def g(x): return np.where(cnt>0,np.bincount(pix,x,259200)/np.maximum(cnt,1),np.nan).reshape(360,720)
hp=g(h);PET=g(pet);P=g(hq); land=hp>0; elat=90-(np.arange(360)+.5)/2; EL=np.broadcast_to(elat[:,None],(360,720))
PET=np.where(np.isfinite(PET),PET,np.nanmean(PET[land]));P=np.where(np.isfinite(P),P,0)
w=np.cos(np.deg2rad(EL))
r0,M0,_=curtain_rain(land,np.where(land,hp,0),elat,0.5,c0=0.0008,a=1.0,sig_cells=1.0)
OE=1250.0                                   # 海の年蒸発の目安(mm。出典未確認の目安=要確認)
ET=np.minimum(P,PET)
v=np.where(land,np.clip(ET/OE,0,1),0)
r1,M1,_=curtain_rain(land,np.where(land,hp,0),elat,0.5,c0=0.0008,a=1.0,sig_cells=1.0,vapor=v)
print('陸マス',int(land.sum()),' 水蒸気の元の強さ(陸平均)%.2f'%float(np.average(v[land],weights=w[land])))
print('湿気M(内陸): 元なし/あり 平均 %.3f / %.3f'%(np.average(M0[land],weights=w[land]),np.average(M1[land],weights=w[land])))
def rk(x,m):
    from scipy.stats import rankdata
    return rankdata(x[m])/m.sum()
for lo,hi in [(0,15),(15,30),(30,45),(45,60),(60,90)]:
    m=land&(np.abs(EL)>=lo)&(np.abs(EL)<hi)
    a,b=r0[m],r1[m]; c=np.corrcoef(rk(r0,m),rk(r1,m))[0,1]
    print('%2d-%2d 雨(幕・相対) 元なし%.3f→あり%.3f  並びの相関%.3f'%(lo,hi,np.average(a,weights=w[m]),np.average(b,weights=w[m]),c))
# 内陸(海から遠い=M0が小さい)の雨の増え方
far=land&(M0<0.2); print('海から遠い陸(%d)の雨: %.3f→%.3f'%(far.sum(),np.average(r0[far],weights=w[far]),np.average(r1[far],weights=w[far])))
