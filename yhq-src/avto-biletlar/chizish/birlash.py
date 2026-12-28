# python3 birlash.py nom : o/nom.a.png + o/nom.b.png (.c) -> o/nom.png (yonma-yon)
import sys,os; from PIL import Image
for n in [a for a in sys.argv[1:] if a[0]!="-"]:
    f=[q for q in "abcd" if os.path.exists(f"o/{n}.{q}.png")]; k=len(f)
    if k==3 and "-3" in sys.argv:   # 2 ta tepada, 1 ta pastda
        o=Image.new("RGB",(960,540),"white"); [o.paste(Image.open(f"o/{n}.{q}.png").convert("RGB").resize((476,266)),p) for q,p in zip(f,((0,0),(484,0),(242,274)))]; o.save(f"o/{n}.png"); continue
    w=(960-8*(k-1))//k; o=Image.new("RGB",(960,540),"white")
    for i,q in enumerate(f): im=Image.open(f"o/{n}.{q}.png").convert("RGB"); o.paste(im.crop(((960-w)//2,0,(960-w)//2+w,540)),(i*(w+8),0))
    o.save(f"o/{n}.png")
