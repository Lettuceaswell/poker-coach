// VAL-DEFAULT-001: default (6-max, no preset) engine, bots, data and coach answers are byte-identical to main.
// Usage: node tools/run7-default-test.js [hands=2000] [mainRoot=/tmp/r7-main]
//   main snapshot: mkdir /tmp/r7-main && git archive origin/main | tar -x -C /tmp/r7-main && ln -s $PWD/node_modules /tmp/r7-main/node_modules   (absolute symlink)
// Internally runs itself as `--emit <root> <hands>` against both trees and diffs the output line by line.
import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import zlib from 'node:zlib';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

const HERE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');

if (process.argv[2] === '--emit') {
  const root = path.resolve(process.argv[3]), HANDS = +process.argv[4];
  const imp = (f) => import(pathToFileURL(path.join(root, 'js', f)).href);
  globalThis.localStorage = { _: {}, getItem(k) { return this._[k] ?? null; }, setItem(k, v) { this._[k] = v; } };
  const { Game } = await imp('engine.js');
  const { makeBot, decide } = await imp('bots.js');
  const { mapSpot, strategyAt, decodeStrategy } = await imp('coach.js');
  const out = [];
  // 1. seeded bot transcripts: every action and the stacks after every hand, hashed per seat count
  const answers = {};
  for (const n of [3, 4, 5, 6]) {
    let seed = 4242 + n; const rng = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
    const g = new Game({ sb: 5, bb: 10, rng });
    const taken = new Set();
    for (let i = 0; i < n; i++) g.addPlayer({ ...makeBot(taken, rng), stack: 1000 });
    const h = crypto.createHash('sha256'); let spots = 0;
    for (let k = 0; k < HANDS; k++) {
      for (const p of g.players) if (p.stack < 10) p.stack = 1000;
      g.startHand();
      h.update(JSON.stringify([g.button, g.players.map(p => p.cards)]));
      let steps = 0;
      while (!g.handOver) {
        if (++steps > 500) throw new Error('hang');
        // coach answer for a preflop decision (balanced strategy lookup); every 7th hand at any seat
        if (g.street === 'preflop' && k % 7 === 0 && k < 7 * 40) {
          const strat = (answers[n] ||= decodeStrategy(n, zlib.gunzipSync(fs.readFileSync(path.join(root, `data/preflop-${n}.bin.gz`)))));
          const m = mapSpot(g);
          if (m.node && !m.node.term) {
            const cls = (g.toAct * 7 + k) % 169;
            h.update(JSON.stringify(['A', m.node.id, m.quality, m.why, m.limpers, m.pos, m.path, strategyAt(strat, m.node, cls)])); spots++;
          }
        }
        const d = decide(g, g.toAct, rng);
        h.update(JSON.stringify([g.toAct, d.type, d.to]));
        g.act(d.type, d.to);
      }
      h.update(JSON.stringify([g.players.map(p => p.stack), g.result.winners.map(w => [w.seat, w.amount, w.hand])]));
    }
    out.push(`transcript n=${n} hands=${HANDS} ${h.digest('hex')} coachSpots=${spots}`);
  }
  // 2. answers: seeded spots from random scenarios, mapSpot + strategyAt over many classes
  const { PERSONAS } = await imp('bots.js');
  out.push('personas ' + sha(JSON.stringify(PERSONAS)));
  // 3. data files
  for (const f of fs.readdirSync(path.join(root, 'data')).filter(x => /^preflop-[3456](\.|-limp)/.test(x)).sort()) out.push(`data ${f} ${sha(fs.readFileSync(path.join(root, 'data', f)))}`);
  // 4. home DOM order
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  out.push('home ' + [...html.matchAll(/<button[^>]*\bid="([^"]+)"/g)].map(m => m[1]).join(','));
  console.log(out.join('\n'));
} else {
  const HANDS = +(process.argv[2] || 2000), MAIN = process.argv[3] || '/tmp/r7-main';
  if (!fs.existsSync(MAIN + '/js/engine.js')) { console.log('missing main snapshot at', MAIN); process.exit(2); }
  const run = (root) => execFileSync('node', [fileURLToPath(import.meta.url), '--emit', root, String(HANDS)], { encoding: 'utf8', maxBuffer: 1 << 26 }).trim().split('\n');
  const a = run(MAIN), b = run(HERE);
  let bad = 0;
  const spotCount = b.filter(l => l.startsWith('transcript')).reduce((s, l) => s + +/coachSpots=(\d+)/.exec(l)[1], 0);
  // data: every tracked file of main must exist here with the same bytes (untracked local raw .bin/.vis are not in the snapshot)
  const keep = (l) => !l.startsWith('home');
  const gate = a.filter(keep), mine = new Set(b.filter(keep));
  for (const l of gate) if (!mine.has(l)) { bad++; console.log('DIFF (main line not reproduced here):', l); }
  const gateB = b.filter(keep).filter(l => !l.startsWith('data ') || gate.some(x => x.startsWith(l.split(' ').slice(0, 2).join(' ') + ' ')));
  if (gateB.length !== gate.length) { bad++; console.log('line count differs', gate.length, gateB.length); }
  const ha = a.find(l => l.startsWith('home ')).slice(5).split(','), hb = b.find(l => l.startsWith('home ')).slice(5).split(',');
  const pre = hb.filter(x => ha.includes(x));
  if (JSON.stringify(pre) !== JSON.stringify(ha)) { bad++; console.log('home button order changed', ha, hb); }
  const added = hb.filter(x => !ha.includes(x));
  console.log(`${gate.filter(l => l.startsWith('transcript')).length} seat counts x ${HANDS} hands, ${spotCount} coach spots, ${gate.filter(l => l.startsWith('data')).length} data files compared; home buttons main ${ha.length}, here ${hb.length} (new, all after existing: ${added.join(',') || 'none'})`);
  console.log(bad ? `FAILED ${bad}` : 'run7-default-test OK (empty diff)');
  process.exit(bad ? 1 : 0);
}
