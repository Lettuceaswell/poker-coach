// L4: D (twin separation) split by pair kind (close / flip / nothing nearby), with the frozen gauge's own claim readers on the last export (out/export.json). Not part of the gauge.
// D split by pair kind, using the frozen gauge's own claim readers (decides, butIfs, claimBacked) on the last export
import { fileURLToPath } from 'url'; import path from 'path';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), G=ROOT+'/tools/score/v18-reasons/';
import fs from 'fs';
const { decides, butIfs, claimBacked } = await import(G+'families.mjs');
const { fam, VARIANTS } = await import(G+'lib.mjs');
const { CLASS_ORDER } = await import(G+'truth.mjs');
const exp=JSON.parse(fs.readFileSync(G+'out/export.json'));
const data=JSON.parse(fs.readFileSync(process.argv[2]||ROOT+'/data/postflop-club-drills.json'));
const truth=JSON.parse(fs.readFileSync(G+'spot-truth.json')).spots;
const byId=new Map(data.spots.map(s=>[String(s.id),s]));
const ids=Object.keys(exp.spots).filter(id=>byId.has(id)&&!(exp.notServed||[]).includes(id));
const SW=(f)=>(f<=0.4?'small':f<=0.75?'half-pot':f<=1.1?'big':'huge'), sprB=(x)=>(x==null?null:x<=1.5?'low':x<=4?'mid':'deep');
const val=(id,inp)=>{const s=byId.get(id),T=truth[id]||{};switch(inp){case 'players':return s.nPlayers;case 'stack':return sprB(T.spr);case 'size':return T.facing?(T.trueFrac==null?null:SW(T.trueFrac)):null;case 'board':return `${T.flushy?'F':''}${T.fourFlush?'4':''}${T.fourStraight?'S':''}`;case 'read':return T.facing?((s.reads||[]).find(r=>r.pos===T.bettorPos)||{}).arch||null:(s.reads||[]).map(r=>r.arch).sort().join(',');case 'hand':return T.cls;case 'street':return s.street;default:return 'same';}};
const classIn=(t)=>{for(const [re,k] of [[/\ba monster\b/i,'monster'],[/\ba straight\b|\ba flush\b|\bfull house\b/i,'monster'],[/\ba very strong hand\b|\btwo pair\b|\ba set\b|\btrips\b/i,'veryStrong'],[/\ba strong hand\b|\btop pair with a good kicker\b|\btop pair, good kicker\b|\boverpair\b/i,'strong'],[/\bone decent pair\b|\ba decent pair\b|\btop pair\b/i,'medium'],[/\ba weak pair\b|\ba pair\b/i,'weak'],[/\ba draw\b|\bdraw\b/i,'draw'],[/\bnothing\b|\bno pair\b|\bair\b/i,'nothing']])if(re.test(t))return k;return null;};
const ACT_FAM=(w)=>(/^(fold)/.test(w)?'f':/^(check|call)/.test(w)?'c':/^(bet|raise|re-?raise|go all-in|all-in|jam|shove)/.test(w)?'r':null);
const gs=(id)=>VARIANTS.map(v=>exp.spots[id][v]).filter(g=>g&&!g.error);
const named=new Map(ids.map(id=>{const n=[];for(const g of gs(id)){for(const l of decides(g).lines)if(l.input)n.push({kind:'decides',input:l.input,text:l.text});for(const b of butIfs(g))if(b.input)n.push({kind:'but-if',input:b.input,text:b.text,then:b.then});}return[id,n.map(c=>({...c,backed:claimBacked(byId.get(id),c)}))];}));
const separates=(cl,x,y)=>{if(val(x,cl.input)===val(y,cl.input))return false;if(cl.input!=='hand'||!/\byou (hold|have)\b/i.test(cl.text))return true;const k=CLASS_ORDER.indexOf(classIn(cl.text)),cy=CLASS_ORDER.indexOf((truth[y]||{}).cls);if(k<0||cy<0)return false;const side=/\bor (weaker|worse|less)\b/i.test(cl.text)?cy<=k:/\bor (stronger|better|more)\b/i.test(cl.text)?cy>=k:cy===k;return side&&(!cl.then||ACT_FAM(cl.then)===fam(byId.get(y).pick));};
const kind=(s)=>s.facts.close?'close':s.facts.inputs.some(r=>r.flips&&r.id!=='street')?'flip':'nothing';
const T={};
for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++){const a=byId.get(ids[i]),b=byId.get(ids[j]),Ta=truth[ids[i]]||{},Tb=truth[ids[j]]||{};
 if(a.street!==b.street||(a.toCall>0)!==(b.toCall>0)||fam(a.pick)===fam(b.pick))continue;const ca=CLASS_ORDER.indexOf(Ta.cls),cb=CLASS_ORDER.indexOf(Tb.cls);if(ca<0||cb<0||Math.abs(ca-cb)>1)continue;
 const k=[kind(a),kind(b)].sort().join('+');T[k]=T[k]||{n:0,sep:0};T[k].n++;
 if(named.get(ids[i]).some(c=>c.backed&&separates(c,ids[i],ids[j]))||named.get(ids[j]).some(c=>c.backed&&separates(c,ids[j],ids[i])))T[k].sep++;}
let n=0,s=0,nc=0,sc=0;for(const [k,v] of Object.entries(T)){console.log(k.padEnd(16),v.n,v.sep,(100*v.sep/v.n).toFixed(1)+'%');n+=v.n;s+=v.sep;if(!k.includes('close')){nc+=v.n;sc+=v.sep;}}
console.log('all',n,s,(100*s/n).toFixed(1)+'%','| both non-close',nc,sc,(100*sc/nc).toFixed(1)+'%');
