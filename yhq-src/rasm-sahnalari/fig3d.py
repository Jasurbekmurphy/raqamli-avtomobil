# sc/o/N.K.webp -> public/rtr/fig/sNNN_K.webp (hajmni kichraytirib)
import glob,os
from concurrent.futures import ProcessPoolExecutor
from PIL import Image
D='/tmp/w/app/public/rtr/fig/'
def f(p):
    n,k=os.path.basename(p)[:-5].split('.'); o=f'{D}s{int(n):03d}_{k}.webp'
    if not os.path.exists(o) or os.path.getmtime(o)<os.path.getmtime(p): Image.open(p).convert('RGB').save(o,quality=62,method=5)
    return os.path.getsize(o)
if __name__=='__main__':
    with ProcessPoolExecutor(4) as e: r=list(e.map(f,glob.glob('/tmp/w/sc/o/*.webp')))
    print(len(r),sum(r)//1024,'KB')
