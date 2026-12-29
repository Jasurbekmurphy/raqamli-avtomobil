import sys,os,re; from PIL import Image,ImageDraw
t=open('hammasi.txt').read().split('\n'); N=[l.split('|')[0].strip() for l in t if re.search(r'[;|] izlar |; tx \S ',l)]; r=os.path.getmtime('/tmp/w/s3/nav_bosh') if os.path.exists('/tmp/w/s3/nav_bosh') else 0
done=set(open('korildi.txt').read().split()) if os.path.exists('korildi.txt') else set(); n=[k for k in N if k not in done and os.path.getmtime(f'o/{k}.png')>r and k not in open('nav0.txt').read().split()+open('nav1.txt').read().split()][:42]
c=6; w=330; h=186; o=Image.new('RGB',(w*c,h*max(1,(len(n)+c-1)//c)))
for i,k in enumerate(n): o.paste(Image.open(f'o/{k}.png').convert('RGB').resize((w-3,h-3)),(i%c*w,i//c*h)); ImageDraw.Draw(o).text((i%c*w+4,i//c*h+2),k,fill='red',stroke_width=1,stroke_fill='white')
o.save('k9.jpg',quality=86); open('korildi.txt','a').write(' '.join(n)+' '); print(len(n),len(done))
