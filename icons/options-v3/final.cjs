const {chromium}=require('playwright-core');
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/chromium'});const p=await b.newPage({viewport:{width:1024,height:1024}});
await p.goto('file://'+process.cwd()+'/options-v3/icons.html');await p.waitForTimeout(600);
await(await p.$('#a1')).screenshot({path:'master-1024.png'});
await p.evaluate(()=>{const s=document.querySelector('#a1 svg');s.innerHTML='<g transform="translate(512 512) scale(.74) translate(-512 -512)">'+s.innerHTML+'</g>';});
await(await p.$('#a1')).screenshot({path:'maskable-1024.png'});
await b.close();})();
