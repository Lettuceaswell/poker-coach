// v18-reasons anti-gaming: the frozen 40-spot sample (samples.json "ag") played through the REAL app, compared with the exporter.
//   node tools/score/v18-reasons/capture.mjs [--export <file>]      (score.mjs runs it; exit 1 on any mismatch)
// The app is served from this working tree by `python3 -m http.server` on a free port inside a systemd-run --user unit, and driven
// by tester-swarm/kit/kit.mjs (KIT_ORIGIN) as a phone (390x844, touch): profile 'fresh-club', storage cleared before each spot.
// For each spot the drill file the app fetches is narrowed to that one spot (the only change to what the app loads) and lib.playSpot
// plays it (Drills from the home screen, the variant's answer). What differs from the exporter is the environment: a real HTTP
// server, the kit's phone context (clock, safe-area insets) and its seeding. Every text and every hook must match byte for byte.
import fs from 'fs';
import path from 'path';
import net from 'net';
import { execFileSync } from 'child_process';
import { HERE, ROOT, loadData, answerKey, VARIANTS, playSpot, sleep, writeJSON } from './lib.mjs';

const freePort = () => new Promise(res => { const s = net.createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => res(p)); }); });
async function serve() {
  const port = await freePort(), unit = `v18-reasons-serve-${port}`;
  execFileSync('systemd-run', ['--user', `--unit=${unit}`, `--working-directory=${ROOT}`, 'python3', '-m', 'http.server', String(port), '--bind', '127.0.0.1'], { stdio: 'ignore' });
  for (let k = 0; k < 50; k++) { try { const r = await fetch(`http://127.0.0.1:${port}/index.html`); if (r.ok) break; } catch { /* not yet */ } await sleep(200); }
  const active = execFileSync('systemctl', ['--user', 'is-active', unit], { encoding: 'utf8' }).trim();
  if (active !== 'active') throw new Error(`server unit ${unit} is ${active}`);
  return { origin: `http://127.0.0.1:${port}`, stop: () => { try { execFileSync('systemctl', ['--user', 'stop', unit], { stdio: 'ignore' }); } catch { /* gone */ } } };
}
const firstDiff = (a, b) => { const A = String(a).split('\n'), B = String(b).split('\n'); for (let i = 0; i < Math.max(A.length, B.length); i++) if (A[i] !== B[i]) return { line: i + 1, export: A[i] ?? '(none)', screen: B[i] ?? '(none)' }; return null; };

export async function captureAll({ exp, ids, log = console.log }) {
  const srv = await serve();
  process.env.KIT_ORIGIN = srv.origin;
  const kit = await import(path.join(ROOT, 'tester-swarm/kit/kit.mjs'));
  const data = loadData(), byId = new Map(data.spots.map(s => [String(s.id), s]));
  const rows = [];
  let app = null;
  try {
    app = await kit.openApp({ profile: 'fresh-club' });
    const page = app.page; page.setDefaultTimeout(10000);
    let CUR = null;
    await app.ctx.route('**/data/postflop-club-drills.json', async (r) => { const res = await r.fetch(); const j = await res.json(); j.spots = j.spots.filter(s => String(s.id) === CUR); r.fulfill({ response: res, json: j }); });
    for (const id of ids) for (const v of VARIANTS) {
      const sp = byId.get(String(id)), key = answerKey(sp, v); CUR = String(id);
      let g = null, err = null;
      try { g = await playSpot(page, sp, key); // the same player steps as the exporter, in the kit's phone on a real server
      } catch (e) { err = String(e.message || e).split('\n')[0]; }
      const x = exp.spots[String(id)] && exp.spots[String(id)][v];
      const both = !g && /not served/.test(err || '') && x && /not served/.test(x.error || ''); // a spot the app stops serving (a re-price made it flat): not served on both sides is a match
      const textOk = both || !!(g && x && !x.error && g.text === x.text), hooksOk = both || !!(g && x && JSON.stringify(g.hooks) === JSON.stringify(x.hooks));
      rows.push({ id: String(id), v, chose: key, ok: textOk && hooksOk, textOk, hooksOk, err, diff: g && x && !textOk ? firstDiff(x.text, g.text) : null, screen: g ? g.text : null });
      if (!(textOk && hooksOk)) log(`  MISMATCH spot ${id} (${v}): ${err || (textOk ? 'hooks differ' : JSON.stringify(firstDiff(x ? x.text : '', g ? g.text : '')))}`);
    }
  } finally { if (app) await app.close().catch(() => {}); srv.stop(); }
  return { n: rows.length, bad: rows.filter(r => !r.ok).length, rows };
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.join(HERE, 'capture.mjs')) {
  const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
  const exp = JSON.parse(fs.readFileSync(arg('--export', path.join(HERE, 'out/export.json')), 'utf8'));
  const ids = JSON.parse(fs.readFileSync(path.join(HERE, 'samples.json'), 'utf8')).ag;
  const r = await captureAll({ exp, ids });
  writeJSON(path.join(HERE, 'out/capture.json'), r);
  console.log(`anti-gaming capture: ${r.n - r.bad}/${r.n} screens match the exporter byte for byte`);
  process.exit(r.bad ? 1 : 0);
}
