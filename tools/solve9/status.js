// Progress block for tools/solve9/STATUS.md (between the PROGRESS markers): solved / accepted / rejected per line,
// rate, ETA to the end of the plan prefix that fits the night. Run after tools/solve9/accept.js.
//   node tools/solve9/status.js
import fs from 'node:fs';
const ROOT = new URL('../../', import.meta.url).pathname;
const man = fs.existsSync(ROOT + 'data/club-flop-lib/manifest.json') ? JSON.parse(fs.readFileSync(ROOT + 'data/club-flop-lib/manifest.json', 'utf8')) : { lines: {}, files: {} };
// run.log keeps every night; count only this manifest's spec (from its first runner start on).
let log = fs.existsSync(ROOT + 'tools/solve9/run.log') ? fs.readFileSync(ROOT + 'tools/solve9/run.log', 'utf8').trim().split('\n') : [];
{ const i = log.findIndex(l => man.spec8 && l.includes(' start commit ') && l.includes(' spec ' + man.spec8)); if (i >= 0) log = log.slice(i); }
const [EH, EM] = (process.argv.includes('--deadline') ? process.argv[process.argv.indexOf('--deadline') + 1] : '06:00').split(':').map(Number); // rake-night: 06:00 (solve9: 04:40)
const rej = fs.existsSync(ROOT + 'tools/solve9/rejects.json') ? JSON.parse(fs.readFileSync(ROOT + 'tools/solve9/rejects.json', 'utf8')) : {};
const plan = JSON.parse(fs.readFileSync(ROOT + 'tools/solve9/plan.json', 'utf8'));
const solved = log.filter(l => / exploit [\d.]+% \(/.test(l));
const fails = log.filter(l => / fail /.test(l));
const t = solved.map(l => Date.parse(l.slice(0, 24)));
const first = Date.parse((log.find(l => / start commit/.test(l)) || '').slice(0, 24));
const now = Date.now(), end = new Date(); end.setHours(EH, EM, 0, 0); if (end < now - 6 * 3600e3) end.setDate(end.getDate() + 1);
const recent = t.filter(x => x > now - 30 * 60e3).length, perMin = recent / Math.min(30, Math.max(1, (now - first) / 60e3));
const ex = solved.map(l => +l.match(/exploit ([\d.]+)%/)[1]), secs = solved.map(l => +l.match(/ (\d+)s it/)[1]);
const avg = a => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
const per = {}; for (const L of plan.lines) per[L.line] = { share: L.share, acc: 0, rej: 0 };
for (const L of Object.values(man.lines)) if (per[L.line]) per[L.line].acc = Object.keys(L.files).length;
for (const r of Object.keys(rej)) { const l = r.split('/')[1]; if (per[l]) per[l].rej++; }
// expected exact-hit share for the hero at a ClubWPT table: sum over lines of share x (raw-flop weight covered / 22100)
const W = new Map(plan.jobs.map(j => [j.line + '/' + j.flop, j.w]));
let hit = 0; for (const L of Object.values(man.lines)) { const share = plan.lines.find(x => x.line === L.line)?.share || 0; let w = 0; for (const f of Object.keys(L.files)) w += W.get(L.line + '/' + f) || 0; hit += share * w / 22100; }
const rows = Object.entries(per).sort((a, b) => b[1].share - a[1].share).map(([l, v]) => `| ${l} | ${(100 * v.share).toFixed(1)}% | ${v.acc} | ${v.rej} |`).join('\n');
const block = `<!-- PROGRESS -->
Updated ${new Date().toString().slice(0, 24)} (auto, tools/solve9/status.js)
- Solved files: ${solved.length} (${fails.length} solver failures), accepted ${man.accepted ?? 0}, rejected ${man.rejected ?? 0}
- Mean seconds/flop ${avg(secs).toFixed(0)}, mean exploitability ${avg(ex).toFixed(3)}% of pot, max ${ex.length ? Math.max(...ex).toFixed(3) : '-'}%
- Rate last 30 min: ${perMin.toFixed(1)} flops/min; at that rate ~${Math.round(perMin * Math.max(0, end - now) / 60e3)} more by ${EH}:${String(EM).padStart(2, '0')} (total ~${solved.length + Math.round(perMin * Math.max(0, end - now) / 60e3)})
- Expected exact-hit share of hero heads-up ClubWPT flops covered so far: ${(100 * hit).toFixed(2)}% (line share x raw-flop weight; misses fall back to the live solve)

| Line | Share of hero HU flops | Accepted | Rejected |
|---|---|---|---|
${rows}
<!-- /PROGRESS -->`;
const f = ROOT + 'tools/solve9/STATUS.md';
let s = fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '# solve9 status\n\n<!-- PROGRESS -->\n<!-- /PROGRESS -->\n';
s = s.replace(/<!-- PROGRESS -->[\s\S]*<!-- \/PROGRESS -->/, block);
fs.writeFileSync(f, s);
console.log(block);
