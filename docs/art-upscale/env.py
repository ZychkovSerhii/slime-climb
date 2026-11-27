from PIL import Image, ImageDraw, ImageFont
import glob, random, math
hx=lambda x:((x>>16)&255,(x>>8)&255,x&255,255)
# ---------- WALL ----------
WP={'k':0x0b1610,'s':0x1c2822,'S':0x34463c,'h':0x4c6355,'m':0x2f6b34,'M':0x58a344,'o':0x8ef06a,'L':0x9cff8a}
def wall_old():
  A_TOP='hhhhhhshhhhhh';A_MID='SSSSSSsSSSSSS';MOR='sssssssssssss';B_TOP='hhshhhhhhhshh';B_MID='SSsSSSSSSSsSS'
  B=[A_TOP,A_MID,A_MID,MOR,B_TOP,B_MID,B_MID,MOR]*2
  EM='mMmsmMMmsmMmmMsm';EO='ooLookooooLookoo';MS={1:[3],5:[8,9],9:[1],13:[5]}
  rows=[]
  for y,r in enumerate(B):
    c=list(r)
    for x in MS.get(y,[]):c[x]='m'
    rows.append(''.join(c)+EM[y]+EO[y])
  im=Image.new('RGBA',(60,64))
  for y,r in enumerate(rows):
    for x,c in enumerate(r): im.paste(hx(WP[c]),(x*4,y*4,x*4+4,y*4+4))
  return im
