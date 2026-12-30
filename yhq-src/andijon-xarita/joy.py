import pyarrow.parquet as pq, math, sys, shapely.wkb as W
from PIL import Image, ImageDraw
K=111320*math.cos(math.radians(40.783))
P=lambda c:((c[0]-72.344)*K,-(c[1]-40.783)*111200)
def g(r):
    v=r['geometry']; return W.loads(v) if isinstance(v,(bytes,bytearray)) else v
def polys(G): return [G] if G.geom_type=='Polygon' else list(getattr(G,'geoms',[]))
T={n:pq.read_table(n+'.parquet').to_pylist() for n in('building','segment_t','land_use_t')}
V=[('devona',-285,-570,120),('arena',-1300,-3300,200),('bobur',640,2360,90),('minora',20,-540,90)]
out=Image.new('RGB',(1640,1640),'white')
for i,(n,cx,cz,R) in enumerate(V):
    im=Image.new('RGB',(810,810),'#eee'); d=ImageDraw.Draw(im); s=405/R
    q=lambda c:((c[0]-cx+R)*s,(c[1]-cz+R)*s)
    for k,rows in (('land_use_t',T['land_use_t']),('segment_t',T['segment_t']),('building',T['building'])):
        for r in rows:
            b=r['bbox']; x0,z1=P((b['xmin'],b['ymin'])); x1,z0=P((b['xmax'],b['ymax']))
            if x1<cx-R or x0>cx+R or z1<cz-R or z0>cz+R: continue
            nm=(r.get('names') or {}) if 'names' in r else {}; nm=nm.get('primary') if nm else None
            for G in polys(g(r)) if k!='segment_t' else [g(r)]:
                pts=[q(P(c)) for c in (G.exterior.coords if G.geom_type=='Polygon' else G.coords)]
                if k=='segment_t': d.line(pts,fill='#c70',width=3)
                elif k=='land_use_t': d.polygon(pts,outline='#4a4'); nm and print(n,'LU',nm,r.get('class'),round((x0+x1)/2),round((z0+z1)/2),round(x1-x0),round(z1-z0))
                else:
                    d.polygon(pts,fill='#99b',outline='#224')
                    if (x1-x0)*(z1-z0)>900:
                        d.text(q(((x0+x1)/2-8,(z0+z1)/2)),f"{(x0+x1)/2:.0f},{(z0+z1)/2:.0f}\n{x1-x0:.0f}x{z1-z0:.0f} {r['class'] or ''}",fill='#000')
    d.text((5,5),n,fill='red'); out.paste(im,((i%2)*820,(i//2)*820))
out.save('joy.png')
