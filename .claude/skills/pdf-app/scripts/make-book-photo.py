# 本を開いた写真の見本: 上下の辺がのどへ向かって曲がる。紙の上の横線(本文の行)と縦線を、線織面で描く
from PIL import Image,ImageDraw
import json,math,os,subprocess
OUT=os.environ.get('PDFAPP_WORK','/tmp/pdfapp-work')+'/samples/'
os.makedirs(OUT,exist_ok=True)
W,H=1200,900
def bez(p0,c1,c2,p3,t):
    u=1-t;return tuple(u**3*p0[i]+3*u*u*t*c1[i]+3*u*t*t*c2[i]+t**3*p3[i] for i in range(2))
A=[[(100,150),(300,150),(500,170),(600,230)],[(600,230),(700,170),(900,150),(1100,150)]]
B=[[(100,800),(300,800),(500,790),(600,750)],[(600,750),(700,790),(900,800),(1100,800)]]
def arc(seg):
    pts=[bez(*seg,i/400) for i in range(401)];cum=[0]
    for i in range(1,401):cum.append(cum[-1]+math.dist(pts[i],pts[i-1]))
    L=cum[-1]
    def at(f):
        tg=f*L
        for i in range(1,401):
            if cum[i]>=tg:
                s=(tg-cum[i-1])/((cum[i]-cum[i-1]) or 1);return (pts[i-1][0]+(pts[i][0]-pts[i-1][0])*s,pts[i-1][1]+(pts[i][1]-pts[i-1][1])*s)
        return pts[-1]
    return at,L
im=Image.new('RGB',(W,H),(60,60,60));d=ImageDraw.Draw(im)
for k in range(2):
    a,la=arc(A[k]);b,lb=arc(B[k])
    poly=[a(i/100) for i in range(101)]+[b(1-i/100) for i in range(101)]
    d.polygon(poly,fill=(245,243,235))
    for v in [i/12 for i in range(1,12)]:
        d.line([tuple(a(f)[j]+(b(f)[j]-a(f)[j])*v for j in range(2)) for f in [i/100 for i in range(101)]],fill=(20,20,20),width=3)
    for f in [i/6 for i in range(1,6)]:
        d.line([a(f),b(f)],fill=(200,30,30),width=3)
im.save(OUT+'book.png')
json.dump({'A':A,'B':B},open(OUT+'book.json','w'))
print('OK',OUT+'book.png / book.json  (PDFは test-studio-flat.js が作る)')