def wall_new():
  # 30x32 клітинок по 2px
  P={'k':0x0b1610,'d':0x141d18,'s':0x1c2822,'S':0x34463c,'T':0x2a3a31,'h':0x4c6355,'H':0x617d6b,
     'm':0x2f6b34,'M':0x58a344,'N':0x7fc95a,'o':0x8ef06a,'O':0x5cc24a,'L':0x9cff8a,'c':0x16201b}
  W,H=30,32; g=[['S']*W for _ in range(H)]
  rnd=random.Random(3)
  bw=26  # ширина кам'яної частини, 4 справа — мох+слиз
  rowsH=8
  for by in range(0,H,rowsH):
    off=0 if (by//rowsH)%2==0 else 6
    cuts=sorted({(off+i*13)%bw for i in range(3)})
    for y in range(by,by+rowsH):
      for x in range(bw):
        yy=y-by
        if yy==rowsH-1 or x in cuts: g[y][x]='s'; continue
        # межі цеглини для фаски
        left = x-1 in cuts or x==0
        right= x+1 in cuts or x==bw-1
        if yy==0: g[y][x]='H' if not right else 'h'
        elif yy==1: g[y][x]='h'
        elif yy==rowsH-2: g[y][x]='T'
        elif left: g[y][x]='h'
        elif right: g[y][x]='T'
        else: g[y][x]='S'
    # тріщини й вибоїни
  for (x,y) in [(5,3),(6,4),(6,5),(18,12),(19,13),(19,14),(20,14),(9,21),(10,22),(22,28),(23,29)]:
    g[y][x]='c'
  for (x,y) in [(3,4),(15,19),(11,27),(21,5)]:
    g[y][x]='T'; g[y][x+1]='T'
  # мох на цеглі, звисає краплями
  moss=[(2,8,4),(9,16,5),(1,24,3),(14,0,4),(20,24,4)]
  for x0,y0,n in moss:
    for i in range(n):
      g[y0][x0+i]='M' if i%2 else 'm'
      if i in (1,n-2): g[y0+1][x0+i]='m'
    g[y0][x0+1]='N'
  # край: мох (2 стовпці) + слиз (2 стовпці) з краплями
  for y in range(H):
    g[y][26]='m' if (y//3)%2 else 'M'
    g[y][27]='M' if (y%5) else 'N'
    g[y][28]='o' if (y%7) not in (3,4) else 'O'
    g[y][29]='L' if y%8 in (1,2) else 'o'
  for y0 in (5,19):  # патьоки слизу на камінь
    for i in range(3): g[y0+i][25]='o'
    g[y0+3][25]='O'
    for i in range(2): g[y0+i][24]='O'
  im=Image.new('RGBA',(60,64))
  for y in range(H):
    for x in range(W): im.paste(hx(P[g[y][x]]),(x*2,y*2,x*2+2,y*2+2))
  return im
# ---------- BACKGROUND ----------
def lcg(seed):
  st=[seed]
  def r():
    st[0]=(st[0]*1103515245+12345)&0x7fffffff; return st[0]/0x7fffffff
  return r
def noise_field(cw,ch,step,seed):
  rnd=lcg(seed); gw=max(1,round(cw/step)); gh=max(1,round(ch/step))
  lat=[[rnd() for _ in range(gw)] for _ in range(gh)]
  L=lambda x,y:lat[y%gh][x%gw]; sx=gw/cw; sy=gh/ch; f=[[0]*cw for _ in range(ch)]
  for y in range(ch):
    for x in range(cw):
      fx=x*sx;fy=y*sy;x0=int(fx);y0=int(fy);tx=fx-x0;ty=fy-y0
      s=lambda t:t*t*(3-2*t)
      tx=s(tx);ty=s(ty)
      f[y][x]=L(x0,y0)*(1-tx)*(1-ty)+L(x0+1,y0)*tx*(1-ty)+L(x0,y0+1)*(1-tx)*ty+L(x0+1,y0+1)*tx*ty
  return f,rnd
def bg_old(w=600,h=512):
  cell=4;cw=w//cell;ch=h//cell
  # оригінал — білінійний, без згладжування
  rnd=lcg(7);gw=max(1,round(cw/8));gh=max(1,round(ch/8))
  lat=[[rnd() for _ in range(gw)] for _ in range(gh)];L=lambda x,y:lat[y%gh][x%gw]
  cols=[0x0c1511,0x101c15,0x142319];im=Image.new('RGBA',(w,h))
  for y in range(ch):
    for x in range(cw):
      fx=x*gw/cw;fy=y*gh/ch;x0=int(fx);y0=int(fy);tx=fx-x0;ty=fy-y0
      v=L(x0,y0)*(1-tx)*(1-ty)+L(x0+1,y0)*tx*(1-ty)+L(x0,y0+1)*(1-tx)*ty+L(x0+1,y0+1)*tx*ty
      im.paste(hx(cols[0 if v<.42 else 1 if v<.62 else 2]),(x*cell,y*cell,x*cell+cell,y*cell+cell))
  d=ImageDraw.Draw(im);n=round(cw*ch/1400)
  for _ in range(n):
    x=1+int(rnd()*(cw-2));y=1+int(rnd()*(ch-2))
    d.rectangle([(x-1)*4,y*4,(x+2)*4-1,y*4+3],fill=hx(0x1b3330));d.rectangle([x*4,(y-1)*4,x*4+3,(y+2)*4-1],fill=hx(0x1b3330));d.rectangle([x*4,y*4,x*4+3,y*4+3],fill=hx(0x5fa8a0))
  return im
def bg_new(w=600,h=512):
  cell=2;cw=w//cell;ch=h//cell
  f,rnd=noise_field(cw,ch,16,7); f2,_=noise_field(cw,ch,5,21)
  cols=[0x0a120e,0x0d1712,0x101c15,0x13211a,0x17281e]
  bayer=[[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]]
  im=Image.new('RGBA',(w,h))
  for y in range(ch):
    for x in range(cw):
      v=f[y][x]*0.8+f2[y][x]*0.2
      t=v*4.2-0.6+ (bayer[y%4][x%4]/16-0.5)*0.9   # дизеринг між відтінками
      i=max(0,min(4,int(t)))
      im.paste(hx(cols[i]),(x*cell,y*cell,x*cell+cell,y*cell+cell))
  d=ImageDraw.Draw(im)
  # скельні прожилки (тонкі темні тріщини)
  r=random.Random(5)
  for _ in range(14):
    x=r.randrange(cw);y=r.randrange(ch)
    for _ in range(r.randrange(8,22)):
      d.rectangle([x*2,y*2,x*2+1,y*2+1],fill=hx(0x070d0a)); x+=r.choice((-1,0,1)); y+=1
      x%=cw;y%=ch
  # спори з м'яким сяйвом у 3 кільця
  n=round(cw*ch/2600)
  for _ in range(n):
    x=3+int(rnd()*(cw-6));y=3+int(rnd()*(ch-6))
    for rr,c in ((3,0x122622),(2,0x1b3330),(1,0x2c5a55)):
      for yy in range(-rr,rr+1):
        for xx in range(-rr,rr+1):
          if xx*xx+yy*yy<=rr*rr+0.5: d.rectangle([(x+xx)*2,(y+yy)*2,(x+xx)*2+1,(y+yy)*2+1],fill=hx(c))
    d.rectangle([x*2,y*2,x*2+1,y*2+1],fill=hx(0x8fd8cf))
  return im
# ---------- SCENE ----------
def scene(bg,wall,slime,spider):
  W,H=720,560; sc=Image.new('RGBA',(W,H))
  for y in range(0,H,bg.height):
    for x in range(0,W,bg.width): sc.alpha_composite(bg.crop((0,0,min(bg.width,W-x),min(bg.height,H-y))),(x,y))
  wr=wall.transpose(Image.FLIP_LEFT_RIGHT)
  for y in range(0,H,64):
    sc.alpha_composite(wall.crop((0,0,60,min(64,H-y))),(0,y)); sc.alpha_composite(wr.crop((0,0,60,min(64,H-y))),(W-60,y))
  sp=spider.crop((0,0,120,100)).resize((180,150),Image.NEAREST)   # бос ×1.5
  sc.alpha_composite(sp,(270,60))
  sl=slime.crop((0,0,48,48)); sc.alpha_composite(sl,(60,400))
  return sc
if __name__=='__main__':
  O='/mnt/user-data/outputs/'
  wo,wn=wall_old(),wall_new(); bo,bn=bg_old(),bg_new()
  wn.save(O+'wall_2x.png'); bn.save(O+'bg_2x.png')
  fp=glob.glob('/usr/share/fonts/**/DejaVuSans.ttf',recursive=True)[0]; font=ImageFont.truetype(fp,18)
  # стіни x4, 2 плитки у висоту
  S=4; pv=Image.new('RGBA',(60*S*2+50,64*S*2+40),(30,30,38,255)); d=ImageDraw.Draw(pv)
  for i,(n,w) in enumerate([('Зараз',wo),('Новий',wn)]):
    t=Image.new('RGBA',(60,128)); t.paste(w,(0,0)); t.paste(w,(0,64))
    pv.alpha_composite(t.resize((60*S,128*S),Image.NEAREST),(10+i*(60*S+30),34)); d.text((10+i*(60*S+30),6),n+' (2 плитки)',fill='white',font=font)
  pv.save(O+'wall_compare.png')
  # фон фрагмент x2
  S=2; cw=300; ch=256
  pv=Image.new('RGBA',(cw*S*2+30,ch*S+40),(30,30,38,255)); d=ImageDraw.Draw(pv)
  for i,(n,b) in enumerate([('Зараз',bo),('Новий',bn)]):
    pv.alpha_composite(b.crop((0,0,cw,ch)).resize((cw*S,ch*S),Image.NEAREST),(10+i*(cw*S+10),34)); d.text((10+i*(cw*S+10),6),n+' (фрагмент, ×2)',fill='white',font=font)
  pv.save(O+'bg_compare.png')
  so=Image.open(O+'slime.png'); sn=Image.open(O+'slime_24.png'); po=Image.open(O+'spider_orig.png'); pn=Image.open(O+'spider_2x.png')
  a=scene(bo,wo,so,po); b=scene(bn,wn,sn,pn)
  pv=Image.new('RGBA',(720*2+30,560+40),(30,30,38,255)); d=ImageDraw.Draw(pv)
  pv.alpha_composite(a,(10,34)); pv.alpha_composite(b,(740,34)); d.text((10,6),'Зараз',fill='white',font=font); d.text((740,6),'Новий стиль (×2 деталей)',fill='white',font=font)
  pv.save(O+'scene_compare.png')
