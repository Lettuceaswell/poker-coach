const {chromium}=require('playwright-core');
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/chromium'});const p=await b.newPage({viewport:{width:1024,height:1024}});
p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('file://'+process.cwd()+'/icons.html');await p.waitForTimeout(600);
for(const id of ['c1','c2','c3','c4','c5','a1','a2','a3','a4','a5'])await(await p.$('#'+id)).screenshot({path:`${id}.png`});
await b.close();})();
