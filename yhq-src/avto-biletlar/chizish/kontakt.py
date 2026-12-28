# python3 kontakt.py chiq.jpg nom... : o/ dagi tayyor rasmlardan varaq
import sys,os; from PIL import Image,ImageDraw
f=[q for q in sys.argv[2:] if os.path.exists(f'o/{q}.png')]; print('yoq',[q for q in sys.argv[2:] if q not in f]); c=5; w=400; h=225
o=Image.new('RGB',(w*c,h*((len(f)+c-1)//c)))
for i,n in enumerate(f): o.paste(Image.open(f'o/{n}.png').convert('RGB').resize((w,h)),(w*(i%c),h*(i//c))); ImageDraw.Draw(o).text((w*(i%c)+5,h*(i//c)+4),n,fill='red')
o.save(sys.argv[1],quality=85)
