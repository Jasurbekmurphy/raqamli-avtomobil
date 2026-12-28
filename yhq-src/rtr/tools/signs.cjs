const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  await p.goto('http://localhost:5174/'); await p.waitForTimeout(1500);
  const out = await p.evaluate(async () => {
    const m = await import('/src/game/textures.js');
    const r = {};
    for (const k of Object.keys(m.SIGN_NAMES)) r[k] = m.signDataURL(k, k.startsWith('speed') ? { n: 40 } : {});
    return r;
  });
  for (const [k, v] of Object.entries(out)) fs.writeFileSync(`/tmp/w/app/public/rtr/fig/sign-${k}.png`, Buffer.from(v.split(',')[1], 'base64'));
  console.log(Object.keys(out).join(' ')); await b.close();
})();
