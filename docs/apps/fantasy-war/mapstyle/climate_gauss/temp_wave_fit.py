import numpy as np
from scipy.optimize import least_squares
D=np.load('t_data.npz'); T=D['T'];land=D['land'];h=D['h'];lat=D['lat'];dist=D['dist']
L=np.broadcast_to(lat[:,None],land.shape)
m=land&(np.abs(L)<80)&np.isfinite(T).all(0)
ang=2*np.pi*(np.arange(12)+.5)/12
c=(T*np.cos(ang)[:,None,None]).sum(0)/6; s=(T*np.sin(ang)[:,None,None]).sum(0)/6
amp=np.hypot(c,s); ph=np.arctan2(s,c)%(2*np.pi)
mean=np.nanmean(T,0)
x=np.sin(np.deg2rad(np.abs(L[m])))  ; sg=np.sign(L[m])
print('最大の月:北半球の位相(月) 中央値 %.1f / 南半球 %.1f'%(np.median(ph[m][sg>0])/(2*np.pi)*12,np.median(ph[m][sg<0])/(2*np.pi)*12))
# 年平均(海面換算)
y=(mean+6.5*h)[m]; X=np.c_[np.ones(m.sum()),np.cos(np.deg2rad(L[m]))**2,np.cos(np.deg2rad(L[m]))**4]
b=np.linalg.lstsq(X,y,rcond=None)[0]; print('年平均(海面)係数',b.round(2),' 当てはめ誤差(標準偏差)',np.std(y-X@b).round(2))
# 年周期の振幅
d=dist[m]; yy=amp[m]
def f(p): return (p[0]*x+p[1]*x**2)*(1+p[2]*(1-np.exp(-d/p[3])))-yy
r=least_squares(f,[10,10,.5,500],bounds=([0,-50,0,50],[60,60,5,3000])); print('振幅 係数',r.x.round(2),'誤差',np.std(r.fun).round(2),'(振幅の標準偏差',yy.std().round(2),')')
# 月ごとの再現
pk=np.where(L>0,6.5,0.5)*2*np.pi/12  # 北は7月頃、南は1月頃
pa=r.x; A=(pa[0]*np.sin(np.deg2rad(np.abs(L)))+pa[1]*np.sin(np.deg2rad(np.abs(L)))**2)*(1+pa[2]*(1-np.exp(-dist/pa[3])))
mn=(b[0]+b[1]*np.cos(np.deg2rad(L))**2+b[2]*np.cos(np.deg2rad(L))**4)-6.5*h
P=np.array([mn+A*np.cos(a-pk) for a in ang])
e=(P-T)[:,m]; print('月別の誤差 標準偏差(度)',e.std().round(2),' 平均のずれ',e.mean().round(2))
base=np.array([mean for _ in ang]); e0=(base-T)[:,m]; print('参考:季節なし(年平均のみ)の誤差',e0.std().round(2))
for lo,hi in [(0,15),(15,30),(30,45),(45,60),(60,80)]:
    mm=m&(np.abs(L)>=lo)&(np.abs(L)<hi); print(lo,hi,'誤差',(P-T)[:,mm].std().round(2),' 夏冬差 実%.1f 模%.1f'%(2*amp[mm].mean(),2*A[mm].mean()))
np.savez('t_fit.npz',b=b,pa=pa)
