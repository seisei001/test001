# 生成した絵を上下左右つながる素材絵にする: 大きな明るさのむらを取り、縦横に半分ずらした4枚を、継ぎ目が出ない重みで混ぜる
import sys
from PIL import Image, ImageFilter
import numpy as np
src,out,sz=sys.argv[1],sys.argv[2],int(sys.argv[3])
im=Image.open(src).convert('RGB')
w,h=im.size; c=int(min(w,h)*0.8); im=im.crop(((w-c)//2,(h-c)//2,(w+c)//2,(h+c)//2)).resize((sz,sz),Image.LANCZOS)
a=np.asarray(im).astype(np.float32)
low=np.asarray(im.filter(ImageFilter.GaussianBlur(sz/6))).astype(np.float32)
a=np.clip(a-low+low.mean(axis=(0,1)),0,255)
f=np.sin(np.pi*(np.arange(sz)+.5)/sz)**2
fy=f[:,None,None]; fx=f[None,:,None]
h2=sz//2
r=(a*fx*fy+np.roll(a,h2,1)*(1-fx)*fy+np.roll(a,h2,0)*fx*(1-fy)+np.roll(np.roll(a,h2,0),h2,1)*(1-fx)*(1-fy))
Image.fromarray(np.clip(r,0,255).astype(np.uint8)).save(out,quality=88)
