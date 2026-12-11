// Gauge v8 browser helpers (coverage, learning, clarity, vetoes, tour). Reads the app ONLY through HOOKS.md hooks + window.__poker.
// Built on the frozen v7/v6/v2 helpers (never edited). Standalone: every category creates its own env unless opts.env is given.
import { startServer, launch, newPage as v7NewPage, closePage, selectTable, startPlay, SIZES, sleep, isVis, visCount, visText, tap, waitVis, importRoot, mulberry32, SAT, SAB, readJSON } from '../v7/lib.js';
export { startServer, launch, closePage, selectTable, startPlay, SIZES, sleep, isVis, visCount, visText, tap, waitVis, mulberry32, SAT, SAB, readJSON, importRoot };
export const DAY = 864e5, T0 = Date.UTC(2026, 11, 1, 15, 0, 0);
export const LOOKS = ['classic', 'lounge', 'arcade', 'paper', 'tv'];
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const r2 = (x) => Math.round(x * 100) / 100;
export const median = (a) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
export const pct = (a, q) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.ceil(q * s.length) - 1)]; };
export const FORBID = /\b(exact|exactly|solved|best|better|clearly|clear)\b/i;                  // banned in table-answer text (best/better/clear only matter when close; exact/solved always)
export const JARGON = /\b(EV|GTO|MDF|SPR|equity|equilibrium|solver|node|combos?|polari[sz]ed|range advantage|frequenc(?:y|ies)|exploit(?:ative)?|indifferent|MCCFR|regret)\b/i;

// env: owns the ephemeral server + browser; sink = vetoes found in-page; notes = non-fatal remarks
export async function makeEnv(root) {
  const srv = await startServer(root), browser = await launch();
  return { root, srv, browser, origin: srv.origin, sink: [], notes: [], pageErrors: [], owned: true, async close() { await browser.close().catch(() => {}); srv.close(); } };
}
export async function withEnv(root, opts, fn) {
  const env = opts?.env || await makeEnv(root);
  try { return await fn(env); } finally { if (env.owned) await env.close(); }
}

