#!/bin/bash
# navbat: jobs.txt dagi satrlarni ketma-ket bajaradi (royxat varaq [regex])
cd /tmp/w/s3; while true; do L=$(head -1 jobs.txt); [ -z "$L" ] && { sleep 3; continue; }; sed -i 1d jobs.txt; echo "$L" > hozir.txt; eval "./r.sh $L" >> q.log 2>&1; echo > hozir.txt; done
