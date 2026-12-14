// Headless Chromium check of the flop library in the browser: real fetch of the manifest and a library file,
// atob decoding, lookup on a real engine game == the stored row (computed here in Node); and the app boots
// with js/flop-lib.js imported (no page errors). Own static server on a random port, closed at the end.
//   node tools/solve9/lib-browser-test.js
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import * as FL from '../../js/flop-lib.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.wasm': 'application/wasm', '.gz': 'application/gzip', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
// Limp lines (v2 on) are skipped here: this page walks the Balanced tree; tools/solve9/lib-test.js covers limp lookups on the pool tree.
const man = JSON.parse(fs.readFileSync(path.join(root, 'data/club-flop-lib/manifest.json'), 'utf8'));
const cases = Object.entries(man.lines).filter(([a]) => !a.split(',').includes('l')).slice(0, 4).map(([acts, L]) => {
  const flop = Object.keys(L.files)[0];
  const f = JSON.parse(fs.readFileSync(path.join(root, 'data/club-flop-lib', L.files[flop])));
  const r = FL.decodeNode(f.nodes[0]), k = r.actions.length, h = Math.floor(r.combos.length / 2);
  return { acts, flop, combo: r.combos[h], want: Array.from(r.q.subarray(h * k, h * k + k), x => x / 255), line: L.line };
});
const PAGE = `<!doctype html><script type="module">
import * as FL from '/js/flop-lib.js';
import { Game } from '/js/engine.js';
import { treeFor } from '/js/coach.js';
const cases = ${JSON.stringify(cases)};
const tree = treeFor(8);
window.results = (async () => { const out = [];
  for (const c of cases) {
    const g = new Game({ sb: 5, bb: 10, rng: Math.random });
    for (let i = 0; i < 8; i++) g.addPlayer({ name: 'P' + i, isBot: true, stack: 1000 });
    g.startHand(); let node = tree.nodes[0];
    for (const t of c.acts.split(',')) { const a = node.acts.find(x => x.t === t && !x.limp); g.act(t === 'f' ? 'fold' : t === 'c' ? 'call' : 'raise', Math.round(a.to * 10)); node = tree.nodes[a.next]; }
    const perm = [2, 0, 3, 1];
    const board = c.flop.match(/../g).map(FL.parseCard).map(x => FL.permCard(perm, x)); g.board = board.slice();
    const oop = g.next(g.button, p => !p.folded && !p.out);
    const hc = FL.comboCardsOf(c.combo).map(x => FL.permCard(perm, x));
    const used = new Set([...board, ...hc]); const rest = [...Array(52).keys()].filter(x => !used.has(x));
    g.players.forEach((p, i) => { p.cards = i === oop ? hc : [rest.pop(), rest.pop()]; });
    const a = await FL.lookup({ game: g, heroSeat: oop, tree });
    out.push({ line: c.line, flop: c.flop, got: a && a.probs, prov: a && a.provenance, want: c.want });
  }
  return out; })();
</script>`;
const server = http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  if (url === '/__flop_lib_test.html') { res.writeHead(200, { 'content-type': 'text/html' }); return res.end(PAGE); }
  const file = path.join(root, url === '/' ? 'index.html' : url);
  if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const port = server.address().port;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium' });
let fail = 0, pass = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };
try {
  const page = await browser.newPage();
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.goto(`http://127.0.0.1:${port}/__flop_lib_test.html`);
  const results = await page.evaluate(() => window.results);
  for (const r of results) ok(r.got && r.prov === 'solved' && r.got.every((p, i) => Math.abs(p - r.want[i]) < 1e-12), `browser lookup == stored row (${r.line} ${r.flop}) got ${JSON.stringify(r.got)}`);
  ok(results.length > 0 && !errs.length, 'no page errors in the test page ' + errs.join('; '));
  const app = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const appErrs = []; app.on('pageerror', e => appErrs.push(e.message));
  await app.goto(`http://127.0.0.1:${port}/index.html`);
  await app.waitForTimeout(2500);
  ok(!appErrs.length, 'app boots with js/flop-lib.js imported, no page errors ' + appErrs.join('; '));
} finally { await browser.close(); server.close(); }
console.log(`lib-browser-test: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