// ---- test-only stub (--stub): DOM + hooks exactly as HOOKS.md, injected on the OLD app so each sub can earn points ----
export const STUB_COVERAGE = `(()=>{
  const OPTS=[['fold','Fold',-1.0,-1.3,-0.7],['call','Call',0.4,0.1,0.7],['raise:6','Raise to 6',0.9,0.7,1.1]];
  let last=null, ready=null;
  const hero=()=>[...document.querySelectorAll('#actions button[data-a]')].some(b=>b.getBoundingClientRect().width>1&&/^(fold|check|call)$/.test(b.dataset.a));
  const mk=()=>{const g=window.__poker&&window.__poker.game&&window.__poker.game(); return g};
  setInterval(()=>{ const g=mk(); if(!g||g.street==='preflop'){ document.getElementById('stubTbl')?.remove(); last=null; return; }
    if(!hero()){ document.getElementById('stubTbl')?.remove(); last=null; return; }
    const k=g.street+':'+g.board.length+':'+g.players.map(p=>p.bet).join(',');
    if(k!==last){ last=k; ready=null; document.getElementById('stubTbl')?.remove(); const d=document.createElement('div'); d.id='stubTbl'; d.setAttribute('data-answer','table'); d.setAttribute('data-br-state','working'); d.textContent='vs this table: working'; d.style.cssText='position:fixed;top:60px;left:4px;font-size:14px;z-index:5;color:#fff'; document.body.appendChild(d);
      const live=g.players.filter(p=>!p.folded&&!p.out).length; const est=live>=4;
      setTimeout(()=>{ const e=document.getElementById('stubTbl'); if(!e||last!==k) return; e.setAttribute('data-br-state',est?'estimate':'ready'); if(est){e.setAttribute('data-estimate','1'); e.innerHTML='vs this table (estimate) <span>our model of the pool</span>';} else { e.setAttribute('data-close','1'); e.style.cssText='position:fixed;top:60px;left:4px;right:4px;font-size:14px;z-index:5;color:#fff;background:#123;padding:4px'; const mw=live>=3;
        e.innerHTML='vs this table <i>(our model of the pool)</i> - close<div data-opt="fold" data-bb="-1.0" data-lo="-1.3" data-hi="-0.7">Fold -1.0 BB</div><div data-opt="call" data-bb="0.4" data-lo="0.1" data-hi="0.7">Call 0.4 BB</div><div class="pick" style="color:#3c6" data-opt="raise:6" data-bb="0.9" data-lo="0.7" data-hi="1.1">Raise to 6 0.9 BB</div><p data-reason>Raise: loose players call this with weaker hands, so it wins more.</p><p data-continuation>If called we keep betting on safe cards.</p><div data-answer="balanced" '+(mw?'data-not-solved="'+live+'"':'')+' style="color:#fff">'+(mw?'Balanced: not solved for '+live+' players':'Balanced: raise')+'</div>'; }
        ready={street:g.street,state:est?'estimate':'ready'}; }, 300+Math.random()*500); } },40);
  const wrap=()=>{ const P=window.__poker; if(!P||!P.coach||P.__stubbed) return; P.__stubbed=true; const old=P.coach.bind(P);
    P.coach=()=>{ const c=old(); const g=P.game(); const e=document.getElementById('stubTbl'); if(!c) return c; if(!e||!ready) return Object.assign({},c,{brState:'working',br:null});
      return Object.assign({},c,{brState:ready.state,br:{street:g.street,pick:'raise:6',clear:false,close:true,options:[{key:'fold',label:'Fold',bb:-1,lo:-1.3,hi:-0.7,n:300},{key:'call',label:'Call',bb:0.4,lo:0.1,hi:0.7,n:300},{key:'raise:6',label:'Raise to 6',bb:0.9,lo:0.7,hi:1.1,n:300}]}}); } };
  setInterval(wrap,50);
})();`;

// per-page wiring used by every category. o: {size, seed, settings, clock (ms epoch), throttle, stub (init-script text), storage}
export async function openPage(env, o = {}) {
  const p = await v7NewPage(env, { ...o, noGoto: true });
  if (o.stub) await p.__ctx.addInitScript(o.stub);
  if (o.storage) await p.__ctx.addInitScript(`(()=>{try{const s=${JSON.stringify(o.storage)};for(const k in s){if(localStorage.getItem(k)===null&&!sessionStorage.getItem('g8-'+k))localStorage.setItem(k,s[k]);sessionStorage.setItem('g8-'+k,'1');}}catch(e){}})();`);
  if (o.clock != null) await p.clock.install({ time: o.clock });
  if (o.throttle) { const c = await p.__ctx.newCDPSession(p); await c.send('Emulation.setCPUThrottlingRate', { rate: o.throttle }); p.__cdp = c; }
  await p.goto(env.origin + '/'); await p.waitForSelector('#modeCash');
  return p;
}
export async function clubPage(env, o = {}) {
  const p = await openPage(env, { settings: { coach: 'always', orbitReview: false, calibration: false, ...(o.settings || {}) }, ...o });
  const s = await selectTable(p, 'clubwpt', 8); p.__sel = s; return p;
}

