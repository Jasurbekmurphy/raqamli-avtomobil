# Yo'l qoplamasi tafsilotlari (yoriq, yamoq, dog', ko'lmak) - o'zimiz yasagan choksiz teksturalar
import numpy as np; from scipy.spatial import cKDTree; from scipy.ndimage import gaussian_filter as gf; from PIL import Image
R=np.random.default_rng(17); N=1024; M=24.0; px=M/N
def noise(n,beta,lo=1,seed=0):
    r=np.random.default_rng(seed); f=np.fft.fftfreq(n)*n; k=np.hypot(*np.meshgrid(f,f)); k[0,0]=1; a=np.where(k<lo,0,k**(-beta)); q=np.fft.ifft2(np.fft.fft2(r.normal(size=(n,n)))*a).real; q-=q.mean(); return q/q.std()
g=lambda s:lambda a:gf(a,s,mode="wrap")
yy,xx=np.mgrid[0:N,0:N]*px
wx=xx+.22*noise(N,1.6,3,1)*.5+.03*noise(N,1.5,12,2); wy=yy+.22*noise(N,1.6,3,3)*.5+.03*noise(N,1.5,12,4)
def vor(n,seed):
    r=np.random.default_rng(seed); p=r.random((n,2))*M; P=np.concatenate([p+[i*M,j*M] for i in(-1,0,1) for j in(-1,0,1)]); d,_=cKDTree(P).query(np.stack([wx.ravel(),wy.ravel()],1),k=2); return (d[:,1]-d[:,0]).reshape(N,N)
big=vor(26,5); small=vor(420,6)
mb=noise(N,1.5,2,7); ms=noise(N,1.7,2,8)
cr=np.exp(-(big/.030)**2)*np.clip(mb*1.3+.1,0,1)+np.exp(-(small/.022)**2)*np.clip(ms*2.2-2.6,0,1)*.9   # yirik yoriq + "timsoh terisi"
cr=np.clip(cr,0,1)
alb=np.zeros((N,N)); H=-cr*1.0; smooth=np.zeros((N,N)); seal=np.zeros((N,N))
def rect(cx,cy,w,h,a=.18):   # yamoq
    dx=np.abs((xx-cx+M/2)%M-M/2)-w/2+.03*noise(N,1.2,8,int(cx*9)); dy=np.abs((yy-cy+M/2)%M-M/2)-h/2+.03*noise(N,1.2,8,int(cy*9)+50)
    d=np.hypot(np.maximum(dx,0),np.maximum(dy,0))+np.minimum(np.maximum(dx,dy),0); return d
PT=[(3.1,4.2,1.5,2.6,-.30),(20.2,10.5,1.1,4.2,-.24),(4.9,17.6,2.6,1.3,.16),(22.2,20.8,1.7,1.7,-.34),(12.0,8.0,2.2,3.4,-.2),(1.1,12.4,.9,1.4,-.28)]
for cx,cy,w,h,a in PT:
    d=rect(cx,cy,w,h); i=1/(1+np.exp(d/.012)); cr*=1-i*.85; H=H*(1-i*.8)+i*.35; alb+=i*a; smooth+=i*.10; seal+=np.exp(-(d/.035)**2)*(.6+.4*np.clip(noise(N,1.2,4,3),-1,1))
for y0 in(6.3,18.9): d=np.abs(yy-y0-.04*noise(N,1.8,2,9)[:, [0]]*0-.03*noise(N,1.5,3,11)); seal+=np.exp(-(d/.022)**2)*.8; H-=np.exp(-(d/.02)**2)*.7
seal=np.clip(seal,0,1); alb-=seal*.55+cr*.75; H+=seal*.25
fine=noise(N,.55,60,12); mid=noise(N,1.1,6,13); low=noise(N,1.7,1,14)
alb+=.07*mid+.10*low+.05*fine; H+=.05*fine+.05*mid
B=np.clip(.5+alb*.42,0,1); s=2.2; gx=(np.roll(H,-1,1)-np.roll(H,1,1))*s; gy=(np.roll(H,-1,0)-np.roll(H,1,0))*s; k=1/np.sqrt(1+gx*gx+gy*gy)
Image.fromarray((np.dstack([.5-.5*gx*k,.5+.5*gy*k,B])*255).astype("uint8")).save("yol_n.webp",quality=84,method=6)
# ikkinchi: R ko'lmak, G moy dog'i, B silliqlik (512, 48 m)
n=512; pud=noise(n,1.45,2,21); pud=(pud-pud.min())/(pud.max()-pud.min()); r=np.random.default_rng(5); y2,x2=np.mgrid[0:n,0:n]; oil=np.zeros((n,n)); nn=noise(n,1.2,8,22)
for _ in range(150):
    x,y,q=r.random()*n,r.random()*n,(.6+r.random()**3*4.5); dx=(x2-x+n/2)%n-n/2; dy=(y2-y+n/2)%n-n/2; oil=np.maximum(oil,np.clip(1.25-(np.hypot(dx,dy*.75)+nn*.7)/q,0,1)*(.35+.65*r.random()))
sm=noise(n,1.3,3,23)
Image.fromarray((np.dstack([pud,oil,np.clip(.5+.17*sm,0,1)])*255).astype("uint8")).save("yol_w.webp",quality=88,method=6)
Image.fromarray(np.hstack([(np.dstack([B]*3)*255).astype("uint8")[:,:512],np.array(Image.open("yol_n.webp"))[:,:512],np.array(Image.open("yol_w.webp").resize((1024,1024)))[:,:512]])).save("k.png")
