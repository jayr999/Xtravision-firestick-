const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();
for(const [n,w,h,q] of [['land',844,390,'?device=ios'],['tv',1920,1080,'?tv=1']]){
const pg=await b.newPage({viewport:{width:w,height:h}});
await pg.goto('http://localhost:8123/index.html'+q);await pg.waitForTimeout(2500);
await pg.screenshot({path:`ui2-${n}.png`});await pg.close()}
await b.close()})();
