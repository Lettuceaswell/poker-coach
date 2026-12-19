// replay pc-rating-v1 log with js/rating.js (the app's own Glicko-2), given an ok-flag override map
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '../../../../..');
const RT = await import(path.join(root, 'js/rating.js'));
const SR = JSON.parse(fs.readFileSync(path.join(root, 'data/spot-ratings.json'), 'utf8')).sets;
export function replay(log, flip = new Set()) {
  let cur = { ...RT.START, day: log[0].day, n: 0 }; const out = [];
  for (const e of log) {
    const sid = String(e.id).replace(/^ck/, ''), set = /^ck/.test(String(e.id)) ? 'checkup' : 'drills';
    const sp = SR[set][sid]; if (!sp) throw new Error('no spot ' + e.id + ' ' + set);
    const ok = flip.has(String(e.id)) ? !e.ok : e.ok;
    const nx = RT.rateOne(cur, sp, ok ? 1 : 0, Math.max(0, e.day - cur.day));
    out.push({ ...e, ok, r0: +cur.r.toFixed(1), r1: +nx.r.toFixed(1), rd: +nx.rd.toFixed(1), sr: Math.round(sp.r) });
    cur = { ...nx, day: e.day, n: cur.n + 1 };
  }
  return { log: out, table: cur };
}
if (process.argv[2] === 'test') {
  const s = JSON.parse(fs.readFileSync(path.join(root, 'tools/score/v13-face/returning-store.json'), 'utf8'));
  const r = JSON.parse(s['pc-rating-v1']); const x = replay(r.log, new Set(process.argv.slice(3)));
  console.log(x.table, r.table); console.log(x.log.map(e => `${e.id}:${e.ok ? 'Y' : 'n'}:${Math.round(e.r1)}`).join(' '));
}
