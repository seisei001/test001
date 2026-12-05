"""ケッペンのクラス→群系(Azgaar番号)へ決め直す(土地の類推)。対応は私が言葉で決めた(外部の標準ではない)。
海(0)・湿地(12)は元の群系のまま(湿地は水が決める)。使い方: python3 -I biome_from_koppen.py <world-data.png> <koppen_sp31.npz> <出力dir>"""
import sys, os, numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import koppen as K
BN = {0:'海',1:'暑い砂漠',2:'寒い砂漠',3:'サバンナ',4:'草原',5:'熱帯季節林',6:'温帯落葉樹林',7:'熱帯雨林',8:'温帯雨林',9:'タイガ',10:'ツンドラ',11:'氷河',12:'湿地'}
def to_biome(n):
    if n=='Af': return 7
    if n=='Am': return 5  # 熱帯モンスーン=雨季と乾季のある熱帯の森
    if n=='Aw': return 3
    if n=='BWh': return 1
    if n=='BWk': return 2
    if n[:2] in ('BS',): return 4
    if n=='Cfc': return 8
    if n[0]=='C': return 6
    if n[0]=='D': return 6 if n[2] in 'ab' else 9
    if n=='ET': return 10
    if n=='EF': return 11
def main(path,kp,out):
    os.makedirs(out,exist_ok=True)
    z=np.load(kp); code=z['code']; land=z['land']; G=np.array(Image.open(path))[::2,::2,1].astype(int)[:code.shape[0],:code.shape[1]]   # 世界の大きさに合わせる
    h,w=code.shape; lat=90-180*(np.arange(h)+.5)/h; wt=np.cos(np.deg2rad(lat))[:,None]*np.ones((1,w))
    tab=np.array([to_biome(n) for n in K.NAMES]); new=np.where(land&(code>=0),tab[np.maximum(code,0)],0)
    new=np.where(G==12,12,new)  # 湿地は残す
    use=land&(G>0)
    print('陸の面積割合%(群系: 元PWG → ケッペンから)')
    for b in range(1,13):
        a=(wt*(use&(G==b))).sum()/(wt*use).sum()*100; c=(wt*(use&(new==b))).sum()/(wt*use).sum()*100
        print('  %-8s %5.1f → %5.1f'%(BN[b],a,c))
    ch=(wt*(use&(G!=new))).sum()/(wt*use).sum()*100; print('群系が変わる陸の面積 %.1f%%'%ch)
    np.save(os.path.join(out,'biome_koppen.npy'),new)
    # 世界地図(700x1400)へ書き戻し: 元の陸(群系>0・湿地以外)のうち、ケッペンが付いた所だけGを差し替える。R・Bは変えない。元は上書きしない(別の場所へ)
    im=np.array(Image.open(path)); n2=np.repeat(np.repeat(new,2,0),2,1); Gf=im[...,1].astype(int)
    m=(Gf>0)&(Gf!=12)&(n2>0); print('全解像度で差し替えた画素 %.1f%%(元の陸のうち、残りは海岸の食い違いで元のまま)'%(m.sum()/((Gf>0)&(Gf!=12)).sum()*100))
    im2=im.copy(); im2[...,1]=np.where(m,n2,Gf).astype(np.uint8); Image.fromarray(im2).save(os.path.join(out,'world-data.png'))
    import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
    plt.rcParams['font.family']=['Noto Sans CJK JP','IPAGothic','sans-serif']
    col=['#9ecae1','#f2d48c','#c9c0a8','#d9b24c','#b9d46a','#7fb347','#4f9a3a','#0f6b2d','#2a8a74','#3b6b5a','#a8b8a0','#ffffff','#5aa6a0']
    cm=matplotlib.colors.ListedColormap(col)
    fig,ax=plt.subplots(2,1,figsize=(14,9))
    for a,g,t in ((ax[0],G,'元(PWGの群系)'),(ax[1],new,'ケッペンから決め直した群系(湿地は元のまま)')):
        a.imshow(np.where(land|(g>0),g,0),cmap=cm,vmin=0,vmax=12,interpolation='nearest'); a.axis('off'); a.set_title(t)
    hs=[matplotlib.patches.Patch(color=col[b],label=BN[b]) for b in range(1,13)]
    fig.legend(handles=hs,ncol=12,loc='lower center',fontsize=8); plt.tight_layout(rect=(0,.04,1,1)); plt.savefig(os.path.join(out,'biome_from_koppen.png'),dpi=70)
if __name__=='__main__': main(*sys.argv[1:4])
