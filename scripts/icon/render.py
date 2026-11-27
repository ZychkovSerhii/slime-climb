# Іконка гри (адаптивна Android + legacy + docs/icon-512.png) зі спрайтів гри. Як запускати — scripts/icon/dump.mjs.
import json, sys
W=sys.argv[2] if len(sys.argv)>2 else '/home/claude/icon'
from PIL import Image, ImageDraw
D=json.load(open(W+'/data.json')); B=json.load(open(W+'/bg.json'))
def rgb(c): return ((c>>16)&255,(c>>8)&255,c&255)
def sprite(spr, frame, mirror=False):
    rows=spr['frames'][frame] if isinstance(spr['frames'][frame],list) else spr['frames'][frame]
    cell=spr['cell']; h=len(rows); w=len(rows[0])
    im=Image.new('RGBA',(w*cell,h*cell),(0,0,0,0)); d=ImageDraw.Draw(im)
    for y,row in enumerate(rows):
        for x,ch in enumerate(row):
            if ch=='.' or ch not in spr['palette']: continue
            d.rectangle([x*cell,y*cell,x*cell+cell-1,y*cell+cell-1],fill=rgb(spr['palette'][ch])+(255,))
    return im.transpose(Image.FLIP_LEFT_RIGHT) if mirror else im
# cave bg tile
bg=Image.new('RGBA',(B['w'],B['h']),(0,0,0,255)); d=ImageDraw.Draw(bg); col=(0,0,0,255)
for o in B['ops']:
    if o[0]=='s': col=rgb(o[1])+(int(255*o[2]),)
    else:
        x,y,w,h=o[1:]; 
        if w>0 and h>0: d.rectangle([x,y,x+w-1,y+h-1],fill=col)
N=120
def background():
    im=bg.crop((240,180,240+N,180+N)).copy()
    wall=sprite(D['wall'],'tile'); ww,wh=wall.size
    L,R=34,86
    for y in range(-wh,N+wh,wh):
        im.alpha_composite(wall,(L-ww,y-20))
        im.alpha_composite(wall.transpose(Image.FLIP_LEFT_RIGHT),(R,y-20))
    return im
def foreground(frame='idle1'):
    im=Image.new('RGBA',(N,N),(0,0,0,0))
    s=sprite(D['slime'],frame)
    # м'яке сяйво під слизаком
    sh=Image.new('RGBA',(N,N),(0,0,0,0)); ImageDraw.Draw(sh).ellipse([40,82,80,89],fill=(10,20,15,140))
    im.alpha_composite(sh)
    im.alpha_composite(s,((N-48)//2,(N-48)//2+2))
    return im
bgI=background(); fgI=foreground()
S=14
up=lambda im: im.resize((N*S,N*S),Image.NEAREST)
bgI=up(bgI); fgI=up(fgI)
bgI.save(W+'/bg_master.png'); fgI.save(W+'/fg_master.png')
full=bgI.copy(); full.alpha_composite(fgI); full.save(W+'/full_master.png')
# preview: as launcher shows — центральні 72/108, маски коло й квадрат зі заокругленням
M=N*S; c0=int(M*18/108); c1=M-c0; vis=full.crop((c0,c0,c1,c1)).resize((512,512),Image.LANCZOS)
prev=Image.new('RGBA',(1100,560),(235,235,235,255))
for i,kind in enumerate(['circle','squircle']):
    m=Image.new('L',(512,512),0); dm=ImageDraw.Draw(m)
    if kind=='circle': dm.ellipse([0,0,511,511],fill=255)
    else: dm.rounded_rectangle([0,0,511,511],radius=120,fill=255)
    prev.paste(vis,(24+i*540,24),m)
prev.save(W+'/preview.png')
small=Image.new('RGBA',(400,120),(235,235,235,255))
for i,sz in enumerate([48,72,96]):
    t=vis.resize((sz,sz),Image.LANCZOS); m=Image.new('L',(sz,sz),0); ImageDraw.Draw(m).ellipse([0,0,sz-1,sz-1],fill=255)
    small.paste(t,(20+i*120,10),m)
small.save(W+'/preview_small.png')
# --- ресурси Android ---
import os, sys
RES=sys.argv[1] if len(sys.argv)>1 else None
if RES:
    dens={'mdpi':1,'hdpi':1.5,'xhdpi':2,'xxhdpi':3,'xxxhdpi':4}
    for k,f in dens.items():
        dd=os.path.join(RES,'mipmap-'+k); L=int(108*f); I=int(48*f)
        bgI.convert('RGB').resize((L,L),Image.LANCZOS).save(os.path.join(dd,'ic_launcher_background.png'),optimize=True)
        fgI.resize((L,L),Image.LANCZOS).save(os.path.join(dd,'ic_launcher_foreground.png'),optimize=True)
        v=full.crop((c0,c0,c1,c1)).resize((I,I),Image.LANCZOS)
        m=Image.new('L',(I*4,I*4),0); ImageDraw.Draw(m).rounded_rectangle([0,0,I*4-1,I*4-1],radius=int(I*4*0.18),fill=255); m=m.resize((I,I),Image.LANCZOS)
        sq=Image.new('RGBA',(I,I),(0,0,0,0)); sq.paste(v,(0,0),m); sq.save(os.path.join(dd,'ic_launcher.png'),optimize=True)
        m=Image.new('L',(I*4,I*4),0); ImageDraw.Draw(m).ellipse([0,0,I*4-1,I*4-1],fill=255); m=m.resize((I,I),Image.LANCZOS)
        rd=Image.new('RGBA',(I,I),(0,0,0,0)); rd.paste(v,(0,0),m); rd.save(os.path.join(dd,'ic_launcher_round.png'),optimize=True)
    full.crop((c0,c0,c1,c1)).resize((512,512),Image.LANCZOS).convert('RGB').save(os.path.join(os.path.dirname(RES.rstrip('/')),'..','..','..','..','docs','icon-512.png'))