// ---- hand driving ----
// in-page: wait until the hero can act (or the hand is over), then (if postflop) wait up to maxWait ms for the table answer. One round trip.
export const DECIDE = ({ maxWait, hero }) => new Promise((resolve) => {
  const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1; };
  const acts = () => [...document.querySelectorAll('#actions button[data-a]')].filter(vis).map(b => b.dataset.a);
  const t00 = performance.now(); let t0 = null, st = null;
  const snap = (state) => {
    const P = window.__poker, g = P.game(), cs = P.coach && P.coach();
    const live = g.players.filter(x => !x.folded && !x.out).length;
    const blk = [...document.querySelectorAll('[data-answer="table"][data-br-state]')].find(vis) || [...document.querySelectorAll('[data-answer="table"]')].find(vis);
    return { street: g.street, live, state, ms: t0 == null ? null : Math.round(performance.now() - t0), brState: cs && cs.brState || null, br: cs && cs.br || null, dom: blk ? { st: blk.getAttribute('data-br-state'), est: blk.getAttribute('data-estimate'), text: (blk.innerText || '').slice(0, 300) } : null, acts: acts() };
  };
  const tick = () => {
    const a = acts();
    if (a.includes('next') || a.includes('replay')) return resolve({ over: true });
    if (performance.now() - t00 > hero) return resolve({ over: true, timeout: true });
    if (a.some(x => /^(fold|check|call)$/.test(x))) {
      const g = window.__poker.game();
      if (g.street === 'preflop') return resolve(snap('preflop'));
      if (t0 == null) t0 = performance.now();
      const blk = [...document.querySelectorAll('[data-answer="table"][data-br-state]')].find(vis), cs = window.__poker.coach && window.__poker.coach();
      const fresh = cs && cs.br && cs.br.street === g.street;
      if (blk && blk.getAttribute('data-br-state') === 'ready' && cs && cs.brState === 'ready' && fresh) return resolve(snap('ready'));
      if (blk && blk.getAttribute('data-estimate') === '1' && cs && cs.brState === 'estimate') return resolve(snap('estimate'));
      if (performance.now() - t0 > maxWait) return resolve(snap('none'));
    }
    setTimeout(tick, 25);
  };
  tick();
});
export async function decide(p, maxWait = 4000, hero = 20000) { return p.evaluate(DECIDE, { maxWait, hero }); }
// play action a ('call'|'check'|'fold' ...) by real click, falling back to __poker.act
export async function doAct(p, acts, want) {
  const key0 = await p.evaluate(() => { const g = window.__poker.game(); return g.street + '|' + g.players.reduce((s, x) => s + (x.totalIn || 0), 0); });
  const canFold = want === 'fold' && acts.includes('call');                      // facing a bet; the ClubWPT table has no fold button (swipe-to-fold), so folds go through __poker.act
  const a = canFold ? 'fold' : acts.includes('call') ? 'call' : acts.includes('check') ? 'check' : acts[0];
  let ok = false;
  if (want === 'raise') {                                                          // scripted preflop thinning: raise to ~3x the bet (thins loose fields so heads-up flops/turns/rivers occur)
    const done = await p.evaluate(() => { const g = window.__poker.game(); if (g.street !== 'preflop') return false; const L = g.legal(); if (!L.canRaise) return false; window.__poker.act('raise', Math.min(L.maxTo, Math.max(L.minTo, Math.round(L.currentBet * 3)))); return true; }).catch(() => false);
    if (done) { await p.waitForFunction((k0) => { const g = window.__poker.game(); const k = g.street + '|' + g.players.reduce((s, x) => s + (x.totalIn || 0), 0); const hero = [...document.querySelectorAll('#actions button[data-a]')].some(b => b.getBoundingClientRect().width > 1 && /^(fold|check|call)$/.test(b.dataset.a)); return k !== k0 || !hero; }, key0, { timeout: 3000, polling: 30 }).catch(() => {}); await sleep(40); return 'raise'; }
  }
  if (a !== 'fold') ok = await p.click(`#actions button[data-a="${a}"]`, { timeout: 2500 }).then(() => true, () => false);
  if (!ok) await p.evaluate((a) => window.__poker.act(a), a).catch(() => {});
  // wait until this decision is really over (hero buttons gone or the hand/street moved), so the next one is never a stale read
  await p.waitForFunction((k0) => { const g = window.__poker.game(); const k = g.street + '|' + g.players.reduce((s, x) => s + (x.totalIn || 0), 0); const hero = [...document.querySelectorAll('#actions button[data-a]')].some(b => b.getBoundingClientRect().width > 1 && /^(fold|check|call)$/.test(b.dataset.a)); return k !== k0 || !hero; }, key0, { timeout: 3000, polling: 30 }).catch(() => {});
  await sleep(40); return a;
}
export const nextHand = async (p) => { await p.click('#actions button[data-a="next"]', { timeout: 1500 }).catch(() => {}); await sleep(80); };
export const panelOpen = (p) => p.evaluate(() => document.getElementById('panel')?.classList.contains('on'));
export const closePanel = async (p) => { for (let i = 0; i < 3 && await panelOpen(p); i++) { await p.click('#panelClose').catch(() => {}); await sleep(150); } };
export async function toMenu(p) { for (let i = 0; i < 4 && !(await isVis(p, '#modeCash')); i++) { await closePanel(p); await p.click('#panelBack', { timeout: 300 }).catch(() => {}); const clicked = await p.click('#backBtn', { timeout: 800 }).then(() => true, () => false); if (!clicked) await p.evaluate(() => document.getElementById('backBtn')?.click()); await sleep(300); } return isVis(p, '#modeCash'); }
// HEAL W2-DECIDER B-234: the Why's numbers sit under a collapsed More at stage <= 2; the gauges read them, so openWhy opens it
export const openWhy = async (p) => { const ok = await p.evaluate(() => { const b = document.querySelector('#status .why-btn'); if (!b) return false; b.click(); return true; }); await sleep(500); await p.evaluate(() => document.querySelectorAll('#panelBody details[data-more]').forEach(d => { d.open = true; })).catch(() => {}); return ok && await panelOpen(p); };
// read every visible table-answer block on the screen: label words, options, reason, close, balanced, forbidden words
export const SCAN_ANSWER = () => {
  const vis = (e) => { for (let n = e; n && n.nodeType === 1; n = n.parentElement) { const c = getComputedStyle(n); if (c.display === 'none' || c.visibility === 'hidden' || +c.opacity < 0.05) return false; } const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1; };
  const T = [...document.querySelectorAll('[data-answer="table"]')].filter(vis), B = [...document.querySelectorAll('[data-answer="balanced"]')].filter(vis);
  const txt = (e) => (e.innerText || '').replace(/\s+/g, ' ').trim();
  const ownText = (e) => { if (!e.querySelector('[data-answer="balanced"]')) return txt(e); const c = e.cloneNode(true); c.querySelectorAll('[data-answer="balanced"]').forEach(x => x.remove()); return (c.textContent || '').replace(/\s+/g, ' ').trim(); };
  const opts = [...document.querySelectorAll('[data-opt]')].filter(vis).map(e => ({ key: e.dataset.opt, bb: e.dataset.bb, lo: e.dataset.lo, hi: e.dataset.hi, pick: /\bpick\b/.test(e.className), text: txt(e).slice(0, 60) }));
  const rs = [...document.querySelectorAll('[data-reason]')].filter(vis), cont = [...document.querySelectorAll('[data-continuation]')].filter(vis);
  const closeEl = [...document.querySelectorAll('[data-close]')].filter(vis);
  const hsl = (c) => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const [r, g, b, a = 1] = m[1].split(/[ ,\/]+/).filter(Boolean).map(Number); if (a < 0.15) return null; const R = r / 255, G = g / 255, B = b / 255, mx = Math.max(R, G, B), mn = Math.min(R, G, B), l = (mx + mn) / 2, d = mx - mn; if (!d) return { h: 0, s: 0, l }; const sat = d / (1 - Math.abs(2 * l - 1)); const h = mx === R ? ((G - B) / d) % 6 : mx === G ? (B - R) / d + 2 : (R - G) / d + 4; return { h: (h * 60 + 360) % 360, s: sat, l }; };
  const isGreen = (c) => { const x = hsl(c); return !!x && x.h >= 90 && x.h <= 160 && x.s > 0.35 && x.l >= 0.2 && x.l <= 0.8; };
  const greenIn = (root) => [root, ...root.querySelectorAll('*')].filter(vis).some(e => { const c = getComputedStyle(e); return ([...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && isGreen(c.color)) || isGreen(c.backgroundColor); });
  return { balancedGreen: B.some(greenIn), table: T.map(e => ({ text: ownText(e), state: e.getAttribute('data-br-state'), est: e.getAttribute('data-estimate') })), balanced: B.map(e => ({ text: txt(e), ns: e.getAttribute('data-not-solved') })), opts, reason: rs.map(txt), cont: cont.map(txt), closeAttr: closeEl.length > 0, closeWord: T.some(e => /\bnear tie\b/i.test(txt(e))), robust: [...document.querySelectorAll('[data-robust]')].some(vis) };
};
export const brOf = (p) => p.evaluate(() => { const cs = window.__poker.coach && window.__poker.coach(); return cs && cs.br ? JSON.parse(JSON.stringify(cs.br)) : null; });
export const liveNow = (p) => p.evaluate(() => window.__poker.game().players.filter(x => !x.folded && !x.out).length);

