const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:720}});
await p.goto('http://localhost:8765/index.html?tv=1');await p.waitForTimeout(3500);
await p.keyboard.press('m');await p.waitForTimeout(500);await p.evaluate(()=>document.querySelector('#panel [data-action="settings"]').click());await p.waitForTimeout(800);
console.log(await p.evaluate(()=>[...document.querySelectorAll('#panel button,#panel input,#panel select')].filter(e=>e.getClientRects().length).map(e=>{const r=e.getBoundingClientRect();return (e.id||e.dataset.action).padEnd(14)+' x'+(r.left|0)+'-'+(r.right|0)+' y'+(r.top|0)+'-'+(r.bottom|0)}).join('\n')));
await b.close()})()
