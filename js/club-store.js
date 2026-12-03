// ClubWPT record store (pc-club-v1). Hands, decisions and leaks made at the ClubWPT table live here, never in
// poker-coach-history-v1, so the 6-max Progress numbers, leak list, leak-closed state and Today never see them.
// Shape: {v:1, hands:[<hand with mode:'clubwpt' and decisions each carrying mode + answerKind>], leaks:{<key>:{...,mode}}, live:null|hand}
// The pc- prefix means "Back up my play" includes it. Chances for ClubWPT are in pc-chances-club-v1 (chances.js).
export const KEY = 'pc-club-v1';
export const MAX_HANDS = 400;
const fresh = () => ({ v: 1, hands: [], leaks: {}, live: null });
let store = null;
export function load() {
  if (store) return store;
  let raw = null;
  try { raw = localStorage.getItem(KEY); } catch { /* no storage */ }
  if (raw) {
    try { const o = JSON.parse(raw); if (o && o.v === 1 && Array.isArray(o.hands)) return (store = { live: null, leaks: {}, ...o }); } catch { /* fall through */ }
    try { localStorage.setItem(KEY + '-corrupt', raw); } catch { /* ignore */ }
  }
  return (store = fresh());
}
export function persist() {
  const s = load();
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { s.hands = s.hands.slice(-150); }
}
export const reset = () => { store = null; };   // re-read from storage (tests, restore)
export const hands = () => load().hands;
export const leaks = () => load().leaks;
export function addLeak(leak) {
  const s = load(), L = s.leaks[leak.key] || { key: leak.key, label: leak.label, mode: 'clubwpt', n: 0, cost: 0, ev: 0, last: 0 };
  L.n++; L.cost += leak.cost; if (leak.ev) L.ev += leak.ev; L.last = Date.now();
  s.leaks[leak.key] = L; persist();
}
export function topLeaks(n = 5) { return Object.values(load().leaks).sort((a, b) => (b.ev || b.cost) - (a.ev || a.cost)).slice(0, n); }
