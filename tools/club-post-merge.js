import fs from 'node:fs';
// Merges the pricing passes into data/club-post-lessons.json (the sim tool writes one pass at a time; this keeps every earlier pass, the iso-raise blocks and the pooled decision).
// Inputs: data/club-post-passes/{pass1,pass2,pass3-pot-control,iso-block2}.json. Run: node tools/club-post-merge.js [--check]
import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..')+'/', C=root+'data/club-post-passes/';
const d=JSON.parse(fs.readFileSync(C+'pass2.json','utf8'));
const first=JSON.parse(fs.readFileSync(C+'pass1.json','utf8')), second=JSON.parse(fs.readFileSync(C+'pass2.json','utf8'));
const strip=(o)=>o&&({rule:o.rule,mistake:o.mistake,bbPer100Spots:o.bbPer100Spots,ci95:o.ci95,n:o.n,hands:o.hands,seeds:o.seeds});
// pot-control third pass
if (fs.existsSync(C+'pass3-pot-control.json')) { const pc=JSON.parse(fs.readFileSync(C+'pass3-pot-control.json','utf8')).lessons[0]; const i=d.lessons.findIndex(r=>r.id==='club-post-pot-control'); pc.passes=[strip(first.lessons.find(r=>r.id===pc.id)),strip(second.lessons.find(r=>r.id===pc.id))]; d.lessons[i]=pc; }
for (const r of d.lessons) { if (r.id==='iso-raise'||r.passes) continue; const o=first.lessons.find(x=>x.id===r.id); if (o && o.rule!==r.rule) r.passes=[strip(o)]; delete r.firstPass; }
// iso-raise: two independent 180k blocks
const A=d.lessons.find(r=>r.id==='iso-raise'), B=JSON.parse(fs.readFileSync(C+'iso-block2.json','utf8')).lessons[0];
const se=(r)=>r.ci95/1.96, w=(r)=>1/se(r)**2, W=w(A)+w(B), m=(A.bbPer100Spots*w(A)+B.bbPer100Spots*w(B))/W, ci=1.96/Math.sqrt(W);
const runs7={bbPer100:-41.7,ci95:172.6,n:1649,hands:60000,seeds:{start:8000000,count:60000}};
A.blocks=[{bbPer100Spots:A.bbPer100Spots,ci95:A.ci95,n:A.n,hands:A.hands,seeds:A.seeds},{bbPer100Spots:B.bbPer100Spots,ci95:B.ci95,n:B.n,hands:B.hands,seeds:B.seeds}];
A.run7=runs7; A.pooled={bbPer100Spots:+m.toFixed(1),ci95:+ci.toFixed(1),n:A.n+B.n,hands:A.hands+B.hands,method:'inverse-variance pool of two independent 180k-hand blocks'}; A.clearsZero=(m-ci)>0; A.decision=A.clearsZero?'kept':'dropped: pooled 95% range includes 0';
const post=d.lessons.filter(r=>r.id!=='iso-raise').sort((a,b)=>b.bbPer100Spots-a.bbPer100Spots);post.forEach((r,i)=>r.rank=i+1);
d.lessons=[...post,A];
const out=JSON.stringify(d,null,1)+'\n'; if (process.argv.includes('--check')) { const same=fs.readFileSync(root+'data/club-post-lessons.json','utf8')===out; console.log(same?'club-post-merge: output equals data/club-post-lessons.json':'club-post-merge: DIFFERENT'); process.exit(same?0:1); }
fs.writeFileSync(root+'data/club-post-lessons.json',out);
// old lessons json: mark the dropped lesson
const o=JSON.parse(fs.readFileSync(root+'data/club-lessons.json','utf8')); const x=o.lessons.find(l=>l.id==='iso-raise'); x.dropped=`run 8 re-price: ${A.pooled.bbPer100Spots} BB/100 spots, 95% range ±${A.pooled.ci95}, ${A.pooled.hands} hands, n=${A.pooled.n}: includes 0, dropped from the ladder and drills`; fs.writeFileSync(root+'data/club-lessons.json',JSON.stringify(o,null,1)+'\n');
for(const r of d.lessons)console.log(r.id.padEnd(28),r.bbPer100Spots,'±'+r.ci95,'n='+r.n,r.hands, r.passes?'passes:'+r.passes.map(p=>p.bbPer100Spots+'±'+p.ci95).join(' | '):'');
console.log('iso pooled',JSON.stringify(A.pooled),A.decision);
