// Gauge v8 Clarity (15): labels 4, reason 4, values 3, legibility 4. Seeded ClubWPT postflop answer screens (status line, Why panel, ClubWPT postflop drill reveal, rung worked example).
// Reads only HOOKS.md hooks + window.__poker.coach().br. export run(root, {env?, stub?}) -> {points, max, subs, notes, raw}
import { withEnv, clubPage, decide, doAct, nextHand, closePanel, openWhy, panelOpen, SCAN_ANSWER, startPlay, SIZES, LOOKS, tap, isVis, sleep, r2, clamp, JARGON, STUB_COVERAGE, STUB_LEARNING, toMenu } from '../ui-lib.js';
import { checkNewClipping } from '../../v7/vetoes.js';
const BANNED = /\b(exact|exactly|solved|best|better|clearly)\b/i;           // never in table-answer text (R8 HOOKS)
const VERB = /\b(fold|check|call|bet|raise)(?:s|ing)?\b/i;
const verbOfKey = (k) => String(k).split(':')[0];
const norm = (v) => v === 'bet' ? 'raise' : v;                               // bet/raise read as the same "put money in" word
const nOf = (t) => { const m = /not solved for (\d+) players?/i.exec(t || ''); return m ? +m[1] : null; };

// find the table-answer block text for banned-word scanning: the table blocks, reasons, continuation, options
const tableText = (s, T) => [T ? T.text : s.table.map(t => t.text).join(' '), ...s.reason, ...s.cont, ...s.opts.map(o => o.text)].join(' | ');

// grade one scanned screen. scr = {kind, live, br, s}; returns per-axis booleans (null = not applicable)
const mw0 = (live, scr) => (live || scr.nPlayers || 2) >= 3;
function gradeScreen(scr) {
  const { s, br, live, kind } = scr; const out = { kind };
  const T = s.table.find(t => t.state) || s.table.find(t => /vs this table/i.test(t.text)) || s.table[0];
  const B = (mw0(live, scr) && s.balanced.find(b => b.ns)) || s.balanced[0];
  const mw = (live || scr.nPlayers || 2) >= 3, N = live || scr.nPlayers;
  out.labels = !s.balancedGreen && !!T && /vs this table/i.test(T.text) && /model/i.test(T.text) && !!B && (mw ? (nOf(B.text) === N && String(B.ns) === String(N) && /^Balanced: not solved for \d+ players/i.test(B.text)) : (/Balanced/.test(B.text) && !/not solved/i.test(B.text)));
  out.labelWhy = s.balancedGreen ? 'green inside the Balanced block (must be white)' : !T ? 'no table block' : !/model/i.test(T.text) ? 'table block does not say it is a model' : !B ? 'no Balanced block' : mw && nOf(B.text) !== N ? `Balanced says N=${nOf(B.text)}, live ${N}` : '';
  out.bannedAny = BANNED.test(tableText(s, T)) ? tableText(s, T).match(BANNED)[0] : null;
  out.ready = !!T && T.state === 'ready';
  if (out.ready && br) {
    const r = s.reason[0];
    out.reasonHas = !!r;
    if (r) { const m = VERB.exec(r); out.jargon = JARGON.test(r) ? r.match(JARGON)[0] : null; out.dirOk = !!m && [...r.matchAll(/\b(fold|check|call|bet|raise)(?:s|ing)?\b/gi)].some(x => norm(x[1].toLowerCase()) === norm(verbOfKey(br.pick))); out.reasonText = r.slice(0, 80); }
    const bad = []; let matched = 0;
    for (const o of s.opts) { const o2 = br.options.find(x => x.key === o.key); if (!o2) { bad.push('no cs.br option ' + o.key); continue; } if (Math.abs(+o.bb - o2.bb) <= 0.1) matched++; else bad.push(`${o.key} shows ${o.bb}, cs.br ${r2(o2.bb)}`); }
    out.bbOk = s.opts.length >= 2 && bad.length === 0 && s.opts.length >= br.options.length - 1; out.bbWhy = bad.slice(0, 2).join('; ') || (s.opts.length < 2 ? 'fewer than 2 [data-opt] rows' : '');
    out.closeOk = !!br.close === (s.closeAttr && s.closeWord) && (br.close || (!s.closeAttr && !s.closeWord));
    out.wordsOk = !BANNED.test(tableText(s, T)) && s.cont.length > 0 && /model/i.test(T.text);
    out.wordsWhy = BANNED.test(tableText(s, T)) ? 'banned word "' + tableText(s, T).match(BANNED)[0] + '"' : s.cont.length ? '' : 'no [data-continuation]';
  }
  return out;
}

