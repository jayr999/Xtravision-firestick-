const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:720}});
await p.goto('http://localhost:8765/index.html?tv=1');await p.waitForTimeout(3500);
const st=()=>p.evaluate(()=>{const s=JSON.parse(window.render_game_to_text());return s.position.join(',')+' '+s.target+' '+s.zone});
await p.keyboard.down('w');await p.waitForTimeout(3300);await p.keyboard.up('w');
for(const dir of ['ArrowLeft','ArrowRight']){
 for(let t=0;t<14;t++){await p.keyboard.down(dir);await p.waitForTimeout(150);await p.keyboard.up(dir);await p.waitForTimeout(100);
  const s=await st();if(!/null|centreTV/.test(s)){console.log(dir,t,s);break}}
}
for(let i=0;i<6;i++){await p.keyboard.down('w');await p.waitForTimeout(500);await p.keyboard.up('w');console.log('w',i,await st())}
await p.keyboard.down('a');await p.waitForTimeout(600);await p.keyboard.up('a');console.log('strafe',await st());
await p.screenshot({path:'lock1.png'});
await p.keyboard.down('s');await p.waitForTimeout(700);await p.keyboard.up('s');console.log('back',await st());
await b.close()})()
