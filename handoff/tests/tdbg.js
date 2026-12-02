const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:process.argv[2]==='sw'?['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--use-gl=angle']:[]});
const p=await b.newPage({viewport:{width:1280,height:720}});p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>{if(m.type()==='error'||m.type()==='warning')console.log(m.text().slice(0,200))});
await p.addInitScript(()=>{try{localStorage.setItem('xvFirstRun','1')}catch(e){}});
await p.goto('http://localhost:8765/index.html?tv=1&scale=1&gl='+process.argv[3]);await p.waitForTimeout(12000);
console.log(await p.evaluate(()=>[!!document.getElementById('xvLoad'),document.getElementById('ldMsg')&&document.getElementById('ldMsg').textContent]));await b.close()})();
