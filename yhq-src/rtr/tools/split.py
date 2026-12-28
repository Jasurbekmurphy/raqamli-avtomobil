#!/usr/bin/env python3
"""=== NN bilan ajratilgan faylni src/tNNN.txt ga bo'ladi va tekshiradi"""
import re, sys
SRC = "/mnt/project-files/km17-yhq/rtr/src"
for part in re.split(r"(?m)^=== *(?=\d+)", open(sys.argv[1], encoding="utf-8").read())[1:]:
    n, body = part.split("\n", 1); n = int(n)
    q = [l for l in body.splitlines() if l.startswith("? ")]
    bad = [l for l in q if l.count("|") != 4]
    miss = [k for k in ("meta", "maruza", "vaziyat", "savol", "xulosa", "xarita", "quiz", "gloss") if f"@{k}\n" not in body + "\n"]
    open(f"{SRC}/t{n:03d}.txt", "w", encoding="utf-8").write(body.strip() + "\n")
    print(n, "so'z:", len(body.split()), "test:", len(q), "slayd:", body.count("[slide:"), "fig:", body.count("[fig:"), "XATO" if bad or miss or len(q) != 10 else "", bad[:2], miss)
