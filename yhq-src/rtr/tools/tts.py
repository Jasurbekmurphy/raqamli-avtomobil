import sys, asyncio, os, certifi
certifi.where = lambda: "/root/.ccr/ca-bundle.crt"
import edge_tts
async def main(text, out, voice="uz-UZ-SardorNeural", rate="+0%"):
    c = edge_tts.Communicate(text, voice, rate=rate, proxy=os.environ.get("HTTPS_PROXY") or os.environ.get("https_proxy"))
    await c.save(out)
if __name__ == "__main__":
    asyncio.run(main(open(sys.argv[1]).read() if os.path.exists(sys.argv[1]) else sys.argv[1], sys.argv[2], *(sys.argv[3:])))
