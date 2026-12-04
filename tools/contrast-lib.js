// Shared WCAG contrast probe for run-8 browser tests. Usage: const bad = await page.evaluate(CONTRAST_FN, selector);
// Checks every visible text element under `selector` (>= 4.5:1, or >= 3:1 for large text) against its effective background.
export const CONTRAST_FN = (sel) => {
  const parse = (c) => { const m = c.match(/[\d.]+/g); return m ? m.map(Number) : [0, 0, 0, 0]; };
  const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  const lum = (r, g, b) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  const bgOf = (el) => { const stack = []; for (let e = el; e; e = e.parentElement) { const c = parse(getComputedStyle(e).backgroundColor); if (c.length < 4) c.push(1); if (c[3] > 0) stack.push(c); if (c[3] >= 1) break; } stack.reverse(); let cur = stack.length && stack[0][3] >= 1 ? stack.shift().slice(0, 3) : [0, 0, 0]; for (const c of stack) cur = [0, 1, 2].map(i => c[i] * c[3] + cur[i] * (1 - c[3])); return cur; };
  const out = [], seen = new Set();
  for (const root of document.querySelectorAll(sel)) for (const e of [root, ...root.querySelectorAll('*')]) {
    if (!([...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()))) continue;
    const r = e.getBoundingClientRect(), c = getComputedStyle(e);
    if (((el) => { for (let x = el; x; x = x.parentElement) { const cs = getComputedStyle(x); if (cs.backgroundImage !== 'none') return true; if (parse(cs.backgroundColor)[3] === undefined ? true : parse(cs.backgroundColor)[3] >= 1) return false; } return false; })(e)) continue; // gradient/image fills: ratio not computable here
    if (r.width < 2 || r.height < 2 || c.visibility === 'hidden' || c.display === 'none' || +c.opacity === 0) continue;
    const fg = parse(c.color), bg = bgOf(e), a = fg.length > 3 ? fg[3] : 1, f = [0, 1, 2].map(i => fg[i] * a + bg[i] * (1 - a));
    const L1 = lum(...f), L2 = lum(...bg), ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
    const big = parseFloat(c.fontSize) >= 24 || (parseFloat(c.fontSize) >= 18.66 && +c.fontWeight >= 700);
    if (ratio < (big ? 3 : 4.5)) { const k = e.tagName + '.' + e.className; if (!seen.has(k)) { seen.add(k); out.push(`${k} ${ratio.toFixed(2)}:1 "${(e.innerText || '').slice(0, 16)}"`); } }
  }
  return out;
};
