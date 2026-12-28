// node frames.cjs reja.json — video.py tayyorlagan sahifalarni kadrma-kadr suratga oladi
const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const pages = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  for (const { html, shots } of pages) {
    await p.setContent(html);
    await p.evaluate(() => { // matn sig'masa kichraytiriladi
      const el = document.querySelector('.b>div:first-child'); if (!el || !el.querySelector('ul')) return;
      let z = 1; while (el.scrollHeight * z > 575 && z > 0.6) z -= 0.05; el.style.zoom = z;
    });
    for (let j = 0; j < shots.length; j++) {
      if (j) await p.evaluate((k) => document.querySelectorAll('li')[k].classList.remove('off'), j - 1);
      await p.screenshot({ path: shots[j] });
    }
  }
  await b.close();
})();
