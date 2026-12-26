// What the play-out sweep says about the shipped ClubWPT first-in chart: mean worth of opening, by seat, for the borderline hands
// the chart opens and the ones it folds (folding is worth 0). A seat's chart is right when the first is above 0 and the second is not.
//   node tools/pfreal/sweep-report.mjs
import fs from 'fs';import os from 'os';const R=new URL('../../',import.meta.url).pathname;
const {Game}=await import(R+'js/engine.js');const {makeBot}=await import(R+'js/bots.js');const PA=await import(R+'js/pool-answer.js');const {handClass,className}=await import(R+'js/coach.js');const {mulberry32}=await import(R+'tools/score/pool-sim.js');
await PA.loadPool(8,async p=>new Uint8Array(fs.readFileSync(p)),{poolPath:R+'data/preflop-8-pool.bin',visPath:R+'data/preflop-8-pool.vis'});
const mix=(seat,name)=>{const rng=mulberry32(1),g=new Game({sb:5,bb:10,rng,rake:{pct:.05,capBB:6}}),t=new Set();for(let i=0;i<8;i++)g.addPlayer({...makeBot(t,rng,{pool:'clubwpt'}),stack:1000});g.startHand();const H=g.positions().indexOf(seat);let c;for(let a=0;a<52&&!c;a++)for(let b=a+1;b<52;b++)if(className(handClass([a,b]))===name){c=[a,b];break;}
g.players[H].cards=c;while(g.toAct!==H)g.act('fold');const m=PA.poolMixAt(g,H);return m&&m.acts.filter(a=>a.t==='r'||a.t==='a').reduce((s,a)=>s+a.f,0);};
const d=os.homedir()+'/.local/share/poker-coach-audit/pfreal/sweep/',P={};
const w=h=>h.length===2?6:h[2]==='s'?4:12;
for(const f of fs.readdirSync(d).filter(f=>f.endsWith('.log')))for(const l of fs.readFileSync(d+f,'utf8').split('\n')){const m=/^(\w+):(\S+)\s+open worth\s+(\S+) \+- (\S+)/.exec(l);if(!m)continue;const [,st,h,v,e]=m,r=mix(st,h);const p=P[st+(r>.5?' chart opens':' chart folds')]||={n:0,W:0,A:0,V:0,mixed:0};const k=w(h);p.n++;p.W+=k;p.A+=k*v;p.V+=(k*e/2)**2;if(r>.05&&r<.95)p.mixed++;}
for(const k of Object.keys(P).sort()){const p=P[k];console.log(k,p.n,'hands, mean worth',(p.A/p.W).toFixed(2),'+-',(2*Math.sqrt(p.V)/p.W).toFixed(2),'BB (2 se); mixed in chart',p.mixed);}
