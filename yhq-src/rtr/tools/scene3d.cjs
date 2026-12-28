// node scene3d.cjs '[{"l":1,"out":"x.webp","d":300,"cam":[-12,9,-290],"look":[0,0,-335],"wait":3000,"ts":1,"pre":""}]'
const { chromium } = require('playwright');
(async () => {
  const list = JSON.parse(require('fs').readFileSync(process.argv[2], 'utf8'));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 760 } });
  for (const s of list) {
    await p.goto(`http://localhost:5174/#/missiya/${s.l}`); await p.waitForTimeout(4500);
    await p.click('text=▶ Boshlash').catch(() => {}); await p.waitForTimeout(1500);
    await p.evaluate((s) => {
      const g = window.__yhq; g.timeScale = s.ts ?? 1;
      if (s.d != null) { g.player.z = -s.d; g.player.v = (s.v ?? 0); }
      if (s.x != null) g.player.x = s.x;
      if (s.pre) eval(s.pre);
      g.debugCam = true; g.camera.position.set(...s.cam); g.camera.lookAt(...s.look);
      if (s.fov) { g.camera.fov = s.fov; g.camera.updateProjectionMatrix(); }
    }, s);
    await p.waitForTimeout(s.wait || 2500);
    await p.evaluate((s) => { const g = window.__yhq; g.camera.position.set(...s.cam); g.camera.lookAt(...s.look); if (s.post) eval(s.post); }, s);
    await p.waitForTimeout(400);
    const data = await p.evaluate((s) => { const g = window.__yhq; if (s.fin) eval(s.fin); g.camera.position.set(...s.cam); g.camera.lookAt(...s.look); g.render(); return g.renderer.domElement.toDataURL('image/png'); }, s);
    require('fs').writeFileSync('/tmp/w/shots/_s'+process.pid+'.png', Buffer.from(data.split(',')[1], 'base64'));
    require('child_process').execSync(`python3 -c "from PIL import Image; im=Image.open('/tmp/w/shots/_s${process.pid}.png').convert('RGB'); im.save('/tmp/w/app/public/rtr/fig/${s.out}', quality=82)"`);
    console.log('ok', s.out);
  }
  await b.close();
})();
