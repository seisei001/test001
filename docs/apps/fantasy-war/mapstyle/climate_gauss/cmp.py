import numpy as np
W,H=1400,700
def L(p,dt=np.float32): return np.fromfile(p,dt).reshape(H,W)
lat=90-(np.arange(H)+.5)/H*180; LA=np.broadcast_to(lat[:,None],(H,W))
for nm in ['waterClass','discharge','biome','precip','snow','aridity']:
    try: a=L('A_eq_%s.bin'%nm); b=L('B_eq_%s.bin'%nm)
    except Exception as e: print(nm,e); continue
    print(nm,a.dtype, float(np.nanmean(a)),float(np.nanmean(b)))
a=L('A_eq_waterClass.bin');b=L('B_eq_waterClass.bin')
for v,n in [(1,'海'),(2,'湖'),(3,'川'),(4,'湿地'),(5,'塩平'),(6,'塩湖')]:
    print(n,int((np.rint(a)==v).sum()),int((np.rint(b)==v).sum()))
bi_a=L('A_eq_biome.bin');bi_b=L('B_eq_biome.bin')
print('群系 帯別(陸) 乾燥度平均')
ar_a=L('A_eq_aridity.bin');ar_b=L('B_eq_aridity.bin');land=np.rint(a)!=1
for lo,hi in [(0,15),(15,30),(30,45),(45,60),(60,75)]:
    k=land&(np.abs(LA)>=lo)&(np.abs(LA)<hi); print(lo,hi,round(float(ar_a[k].mean()),2),round(float(ar_b[k].mean()),2),'砂漠系(群系)比',round(float((bi_a[k]==np.bincount(bi_a[k].astype(int)).argmax()).mean()),2))