export async function run(root, opts = {}) {
  if (opts.stub == null && process.argv.includes('--stub')) opts = { ...opts, stub: true };
  return withEnv(root, opts, async (env) => {
    const notes = []; const screens = []; const t0 = Date.now(); const stub = opts.stub ? STUB_COVERAGE + '\n' + STUB_LEARNING({}) : undefined;
    // ---------- 3. legibility: 2 sizes x 5 looks (runs alongside the live screens; separate pages) ----------
    const legP = (async () => {
      const leg = []; let legSkipped = null;
      await Promise.all([SIZES[0], SIZES[1]].map(async (sz) => {
        const q = await clubPage(env, { size: sz, seed: 2469, stub });
        try {
          if (!q.__sel.ok) { legSkipped = 'ClubWPT not selectable at ' + sz.name; return; }
          await startPlay(q); let got = false; const tq = Date.now();
          for (let h = 0; h < 40 && !got && Date.now() - tq < 90000; h++) { for (let g = 0; g < 30 && !got && Date.now() - tq < 90000; g++) { await closePanel(q); const d = await decide(q, 4500).catch(() => ({ over: true })); if (d.over) break; if (d.state === 'ready') { got = true; break; } await doAct(q, d.acts); } if (!got) await nextHand(q); }
          if (!got) { legSkipped = `no ready postflop answer reached at ${sz.name}`; return; }
          for (const look of LOOKS) {
            // the app's own Settings > Look buttons (seg [data-key=look]); clicked in-page so it works mid-hand without opening the sheet over the answer
            const set = await q.evaluate((look) => { const b = document.querySelector(`.seg[data-key="look"] button[data-v="${look}"]`); if (!b) return false; b.click(); return true; }, look);
            await q.waitForFunction((look) => document.body.dataset.look === look && (look === 'classic' || !!document.getElementById('lookCss')?.sheet), look, { timeout: 4000 }).catch(() => {}); await sleep(500);
            await q.waitForSelector('[data-answer="table"][data-br-state="ready"]', { timeout: 3000 }).catch(() => {});
            if (!set) { leg.push({ size: sz.name, look, bodyLook: 'n/a', clip: [], small: [], taps: [], overlap: [], n: 0, why: 'no [data-key=look] button' }); continue; }
            const r = await q.evaluate(LEGIB, { top: 47, bot: 34 });
            const clip = await checkNewClipping(q, 'phone ' + sz.name + ' ' + look).catch(() => []);
            leg.push({ size: sz.name, look, bodyLook: r.bodyLook, clip: clip.map(c => c.el + ' ' + c.why), small: r.small, taps: r.taps, overlap: r.overlap, n: r.n });
          }
        } catch (e) { legSkipped = `${sz.name}: ${String(e.message).split('\n')[0]}`; } finally { await q.__ctx.close().catch(() => {}); }
      }));
      return { leg, legSkipped };
    })();
    // ---------- 1. live screens: status line + Why panel, HU and multiway ----------
    const p = await clubPage(env, { size: SIZES[0], seed: 2468, stub });
    let sel = p.__sel;
    const seen = { hu: 0, mw: 0 };
    if (sel.ok) {
      try {
        await startPlay(p); const t1 = Date.now();
        for (let h = 0; h < 80 && (seen.hu < 3 || seen.mw < 3) && Date.now() - t1 < 3.5 * 60000 && !(Date.now() - t1 > 60000 && seen.hu + seen.mw === 0); h++) {
          for (let g = 0; g < 30; g++) {
            await closePanel(p);
            const d = await decide(p, 4500).catch(() => ({ over: true })); if (d.over) break;
            if (d.state === 'ready') {
              const kind = d.live >= 3 ? 'mw' : 'hu';
              if (seen[kind] < 3) {
                seen[kind]++; const s0 = await p.evaluate(SCAN_ANSWER);
                screens.push({ kind: `status line ${kind}`, live: d.live, br: d.br, s: s0 });
                if (await openWhy(p)) { const s1 = await p.evaluate(SCAN_ANSWER); screens.push({ kind: `Why panel ${kind}`, live: d.live, br: d.br, s: s1, panel: true }); await closePanel(p); }
              }
            }
            await doAct(p, d.acts);
          }
          await nextHand(p);
        }
        // ---------- 2. ClubWPT postflop drill reveal and rung worked example (Back to the menu first) ----------
        await toMenu(p);
        for (const entry of ['#modeToday', '#modeDrills']) {
          if (screens.some(x => x.kind === 'drill reveal')) break;
          if (!(await toMenu(p)) || !(await isVis(p, entry))) continue;
          await tap(p, entry); await sleep(600);
          for (let i = 0; i < 14 && !(await p.$('[data-club-post]')); i++) { await tap(p, '[data-today-start], [data-today-next], .drill-next-bar .btn'); await sleep(350); }
          if (await p.$('[data-club-post]')) {
            const b = await p.$('[data-club-post] .drill-acts .btn, [data-club-post] button[data-i]'); if (b) await b.click().catch(() => {}); await sleep(500);
            const s = await p.evaluate(SCAN_ANSWER);
            const mwItem = await p.evaluate(() => document.querySelector('[data-club-post]')?.getAttribute('data-mw') === '1');
            const bal = s.balanced.find(x => x.ns) || s.balanced[0]; const nP2 = bal ? nOf(bal.text) : null;
            screens.push({ kind: 'drill reveal', live: mwItem ? (nP2 || 3) : 2, br: null, s, drill: true });
          }
        }
        if ((await toMenu(p)) && await isVis(p, '#modeLadder')) {
          await tap(p, '#modeLadder'); await sleep(700);
          const rung = await p.$('[data-rung-id^="club-post-"]');
          if (rung) {
            await rung.click().catch(() => {}); await sleep(500);
            const hasEx = await p.$('[data-rung-example]');
            if (hasEx) { await hasEx.scrollIntoViewIfNeeded().catch(() => {}); const s = await p.evaluate(SCAN_ANSWER); const nB = (s.balanced.find(x => x.ns) || s.balanced[0]) ? nOf((s.balanced.find(x => x.ns) || s.balanced[0]).text) : null; screens.push({ kind: 'rung example', live: nB || 2, br: null, s, rung: true }); }
          }
        }
      } catch (e) { notes.push('live screens aborted: ' + String(e.message).split('\n')[0]); }
      if (p.errs.length) notes.push(`${p.errs.length} page errors: ${p.errs[0].slice(0, 100)}`);
    } else notes.push('ClubWPT not selectable: ' + sel.reason);
    await p.__ctx.close().catch(() => {});

    const graded = screens.map(gradeScreen); const kinds = new Set(screens.map(s => s.kind.replace(/ (hu|mw)$/, '')));
    const KINDS_NEEDED = 4;                                     // status line, Why panel, drill reveal, rung example
    const subs = {};
    // labels (4)
    { const g = graded.filter(x => true); const ok = g.filter(x => x.labels).length;
      const pts = g.length ? 4 * (ok / g.length) * Math.min(1, kinds.size / KINDS_NEEDED) : 0;
      subs.labels = { points: r2(pts), max: 4, reason: `${ok}/${g.length} answer screens have "vs this table" (as our model) + the right Balanced label; screen kinds reached ${[...kinds].join(', ') || 'none'} (${KINDS_NEEDED} needed for full). Bad: ${g.filter(x => !x.labels).slice(0, 3).map(x => x.kind + ': ' + x.labelWhy).join(' | ') || 'none'}` }; }
    // reason (4): graded on ready live screens that show a reason
    { const g = graded.filter(x => x.ready && x.kind.startsWith('Why panel')); const has = g.filter(x => x.reasonHas); const good = has.filter(x => !x.jargon && x.dirOk);
      const pts = g.length ? 4 * (good.length / g.length) : 0;
      subs.reason = { points: r2(pts), max: 4, reason: `${good.length}/${g.length} ready Why panels have [data-reason] with no jargon and the pick's action named. Bad: ${g.filter(x => !good.includes(x)).slice(0, 3).map(x => !x.reasonHas ? x.kind + ': no [data-reason]' : x.jargon ? `jargon "${x.jargon}"` : `reason "${x.reasonText}" disagrees with pick`).join(' | ') || 'none'}` }; }
    // values (3): bb (1) + close (1) + wording/model/continuation (1) over every ready live screen
    { const g = graded.filter(x => x.ready && x.bbOk !== undefined); const f = (k) => g.length ? g.filter(x => x[k]).length / g.length : 0;
      const allT = graded.filter(x => x.bannedAny !== undefined); const cleanAll = allT.length ? allT.filter(x => !x.bannedAny).length / allT.length : 0; const pts = f('bbOk') + f('closeOk') + (f('wordsOk') > 0 ? Math.min(f('wordsOk'), cleanAll) : 0); const kindPenalty = Math.min(1, kinds.size / 2);
      subs.values = { points: r2(pts * kindPenalty), max: 3, reason: `of ${g.length} ready screens: option BB = cs.br to 0.1 on ${g.filter(x => x.bbOk).length}; [data-close]+"close" exactly when cs.br.close on ${g.filter(x => x.closeOk).length}; no exact/solved/best/better/clearly and model label + [data-continuation] on ${g.filter(x => x.wordsOk).length}. Bad: ${g.filter(x => !(x.bbOk && x.closeOk && x.wordsOk)).slice(0, 3).map(x => x.kind + ': ' + (x.bbWhy || x.wordsWhy || 'close mismatch')).join(' | ') || 'none'}` }; }
    const { leg, legSkipped } = await legP;
    { const ok = leg.filter(x => !x.clip.length && !x.small.length && !x.taps.length && !x.overlap.length && x.n > 0 && x.bodyLook === x.look);
      subs.legibility = { points: r2(4 * ok.length / 10), max: 4, reason: `${ok.length}/10 (2 sizes x 5 looks) clean (no clipping/overlap, text >= 13 px, taps >= 44 px). ${legSkipped || ''} Bad: ${leg.filter(x => !ok.includes(x)).slice(0, 3).map(x => `${x.size} ${x.look}: ${[...x.clip, ...x.small.slice(0, 1), ...x.taps.slice(0, 1), ...x.overlap.slice(0, 1)].join(', ') || (x.n ? 'look not applied' : 'no new-hook elements visible')}`).join(' | ') || 'none'}`, legibility: leg }; }
    const points = Object.values(subs).reduce((s, x) => s + x.points, 0);
    return { points: r2(points), max: 15, subs, notes, raw: { screens: screens.map((s, i) => ({ kind: s.kind, live: s.live, graded: graded[i] })), seconds: Math.round((Date.now() - t0) / 1000), stub: !!opts.stub } };
  });
}
// in-page legibility scan over the new-hook elements + action row (430x932 / 390x844 with insets)
const LEGIB = () => {
  const vis = (e) => { for (let n = e; n && n.nodeType === 1; n = n.parentElement) { const c = getComputedStyle(n); if (c.display === 'none' || c.visibility === 'hidden' || +c.opacity < 0.05) return false; } const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1; };
  const nm = (e) => (e.id ? '#' + e.id : e.tagName.toLowerCase() + (typeof e.className === 'string' && e.className ? '.' + e.className.split(/\s+/)[0] : ''));
  const roots = [...document.querySelectorAll('[data-answer],[data-opt],[data-reason],[data-continuation]')].filter(vis);
  const small = [], taps = [], overlap = [];
  const leaves = new Set(); for (const r of roots) for (const e of [r, ...r.querySelectorAll('*')]) if (vis(e) && ![...e.childNodes].every(n => n.nodeType !== 3 || !n.textContent.trim())) leaves.add(e);
  for (const e of leaves) { const fs = parseFloat(getComputedStyle(e).fontSize); if (fs < 12.95) small.push(`${nm(e)} ${fs}px "${(e.innerText || '').trim().slice(0, 20)}"`); }
  const btns = new Set([...document.querySelectorAll('#actions button[data-a], #status .why-btn, #panelClose')].filter(vis)); for (const r of roots) for (const b of r.querySelectorAll('button,[role=button]')) if (vis(b)) btns.add(b);
  for (const b of btns) { const r = b.getBoundingClientRect(); if (r.width < 43.5 || r.height < 43.5) taps.push(`${nm(b)} ${Math.round(r.width)}x${Math.round(r.height)}`); }
  const ans = [...document.querySelectorAll('[data-answer]')].filter(vis).filter(e => !e.closest('#panel')); const act = [...document.querySelectorAll('#actions button[data-a]')].filter(vis);
  const hit = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
  for (const a of ans) for (const b of act) if (hit(a.getBoundingClientRect(), b.getBoundingClientRect())) overlap.push(`${nm(a)} overlaps ${nm(b)}`);
  const al = ans.map(e => e.getBoundingClientRect()); for (let i = 0; i < al.length; i++) for (let j = i + 1; j < al.length; j++) if (hit(al[i], al[j]) && !ans[i].contains(ans[j]) && !ans[j].contains(ans[i])) overlap.push('answer blocks overlap');
  return { n: roots.length, small: small.slice(0, 4), taps: taps.slice(0, 4), overlap: overlap.slice(0, 3), bodyLook: document.body.dataset.look || 'classic' };
};
if (process.argv[1] && process.argv[1].endsWith('cats/clarity.js')) {
  const a = process.argv, root = a.includes('--root') ? a[a.indexOf('--root') + 1] : process.cwd();
  const r = await run(root, { stub: a.includes('--stub') });
  const j = a.includes('--json') ? a[a.indexOf('--json') + 1] : null; if (j) (await import('fs')).writeFileSync(j, JSON.stringify(r, null, 1));
  console.log(JSON.stringify({ points: r.points, subs: Object.fromEntries(Object.entries(r.subs).map(([k, v]) => [k, [v.points, v.reason.slice(0, 220)]])), notes: r.notes, seconds: r.raw.seconds }, null, 1)); process.exit(0);
}
