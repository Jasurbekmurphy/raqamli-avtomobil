import numpy as np; from PIL import Image; from scipy.ndimage import gaussian_filter as gf, map_coordinates as mc
W,H=2048,1024; a=np.load("sky.npy"); h2=a.shape[0]
sx=int(a[h2//2-60:h2//2].sum((0,2)).argmax()); S=np.dstack([np.array(Image.fromarray(a[...,i]).resize((W,H),3)) for i in range(3)])
S=np.roll(S,W//2-sx*2,1)            # quyosh o'rtada (u=.5)
def noise(n,b,seed):
    r=np.random.default_rng(seed); f=np.fft.fftfreq(n)*n; k=np.hypot(*np.meshgrid(f,f)); k[0,0]=1; q=np.fft.ifft2(np.fft.fft2(r.normal(size=(n,n)))*np.where(k<2,0,k**-b)).real; return (q-q.mean())/q.std()
N=2048; n1=noise(N,1.75,3); v,u=np.mgrid[0:H,0:W]; el=(.5-(v+.5)/H)*np.pi; az=((u+.5)/W-.5)*2*np.pi
r=1/np.tan(np.maximum(el,.02)+.10); X0=np.cos(az)*r*110; Y0=np.sin(az)*r*300; X=X0%N; Y=Y0%N; c=mc(n1,[Y,X],order=1,mode="wrap"); c2=mc(n1,[(Y0*4.3+300)%N,(X0*4.3+90)%N],order=1,mode="wrap")
d=np.clip((c+.62*c2-.25)*.36,0,1)*np.clip((el-.012)*16,0,1); d=gf(d,.8)
sun=np.exp(-(az**2*1.1+(el-.07)**2*7)); L=S.mean()
lit=np.dstack([1.25+2.8*sun,.62+1.25*sun,.46+.45*sun])*1.35*S[H//2-120:H//2-20].mean(); shad=np.dstack([.62+.7*sun,.44+.33*sun,.50+.12*sun])*S[H//2-200:H//2-20].mean()
thick=np.clip(d*1.5,0,1)[...,None]; edge=np.exp(-((d-.22)/.24)**2)[...,None]; C=shad*(1-edge)+lit*edge
o=S*(1-thick*.86)+C*thick*.86
disc=np.exp(-((np.hypot(az*np.cos(el),el-.085))/.0135)**8)[...,None]; o=o*(1-disc*.9)+np.array([9,6.2,3.2])*S[H//2-60:H//2].max()*.5*disc
o/=np.percentile(o[:H//2].max(2),97.5); o=1-np.exp(-o*1.55); o=np.clip(o,0,1)**(1/2.2); g=o[H//2-1:H//2].mean(1)
o[H//2:]=o[H//2-2:H//2-1]*np.linspace(1,.55,H-H//2)[:,None,None]
def put(o,nm,u_sun): Image.fromarray((np.roll(o,int((u_sun-.5)*W),1)*255).astype("uint8")).save(nm,quality=88,method=6)
import math
T=-.62; wx,wz=.42,-.91; ca,sa=math.cos(T),math.sin(T); px,pz=wx*ca+wz*sa,-wx*sa+wz*ca; us=math.atan2(pz,px)/(2*math.pi)+.5; print("u",us)
put(o,"osmon3.webp",us)
# tun: yulduzlar, shahar shafag'i, yupqa bulut
rg=np.random.default_rng(9); st=np.zeros((H,W)); n=1500; e=np.arcsin(rg.random(n)**.7); y=((.5-e/np.pi)*H).astype(int); x=(rg.random(n)*W).astype(int); st[y,x]=rg.random(n)**6*.9+.05
el2=np.clip(el,0,1.57); base=np.dstack([.012+.075*np.exp(-el2*5.5),.018+.052*np.exp(-el2*5.5),.045+.045*np.exp(-el2*4.5)]); cl=(d*.05)[...,None]*np.array([1,.8,.75])
mo=np.hypot((az-.9)*np.cos(el),el-.62); m=np.clip((.013-mo)/.002,0,1)*.95+.22*np.exp(-mo/.035)+.05*np.exp(-mo/.16)
t=base+cl+(st*(1-thick[...,0]))[...,None]*np.array([.9,.95,1])+m[...,None]*np.array([.95,.97,1]); t[H//2:]=t[H//2-2:H//2-1]*.7
put(np.clip(t,0,1)**(1/2.0),"osmon4.webp",.5)
