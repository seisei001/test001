# 城の素材画像を計算で作る(512四方、端がつながる)。画像AIの無料枠が尽きたための代わり。
# 【12-12】溶岩(lava)以外の19枚は Poly Haven の実写(CC0)に差し替えた(assets/castle/tools/castle_tex_photo.py)。
# 【12-12】溶岩も Pexels の写真(ID 27245757)から作った絵に差し替えた(assets/castle/tools/castle_tex_lava.py)。今は既定で何も書かない(all で計算の20枚を書く)。
# このスクリプトは既定で溶岩だけを書き出す。全部を計算の絵に戻すときは 3つめの引数に all を付ける。
import numpy as np, sys
from PIL import Image, ImageFilter
N=512; OUT=sys.argv[1]; ALL=len(sys.argv)>2 and sys.argv[2]=='all'
rs=np.random.default_rng(7)
def noise(scale,seed,oct=4):
    r=np.random.default_rng(seed); acc=np.zeros((N,N))
    for o in range(oct):
        f=np.fft.fftfreq(N)[:,None]**2+np.fft.fftfreq(N)[None,:]**2; f[0,0]=1
        k=scale*2**o; spec=(r.normal(size=(N,N))+1j*r.normal(size=(N,N)))*np.exp(-f*(N/k)**2*4)
        spec[0,0]=0; n=np.real(np.fft.ifft2(spec)); n/=n.std()+1e-9; acc+=n/2**o
    return (acc-acc.min())/(acc.max()-acc.min())
def col(base,var,n): base=np.array(base)/255; return np.clip(base[None,None,:]*(1+var*(n[...,None]-.5)*2),0,1)
def save(name,a): Image.fromarray((np.clip(a,0,1)*255).astype(np.uint8)).save(f'{OUT}/castle_{name}.jpg',quality=82)
yy,xx=np.mgrid[0:N,0:N]
def bricks(rows,cols,mortar,base,var,seed,mcol,jitter=.12):
    h=N//rows; w=N//cols; n=noise(40,seed); n2=noise(6,seed+1,2)
    r=yy//h; off=(r%2)*(w//2); c=((xx+off)//w)%cols
    rr=np.random.default_rng(seed); tint=rr.normal(0,jitter,(rows,cols,1))+rr.normal(0,jitter*.2,(rows,cols,3))
    a=col(base,var,n)*(1+tint[r,c])*(.9+.2*n2[...,None])
    m=((yy%h)<mortar)|(((xx+off)%w)<mortar)
    a[m]=col(mcol,.2,n)[m]; return a
def stones(cells,base,var,seed,mcol,mw=3):
    # 不揃いの石(ボロノイ)
    r=np.random.default_rng(seed); P=r.random((cells,2))*N
    best=np.full((N,N),1e9); sec=np.full((N,N),1e9); idx=np.zeros((N,N),int)
    for i,(px,py) in enumerate(P):
        for dx in(-N,0,N):
            for dy in(-N,0,N):
                d=np.hypot(xx-px-dx,(yy-py-dy)*1.4)
                lt=d<best; sec=np.where(lt,best,np.minimum(sec,d)); idx=np.where(lt,i,idx); best=np.minimum(best,d)
    n=noise(50,seed); tint=r.normal(0,.14,(cells,1))+r.normal(0,.025,(cells,3))
    a=col(base,var,n)*(1+tint[idx]); edge=(sec-best)<mw; a[edge]=col(mcol,.2,n)[edge]; return a
def wave_tiles(rows,base,seed,dark):
    h=N//rows; n=noise(30,seed); a=col(base,.25,n); t=(yy%h)/h; a*=(.75+.35*t)[...,None]
    ridge=(xx%(N//16))<(N//16)*.18; a[ridge]*=dark; return a
if ALL: save('brick_red',bricks(32,8,3,(150,72,52),.25,1,(170,160,145)))
if ALL: save('brick_grey',bricks(32,8,3,(118,118,116),.2,2,(165,162,155)))
if ALL: save('plaster',col((232,228,218),.06,noise(20,3)))
if ALL: save('ishigaki',stones(70,(150,145,135),.25,4,(70,66,60)))
if ALL: save('kawara',wave_tiles(24,(78,80,86),5,.6))
if ALL: save('tile_red',wave_tiles(24,(166,82,52),6,.7))
if ALL: save('granite',stones(40,(140,138,132),.2,7,(95,92,88),2)*(.85+.3*noise(200,8,2))[...,None])
if ALL: lay=np.sin(yy/N*2*np.pi*20+noise(10,9)*3); save('tapial',col((176,140,98),.18,noise(30,10))*(.9+.08*lay)[...,None])
if ALL: save('mud',col((170,130,88),.22,noise(25,11))*(.9+.15*noise(4,12,2))[...,None])
if ALL: save('sandstone',bricks(16,4,2,(196,150,100),.18,13,(175,135,95),.06))
if ALL: save('marble',col((236,234,228),.05,noise(8,14))*(1-.18*np.exp(-((noise(6,15,3)-.5)*30)**2))[...,None])
if ALL: save('slate_blue',wave_tiles(32,(70,86,120),16,.65))
if ALL: save('obsidian',stones(30,(40,36,44),.4,17,(15,12,18),2))
if ALL: save('roof_dark',wave_tiles(32,(50,44,48),18,.6))
if ALL: save('metal_green',col((80,140,118),.15,noise(30,19))*(.85+.15*((xx%(N//16))>(N//16)*.2))[...,None])
if ALL: lf=noise(60,20); save('leaf',col((70,110,45),.45,lf)*(.7+.5*noise(120,21,2))[...,None])
if ALL: bk=noise(4,22,3); save('bark',col((92,70,50),.35,np.abs(np.sin(xx/N*2*np.pi*14+bk*6)))*(.85+.2*noise(80,23,2))[...,None])
if ALL: lv=noise(12,24); cr=np.exp(-((lv-.5)*18)**2); a=np.stack([1.4*cr+.25,.5*cr+.04,.05*cr+.02],-1); save('lava',a)
if ALL: save('rock',stones(25,(118,110,100),.3,25,(70,64,58),4))
if ALL: save('earth',col((112,92,66),.25,noise(30,26)))
print('ok')
