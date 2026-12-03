import numpy as np
exec(open('anom1.py').read().split("G=gen(len(At))")[0])
SGS=[1.5,2,3,4,5,6,8]
def fld(sg):
    e=gaussian_filter(rng.standard_normal((H,Wd)),sg,mode=('nearest','wrap'))
    for b in range(12):          # 帯ごとに分散を1へ
        r=sb==b;s=e[r].std();e[r]/=max(s,1e-9)
    return e
def gen3(nmonths,SGband):
    """SGband[(b,li)]=その帯・陸海の場の幅"""
    out=np.zeros((nmonths,H,Wd));R=np.zeros((H,Wd));SD=np.zeros((12,H,Wd));IDX={}
    for (b,li),v in sd.items():
        lm=land if li==0 else ~land;k=(sb==b)[:,None]&lm;SD[:,k]=v[:,None];R[k]=rho[b,li];IDX[(b,li)]=k
    Z={sg:fld(sg) for sg in SGS}
    for i in range(nmonths):
        row=np.zeros((H,Wd))
        for sg in SGS:
            Z[sg]=R*Z[sg]+np.sqrt(1-R**2)*fld(sg)
        for key,k in IDX.items():row[k]=Z[SGband[key]][k]
        out[i]=SD[i%12]*row
    return out
# 帯・陸海ごとに、観測の東西1/e距離に最も近い幅を選ぶ(2002年までの表で作った場の幅を、同じ期間の実測の1/e距離で選ぶ=試験期間は見ない)
obsf={(b,li):efold(Af,b,lm) for b in range(12) for li,lm in enumerate((land,~land)) if ((sb==b)[:,None]&lm&ok).sum()>=10}
G0={sg:gen3(120,{k:sg for k in obsf}) for sg in SGS}
SG={}
for key in obsf:
    b,li=key;lm=land if li==0 else ~land
    errs=[(abs(np.log(max(efold(G0[sg],b,lm),50)/max(obsf[key],50))),sg) for sg in SGS];SG[key]=min(errs)[1]
G=gen3(len(At),SG)
print('帯・陸海ごとの場の幅(北半球15〜75度)',{('北緯%d'%(b*15-90),'陸海'[li]):SG[(b,li)] for b in (8,9,10,11) for li in (0,1) if (b,li) in SG})
print('\n調整後 と 見ていない2003〜2024の実測: 標準偏差 冬/夏・月→翌月の相関・東西1/e距離')
for b in (7,8,9,10,11):
    for li,(nm,lm) in enumerate((('陸',land),('海',~land))):
        k=(sb==b)[:,None]&lm&ok
        if k.sum()<10:continue
        w=np.isin(mt,[11,0,1]);s=np.isin(mt,[5,6,7])
        print('  北緯%d〜%d %s: 冬 %.1f→%.1f 夏 %.1f→%.1f | 相関 %.2f→%.2f | 広がり %.0f→%.0fkm'%(b*15-90,b*15-75,nm,At[w][:,k].std(),G[w][:,k].std(),At[s][:,k].std(),G[s][:,k].std(),rho_of(At,k),rho_of(G,k),efold(At,b,lm),efold(G,b,lm)))
