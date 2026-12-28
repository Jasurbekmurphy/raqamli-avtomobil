#!/bin/bash
# r.sh royxat varaq.jpg [regex] : 2 ta parallel jarayonda chizish + varaq
cd /tmp/w/s3; node belgi_png.mjs $(grep -oE '(^|;|\|) *b [^ ]+' $1 | awk '{print $NF}' | tr '+' '\n' | sort -u) 2>&1 | grep YOQ
N=$(grep -v '^#' $1 | cut -d'|' -f1 | tr -d ' ' | grep -E "${3:-.}"); T=$(echo "$N" | wc -l); P=${P:-2}; for k in $(seq 1 $P); do R=$(echo "$N" | awk -v p=$P -v k=$k 'NR%p==k%p' | sed 's/\./\\./g' | paste -sd'|'); [ -n "$R" ] && OMP_NUM_THREADS=2 python3 sahna.py $1 o "^($R)\$" 2>&1 | grep -v "INFO\|Info" | grep -A6 -E "^OK|XATO" | cut -c1-300 & done; wait
python3 - $2 $N <<'P'
import sys,os; from PIL import Image,ImageDraw
f=[q for q in sys.argv[2:] if os.path.exists(f'o/{q}.png')]; c=2 if len(f)<5 else 3; w=720 if c==2 else 560; h=w*9//16; o=Image.new('RGB',(w*c,h*((len(f)+c-1)//c)))
for i,n in enumerate(f): o.paste(Image.open(f'o/{n}.png').convert('RGB').resize((w,h)),(w*(i%c),h*(i//c))); ImageDraw.Draw(o).text((w*(i%c)+5,h*(i//c)+4),n,fill='red')
o.save(sys.argv[1],quality=88)
P
