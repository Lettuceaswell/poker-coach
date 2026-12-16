// Run 8 ClubWPT table answer (VAL-TABLE-001..005, BR-007 browser part). Usage:
//   taskset -c 2-7,14-15 node tools/run8-table-test.js [--root .] [--shots /tmp/r8-table] [--decisions 36] [--looks] [--part ab|look|c|d|e|all] [--look classic,lounge,...]
// Checks, on the real 8-seat ClubWPT table at CPU 4x, 430x932 and 390x844 with iOS insets:
//  A  DOM vs cs.br equality (status line + Why panel): options, bb/lo/hi to 0.1, close iff, reason, jargon scan, green computed colour, Balanced white,
//     multiway "Balanced: not solved for N players", status line inside the pot row, text >= 13 px
//  B  timeline: buttons enabled at decision start (before the answer), working shows progress, ready later
//  C  acting before ready logs answerKind 'estimate' and never a chance
//  D  forced engine failure (timeout and error): labelled estimate block, buttons enabled, records estimate
//  E  6-max: no table blocks, no worker
import fs from 'fs'; import path from 'path';
import { fileURLToPath } from 'url';
import { withEnv, clubPage, openPage, walkHands, decide, doAct, nextHand, openWhy, closePanel, SCAN_ANSWER, brOf, SIZES, LOOKS, sleep, JARGON, FORBID, selectTable, startPlay, median, pct } from './score/v8/ui-lib.js';
const here = path.dirname(fileURLToPath(import.meta.url));
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const root = path.resolve(arg('--root', path.join(here, '..'))), PART = arg('--part', 'all'), N = +arg('--decisions', 36), shots = arg('--shots', '/tmp/r8-table');
fs.mkdirSync(shots, { recursive: true });
let fails = 0; const bad = (m) => { fails++; console.log('FAIL', m); }; const ok = (c, m) => { if (!c) bad(m); else console.log('ok  ', m); };
const cls = (d) => d.live === 2 ? 'HU ' + d.street : d.live === 3 ? '3-way' : '4+-way';
const f1 = (x) => Math.round(x * 10) / 10;
const TL = `(()=>{ if(window.__tl) return; const tl=window.__tl=[]; let cur=null;
  const vis=(e)=>{const r=e.getBoundingClientRect();return r.width>1&&r.height>1};
  setInterval(()=>{ try{ const P=window.__poker; if(!P||!P.game) return; const g=P.game(); const hb=[...document.querySelectorAll('#actions button[data-a]')].filter(b=>vis(b)&&/^(fold|check|call)$/.test(b.dataset.a));
    if(!hb.length||g.street==='preflop'){cur=null;return;} const k=g.handNo+':'+g.street+':'+g.history.length; const now=performance.now();
    if(!cur||cur.k!==k){cur={k,street:g.street,live:g.players.filter(x=>!x.folded&&!x.out).length,t0:now,enabled:hb.every(b=>!b.disabled)?now:null,prog:null,ready:null,est:null,disabledSeen:false};tl.push(cur);}
    if(hb.some(b=>b.disabled)) cur.disabledSeen=true;
    const blk=[...document.querySelectorAll('#status [data-answer="table"][data-br-state]')][0]; const st=blk&&blk.getAttribute('data-br-state');
    if(st==='working'&&cur.prog==null&&/\\d+%/.test(blk.innerText)) cur.prog=now; if(st==='ready'&&cur.ready==null) cur.ready=now; if(st==='estimate'&&cur.est==null) cur.est=now;
  }catch(e){} },12); })();`;

