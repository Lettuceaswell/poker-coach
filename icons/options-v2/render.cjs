const {chromium}=require('playwright-core');
(async()=>{
const b=await chromium.launch({executablePath:'/usr/bin/chromium'});const p=await b.newPage({viewport:{width:1024,height:1024}});
await p.goto('file://'+process.cwd()+'/icons.html');await p.waitForTimeout(500);
for(let i=1;i<=5;i++){await (await p.$('#i'+i)).screenshot({path:`icon-${i}-1024.png`});}
await b.close();})();
