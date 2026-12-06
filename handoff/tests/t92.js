const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:900,height:400},deviceScaleFactor:2});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+process.cwd()+'/proj/index.html');await p.waitForTimeout(2000);
await p.evaluate(()=>{const cv=document.createElement('canvas');cv.width=900;cv.height=400;cv.style.cssText='position:fixed;left:0;top:0;z-index:99999;width:900px;height:400px';document.body.appendChild(cv);const c=cv.getContext('2d');c.fillStyle='#8f4a2c';c.fillRect(0,0,900,400);
const codes='AEWCXGDFSBHMYRNKZV1QJO2I3'.split('');codes.forEach((k,i)=>{const x=60+(i%9)*95,y=60+Math.floor(i/9)*110;xvGenreIcon(c,k,x,y,64);c.fillStyle='#fff';c.font='12px sans-serif';c.fillText(k,x-3,y+52)})});
await p.screenshot({path:'icons.png'});console.log(errs);await b.close()})()