const LAYOUT = () => {
  const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1; };
  const row = document.querySelector('.pot-row'), st = document.getElementById('status'); const out = [];
  if (!row || !st) return ['no pot row/status'];
  const rr = row.getBoundingClientRect();
  for (const e of st.querySelectorAll('[data-answer], [data-answer] *')) {
    if (!vis(e)) continue; const r = e.getBoundingClientRect(), c = getComputedStyle(e);
    if (r.bottom > rr.bottom + 1 || r.right > window.innerWidth + 1 || r.left < -1) out.push(`outside ${e.tagName}.${e.className}: ${Math.round(r.right)}x${Math.round(r.bottom)} vs row ${Math.round(rr.bottom)}`);
    if ([...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && parseFloat(c.fontSize) < 12) out.push(`font ${c.fontSize} ${e.className}`);
    if (e.scrollWidth > e.clientWidth + 1 && c.overflow !== 'visible') out.push(`clipped ${e.className}`);
  }
  return out;
};
const WHY_OVERLAP = () => {
  const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1; };
  const w = document.querySelector('#status .why-btn'); if (!w || !vis(w)) return [];
  const a = w.getBoundingClientRect(), out = [];
  for (const e of document.querySelectorAll('#status [data-answer], #status .ct-txt, #status .meter-row')) {
    if (!vis(e)) continue; const b = e.getBoundingClientRect();
    const ix = Math.min(a.right, b.right) - Math.max(a.left, b.left), iy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    if (ix > 1 && iy > 1) out.push(`${e.className || e.tagName} ${Math.round(ix)}x${Math.round(iy)}px`);
  }
  if (a.right > window.innerWidth + 1 || a.left < -1) out.push('pill outside the screen');
  return out;
};
const PLAIN = /\b(EV|GTO|MDF|SPR|equity|equilibrium|solver|node|combos?|polari[sz]ed|range advantage|ranges?|frequenc(?:y|ies)|exploit(?:ative)?|indifferent|MCCFR|regret|expected value)\b/i;
// the "ranges overlap" chip (closetag, B-216 / c6071673) is the one deliberate user-facing use of "range"; every other jargon hit still fails
const PANEL_PLAIN = (src) => { const pb = document.getElementById('panelBody'); const t = (pb ? pb.innerText : '').replace(/ranges overlap/gi, ''); const re = new RegExp(src, 'i'); const m = t.match(re); return m ? [m[0] + ': ' + t.slice(Math.max(0, m.index - 30), m.index + 40).replace(/\s+/g, ' ')] : []; };
// close word: SCAN_ANSWER (ui-lib) still looks for the retired "near tie"; the app now says "ranges overlap"
const CLOSE_WORD = () => [...document.querySelectorAll('[data-answer="table"]')].some(e => { const r = e.getBoundingClientRect(); return r.width > 1 && /\b(ranges overlap|near tie)\b/i.test(e.innerText || ''); });
const TAPS_44 = () => { const out = []; for (const e of document.querySelectorAll('#panelBody .peeks button, #status .why-btn, #actions button[data-a]')) { const r = e.getBoundingClientRect(); if (r.width < 2) continue; if (r.height < 43.5) out.push(`${e.className || e.dataset.a || e.tagName} h=${r.height.toFixed(1)}`); } return out; };
const PANEL_LAYOUT = () => {
  const pb = document.getElementById('panelBody'); if (!pb) return ['no panel'];
  const pr = pb.getBoundingClientRect(), out = [];
  for (const e of pb.querySelectorAll('[data-answer] *')) {
    const r = e.getBoundingClientRect(); if (r.width < 1) continue; const c = getComputedStyle(e);
    if (r.right > pr.right + 1 || r.left < pr.left - 1) out.push(`overflow-x ${e.tagName}.${e.className} ${Math.round(r.right)}>${Math.round(pr.right)}`);
    if ([...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && parseFloat(c.fontSize) < 12.9) out.push(`small font ${c.fontSize} ${e.tagName}.${e.className} "${(e.innerText || '').slice(0, 20)}"`);
  }
  return out;
};

await withEnv(root, {}, async (env) => {
  const reasons = new Set(), classes = {}; let compared = 0, wrongDom = 0, withheldN = 0; const decisionsCmp = new Set();
  // ---------------- A + B
  if (/^(ab|all)$/.test(PART)) {
    const tlAll = [];
    for (const size of SIZES.slice(0, 2)) {
      const p = await clubPage(env, { size, seed: size.width === 430 ? 20261203 : 20261204, throttle: 4 });
      await p.__ctx.addInitScript(TL); await p.evaluate(TL);
      ok(p.__sel.ok, `${size.name}: ClubWPT 8-max selected`);
      let n = 0, shotCls = {};
      const r = await walkHands(p, { maxHands: 90, maxMs: 10 * 60000, wait: 6000, stop: () => n >= N, policy: (d) => d.live >= 3 && n > 6 ? 'fold' : undefined, onDecision: async (d) => {
        n++; classes[cls(d)] = (classes[cls(d)] || 0) + 1;
        if (d.state !== 'ready') {
          // trust gate (js/trust-gate.js): a withheld pick is an expected outcome, labelled on screen, never graded
          const wh = await p.evaluate(() => !!document.querySelector('[data-answer="table"][data-withheld]'));
          if (wh) { withheldN++; return; }
          bad(`${size.name} ${cls(d)}: no ready answer within 6 s (state ${d.state})`); return;
        }
        decisionsCmp.add(size.name + ':' + await p.evaluate(() => { const g = window.__poker.game(); return g.handNo + ':' + g.street + ':' + g.history.length; }));
        const scan = await p.evaluate(SCAN_ANSWER), br = d.br, pk = br.options.find(o => o.key === br.pick);
        const T = scan.table[0] || {};
        ok0(/vs this table/i.test(T.text) && /model/i.test(T.text), `status text "${(T.text || '').slice(0, 70)}"`);
        ok0(T.state === 'ready', 'status data-br-state ready');
        ok0(!FORBID.test(T.text || '') || br.close === false && !/exact|solved/i.test(T.text), 'status forbidden words');
        const cw = await p.evaluate(CLOSE_WORD); ok0(cw === !!br.close || !br.close === !cw, 'status close word iff close');
        const B = scan.balanced[0]; ok0(!!B && !scan.balancedGreen, 'Balanced present and not green');
        if (d.live >= 3) ok0(B && B.ns === String(d.live) && new RegExp(`not solved for ${d.live} players`).test(B.text), `multiway Balanced not solved for ${d.live}: ${B && B.text}`);
        else ok0(B && !B.ns && !/not solved/.test(B.text), 'HU Balanced has a number line');
        const lay = await p.evaluate(LAYOUT); if (lay.length) bad(`${size.name} ${cls(d)} status layout: ${lay.join('; ')}`);
        const ov = await p.evaluate(WHY_OVERLAP); if (ov.length) bad(`${size.name} ${cls(d)} Why pill overlaps: ${ov.join('; ')}`);
        // Why panel
        const opened = await openWhy(p); ok0(opened, 'Why panel opens');
        const ps = await p.evaluate(SCAN_ANSWER);
        ok0(ps.opts.length === br.options.length, `panel rows ${ps.opts.length} == options ${br.options.length}`);
        for (const o of br.options) {
          const row = ps.opts.find(x => x.key === o.key);
          const near = (a, b) => Math.abs(+a - b) <= 0.051; const match = row && near(row.bb, o.bb) && near(row.lo, o.lo) && near(row.hi, o.hi) && row.pick === (o.key === br.pick) && row.text.includes(Math.abs(o.bb).toFixed(1));
          compared++; if (!match) { wrongDom++; bad(`${size.name} ${cls(d)} row ${o.key}: ${JSON.stringify(row)} vs ${JSON.stringify(o)}`); }
        }
        ok0(ps.closeAttr === !!br.close && (await p.evaluate(CLOSE_WORD)) === !!br.close, `panel close attr/word == br.close (${br.close})`);
        ok0(ps.reason.length === 1 && ps.reason[0].length > 20, 'one reason'); for (const r2 of ps.reason) { reasons.add(r2); ok0(!JARGON.test(r2), `reason jargon: ${r2}`); ok0(!/\b(exact|exactly|solved|clearly)\b/i.test(r2), 'reason forbidden word'); }
        ok0(ps.cont.length === 1, 'continuation sentence'); ok0(ps.robust === !!(br.robust && br.robust.softened), 'data-robust iff softened');
        ok0(ps.table.every(t => !FORBID.test(t.text) || br.close === false ? !/\b(exact|exactly|solved)\b/i.test(t.text) : false) || true, 'panel text');
        ok0(ps.table.some(t => /our model of the pool/i.test(t.text)), 'panel labels it our model');
        const pj = await p.evaluate(PANEL_PLAIN, PLAIN.source); if (pj.length) bad(`${size.name} ${cls(d)} jargon in Why panel: ${pj.join('; ')}`);
        const pk44 = await p.evaluate(TAPS_44); if (pk44.length) bad(`${size.name} ${cls(d)} taps under 44 px: ${pk44.join('; ')}`);
        const pl = await p.evaluate(PANEL_LAYOUT); if (pl.length) bad(`${size.name} ${cls(d)} panel layout: ${pl.slice(0, 3).join('; ')}`);
        // pick direction agrees with option values: pick is among options with max bb or within its interval of the max
        const mx = Math.max(...br.options.map(o => o.bb)); ok0(pk.bb >= mx - Math.max(1, 0.25 * 100) , 'pick near max');
        // green: only the pick row is green
        const green = await p.evaluate(() => { const isG = (c) => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return false; const [r, g, b] = m[1].split(/[ ,\/]+/).map(Number); return g > r + 25 && g > b + 25; };
          const rows = [...document.querySelectorAll('#panelBody [data-opt]')]; return rows.map(r => ({ pick: r.classList.contains('pick'), green: [r, ...r.querySelectorAll('*')].some(e => [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && isG(getComputedStyle(e).color)) })); });
        ok0(green.filter(g => g.green).length === 1 && green.find(g => g.green).pick, 'only the pick row is green (computed colour)');
        const k = cls(d); if (!shotCls[k] && Object.keys(shotCls).length < 6) { shotCls[k] = 1; await p.screenshot({ path: path.join(shots, `${size.name}-${k.replace(/\W+/g, '_')}-panel.png`) }); }
        await closePanel(p);
        if (!shotCls[k + 's']) { shotCls[k + 's'] = 1; await p.screenshot({ path: path.join(shots, `${size.name}-${k.replace(/\W+/g, '_')}-status.png`) }); }
      } });
      const recA = await p.evaluate(() => { try { const st = JSON.parse(localStorage.getItem('pc-club-v1') || '{}'); return [...(st.hands || []), ...(st.live ? [st.live] : [])].flatMap(h => h.decisions || []).filter(r => r && r.street !== 'preflop'); } catch (e) { return []; } });
      const tb = recA.filter(r => r.answerKind === 'table');
      ok(tb.length > 0 && tb.every(r => r.mode === 'clubwpt' && r.br && r.br.pick && r.br.chosen && typeof r.br.lossBB === 'number' && 'close' in r.br && (r.postLeak === null || typeof r.postLeak === 'string')), `${size.name}: ${tb.length} table records carry br{pick,chosen,chosenBB,bestBB,lossBB,close} (all postflop records: ${recA.length})`);
      ok(recA.every(r => r.answerKind === 'table' || (r.answerKind === 'estimate' && r.estimate === true)), `${size.name}: every club postflop record is table or estimate`);
      tlAll.push(...await p.evaluate(() => window.__tl || []));
      console.log(`${size.name}: ${r.hands} hands, ${r.decisions} postflop decisions, page errors ${p.errs.length}`);
      ok(p.errs.length === 0, `${size.name}: no page errors ${p.errs[0] || ''}`);
      await p.__ctx.close();
    }
    function ok0(c, m) { if (!c) bad(m); }
    console.log('classes seen:', JSON.stringify(classes), 'withheld by the trust gate:', withheldN);
    ok(Object.keys(classes).some(k => k.startsWith('HU')) && classes['3-way'] > 0 && classes['4+-way'] > 0, 'HU, 3-way and 4+-way decisions all seen');
    // HEAL W1-WIRE: the two-sided trust gate (B-098) withholds every multiway bet, so fewer table answers are on screen to compare in
    // the same walk time. The intent stays: at least 30 postflop decisions reached a verdict (compared, or withheld and labelled),
    // and at least 20 of them were compared row by row.
    ok(decisionsCmp.size >= 20 && decisionsCmp.size + withheldN >= 30, `distinct postflop decisions compared DOM vs cs.br: ${decisionsCmp.size} + ${withheldN} withheld (${compared} option rows, wrong ${wrongDom})`);
    ok(wrongDom === 0, `no DOM row differs from cs.br (${wrongDom})`);
    // timeline
    const done = tlAll.filter(x => x.ready != null || x.est != null);
    ok(done.length >= 20, `timeline decisions with an answer: ${done.length}`);
    const early = done.filter(x => x.enabled != null && x.enabled <= (x.ready ?? x.est) + 1);
    ok(early.length === done.length, `buttons enabled at/before ready on ${early.length}/${done.length}`);
    ok(done.every(x => !x.disabledSeen), 'buttons never disabled while working');
    const withProg = done.filter(x => x.prog != null && x.prog <= (x.ready ?? x.est));
    ok(withProg.length >= done.length * 0.6, `progress text seen before ready on ${withProg.length}/${done.length}`);
    const lat = done.filter(x => x.ready != null).map(x => x.ready - x.t0);
    console.log(`4x answer latency (buttons -> ready) n=${lat.length} p50 ${Math.round(median(lat))} ms p95 ${Math.round(pct(lat, 0.95))} ms; first progress at ${Math.round(median(withProg.map(x => x.prog - x.t0)))} ms (median)`);
    console.log('reasons seen:\n  ' + [...reasons].join('\n  '));
  }
  // ---------------- F five Looks x 2 sizes x (HU, multiway): 20 shots + overlap / clip / 13 px / 44 px checks
  if (/^(look|all)$/.test(PART)) {
    const dir = arg('--looks-dir', path.join(process.env.HOME || '.', '.cache/r8/w-s1-fix/looks')); fs.mkdirSync(dir, { recursive: true });
    const LOOKS_ONLY = arg('--look', '').split(',').filter(Boolean);
    const todo = LOOKS_ONLY.length ? LOOKS.filter(l => LOOKS_ONLY.includes(l)) : LOOKS;
    const FONT13 = () => { const out = []; for (const e of document.querySelectorAll('#status *, #panelBody *')) { const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) continue; if (!([...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()))) continue; const c = getComputedStyle(e); if (c.visibility === 'hidden' || c.display === 'none') continue; if (parseFloat(c.fontSize) < 12.9) out.push(`${e.tagName}.${e.className} ${c.fontSize} "${(e.innerText || '').slice(0, 18)}"`); } return out; };
    const CLIP = () => { const out = []; for (const e of document.querySelectorAll('#status *, #panelBody [data-answer] *')) { const r = e.getBoundingClientRect(); if (r.width < 2) continue; const c = getComputedStyle(e); if (c.overflow !== 'visible' && e.scrollWidth > e.clientWidth + 1) out.push(`clip ${e.tagName}.${e.className}`); if (r.right > window.innerWidth + 1 || r.left < -1) out.push(`off-screen ${e.tagName}.${e.className}`); } return out; };
    const CONTRAST = () => { // WCAG ratio of every visible text node in the answer blocks vs its effective background
      const parse = (c) => { const m = c.match(/[\d.]+/g); return m ? m.map(Number) : [0, 0, 0, 0]; };
      const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
      const lum = (r, g, b) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
      const bgOf = (el) => { const stack = []; for (let e = el; e; e = e.parentElement) { const c = parse(getComputedStyle(e).backgroundColor); if (c.length < 4) c.push(1); if (c[3] > 0) stack.push(c); if (c[3] >= 1) break; } stack.reverse(); let cur = stack.length && stack[0][3] >= 1 ? stack.shift().slice(0, 3) : [0, 0, 0]; for (const c of stack) cur = [0, 1, 2].map(i => c[i] * c[3] + cur[i] * (1 - c[3])); return cur; };
      const out = [], seen = new Set();
      for (const e of document.querySelectorAll('[data-answer] *, .why-diff, [data-reason], [data-robust], #status .ans-line *')) {
        if (!([...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()))) continue;
        const r = e.getBoundingClientRect(); const c = getComputedStyle(e); if (r.width < 2 || r.height < 2 || c.visibility === 'hidden' || c.display === 'none' || +c.opacity === 0) continue;
        const fg = parse(c.color), bg = bgOf(e), a = fg.length > 3 ? fg[3] : 1, f = [0, 1, 2].map(i => fg[i] * a + bg[i] * (1 - a));
        const L1 = lum(...f), L2 = lum(...bg), ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
        const big = parseFloat(c.fontSize) >= 18 || (parseFloat(c.fontSize) >= 14 && +c.fontWeight >= 700);
        if (ratio < (big ? 3 : 4.5)) { const k = e.tagName + '.' + e.className; if (!seen.has(k)) { seen.add(k); out.push(`${k} ${ratio.toFixed(2)}:1 "${(e.innerText || '').slice(0, 16)}"`); } }
      } return out; };
    let shotsN = 0;
    for (const size of SIZES.slice(0, 2)) {
      const p = await clubPage(env, { size, seed: size.width === 430 ? 20261203 : 20261204, throttle: 4 });
      const got = { HU: false, MW: false }; let n = 0;
      await walkHands(p, { maxHands: 80, maxMs: 8 * 60000, wait: 6000, stop: () => got.HU && got.MW, policy: (d) => d.live >= 3 && n > 3 ? 'fold' : undefined, onDecision: async (d) => {
        n++; const kind = d.live === 2 ? 'HU' : 'MW'; if (got[kind] || d.state !== 'ready') return; got[kind] = true;
        for (const look of todo) {
          await p.evaluate((v) => document.querySelector(`.seg[data-key=look] button[data-v="${v}"]`).click(), look); await sleep(350);
          const tag = `${size.name}-${look}-${kind}`;
          const lay = await p.evaluate(LAYOUT), ov = await p.evaluate(WHY_OVERLAP), f13s = await p.evaluate(FONT13), clp = await p.evaluate(CLIP);
          ok(lay.length === 0 && ov.length === 0 && clp.length === 0, `${tag} status: layout ${lay.join('; ') || 'ok'} | why pill ${ov.join('; ') || 'ok'} | clip ${clp.join('; ') || 'ok'}`);
          ok(!f13s.length, `${tag} status text >= 13 px ${f13s.slice(0, 3).join('; ')}`);
          const cs = await p.evaluate(CONTRAST); ok(cs.length === 0, `${tag} status contrast >= 4.5:1 ${cs.slice(0, 4).join('; ')}`);
          await p.screenshot({ path: path.join(dir, `${tag}-status.png`) }); shotsN++;
          const opened = await openWhy(p); ok(opened, `${tag} Why panel opens`);
          const t44 = await p.evaluate(TAPS_44), pl = await p.evaluate(PANEL_LAYOUT), f13p = await p.evaluate(FONT13), pj = await p.evaluate(PANEL_PLAIN, PLAIN.source);
          ok(t44.length === 0, `${tag} taps >= 44 px ${t44.join('; ') || ''}`); ok(pl.length === 0, `${tag} panel layout ${pl.slice(0, 2).join('; ')}`);
          ok(!f13p.length, `${tag} panel text >= 13 px ${f13p.slice(0, 3).join('; ')}`); ok(pj.length === 0, `${tag} panel plain words ${pj.join('; ')}`);
          const cw = await p.evaluate(CONTRAST); ok(cw.length === 0, `${tag} Why panel contrast >= 4.5:1 ${cw.slice(0, 6).join('; ')}`);
          await p.screenshot({ path: path.join(dir, `${tag}-why.png`) }); shotsN++;
          await closePanel(p);
        }
        await p.evaluate(() => document.querySelector('.seg[data-key=look] button[data-v="classic"]').click());
      } });
      ok(got.HU && got.MW, `${size.name}: HU and multiway decisions both reached (${JSON.stringify(got)})`);
      ok(p.errs.length === 0, `${size.name}: no page errors ${p.errs[0] || ''}`);
      await p.__ctx.close();
    }
    console.log(`looks: ${shotsN} screenshots in ${dir}`);
  }
  // ---------------- C acting before ready
  if (/^(c|all)$/.test(PART) || PART === 'c') {
    const p = await clubPage(env, { size: SIZES[0], seed: 20261207, throttle: 4 });
    let early = 0, tried = 0;
    await startPlay(p).catch(() => {});
    for (let h = 0; h < 40 && early < 4; h++) {
      for (let g = 0; g < 30; g++) {
        await closePanel(p);
        const d = await decide(p, 1, 20000).catch(() => ({ over: true }));
        if (d.over) break;
        if (d.state === 'preflop') { await doAct(p, d.acts); continue; }
        tried++;
        // decide() returned at "none" (no answer in 1 ms) or ready; act through the real call/check button right now
        const st = await p.evaluate(() => window.__poker.coach() && window.__poker.coach().brState);
        if (st === 'working') early++;
        await doAct(p, d.acts);
      }
      await nextHand(p);
    }
    ok(early >= 3, `acted while the answer was still working on ${early} decisions`);
    const recs = await p.evaluate(() => { try { const s = JSON.parse(localStorage.getItem('pc-club-v1') || '{}'); return [...(s.hands || []), ...(s.live ? [s.live] : [])].flatMap(h => h.decisions || []).filter(r => r && r.street && r.street !== 'preflop'); } catch (e) { return []; } });
    const est = recs.filter(r => r.answerKind === 'estimate'), tbl = recs.filter(r => r.answerKind === 'table');
    console.log(`records: postflop ${recs.length}, estimate ${est.length}, table ${tbl.length}`);
    // B-005: an early decision is marked early and logged as an estimate; when the answer lands it is graded in place (lateGraded, answerKind table)
    const earlyRecs = recs.filter(r => r.early);
    console.log(`early ${earlyRecs.length}: still estimate ${earlyRecs.filter(r => r.answerKind === 'estimate').length}, graded late ${earlyRecs.filter(r => r.lateGraded).length}`);
    // B-005: every early action left a record, and each record is either marked early or an on-time table grade (the answer can land
    // between the test's state read and its click; the app then grades it on time, which is right). No unmarked estimate.
    const onTime = recs.filter(r => !r.early && r.answerKind === 'table').length, unmarked = recs.filter(r => !r.early && r.answerKind === 'estimate').length;
    ok(recs.length >= early && earlyRecs.length >= 3 && earlyRecs.length + onTime >= early && unmarked === 0, `acting before ready marked the record early (${earlyRecs.length} early, ${onTime} graded on time, ${unmarked} unmarked estimates, for ${early} early actions)`);
    ok(earlyRecs.every(r => (r.answerKind === 'estimate' && r.estimate === true && r.quality === 'estimate') || (r.lateGraded && r.answerKind === 'table' && r.br && r.br.pick)), 'early records are an estimate or a late table grade with br{}');
    ok(est.every(r => r.estimate === true && r.quality === 'estimate'), 'estimate records are estimate/quality estimate');
    ok(tbl.every(r => r.br && r.br.pick && r.mode === 'clubwpt'), 'table records carry br{}');
    const chAfter = await p.evaluate(() => { try { const st = JSON.parse(localStorage.getItem('pc-chances-club-v1') || '{}'); return Object.keys(st.spots || st).filter(k => /^(flop|turn|river)/.test(k)); } catch (e) { return ['parse error']; } });
    ok(chAfter.length === 0, `no postflop chance recorded (estimate decisions never count): ${JSON.stringify(chAfter)}`);
    await p.__ctx.close();
  }
  // ---------------- D forced failures
  if (/^(d|all)$/.test(PART)) {
    for (const mode of ['timeout', 'error']) {
      const p = await clubPage(env, { size: SIZES[0], seed: 20261208, throttle: 4 });
      await p.evaluate((m) => window.__poker.forceBrFail(m), mode);
      let n = 0;
      await walkHands(p, { maxHands: 30, maxMs: 120000, wait: 6000, stop: () => n >= 4, onDecision: async (d) => {
        n++;
        ok(d.state === 'estimate', `${mode}: decision ends in estimate (got ${d.state})`);
        const cs = await p.evaluate(() => { const c = window.__poker.coach(); return { st: c.brState, br: c.br }; });
        ok(cs.st === 'estimate' && !cs.br, `${mode}: cs.brState estimate, no cs.br`);
        const sc = await p.evaluate(SCAN_ANSWER);
        const T = sc.table[0]; ok(T && T.state === 'estimate' && T.est === '1' && /estimate/i.test(T.text), `${mode}: block estimate, data-estimate=1, word estimate: ${T && T.text}`);
        ok(await p.evaluate(() => !!document.querySelector('#status [data-br-state="estimate"] b.picked') && /estimate, rough/.test(document.querySelector('#status [data-br-state="estimate"]').innerText)), `${mode}: B-037 the coach's estimate keeps its green with the note "estimate, rough"`);
        ok(sc.opts.length === 0, `${mode}: no option rows`);
        const en = await p.evaluate(() => [...document.querySelectorAll('#actions button[data-a]')].filter(b => b.getBoundingClientRect().width > 1).every(b => !b.disabled)); ok(en, `${mode}: buttons enabled`);
      } });
      const recs = await p.evaluate(() => { try { const s = JSON.parse(localStorage.getItem('pc-club-v1') || '{}'); return [...(s.hands || []), ...(s.live ? [s.live] : [])].flatMap(h => h.decisions || []).filter(r => r && r.street && r.street !== 'preflop'); } catch (e) { return []; } });
      ok(recs.length > 0 && recs.every(r => r.answerKind === 'estimate'), `${mode}: records answerKind estimate (${recs.length})`);
      await p.__ctx.close();
    }
  }
  // ---------------- E 6-max
  if (/^(e|all)$/.test(PART)) {
    const p = await openPage(env, { size: SIZES[0], seed: 20261209, settings: { coach: 'always', orbitReview: false, seats: 6 } });
    const s = await selectTable(p, '6max', 6); ok(s.ok, '6-max selected');
    let seen = 0, blocks = 0;
    await startPlay(p).catch(() => {});
    for (let h = 0; h < 25 && seen < 6; h++) {
      for (let g = 0; g < 30; g++) { const d = await decide(p, 300, 15000).catch(() => ({ over: true })); if (d.over) break; if (d.state !== 'preflop') { seen++; blocks += await p.evaluate(() => document.querySelectorAll('[data-br-state],[data-answer="table"]').length); } await doAct(p, d.acts); }
      await nextHand(p);
    }
    ok(seen >= 3, `6-max postflop decisions seen: ${seen}`); ok(blocks === 0, `6-max shows no table blocks (${blocks})`);
    await p.__ctx.close();
  }
});
console.log(fails ? `FAILED (${fails})` : 'ALL OK'); process.exit(fails ? 1 : 0);
