const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:720}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8765/index.html?tv=1');await p.waitForTimeout(3500);
const st=()=>p.evaluate(()=>{const s=JSON.parse(window.render_game_to_text());return s.position.join(',')+' | '+s.target+' | reticle '+document.getElementById('reticle').style.top});
await p.keyboard.down('w');await p.waitForTimeout(3500);await p.keyboard.up('w');
await p.keyboard.down('ArrowRight');await p.waitForTimeout(1000);await p.keyboard.up('ArrowRight');
for(let i=0;i<11;i++){await p.keyboard.down('w');await p.waitForTimeout(350);await p.keyboard.up('w')}
console.log('locked',await st());await p.screenshot({path:'sh0.png'});
for(const k of ['ArrowDown','ArrowDown','ArrowDown']){await p.keyboard.down(k);await p.waitForTimeout(200);await p.keyboard.up(k);console.log(k,await st())}
await p.screenshot({path:'sh1.png'});
for(const k of ['ArrowUp','ArrowUp','ArrowUp','ArrowUp','ArrowUp']){await p.keyboard.down(k);await p.waitForTimeout(200);await p.keyboard.up(k);console.log(k,await st())}
await p.screenshot({path:'sh2.png'});
await p.keyboard.down('ArrowDown');await p.waitForTimeout(3000);await p.keyboard.up('ArrowDown');console.log('hold down',await st());
console.log(errs);await b.close()})()