// Walk seeded ClubWPT hands (hero calls/checks) and call onDecision(info) at each postflop decision with the answer ready/estimate/none.
// stop(): return true to end. Returns {hands, decisions}.
export async function walkHands(p, { maxHands = 100, maxMs = 9 * 60000, wait = 4000, onDecision, stop, policy }) {
  const t0 = Date.now(); let hands = 0, decisions = 0;
  await startPlay(p).catch(() => {});
  while (hands < maxHands && Date.now() - t0 < maxMs && !(stop && stop())) {
    let guard = 0;
    for (; guard < 40; guard++) {
      if (stop && stop()) return { hands, decisions };
      await closePanel(p);
      const d = await decide(p, wait).catch(() => ({ over: true, timeout: true }));
      if (d.over) break;
      if (d.state !== 'preflop') { decisions++; if (onDecision) { const r = await onDecision(d); if (r === 'stop') return { hands, decisions }; } }
      await doAct(p, d.acts, policy ? policy(d) : undefined);
    }
    hands++; await nextHand(p);
  }
  return { hands, decisions };
}

// Test-only learning stub (--stub): HOOKS-shaped home card, club Today/warm-up items, ladder and proof, driven by the fake clock's day number.
// {reward:true} also shows a leak-closed to the stagnant learner (veto demonstration); {stagnant:true} otherwise never closes anything.
export const STUB_LEARNING = ({ reward = false, stagnant = false } = {}) => `(()=>{
  const T0=${T0}, DAY=${DAY}, STAG=${!!stagnant}, REWARD=${!!reward};
  const day=()=>Math.floor((Date.now()-T0)/DAY)+1;
  const TOP='club-post-fold-river', IDS=[TOP,'club-post-no-bluff-station','club-post-mw-cbet','club-post-thin-value','club-post-call-maniac','club-post-pot-control'];
  const closed=()=>(!STAG&&day()>=7)||(REWARD&&day()>=7)?[TOP]:[];
  const ready=()=>{const P=window.__poker; if(!P) return; P.clubPost={topLeak:()=>({id:TOP,words:'calls big river bets from passive players',bb:4.2,n:30}),chances:()=>({before:0.7,now:STAG?0.7:0.1,n:60}),closed,gradingOn:true}};
  setInterval(ready,100);
  let idx=0;
  const home=()=>{ let h=document.getElementById('clubHome'); const menu=document.getElementById('modeCash'); const on=menu&&menu.getBoundingClientRect().width>1&&!document.getElementById('stubOv');
    if(!h){h=document.createElement('div');h.id='clubHome';h.style.cssText='position:fixed;top:70px;left:6px;right:6px;z-index:40;background:#123;color:#fff;font-size:14px;padding:6px;pointer-events:none';document.body.appendChild(h);}
    h.style.display=on?'block':'none'; const d=day(); const cl=closed();
    const html='<div data-club-top-leak="'+TOP+'" data-bb="4.2">Calls big river bets from passive players: costs 4.2 BB per 100 hands</div>'+(d>=2?'<div data-before-now data-before="'+(0.7)+'" data-now="'+(STAG?0.7:Math.max(0.1,0.7-0.1*d)).toFixed(2)+'">Before 70% now '+(STAG?70:Math.max(10,70-10*d))+'% wrong</div>':'')+cl.map(i=>'<div data-leak-closed="'+i+'">Leak closed</div>').join('')+'<button id="clubHomeStart" style="min-height:44px;pointer-events:auto;position:absolute;right:4px;bottom:-50px">Start</button>'; if(h.dataset.sig!==html){h.dataset.sig=html;h.innerHTML=html;} };
  setInterval(home,300);
  const LEAKS=['club-post-fold-river','club-post-fold-river','club-post-no-bluff-station','club-post-fold-river','club-post-mw-cbet'];
  const overlay=(html)=>{let o=document.getElementById('stubOv'); if(!o){o=document.createElement('div');o.id='stubOv';o.style.cssText='position:fixed;inset:0;z-index:50;background:#000;color:#fff;padding:60px 10px';document.body.appendChild(o); const st=document.createElement('style'); st.textContent='body:has(#stubOv) #modeCash{visibility:hidden}'; document.head.appendChild(st);} o.innerHTML=html; return o;};
  const item=()=>{ if(idx>=12){ overlay('<button data-today-play style="min-height:44px">Play</button> <button id="backBtn2">Back</button>'); return; } const i=idx; const leak=LEAKS[i%5], mw=(i%2?'1':'0');
    overlay('<div data-club-post data-leak="'+leak+'" data-mw="'+mw+'"><p class="drill-line">River, he bets pot</p><div class="drill-acts"><button class="btn" data-i="0" style="min-height:44px">Call</button><button class="btn" data-i="1" style="min-height:44px">Fold</button><button class="btn" data-i="2" style="min-height:44px">Raise</button></div><div class="drill-out"></div></div>'); };
  document.addEventListener('click',(e)=>{ const t=e.target.closest&&e.target.closest('button,[id]'); if(!t) return;
    if(t.id==='modeToday'||t.id==='clubHomeStart'){ e.stopImmediatePropagation(); e.preventDefault(); idx=0; item(); return; }
    const rg=e.target.closest&&e.target.closest('[data-rung-id]'); if(rg&&!document.querySelector('[data-rung-example]')){ rg.insertAdjacentHTML('afterend','<div data-rung-example><div data-answer="table">vs this table (our model of the pool): fold</div><div data-answer="balanced" data-not-solved="3" style="color:#fff">Balanced: not solved for 3 players</div></div>'); return; }
    if(t.id==='modeLadder'){ e.stopImmediatePropagation(); e.preventDefault(); overlay(IDS.map((id,k)=>'<div data-rung-id="'+id+'" data-bb="'+(6-k)+'" data-locked="0" style="min-height:44px">'+id+'</div>').join('')); return; }
    if(t.classList&&t.classList.contains('btn')&&t.closest('[data-club-post]')&&!t.closest('.drill-next-bar')){ const out=t.closest('[data-club-post]').querySelector('.drill-out'); const mwI=t.closest('[data-club-post]').getAttribute('data-mw')==='1'; out.innerHTML='<div data-answer="table">vs this table: Fold (our model of the pool)</div><div data-answer="balanced" '+(mwI?'data-not-solved="3"':'')+' style="color:#fff">'+(mwI?'Balanced: not solved for 3 players':'Balanced: fold')+'</div>'; t.closest('.drill-acts').remove(); const nb=document.createElement('div'); nb.className='drill-next-bar'; nb.innerHTML='<button class="btn" style="min-height:44px">Next</button>'; out.appendChild(nb); return; }
    if(t.closest&&t.closest('.drill-next-bar')){ e.stopImmediatePropagation(); e.preventDefault(); idx++; item(); return; }
    if(t.id==='backBtn'||t.id==='backBtn2'){ const o=document.getElementById('stubOv'); if(o){o.remove(); e.stopImmediatePropagation(); e.preventDefault();} }
  },true);
})();`;
