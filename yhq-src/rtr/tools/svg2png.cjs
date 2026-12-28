// node svg2png.cjs in.svg out.png [scale]
const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ deviceScaleFactor: +(process.env.SC || 2) });
  const args = process.argv.slice(2); const sc = +(process.env.SC || 1);
  for (let i = 0; i < args.length; i += 2) {
    const s = fs.readFileSync(args[i], 'utf8'); const m = s.match(/viewBox="0 0 (\d+\.?\d*) (\d+\.?\d*)"/);
    const w = +m[1], h = +m[2];
    await p.setViewportSize({ width: Math.ceil(w), height: Math.ceil(h) });
    await p.setContent(`<html><body style="margin:0">${s}</body></html>`);
    await p.screenshot({ path: args[i + 1], clip: { x: 0, y: 0, width: w, height: h } });
  }
  await b.close();
})();
