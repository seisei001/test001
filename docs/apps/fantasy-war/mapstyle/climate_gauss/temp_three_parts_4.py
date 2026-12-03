import numpy as np
exec(open('temp2.py').read().split("print('地球の月平均気温")[0])
g=sb[:,None]*2+land.astype(int);tab=table(CL5,ok,g);P=predict(tab,g,ok)
Rm=(CL5.mean(0)-P.mean(0))     # 海面換算の年平均のずれ(場所ごとの違い)
print('場所ごとの年平均気温のずれ(緯度15度帯×陸海の表からの差・海面換算) 標準偏差℃ と 東西の1/e距離km')
for b in range(12):
    row=[]
    for nm,lm in (('陸',land),('海',~land)):
        k=(sb==b)[:,None]&lm&ok
        if k.sum()<20:continue
        s=Rm[k].std();ii=np.where((sb==b))[0]
        X=np.where(lm&ok,Rm,np.nan)[ii].copy();X=X-np.nanmean(X);X=np.nan_to_num(X)
        ac=[np.mean(X*np.roll(X,-s_,1))/max(np.mean(X*X),1e-9) for s_ in range(30)];e=next((i for i,v in enumerate(ac) if v<1/np.e),29)
        row.append('%s σ%.1f 広がり%.0fkm'%(nm,s,e*277.5*np.cos(np.deg2rad(b*15-82.5))))
    print('  緯度%d〜%d '%(b*15-90,b*15-75)+' | '.join(row))
# 年平均のずれの分散が全体(月平均気温の分散)に占める割合 25〜75度
kk=(np.abs(lat)>=25)&(np.abs(lat)<=75);kk=kk[:,None]&ok
T6all=C6[:,kk];tot=T6all.var()
print('月平均気温(25〜75度)の全分散 %.0f ℃2 のうち: 緯度の土台(帯×陸海の表の年平均)%.0f%%・場所ごとの年平均のずれ %.0f%%'%(tot,100*P.mean(0)[kk].var()/tot,100*Rm[kk].var()/tot))
