const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:393,height:760},hasTouch:true});
p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>{if(m.type()==='error')console.log('CON',m.text())});
await p.addInitScript(()=>{localStorage.setItem('xv:v3:picks',JSON.stringify([{id:1,title:'The Matrix',year:'1999',type:'movie'},{id:2,title:'Alien',year:'1979',type:'movie'}]))});
await p.goto('http://localhost:8765/index.html');await p.waitForTimeout(2500);
await p.evaluate(()=>{const b=document.createElement('button');b.dataset.action='coinSetup';document.body.appendChild(b);b.click()});
await p.waitForTimeout(800);
console.log(await p.evaluate(()=>{const c=document.getElementById('inspectCanvas');const s=c.parentElement;const cs=getComputedStyle(c),ss=getComputedStyle(s);return JSON.stringify({c:[c.width,c.height,c.getBoundingClientRect().height,cs.display,cs.backgroundColor,cs.position],s:[ss.height,ss.backgroundColor,ss.aspectRatio],inspectFn:typeof window.xvGames.inspect,html:s.outerHTML.slice(0,300)})}));
await b.close()})();
