"""Torn-paper halftone cutouts for the collage beat (gbro-collage-broll look, made in code).
  python halftone.py clips/c2/0021.jpg 250,300,1080,1500 art/p1.png 1 520
args: source frame, crop box, output png, seed (torn edge), width px"""
import sys, random, numpy as np
from PIL import Image, ImageDraw, ImageOps, ImageEnhance
def halftone(img, cell=8, ink=(58,36,48), paper=(255,246,240)):
    g=ImageEnhance.Contrast(ImageOps.autocontrast(img.convert('L'),cutoff=3)).enhance(1.35)
    w,h=g.size; a=np.asarray(g.resize((w//cell,h//cell),Image.BILINEAR))/255.0
    out=Image.new('RGB',(w,h),paper); d=ImageDraw.Draw(out)
    for y in range(a.shape[0]):
        for x in range(a.shape[1]):
            r=(1-a[y,x])**1.15*cell*0.75
            if r>0.5:
                cx=x*cell+cell/2+(cell/2 if y%2 else 0); cy=y*cell+cell/2; d.ellipse([cx-r,cy-r,cx+r,cy+r],fill=ink)
    return out
def torn(size, seed, jag=12):
    random.seed(seed); w,h=size; pts=[]
    for x in range(0,w+1,16): pts.append((x, random.uniform(0,jag)))
    for y in range(0,h+1,16): pts.append((w-random.uniform(0,jag), y))
    for x in range(w,-1,-16): pts.append((x, h-random.uniform(0,jag)))
    for y in range(h,-1,-16): pts.append((random.uniform(0,jag), y))
    m=Image.new('L',size,0); ImageDraw.Draw(m).polygon(pts,fill=255); return m
if __name__=='__main__':
    src,box,out,seed,width=sys.argv[1],tuple(map(int,sys.argv[2].split(','))),sys.argv[3],int(sys.argv[4]),int(sys.argv[5])
    colour=len(sys.argv)>6 and sys.argv[6]=='--colour'
    im=Image.open(src).crop(box); s=width/im.width; im=im.resize((width,int(im.height*s)),Image.LANCZOS)
    p=(im if colour else halftone(im)).convert('RGBA'); p.putalpha(torn(p.size,seed)); p.save(out)
