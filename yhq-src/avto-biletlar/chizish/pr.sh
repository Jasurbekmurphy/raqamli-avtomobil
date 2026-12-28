#!/bin/bash
# pr.sh royxat papka ustun nomlar... : 2 jarayonda chizish + varaq k9.jpg
cd /tmp/w/s3; L=$1; O=$2; C=$3; shift 3; mkdir -p $O
for k in 0 1; do R=$(printf '%s\n' "$@" | awk -v k=$k 'NR%2==k' | sed 's/\./\\./g' | paste -sd'|'); [ -n "$R" ] && OMP_NUM_THREADS=2 python3 sahna.py $L $O "^($R)\$" 2>&1 | grep -A8 "^OK\|XATO\|Error" | cut -c1-300 & done; wait
python3 - $O $C "$@" <<'P'
import sys,os; from PIL import Image,ImageDraw
O,c,*f=sys.argv[1:]; c=int(c); f=[q for q in f if os.path.exists(f'{O}/{q}.png')]; w=1800//c; h=w*9//16; o=Image.new('RGB',(w*c,h*((len(f)+c-1)//c)))
for i,n in enumerate(f): o.paste(Image.open(f'{O}/{n}.png').convert('RGB').resize((w,h)),(w*(i%c),h*(i//c))); ImageDraw.Draw(o).text((w*(i%c)+w-50,h*(i//c)+4),n,fill='red')
o.save('k9.jpg',quality=88)
P
