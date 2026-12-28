#!/bin/bash
# nv.sh k : nav_k.txt dagi nomlarni bittalab emas, 8 tadan chizadi
cd /tmp/w/s3; while [ -s nav$1.txt ]; do N=$(head -8 nav$1.txt); sed -i 1,8d nav$1.txt; R=$(echo "$N" | sed 's/\./\\./g' | paste -sd'|'); OMP_NUM_THREADS=2 nice python3 sahna.py hammasi.txt o "^($R)\$" 2>&1 | grep -A6 "^OK\|XATO" | grep -v INFO >> nv.log; done; echo TUGADI$1 >> nv.log
