import sys,os; from PIL import Image,ImageDraw
# varaq.py out royxat boshi oxiri
n=[l.split('|')[0].strip() for l in open(sys.argv[2])][int(sys.argv[3]):int(sys.argv[4])]; O=Image.new('RGB',(1560,293*((len(n)+2)//3)))
for i,k in enumerate(n): O.paste(Image.open(f'o/{k}.png').convert('RGB').resize((520,293)),(520*(i%3),293*(i//3))); ImageDraw.Draw(O).text((520*(i%3)+4,293*(i//3)+2),k,fill='red',font_size=20)
O.save(sys.argv[1],quality=86)
