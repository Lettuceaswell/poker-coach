// Returning regulars done bar (research/bot-plans-2026-12-15.md §1): >=60% regulars, type mix within 3 pts of CLUB_WEIGHTS,
// identity stable across reloads. node tools/roster-test.js
import { clubSeat, getRoster, ROSTER_KEY } from '../js/roster.js';
import { CLUB_WEIGHTS } from '../js/bots.js';
const mem = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }; };
const st = mem(); let fails = 0;
const ok = (c, msg) => { console.log((c ? 'PASS ' : 'FAIL ') + msg); if (!c) fails++; };
let seats = 0, regs = 0; const types = {};
for (let s = 0; s < 400; s++) { const taken = new Set(['You']); for (let i = 0; i < 7; i++) { const b = clubSeat(taken, { storage: st, today: 'd' + s }); seats++; if (b.regular) regs++; types[b.persona] = (types[b.persona] || 0) + 1; } }
ok(regs / seats >= 0.6, `regulars ${(100 * regs / seats).toFixed(1)}% of seats`);
for (const [k, w] of Object.entries(CLUB_WEIGHTS)) { const sh = (types[k] || 0) / seats; ok(Math.abs(sh - w) <= 0.03, `${k} ${(100 * sh).toFixed(1)}% vs ${100 * w}%`); }
const a = JSON.parse(st.getItem(ROSTER_KEY)), b = getRoster(st);
ok(JSON.stringify(a.players.map(p => [p.name, p.persona, p.life])) === JSON.stringify(b.players.map(p => [p.name, p.persona, p.life])), 'roster identical after reload');
ok(new Set(a.players.map(p => p.name)).size === 40, '40 unique regulars');
const t = new Set(['You']); const names = Array.from({ length: 7 }, () => clubSeat(t, { storage: st }).name);
ok(new Set(names).size === 7, 'no duplicate names at one table');
process.exit(fails ? 1 : 0);
