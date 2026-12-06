const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:720}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8765/index.html?tv=1');await p.waitForTimeout(3500);
const st=()=>p.evaluate(()=>{const s=JSON.parse(window.render_game_to_text());return s.position.join(',')+' '+s.target});
for(let i=0;i<10;i++){await p.keyboard.down('w');await p.waitForTimeout(700);await p.keyboard.up('w');console.log(i,await st())}
await p.keyboard.down('a');await p.waitForTimeout(600);await p.keyboard.up('a');console.log('strafe',await st());
await p.keyboard.down('s');await p.waitForTimeout(600);await p.keyboard.up('s');console.log('back',await st());
console.log(errs);await b.close()})()
