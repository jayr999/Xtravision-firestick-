const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:720}});
await p.goto('http://localhost:8765/index.html?tv=1');await p.waitForTimeout(3500);
const st=()=>p.evaluate(()=>{const s=JSON.parse(window.render_game_to_text());return s.position.join(',')+' '+s.target+' '+s.zone});
// walk in, then sweep turns+steps until a shelf DVD is targeted
await p.keyboard.down('w');await p.waitForTimeout(3500);await p.keyboard.up('w');
await p.keyboard.down('ArrowRight');await p.waitForTimeout(1000);await p.keyboard.up('ArrowRight');
for(let i=0;i<16;i++){await p.keyboard.down('w');await p.waitForTimeout(350);await p.keyboard.up('w');const s=await st();console.log(i,s,await p.evaluate(()=>JSON.stringify(document.getElementById("tip")?.className)))}
await b.close()})()
