#!/bin/bash
# run.sh ro'yxat.txt natija.jpg : eksport + 2 ta parallel chizish + varaq
cd /tmp/w/b80; rm -f g/*.glb; node exp.cjs $1 g "$3" 2>&1 | grep -v "GL Driver\|GLTFExporter\| MB "
N=$(cut -d'|' -f1 $1 | grep -v '^#' | tr -d ' ' | grep -E "${3:-.}"); mkdir -p c; echo "$N" | OMP_NUM_THREADS=2 xargs -P2 -n ${B:-3} sh -c 'python3 cyc.py g c "$@" 2>&1 | grep -E "^OK|Error|line"' _
python3 - $2 $N <<'P'
import sys; from PIL import Image
f=sys.argv[2:]; o=Image.new('RGB',(1440,405*((len(f)+1)//2)))
for i,n in enumerate(f): o.paste(Image.open(f'c/{n}.png').convert('RGB').resize((720,405)),(720*(i%2),405*(i//2)))
o.save(sys.argv[1],quality=90)
P
