// GD-25/GD-26: the solving streak. Two missed days a week are free, the count is only solved days, and "this week" starts on Monday.
// node tools/streak-test.mjs
const mem = {}; globalThis.localStorage = { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; } };
const DC = await import('../js/drill-coach.js');
import fs from 'fs';
const src = fs.readFileSync(new URL('../js/drill-coach.js', import.meta.url), 'utf8');
const key = (src.match(/function loadDays\(\)[\s\S]*?getItem\(([^)]+)\)/) || [])[1];
const K = /^['"]/.test(key) ? key.slice(1, -1) : (src.match(new RegExp(`const ${key} = '([^']+)'`)) || [])[1];
let bad = 0; const ok = (c, m) => { console.log(`${c ? 'ok  ' : 'FAIL'} ${m}`); if (!c) bad++; };
if (!K) { console.log('FAIL no day store key found'); process.exit(1); }
const at = (s) => new Date(s + 'T12:00:00').getTime();
const run = (days, now) => { mem[K] = JSON.stringify({ days }); return [DC.streakDays(at(now)), DC.weekDays(at(now))].join('/'); };
const eq = (days, now, want, m) => { const g = run(days, now); ok(g === want, `${m}: ${g} (want ${want})`); };
// 2026-12-14 is a Monday
eq([], '2026-12-16', '0/0', 'no days');
eq(['2026-12-14', '2026-12-15', '2026-12-16'], '2026-12-16', '3/3', 'three days running');
eq(['2026-12-14', '2026-12-15'], '2026-12-16', '2/2', 'today is not missed yet');
eq(['2026-12-14', '2026-12-17'], '2026-12-17', '2/2', 'two missed days are free, and add nothing');
eq(['2026-12-14', '2026-12-18'], '2026-12-18', '1/2', 'a third missed day in the week ends the run');
eq(['2026-12-18', '2026-12-23'], '2026-12-23', '2/1', 'the free days are per week: Sat, Sun then Mon, Tue');
eq(['2026-12-15', '2026-12-16'], '2026-12-25', '0/0', 'a long gap ends it');
eq(['2026-10-31', '2026-11-01', '2026-11-02'], '2026-11-02', '3/1', 'a clock change skips no day');
process.exit(bad ? 1 : 0);
