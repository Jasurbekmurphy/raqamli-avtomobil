const { chromium } = require('playwright'); const fs = require('fs');
const src = fs.readFileSync('/tmp/w/tools/scena.cjs','utf8'); const pre = src.slice(src.indexOf('const H ='), src.indexOf('(async'));
const cam = new Function(pre + ';return cam')();
(async()=>{ const [,,f,out,flt]=process.argv; fs.mkdirSync(out,{recursive:true});
let L=fs.readFileSync(f,'utf8').split('\n').filter(l=>l.trim()&&l[0]!='#').map(l=>{const[n,b,c,a='']=l.split('|').map(s=>s.trim());const[bs,m='day',at=0]=b.split(/\s+/);return{n,bs,mood:m,at:+at,cam:cam(c,n),acts:a.split(';').map(s=>s.trim().split(/\s+/)).filter(s=>s[0])}}); if(flt)L=L.filter(l=>new RegExp(flt).test(l.n));
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:1280,height:720}});p.on('pageerror',e=>console.log('PAGEERR',e.message));p.on('console',m=>{if(/error|warn/.test(m.type())&&!/404/.test(m.text()))console.log(m.text().slice(0,200))});
await p.goto('http://127.0.0.1:5174/scena.html?still');await p.waitForFunction(()=>window.__ok);let cur;
for(const l of L.sort((a,b)=>a.bs<b.bs?-1:1)){if(cur!==l.bs){await p.evaluate(k=>window.__base(k),cur=l.bs)}const t=Date.now();const r=await p.evaluate(s=>window.__shot(s),l);if(r.err.length)console.log(l.n,r.err);const g=await p.evaluate(()=>window.__glb());fs.writeFileSync(`${out}/${l.n}.glb`,Buffer.from(g.b,'base64'));fs.writeFileSync(`${out}/${l.n}.json`,JSON.stringify({cam:g.cam,sun:g.sun,glows:g.glows,mood:l.mood}));console.log(l.n,(fs.statSync(`${out}/${l.n}.glb`).size/1e6).toFixed(1),'MB',Date.now()-t,'ms')}
await b.close()})()
