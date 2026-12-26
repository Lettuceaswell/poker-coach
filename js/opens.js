// Gauge v14-pull, row M1 (tools/score/v14-pull/claims.md): when he opens the app, kept on the device so "does Home pull him back?"
// is measured, not guessed. One timestamp per open (cold start, or back to a visible app after 5+ min away). No UI, no network,
// never counts as play (backup.js PLAY_STORES says so). Capped at 3000 opens.
export const OPENS_KEY = 'pc-opens-v1';
const GAP = 5 * 60 * 1000, CAP = 3000;
const load = () => { try { const o = JSON.parse(globalThis.localStorage.getItem(OPENS_KEY)); if (o && Array.isArray(o.t)) return o; } catch { /* fresh */ } return { v: 1, t: [] }; };
export function noteOpen(now = Date.now()) {
  const o = load(), last = o.t[o.t.length - 1];
  if (last != null && now - last < GAP) return false;
  o.t.push(now); if (o.t.length > CAP) o.t = o.t.slice(-CAP);
  try { globalThis.localStorage.setItem(OPENS_KEY, JSON.stringify(o)); } catch { /* storage full: skip */ }
  return true;
}
// two devices' logs -> one (js/sync.js): every open kept once, in order
export function merge(a, b) {
  const t = (raw) => { try { const o = JSON.parse(raw); return o && Array.isArray(o.t) ? o.t : []; } catch { return []; } };
  return JSON.stringify({ v: 1, t: [...new Set([...t(a), ...t(b)])].sort((x, y) => x - y).slice(-CAP) });
}
// opens per local day over the last `days` days, and the median hours between opens (null with fewer than 2)
export function summary(days = 14, now = Date.now()) {
  const t = load().t.filter(x => now - x < days * 864e5), per = {};
  for (const x of t) { const d = new Date(x), k = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; per[k] = (per[k] || 0) + 1; }
  const gaps = t.slice(1).map((x, i) => (x - t[i]) / 36e5).sort((a, b) => a - b);
  return { opens: t.length, perDay: t.length / days, activeDays: Object.keys(per).length, medianGapH: gaps.length ? gaps[gaps.length >> 1] : null };
}
