# python3 birlash.py nom : o/nom.a.png + o/nom.b.png (.c) -> o/nom.png (yonma-yon)
import sys,os; from PIL import Image,ImageDraw,ImageFont

Y={"135.10":"AB","136.2":"AB","105.1":"123","15.7":"АБ","54.5":"12","24.1":"","61.7":""}
def yoz(n):
    if n not in Y: return
    p=f"o/{n}.png"; o=Image.open(p); d=ImageDraw.Draw(o); F=ImageFont.truetype("/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",54); v="-v" in sys.argv
    for i,t in enumerate(Y[n]): d.text(((872,14+i*274) if v else ((14,8),(498,8),(256,282))[i]),t,font=F,fill="white",stroke_width=5,stroke_fill="#15181c")
    o.save(p)
for n in [a for a in sys.argv[1:] if a[0]!="-"]:
    f=[q for q in "abcd" if os.path.exists(f"o/{n}.{q}.png")]; k=len(f)
    if k==3 and "-3" in sys.argv:   # 2 ta tepada, 1 ta pastda
        o=Image.new("RGB",(960,540),"white"); [o.paste(Image.open(f"o/{n}.{q}.png").convert("RGB").resize((476,266)),p) for q,p in zip(f,((0,0),(484,0),(242,274)))]; o.save(f"o/{n}.png"); continue
    if "-v" in sys.argv:   # ustma-ust
        h=(540-8*(k-1))//k; o=Image.new("RGB",(960,540),"white")
        for i,q in enumerate(f): im=Image.open(f"o/{n}.{q}.png").convert("RGB"); o.paste(im.crop((0,(540-h)//2+40,960,(540-h)//2+40+h)),(0,i*(h+8)))
        o.save(f"o/{n}.png"); continue
    w=(960-8*(k-1))//k; o=Image.new("RGB",(960,540),"white")
    for i,q in enumerate(f): im=Image.open(f"o/{n}.{q}.png").convert("RGB"); o.paste(im.crop(((960-w)//2,0,(960-w)//2+w,540)),(i*(w+8),0))
    o.save(f"o/{n}.png")
for n in [a for a in sys.argv[1:] if a[0]!="-"]: yoz(n)
