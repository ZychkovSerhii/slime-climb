from PIL import Image, ImageDraw, ImageFont
import math, glob
h=lambda x:((x>>16)&255,(x>>8)&255,x&255,255)
PAL={'k':h(0x0b1610),'d':h(0x17703c),'g':h(0x23964f),'G':h(0x3ccf6a),'M':h(0x62e07c),'L':h(0x9cff8a),'W':h(0xe6ffe0),'w':h(0xffffff)}
EYE={24:['.ww.','wwww','wwkk','.wkk'],
     48:['..www..','.wwwww.','wwwwwww','wwwwkkk','wwwkkwk','wwwkkkk','.wwkkk.','..www..']}
MOUTH={24:['k..k','.kk.'],48:['k....k','.k..k.','..kk..']}
SHAPE={'idle1':(0.5,0.10,0.95,0.45,0.40),'idle2':(0.5,0.21,0.95,0.475,0.48),'jump':(0.5,0.03,0.97,0.37,None)}
def mask(N,kind):
  cx,top,bot,hw,flat=SHAPE[kind]
  def inside(u,v):
    if flat is None:
      b=(bot-top)/2; cy=(top+bot)/2; return ((u-cx)/hw)**2+((v-cy)/b)**2<=1
    if v>bot or v<top: return False
    t=(bot-v)/(bot-top); w=hw
    if t>flat: w=hw*math.sqrt(max(0,1-((t-flat)/(1-flat))**2))
    if t<0.07: w-= (0.07-t)*1.2
    return abs(u-cx)<=w
  return [[inside((x+.5)/N,(y+.5)/N) for x in range(N)] for y in range(N)]
def frame(N,kind):
  m=mask(N,kind); g=[['.']*N for _ in range(N)]
  ys=[y for y in range(N) if any(m[y])]; y0,y1=ys[0],ys[-1]
  # distance to outside (chebyshev-ish BFS)
  INF=99; dist=[[0 if not m[y][x] else INF for x in range(N)] for y in range(N)]
  ch=True
  while ch:
    ch=False
    for y in range(N):
      for x in range(N):
        if dist[y][x]==0: continue
        best=min([dist[y+dy][x+dx] if 0<=y+dy<N and 0<=x+dx<N else 0 for dx,dy in ((1,0),(-1,0),(0,1),(0,-1))])+1
        if best<dist[y][x]: dist[y][x]=best; ch=True
  for y in range(N):
    for x in range(N):
      if not m[y][x]: continue
      u=(x+.5)/N; v=(y+.5)/N; ty=(y-y0)/max(1,y1-y0); e=dist[y][x]/N
      lit=1-math.hypot((u-0.38)/0.55,(v-(y0/N+0.18))/0.75)
      c='G'
      if lit>0.62: c='M' if N==48 else 'G'
      if (ty>0.62 and e<0.10) or ty>0.86: c='g'
      if (ty>0.72 and e<0.045) or ty>0.95: c='d'
      if e<0.05 and ty>0.35 and c=='G': c='g'
      g[y][x]=c
  # highlight blob top-left
  hx=0.33; hy=y0/N+0.12
  for y in range(N):
    for x in range(N):
      if not m[y][x]: continue
      u=(x+.5)/N; v=(y+.5)/N; d=((u-hx)/0.075)**2+((v-hy)/0.045)**2
      if d<=1: g[y][x]='L'
      if N==48 and d<=0.25: g[y][x]='W'
  # eyes + mouth stamps
  eye=EYE[N]; ew=len(eye[0]); s=N/48
  eyrow = y0+int(round((0.33 if kind!='jump' else 0.36)*(y1-y0)))
  xs=[0.52,0.73] if kind!='jump' else [0.47,0.66]
  for ex in xs:
    X=int(round(ex*N))-ew//2
    for dy,r in enumerate(eye):
      for dx,c in enumerate(r):
        if c!='.': g[eyrow+dy][X+dx]=c
  mo=MOUTH[N]; mx=int(round(((xs[0]+xs[1])/2+0.03)*N))-len(mo[0])//2; my=eyrow+len(eye)+(1 if N==24 else 2)
  for dy,r in enumerate(mo):
    for dx,c in enumerate(r):
      if c!='.': g[my+dy][mx+dx]=c
  out=[row[:] for row in g]
  for y in range(N):
    for x in range(N):
      if g[y][x]=='.':
        for dx,dy in ((1,0),(-1,0),(0,1),(0,-1)):
          X,Y=x+dx,y+dy
          if 0<=X<N and 0<=Y<N and g[Y][X]!='.': out[y][x]='k';break
  return [''.join(r) for r in out]
def sheet(N):
  im=Image.new('RGBA',(144,48),(0,0,0,0)); c=48//N
  for i,k in enumerate(['idle1','idle2','jump']):
    for y,r in enumerate(frame(N,k)):
      for x,ch in enumerate(r):
        if ch!='.':
          for dy in range(c):
            for dx in range(c): im.putpixel((i*48+x*c+dx,y*c+dy),PAL[ch])
  return im
s24=sheet(24); s48=sheet(48); s24.save('/mnt/user-data/outputs/slime_24.png'); s48.save('/mnt/user-data/outputs/slime_48.png')
orig=Image.open('/mnt/user-data/outputs/slime.png')
fp=(glob.glob('/usr/share/fonts/**/DejaVuSans.ttf',recursive=True)+[None])[0]; font=ImageFont.truetype(fp,16)
S=5; rows=[('12×12 (зараз)',orig),('24×24',s24),('48×48',s48)]
pv=Image.new('RGBA',(10+3*(48*S+10),len(rows)*(48*S+40)+10),(30,30,38,255)); d=ImageDraw.Draw(pv)
for j,(n,im) in enumerate(rows):
  oy=10+j*(48*S+40)
  for i,f in enumerate(['idle1','idle2','jump']):
    ox=10+i*(48*S+10); d.rectangle([ox,oy+24,ox+48*S-1,oy+24+48*S-1],fill=(55,60,70))
    pv.alpha_composite(im.crop((i*48,0,i*48+48,48)).resize((48*S,48*S),Image.NEAREST),(ox,oy+24)); d.text((ox,oy+2),f'{n} — {f}',fill=(255,255,255),font=font)
pv.save('/mnt/user-data/outputs/slime_res_compare.png')
# real-ish size: x1.5 like phone
rs=Image.new('RGBA',(3*90+10,90),(40,46,52,255))
for j,(n,im) in enumerate(rows): rs.alpha_composite(im.crop((0,0,48,48)).resize((72,72),Image.NEAREST),(10+j*90,9))
rs.save('/mnt/user-data/outputs/slime_res_phone_size.png')
