import sys,os,json,asyncio,certifi
certifi.where=lambda:"/root/.ccr/ca-bundle.crt"
import edge_tts
P=os.environ.get("HTTPS_PROXY"); O="/tmp/w/app/public/safar/"
L=json.load(open("/tmp/w/gt/ovoz.json")); S=asyncio.Semaphore(6)
K=O+"../../ovoz-kesh.json"; old=json.load(open(K)) if os.path.exists(K) else {}
async def f(n,t):
    if old.get(n)==t and os.path.exists(O+n+".mp3"): return
    async with S:
        for k in range(4):
            try: await edge_tts.Communicate(t.replace("ʻ","ʻ"),"uz-UZ-SardorNeural",rate="+8%",proxy=P).save(O+n+".mp3"); old[n]=t; return
            except Exception as e: err=e; await asyncio.sleep(2)
        print("XATO",n,err)
async def m(): await asyncio.gather(*(f(n,t) for n,t in L))
asyncio.run(m()); json.dump(old,open(K,"w"),ensure_ascii=False)
