// Clarity (10): ClubWPT answer screens name Balanced vs "vs this table"; Why diff plain words + consistent direction; green only on the table pick.
import { screenVetoes } from '../vetoes.js';
import { Checks, sec, SIZES, newPage, closePage, selectTable, startPlay, playHands, callPolicy, sleep, tap, isVis, waitHero, act, handOver } from '../lib.js';
export const DEFS = [['clarity.labels', 4], ['clarity.why-diff', 3], ['clarity.green', 3]];
const JARGON = /\b(GTO|EV|MDF|SPR|NashConv|regret|equilibrium|solver|node|combos?|polari[sz]ed|range advantage|frequenc(?:y|ies)|exploit(?:ative)?|indifferent|MCCFR)\b/i;
// in-page: describes every visible [data-answer] block on the current screen
const SCAN = () => {
  const vis = (e) => { for (let n = e; n && n.nodeType === 1; n = n.parentElement) { const c = getComputedStyle(n); if (c.display === 'none' || c.visibility === 'hidden' || +c.opacity < 0.05) return false; } const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1; };
  const hsl = (c) => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const [r, g, b, a = 1] = m[1].split(/[ ,\/]+/).filter(Boolean).map(Number); if (a < 0.15) return null; const R = r / 255, G = g / 255, B = b / 255, mx = Math.max(R, G, B), mn = Math.min(R, G, B), l = (mx + mn) / 2, d = mx - mn; if (!d) return { h: 0, s: 0, l }; const s = d / (1 - Math.abs(2 * l - 1)); let h = mx === R ? ((G - B) / d) % 6 : mx === G ? (B - R) / d + 2 : (R - G) / d + 4; return { h: (h * 60 + 360) % 360, s, l }; };
  const green = (c) => { const x = hsl(c); return !!x && x.h >= 90 && x.h <= 160 && x.s > 0.35 && x.l >= 0.2 && x.l <= 0.8; };
  const anyGreen = (root) => [root, ...root.querySelectorAll('*')].filter(vis).some(e => { const cs = getComputedStyle(e); return ([...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && green(cs.color)) || green(cs.backgroundColor) || (parseFloat(cs.borderTopWidth) > 0 && green(cs.borderTopColor)); });
  const rows = (b) => [...b.querySelectorAll('.mixrow')].map(r => { const m = (r.innerText || '').replace(/\s+/g, ' ').trim().match(/^(.*?)\s+(\d+)\s*%/); return m ? { a: m[1], f: +m[2] } : null; }).filter(Boolean);
  const T = [...document.querySelectorAll('[data-answer="table"]')].find(vis), Bl = [...document.querySelectorAll('[data-answer="balanced"]')].find(vis);
  const w = [...document.querySelectorAll('[data-why-diff]')].find(vis);
  const pickT = T && (T.querySelector('.mixrow.pick, b.picked')), pickB = Bl && Bl.querySelector('[data-pick]');
  return { has: !!(T || Bl), table: !!T, balanced: !!Bl, tLabel: T ? /vs this table/i.test(T.innerText) : false, bLabel: Bl ? /Balanced/.test(Bl.innerText) : false,
    tRows: T ? rows(T) : [], bRows: Bl ? rows(Bl) : [], why: w ? { text: w.innerText.trim(), dir: w.dataset.dir || '' } : null,
    tPickGreen: pickT ? green(getComputedStyle(pickT).color) || green(getComputedStyle(pickT).backgroundColor) || [...pickT.querySelectorAll('*')].some(e => green(getComputedStyle(e).color) || green(getComputedStyle(e).backgroundColor)) || green(getComputedStyle(pickT).borderTopColor) : null,
    bGreen: Bl ? anyGreen(Bl) : null, bPickWhite: pickB ? (() => { const x = hsl(getComputedStyle(pickB).color); return !x || (x.l >= 0.8 && x.s < 0.2); })() : null };
};
const dirOf = (t, b) => { const sum = (r, re) => r.filter(x => re.test(x.a)).reduce((s, x) => s + x.f, 0); const d = { raise: sum(t, /raise|bet|all.?in/i) - sum(b, /raise|bet|all.?in/i), call: sum(t, /call|check/i) - sum(b, /call|check/i), fold: sum(t, /fold/i) - sum(b, /fold/i) }; const k = Object.keys(d).sort((x, y) => Math.abs(d[y]) - Math.abs(d[x]))[0]; return Math.abs(d[k]) < 10 ? 'same' : (d[k] > 0 ? 'more-' : 'less-') + k; };
export async function run(env) {
  const cs = Checks('clarity', DEFS); const screens = [];
  await sec(cs, DEFS.map(d => d[0]), async () => {
    const note = async (p, name) => { await sleep(250); const s = await p.evaluate(`(${SCAN})()`); screens.push({ name, ...s }); const lab = (p.__size.phone ? 'phone ' : 'desktop ') + 'ClubWPT ' + name; await screenVetoes(env, p, lab, true); if (s.bGreen) env.sink.push({ kind: 'green', label: lab, issue: 'green inside [data-answer=balanced]' }); return s; };
    // phone session: coach always -> table status line; coach panel; review; drills
    let p = await newPage(env, { size: SIZES[1], seed: 2468, settings: { coach: 'always', calibration: false, orbitReview: true } });
    try {
      const s = await selectTable(p, 'clubwpt', 8); if (!s.ok) return cs.zero(DEFS.map(d => d[0]), 'ClubWPT not selectable: ' + s.reason);
      await startPlay(p);
      for (let i = 0; i < 4; i++) { const b = await waitHero(p, 12000); if (!b) break; if (i === 0 || i === 3) await note(p, 'coach line (table)'); if (i === 1) { await p.evaluate(() => (document.querySelector('#status .coach') || document.getElementById('heroBox'))?.click()); await sleep(500); if (await p.evaluate(() => document.getElementById('panel')?.classList.contains('on'))) { await note(p, 'coach panel'); await p.click('#panelClose').catch(() => {}); } } await act(p, callPolicy); }
      await playHands(p, 8, callPolicy);
      if (await p.evaluate(() => document.getElementById('panel')?.classList.contains('on'))) await note(p, 'review step (auto)');
      else { for (const sel of ['#menuReview', '#menuHands']) { await p.click('#backBtn').catch(() => {}); await sleep(300); if (await isVis(p, sel)) { await tap(p, sel); await sleep(500); const q = await note(p, 'review step (' + sel + ')'); if (q.has) break; } } }
      await p.click('#panelClose').catch(() => {}); await p.click('#backBtn').catch(() => {}); await sleep(300);
      if (await isVis(p, '#modeDrills')) { await tap(p, '#modeDrills'); await sleep(600); const b = await p.$('.drill-acts button, .drill button[data-i]'); if (b) { await b.click().catch(() => {}); await sleep(400); } await note(p, 'drill reveal'); }
    } finally { await closePage(p); }
    // desktop desk pane
    p = await newPage(env, { size: SIZES[2], seed: 2469, settings: { coach: 'always', calibration: false } });
    try {
      const s = await selectTable(p, 'clubwpt', 8); if (s.ok) { await startPlay(p); for (let i = 0; i < 2; i++) { await waitHero(p, 12000); await sleep(400); if (i === 1) await note(p, 'desk pane'); await act(p, callPolicy); } }
    } finally { await closePage(p); }
    env.clubScreens = screens.map(x => x.name);
    const reached = screens.filter(x => x.has); const full = reached.filter(x => x.table && x.balanced && x.tLabel && x.bLabel);
    cs.set('clarity.labels', reached.length === 0 ? 0 : 4 * (full.length / reached.length) * Math.min(1, new Set(reached.map(x => x.name.split(' (')[0])).size / 3), `${full.length}/${reached.length} reached answer screens have both [data-answer=table] "vs this table" and [data-answer=balanced] "Balanced" (points scaled by distinct screen kinds reached, 3 needed for full): ${screens.map(x => x.name + (x.has ? (x.table && x.balanced && x.tLabel && x.bLabel ? ' ok' : ' PARTIAL') : ' none')).join('; ')}`);
    const whys = reached.filter(x => x.why);
    if (!whys.length) cs.set('clarity.why-diff', 0, 'no [data-why-diff] seen on any answer screen');
    else { const good = whys.filter(x => !JARGON.test(x.why.text) && x.why.dir === dirOf(x.tRows, x.bRows) && /^(more|less)-(raise|call|fold)$|^same$/.test(x.why.dir)); cs.set('clarity.why-diff', 3 * good.length / whys.length, `${good.length}/${whys.length} Why-diff lines plain (no jargon) with data-dir matching the mixes. Bad: ${whys.filter(x => !good.includes(x)).slice(0, 2).map(x => `"${x.why.text.slice(0, 50)}" dir=${x.why.dir} expected=${dirOf(x.tRows, x.bRows)}${JARGON.test(x.why.text) ? ' jargon:' + x.why.text.match(JARGON)[0] : ''}`).join(' | ') || 'none'}`); }
    const gs = reached.filter(x => x.table && x.balanced);
    if (!gs.length) cs.set('clarity.green', 0, 'no screen with both blocks to check colours on');
    else { const good = gs.filter(x => x.tPickGreen === true && x.bGreen === false && x.bPickWhite !== false); cs.set('clarity.green', 3 * good.length / gs.length, `${good.length}/${gs.length} screens: table pick green by computed colour, nothing green inside the Balanced block, Balanced pick white. Bad: ${gs.filter(x => !good.includes(x)).slice(0, 3).map(x => `${x.name}: tPickGreen=${x.tPickGreen} bGreen=${x.bGreen} bPickWhite=${x.bPickWhite}`).join(' | ') || 'none'}`); }
  });
  const l = cs.list(); l[0].raw = { screens: screens.map(x => ({ name: x.name, has: x.has, table: x.table, balanced: x.balanced, why: x.why })) }; return l;
}
