// Gauge v25-session, the readings (tools/score/v25-session/claims.md). node tools/session-report.mjs [profile.json] [--json]
// Reads the synced profile on this PC; prints each reading with how much data it still needs. Never writes.
import fs from 'node:fs';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
const pct = (a, b) => (b ? Math.round(100 * a / b) : null);
const STOPS = ['home', 'set-end', 'hand-end'];
export const FROM = 180;
const day = (t) => new Date(t).toDateString();
export function read(log, opens = []) {
  const S = log.s.filter(x => !x.cut), dec = (x) => x.e.filter(e => e[0] === 'd' || e[0] === 't'), ok = (e) => (e[0] === 'd' ? e[3] : e[2]);
  const played = S.filter(x => dec(x).length), all = played.flatMap(dec), out = {};
  const exits = {}; for (const x of played) { const k = `${x.x.s || '?'}: ${x.x.p || '?'}`; exits[k] = (exits[k] || 0) + 1; }
  out.S1 = { n: played.length, need: 30, designedPct: pct(played.filter(x => STOPS.includes(x.x.p)).length, played.length), exits };
  out.S2 = { n: played.length, need: 30, endsOnMissPct: pct(played.filter(x => !ok(dec(x).at(-1))).length, played.length), missPct: pct(all.filter(e => !ok(e)).length, all.length) };
  // four cells, and the loss per decision in the next hand of the same session
  const cells = {}; for (const k of ['right-won', 'right-lost', 'wrong-won', 'wrong-lost']) cells[k] = { n: 0, next: [], ended: 0 };
  for (const x of S) {
    const hs = x.e.map((e, i) => ({ e, i })).filter(o => o.e[0] === 'h').sort((a, b) => a.e[5] - b.e[5]);
    hs.forEach(({ e }, k) => {
      if (e[2] == null || !e[3]) return;
      const c = cells[`${e[2] ? 'right' : 'wrong'}-${e[3] > 0 ? 'won' : 'lost'}`], nx = hs[k + 1]; c.n++;
      if (!nx) c.ended++; else if (nx.e[2] != null) { let j = nx.i - 1, n = 0; while (j >= 0 && x.e[j][0] === 't') { n++; j--; } c.next.push(nx.e[4] / Math.max(1, n)); }
    });
  }
  out.S3 = Object.fromEntries(Object.entries(cells).map(([k, c]) => [k, { n: c.n, need: 20, nextLossPerDecision: c.next.length ? +mean(c.next).toFixed(2) : null, nextN: c.next.length, endedPct: pct(c.ended, c.n) }]));
  // read or skimmed Why on a miss -> the next first-sight answer on that leak
  const seq = S.flatMap(x => x.e.map(e => ({ e }))), why = { read: [0, 0], skimmed: [0, 0] };
  seq.forEach(({ e }, i) => {
    if (e[0] !== 'w' || !e[5] || !e[6]) return;
    const nx = seq.slice(i + 1).find(o => o.e[0] === 'd' && o.e[5] === e[6] && o.e[6]); if (!nx) return;
    const w = why[e[3] >= e[2] / 4 ? 'read' : 'skimmed']; w[0]++; if (!nx.e[3]) w[1]++;
  });
  out.S4 = Object.fromEntries(Object.entries(why).map(([k, [n, m]]) => [k, { n, need: 25, missAgainPct: pct(m, n) }]));
  const lat = {}; for (const x of S) for (const k in x.lat) { const L = lat[k] || (lat[k] = [0, 0, 0, 0, 0, 0]); x.lat[k].forEach((v, i) => { L[i] = i === 5 ? Math.max(L[i], v) : L[i] + v; }); }
  out.S5 = Object.fromEntries(Object.entries(lat).map(([k, L]) => [k, { n: L[0], need: 100, over100Pct: pct(L[2], L[0]), over200Pct: pct(L[3], L[0]), worstMs: L[5] }]));
  const blocks = []; for (const e of all) { const b = Math.floor(e[1] / 300), c = blocks[b] || (blocks[b] = { n: 0, ok: 0 }); c.n++; c.ok += ok(e); }
  out.S6 = Object.fromEntries(Object.entries(blocks).map(([b, c]) => [`${b * 5}-${b * 5 + 5} min`, { n: c.n, need: 20, rightPct: pct(c.ok, c.n) }]));
  const xs = played.map(x => x.a - x.id), ys = played.map(x => mean(dec(x).map(ok))), mx = mean(xs), my = mean(ys);
  const sxy = xs.reduce((a, x, i) => a + (x - mx) * (ys[i] - my), 0), sx = Math.sqrt(xs.reduce((a, x) => a + (x - mx) ** 2, 0)), sy = Math.sqrt(ys.reduce((a, y) => a + (y - my) ** 2, 0));
  out.S7 = { n: played.length, need: 30, corr: sx && sy ? +(sxy / sx / sy).toFixed(2) : null };
  const cont = S.flatMap(x => { const i = x.e.findIndex(e => e[0] === 'u' && e[2] === 'today' && e[3]); return i < 0 ? [] : [x.e.slice(i + 1).filter(e => e[0] === 'd' || e[0] === 't').length]; });
  out.continuation = { sessions: cont.length, meanDecisionsAfter: cont.length ? +mean(cont).toFixed(1) : null };
  // opens before the log existed can't say whether he played: count only days the log covers
  const from = S.length ? S[0].id : Infinity, opened = new Set([...opens.filter(t => t >= from), ...S.map(x => x.id)].map(day)), earned = new Set(played.map(x => day(x.id)));
  out.days = { opened: opened.size, withDecisions: earned.size };
  return out;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const file = process.argv.slice(2).find(a => !a.startsWith('--')) || os.homedir() + '/.local/share/poker-sync/profiles/lettuceaswell/current.json';
  const st = JSON.parse(fs.readFileSync(file)).stores, j = (k) => JSON.parse(st[k] || 'null');
  const log = j('pc-sess-v1');
  if (!log) { console.log('No session log in this profile yet: it starts with v179 and arrives with the next synced play.'); process.exit(0); }
  const kept = { ...log, s: log.s.filter(x => (x.av || 0) >= FROM) }; // the screens changed in v180 (claims.md, Rulings)
  if (!kept.s.length) { console.log(`No sessions on v${FROM} or later yet (${log.s.length} older ones are left out).`); process.exit(0); }
  const r = read(kept, j('pc-opens-v1')?.t);
  console.log(process.argv.includes('--json') ? JSON.stringify(r) : JSON.stringify(r, null, 1).replace(/[{}",]/g, '').replace(/\n\s*\n/g, '\n'));
}
