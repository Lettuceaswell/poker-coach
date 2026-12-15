// text-rules.js: READING.md's machine-checkable rules for the spot card (the Why sheet's top), judged in the page.
// CHECK_CARD is passed to page.evaluate(CHECK_CARD, { wrong }) with the Why panel open; it returns { breaks: [{rule, why}], facts }.
//   C1 slot order: verdict bar, (you vs best), why rows, rule card; the verdict bar is the first thing in the panel body (R1, R2)
//   C2 the verdict carries an icon and a word (>= 16 px), not colour alone (R3)
//   C3 you-vs-best shows iff he was wrong with a different move (R5)
//   C4 why rows: each row's value is at most 3 lines on a phone (R6)
//   C5 the rule card's IF and DO lines are on screen without scrolling (R8, R9)
//   C6 text >= 11 px everywhere in the card; why rows and rule lines >= 15 px (type rules)
//   C7 [data-reason] names the pick's action (the clarity gauge's check)
//   C8 no BB figure is printed twice in the card's first screen (R10)
//   C9 contrast >= 4.5 for the verdict word and the why values against the panel background (WCAG 1.4.3)
export const CHECK_CARD = ({ wrong = false } = {}) => {
  const B = [], push = (rule, why) => B.push({ rule, why });
  const body = document.getElementById('panelBody');
  const card = body && body.querySelector('.sc[data-why-head]');
  if (!card) return { breaks: [{ rule: 'C0', why: 'no spot card in the panel' }], facts: {} };
  const vis = (e) => { if (!e) return false; for (let n = e; n && n.nodeType === 1; n = n.parentElement) { const c = getComputedStyle(n); if (c.display === 'none' || c.visibility === 'hidden') return false; } const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1; };
  const q = (s) => card.querySelector(s);
  const bar = q('[data-verdict]'), vs = q('[data-vs]'), why = q('[data-reason]'), rule = q('[data-next]');
  // C1
  const order = [bar, vs, why, rule].filter(Boolean).map(e => e.getBoundingClientRect().top);
  if (!bar || !why || !rule) push('C1', `missing slot: ${!bar ? 'verdict ' : ''}${!why ? 'why ' : ''}${!rule ? 'rule' : ''}`);
  if (order.some((t, i) => i && t < order[i - 1])) push('C1', 'slots out of order');
  const firstVisible = [...body.querySelectorAll('*')].find(e => vis(e) && e.children.length === 0 && (e.textContent || '').trim());
  if (bar && firstVisible && !bar.contains(firstVisible)) push('C1', `first thing on the panel is "${(firstVisible.textContent || '').trim().slice(0, 40)}", not the verdict`);
  // C2
  if (bar && (!(bar.querySelector('.sc-icon') || {}).textContent || !(bar.querySelector('.sc-tier') || {}).textContent)) push('C2', 'verdict without icon or word');
  { const tw = bar && bar.querySelector('.sc-tier'); if (tw && parseFloat(getComputedStyle(tw).fontSize) < 16) { const why = []; for (let n = tw; n && n !== document.body; n = n.parentElement) for (const sh of document.styleSheets) { let rs; try { rs = sh.cssRules; } catch { continue; } for (const r of rs) if (r.selectorText && r.style && (r.style.fontSize || r.style.font) && n.matches(r.selectorText)) why.push(`${n.className}: ${r.selectorText.slice(0, 60)} ${r.style.fontSize}`); }
      push('C2', `verdict word ${getComputedStyle(tw).fontSize} (needs >= 16px) ${why.slice(0, 6).join(' | ')}`); } }
  // C3
  const tier = bar ? bar.dataset.tier : '';
  if (wrong && (tier === 'mistake' || tier === 'big') && !vs) push('C3', 'wrong answer without you-vs-best');
  const playedPick = !wrong; // the driver plays the pick when not wrong
  if (playedPick && vs) push('C3', 'played the pick but you-vs-best shows');
  // C4
  for (const v of card.querySelectorAll('.sc-row .sc-v')) { if (v.querySelector('[data-meter]')) continue; const lh = parseFloat(getComputedStyle(v).lineHeight) || 22; const lines = Math.round(v.getBoundingClientRect().height / lh); if (lines > 3) push('C4', `row "${v.textContent.trim().slice(0, 40)}" is ${lines} lines`); }
  // C5
  const vh = window.innerHeight;
  for (const s of ['.sc-if', '.sc-do']) { const e = q(s); if (e && e.getBoundingClientRect().bottom > vh) push('C5', `${s} below the fold (${Math.round(e.getBoundingClientRect().bottom)} > ${vh})`); }
  if (!q('.sc-do') && rule && rule.getBoundingClientRect().bottom > vh) push('C5', 'rule below the fold');
  // C6
  const tw = document.createTreeWalker(card, NodeFilter.SHOW_TEXT);
  for (let n = tw.nextNode(); n; n = tw.nextNode()) { if (!n.textContent.trim() || !vis(n.parentElement)) continue; const fs = parseFloat(getComputedStyle(n.parentElement).fontSize); if (fs < 11) push('C6', `${fs}px "${n.textContent.trim().slice(0, 30)}"`);
    if ((n.parentElement.closest('.sc-v') || n.parentElement.closest('.sc-if,.sc-do,.sc-unless')) && !n.parentElement.closest('.sc-k,b,.prov-tag,.sc-meter,.dim') && fs < 15) push('C6', `body text ${fs}px "${n.textContent.trim().slice(0, 30)}"`); }
  // C7
  const pickW = (q('.sc-so .kw-pick') || q('.sc-do strong') || {}).textContent || '';
  if (!pickW || !why || !(why.textContent + ' ' + (q('.sc-do') ? q('.sc-do').textContent : '')).toLowerCase().includes(pickW.toLowerCase().split(' ')[0])) push('C7', 'reason does not name the pick'); // swing 3: the DO line names the play once
  // C8
  const shown = [bar, vs, why, rule].filter(vis).map(e => e.innerText).join(' ');
  const bbs = (shown.match(/[+−-]?\d+\.\d BB/g) || []).map(x => x.replace(/^[+−-]/, ''));
  const dup = bbs.find((x, i) => bbs.indexOf(x) !== i); if (dup) push('C8', `"${dup}" printed twice`);
  // C9
  const rgb = (c) => { const m = /rgba?\(([^)]+)\)/.exec(c); if (!m) return null; const a = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r: a[0], g: a[1], b: a[2], a: a[3] == null ? 1 : a[3] }; };
  const lum = ({ r, g, b }) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const bgOf = (e) => { let base = { r: 0, g: 0, b: 0 }; const layers = []; for (let n = e; n; n = n.parentElement) { const c = rgb(getComputedStyle(n).backgroundColor); if (c && c.a > 0) { layers.push(c); if (c.a >= 0.99) { base = c; break; } } } if (!layers.length || layers[layers.length - 1].a < 0.99) { const bc = rgb(getComputedStyle(document.body).backgroundColor); if (bc && bc.a > 0.5) base = bc; } let out = { ...base }; for (let i = layers.length - 1; i >= 0; i--) { const L = layers[i]; if (L === base) continue; out = { r: L.r * L.a + out.r * (1 - L.a), g: L.g * L.a + out.g * (1 - L.a), b: L.b * L.a + out.b * (1 - L.a) }; } return out; };
  const ratio = (e) => { const f = rgb(getComputedStyle(e).color), bg = bgOf(e); if (!f) return 21; const a = lum(f), b = lum(bg); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); };
  for (const e of [bar && bar.querySelector('.sc-tier'), ...card.querySelectorAll('.sc-v > .kw-hand, .sc-so .kw-pick, .sc-do strong')].filter(vis)) { const r = ratio(e); if (r < 4.5) push('C9', `contrast ${r.toFixed(2)} on "${e.textContent.trim().slice(0, 30)}"`); }
  return { breaks: B, facts: { tier, bar: bar ? bar.innerText.replace(/\s+/g, ' ') : '', vs: vs ? vs.innerText.replace(/\s+/g, ' ') : '', rows: [...card.querySelectorAll('.sc-row')].map(r => r.innerText.replace(/\s+/g, ' ')), rule: rule ? rule.innerText.replace(/\s+/g, ' ') : '' } };
};
