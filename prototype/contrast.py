#!/usr/bin/env python3
# Contrast on glass: text colour (alpha-composited) vs the ACTUAL rendered pixels behind it (screenshot taken with text hidden).
import json,re,sys
from PIL import Image
data=json.load(open('/tmp/contrast-input.json'))
def lin(c):
    c/=255
    return c/12.92 if c<=0.03928 else ((c+0.055)/1.055)**2.4
def L(rgb): return 0.2126*lin(rgb[0])+0.7152*lin(rgb[1])+0.0722*lin(rgb[2])
def cr(a,b):
    la,lb=L(a),L(b);hi,lo=max(la,lb),min(la,lb);return (hi+0.05)/(lo+0.05)
def parse(c):
    m=re.findall(r'[\d.]+',c);r,g,b=map(float,m[:3]);a=float(m[3]) if len(m)>3 else 1.0;return r,g,b,a
rows=[];fails=[]
for st in data:
    im=Image.open(f"/tmp/cbg-{st['label']}.png").convert('RGB');W,H=im.size
    worst={}
    for it in st['items']:
        r,g,b,a=parse(it['color'])
        x0,y0=int(max(0,it['x'])),int(max(0,it['y']));x1,y1=int(min(W-1,it['x']+it['w'])),int(min(H-1,it['y']+it['h']))
        if x1<=x0 or y1<=y0: continue
        mn=99
        for yy in range(y0,y1+1,2):
            for xx in range(x0,x1+1,3):
                bg=im.getpixel((xx,yy))
                fg=(r*a+bg[0]*(1-a),g*a+bg[1]*(1-a),b*a+bg[2]*(1-a))
                mn=min(mn,cr(fg,bg))
        large=it['fs']>=24 or (it['fs']>=18.66 and it['fw']>=700)
        need=3.0 if large else 4.5
        key=(it['t'])
        if key not in worst or mn<worst[key][0]: worst[key]=(mn,need,it['fs'],it['color'])
    for k,(mn,need,fs,col) in worst.items():
        rows.append((st['label'],k,round(mn,2),need,fs,col))
        if mn<need: fails.append((st['label'],k,round(mn,2),need,fs,col))
print(f"checked {len(rows)} distinct text runs across {len(data)} states")
mins=sorted(rows,key=lambda r:r[2])[:12]
print("lowest 12:")
for r in mins: print("  ",r)
print("FAILS:",len(fails))
for f in fails: print("  ",f)
json.dump({'checked':len(rows),'fails':fails,'lowest':mins},open('/workspace/rss-reader-proto/contrast-results.json','w'),ensure_ascii=False,indent=1)
sys.exit(1 if fails else 0)
