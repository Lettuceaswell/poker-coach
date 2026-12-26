// Unattended play-out sweep for the ClubWPT first-in chart (D6): every borderline hand class, seat by seat, in
// small write-once chunks so a stop loses at most one chunk. Borderline = Chen score 3 to 9 (the sure opens and
// the sure folds are left out). Results: one playout.mjs log per chunk in --dir.
//   node tools/pfreal/sweep.mjs [--dir ~/.local/share/poker-coach-audit/pfreal/sweep] [--until 23:10] [--hands 800] [--workers 8] [--chunk 6]
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { chen } from '../../js/cards.js'; import { handClass, className } from '../../js/coach.js';
const opt = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; };
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const dir = opt('dir', path.join(os.homedir(), '.local/share/poker-coach-audit/pfreal/sweep'));
const hands = opt('hands', '800'), workers = opt('workers', '8'), chunk = +opt('chunk', 6);
const [hh, mm] = opt('until', '23:10').split(':').map(Number); const end = new Date(); end.setHours(hh, mm, 0, 0);
const seen = new Map();
for (let a = 0; a < 52; a++) for (let b = a + 1; b < 52; b++) { const n = className(handClass([a, b])); if (!seen.has(n)) seen.set(n, chen([a, b])); }
const classes = [...seen].filter(([, c]) => c >= 3 && c <= 9).sort((x, y) => y[1] - x[1]).map(x => x[0]);
const SEATS = ['CO', 'HJ', 'MP', 'UTG1', 'UTG', 'BTN', 'SB']; /* the seats where the re-solved chart failed first, the withheld two last */
fs.mkdirSync(dir, { recursive: true });
let done = 0;
for (const seat of SEATS) for (let i = 0; i < classes.length; i += chunk) {
  const file = path.join(dir, `${seat}-${String(i / chunk).padStart(2, '0')}.log`);
  if (fs.existsSync(file)) continue;
  const estMs = chunk * +hands / 2.8 * 1000 * 1.5;
  if (Date.now() + estMs > end.getTime()) { console.log(`stop: no time for another chunk (${done} done this run)`); process.exit(0); }
  const spots = classes.slice(i, i + chunk).map(c => `${seat}:${c}`).join(',');
  const engine = createHash('sha256').update(fs.readFileSync(path.join(ROOT, 'js/postflop/poolbr.js'))).digest('hex').slice(0, 8); /* the coach that plays his later streets; read per chunk, a pull can change it mid-sweep */
  const r = spawnSync(process.execPath, ['tools/pfreal/playout.mjs', '--pool', 'data/preflop-8-pool.bin', '--spots', spots, '--hands', hands, '--workers', workers, '--seed', String(100 + done)], { cwd: ROOT, encoding: 'utf8' });
  if (r.status !== 0) { console.log(`fail ${seat} chunk ${i / chunk}: ${(r.stderr || '').slice(-200)}`); continue; }
  fs.writeFileSync(file + '.tmp', `# engine poolbr.js ${engine} (logs without this line: before v181)\n` + r.stdout); fs.renameSync(file + '.tmp', file); done++;
  console.log(`${new Date().toISOString()} ${seat} chunk ${i / chunk} of ${Math.ceil(classes.length / chunk)} done`);
}
console.log(`sweep complete (${done} done this run)`);
