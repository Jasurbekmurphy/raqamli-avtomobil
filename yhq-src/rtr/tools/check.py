#!/usr/bin/env python3
"""Barcha tayyor mavzularni tekshiradi: rasm havolalari, bo'limlar to'liqligi"""
import json, os, glob
P = "/tmp/w/app/public/"
bad = 0
for t in json.load(open(P + "rtr/index.json"))["topics"]:
    if not t["ready"]: continue
    n = t["n"]; d = json.load(open(f"{P}rtr/t{n:03d}.json"))
    refs = [s.get("fig") for s in d["slides"]] + [f["src"] for f in d["figs"]] + [b["src"] for s in d["maruza"] for b in s["blocks"] if b["k"] in ("fig", "img")]
    e = [r for r in refs if r and not os.path.exists(P + (r if "/" in r else "rtr/fig/" + r))]
    if len(d["slides"]) < 6: e.append("slayd")
    if len(d["figs"]) < 2: e.append(f"rasm {len(d['figs'])}")
    if len(d["quiz"]) < 10: e.append("test")
    if any(len(q["o"]) < 3 or len(set(q["o"])) != len(q["o"]) for q in d["quiz"]): e.append("variant")
    if not d["xarita"]["steps"] or not d["gloss"] or not d["tex"]["meth"]: e.append("bo'lim")
    if e: bad += 1; print(n, e)
print("muammo:", bad)
