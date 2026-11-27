from PIL import Image, ImageDraw, ImageFont
import glob, math
hx=lambda x:((x>>16)&255,(x>>8)&255,x&255,255)
PAL={'k':hx(0x0b1610),'a':hx(0x17171d),'A':hx(0x30303c),'c':hx(0x4f4f63),'l':hx(0x9a9ab4),'h':hx(0x4c6355),'H':hx(0x6f8a78),'y':hx(0xc23b3b),'Y':hx(0xff6a5a),'r':hx(0xff4d4d),'R':hx(0x8a1a1a),'w':hx(0xffffff)}
W,H=30,25
def outline(g):
  h=len(g); w=len(g[0]); o=[r[:] for r in g]
  for y in range(h):
    for x in range(w):
      if g[y][x]=='.':
        for dx,dy in((1,0),(-1,0),(0,1),(0,-1)):
          X,Y=x+dx,y+dy
          if 0<=X<w and 0<=Y<h and g[Y][X] not in '.k': o[y][x]='k';break
  return o
def orig(swing):
  g=[['.']*W for _ in range(H)]
  def put(x,y,c):
    x=round(x);y=round(y)
    if 0<=x<W and 0<=y<H:g[y][x]=c
  def line(x0,y0,x1,y1,c):
    n=max(abs(x1-x0),abs(y1-y0)) or 1
    for i in range(int(n)+1): put(x0+(x1-x0)*i/n,y0+(y1-y0)*i/n,c)
  def ell(cx,cy,rx,ry,f):
    for y in range(H):
      for x in range(W):
        dx=(x-cx)/rx;dy=(y-cy)/ry
        if dx*dx+dy*dy<=1:g[y][x]=f(dx,dy)
  for i in range(4):
    s=swing if i%2 else -swing; sy=13+i*1.5; ky=6+i*3+s; ty=min(12+i*3.5-s,H-1)
    for d in(-1,1):
      kx=15+d*(9+i); line(15+d*4,sy,kx,ky,'h'); line(kx,ky,15+d*(13+(0 if i==3 else 1)),ty,'c')
  ell(14.5,7.5,7,7,lambda dx,dy:'c' if dy<-.75 else('A' if dy<-.45 or dx<-.7 else 'a'))
  for j,r in enumerate(['.yyy..','..y...','.yyy..']):
    for i,c in enumerate(r):
      if c!='.':put(12+i,6+j,c)
  ell(14.5,16.5,4.5,3.5,lambda dx,dy:'c' if dy<-.7 else('A' if dy<-.3 else 'a'))
  for x,y in[(12,16),(17,16),(13,15),(16,15)]:put(x,y,'r')
  put(14,20,'w');put(15,20,'w')
  return outline(g)
def hi(swing,S=2):
  w,h=W*S,H*S; g=[['.']*w for _ in range(h)]
  def put(x,y,c):
    x=int(round(x));y=int(round(y))
    if 0<=x<w and 0<=y<h:g[y][x]=c
  def line(x0,y0,x1,y1,c,c2):
    n=int(max(abs(x1-x0),abs(y1-y0))) or 1
    for i in range(n+1):
      x=x0+(x1-x0)*i/n;y=y0+(y1-y0)*i/n
      put(x,y,c); put(x,y+1,c2)
  def ell(cx,cy,rx,ry,f):
    for y in range(h):
      for x in range(w):
        dx=(x+.5-cx)/rx;dy=(y+.5-cy)/ry
        if dx*dx+dy*dy<=1:g[y][x]=f(dx,dy)
  F=lambda v:v*S
  for i in range(4):
    s=(swing if i%2 else -swing)*S; sy=F(13+i*1.5)+1; ky=F(6+i*3)+s; ty=min(F(12+i*3.5)-s,h-3)
    for d in(-1,1):
      bx=F(15)+d*F(4); kx=F(15)+d*F(9+i); tx=F(15)+d*F(13+(0 if i==3 else 1))
      line(bx,sy,kx,ky,'c','a')
      line(kx,ky,tx,ty,'c','a')
      put(kx,ky,'y'); put(kx+d,ky,'y'); put(kx,ky+1,'R')   # червоні суглоби
      put(tx,ty+1,'a'); put(tx,ty+2,'a')
  def abd(dx,dy):
    t=math.hypot(dx+0.42,dy+0.5)
    if ((dx+0.4)/0.17)**2+((dy+0.55)/0.1)**2<=1: return 'l'
    if t<0.45: return 'c'
    if t<0.95: return 'A'
    return 'a'
  ell(F(15),F(8),F(7),F(7),abd)
  hg=['yYYYYy','.yyyy.','..yy..','..yy..','.yyyy.','yyyyyy']
  for j,r in enumerate(hg):
    for i,c in enumerate(r):
      if c!='.':put(F(15)-3+i,F(6)+1+j,c)
  ell(F(15),F(16.5)+1,F(4.5),F(3.5),lambda dx,dy:'c' if math.hypot(dx+0.35,dy+0.6)<0.45 else('A' if math.hypot(dx+0.3,dy+0.5)<0.95 else 'a'))
  def eye(x,y,n):
    for dx in range(n):
      for dy in range(n): put(x+dx,y+dy,'r')
    for dx in range(n): put(x+dx,y+n-1,'R')
    put(x,y,'w')
  eye(F(12)-1,F(16),3); eye(F(17)-1,F(16),3); eye(F(13),F(15)-2,2); eye(F(16)+1,F(15)-2,2)
  for x in(F(14),F(16)-1):
    put(x,F(20)+1,'w');put(x,F(20)+2,'w');put(x+(1 if x<F(15) else -1),F(20)+2,'w');put(x+(1 if x<F(15) else -1),F(20)+3,'w')
  return outline(g)
def strip(frames,cell,w=120,hh=100):
  im=Image.new('RGBA',(w*len(frames),hh),(0,0,0,0))
  for i,g in enumerate(frames):
    gw=len(g[0])*cell; gh=len(g)*cell; ox=i*w+(w-gw)//2; oy=(hh-gh)//2
    for y,r in enumerate(g):
      for x,c in enumerate(r):
        if c!='.':
          for dy in range(cell):
            for dx in range(cell): im.putpixel((ox+x*cell+dx,oy+y*cell+dy),PAL[c])
  return im
o=strip([orig(-1),orig(1)],4); n=strip([hi(-1),hi(1)],2)
o.save('/mnt/user-data/outputs/spider_orig.png'); n.save('/mnt/user-data/outputs/spider_2x.png')
fp=glob.glob('/usr/share/fonts/**/DejaVuSans.ttf',recursive=True)[0]; font=ImageFont.truetype(fp,18)
S=3; pv=Image.new('RGBA',(10+2*(120*S+10),2*(100*S+36)+10),(30,30,38,255)); d=ImageDraw.Draw(pv)
for j,(nm,im) in enumerate([('Зараз 30×25',o),('Новий 60×50',n)]):
  oy=10+j*(100*S+36)
  for i in range(2):
    ox=10+i*(120*S+10); d.rectangle([ox,oy+26,ox+120*S-1,oy+26+100*S-1],fill=(52,70,60))
    pv.alpha_composite(im.crop((i*120,0,i*120+120,100)).resize((120*S,100*S),Image.NEAREST),(ox,oy+26)); d.text((ox,oy+2),f'{nm} — legs{i+1}',fill=(255,255,255),font=font)
pv.save('/mnt/user-data/outputs/spider_compare.png')
