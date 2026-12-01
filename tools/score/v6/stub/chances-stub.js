// THROWAWAY conformance stub (not hashed): minimal js/chances.js for the stub copy. Counts unassisted decisions from history.
import * as H from './history.js';
const match = (key) => (d) => key.startsWith('UTG') ? d.pos === 'UTG' && d.street === 'preflop' : key.startsWith('BB') ? d.pos === 'BB' && d.street === 'preflop' : key.startsWith('flop') ? d.street === 'flop' && d.facing : false;
const decs = () => H.history.hands.flatMap(h => h.decisions || []);
export function accuracy(key, { lastN } = {}) { let l = decs().filter(match(key)).filter(d => !d.assisted); if (lastN) l = l.slice(-lastN); const c = l.filter(d => !d.leak).length; return { chances: l.length, correct: c, pct: l.length ? Math.round(100 * c / l.length) : null }; }
export function beforeNow(key, n = 20) { const l = decs().filter(match(key)).filter(d => !d.assisted), pc = (a) => a.length ? Math.round(100 * a.filter(d => !d.leak).length / a.length) : null; return { before: { pct: pc(l.slice(0, n)), n: Math.min(n, l.length) }, now: { pct: pc(l.slice(-n)), n: Math.min(n, l.length) } }; }
export const recordLive = () => {}; export const recordDrill = () => {};
export function summary() { const o = {}; for (const k of ['UTG first in|too loose', 'BB vs open|too tight', 'flop facing a bet|too loose']) o[k] = accuracy(k); return o; }
