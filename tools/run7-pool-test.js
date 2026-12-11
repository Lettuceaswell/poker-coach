#!/usr/bin/env node
// VAL-POOL-001/002 product checks: default bots identical to main (seeded hash), ClubWPT seating mix, persona never rendered.
// Usage: node tools/run7-pool-test.js [tables] [--main <path-to-main-bots.js>]  (--main prints/compares the hash from that file)
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { Game } from '../js/engine.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const mi = process.argv.indexOf('--main');
const botsUrl = mi > 0 ? pathToFileURL(path.resolve(process.argv[mi + 1])).href : pathToFileURL(path.join(ROOT, 'js/bots.js')).href;
const B = await import(botsUrl);
const TABLES = +(process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : 1200);
// sha256 of the default-path transcript produced by main's js/bots.js (commit 4273b0c), seeds below.
const MAIN_HASH = '1cbc366f5913616026339689baa99433efc3058eb2e80704232ceb6f9285def5';
let fail = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fail = 1; };

function mulberry32(a) { return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// 1. default path hash: bots + every decision for 3..6 seats over seeded hands, then rng position
function transcript() {
  const h = crypto.createHash('sha256');
  for (const seats of [3, 4, 5, 6]) {
    const rng = mulberry32(900 + seats);
    const g = new Game({ sb: 5, bb: 10, rng });
    const taken = new Set();
    for (let i = 0; i < seats; i++) g.addPlayer({ ...B.makeBot(taken, rng), stack: 1000 });
    h.update(JSON.stringify(g.players.map(p => [p.name, p.persona, Object.keys(p).sort()])));
    for (let n = 0; n < 150; n++) {
      for (const p of g.players) p.stack = 1000;
      g.startHand();
      while (!g.handOver) { const d = B.decide(g, g.toAct, rng); h.update(`${g.toAct}${d.type}${d.to ?? ''};`); g.act(d.type, d.to); }
      h.update(JSON.stringify(g.players.map(p => p.stack)));
    }
    h.update(String(rng()));
  }
  return h.digest('hex');
}
const th = transcript();
if (mi > 0) { console.log('main transcript hash ' + th); process.exit(0); }
ok(th === MAIN_HASH, `default makeBot/decide transcript identical to main (${th.slice(0, 16)})`);
ok(JSON.stringify(B.PERSONA_KEYS) === JSON.stringify(['station', 'rock', 'maniac', 'regular', 'fish']), 'PERSONA_KEYS unchanged');
{ const a = mulberry32(5), b = mulberry32(5); B.makeBot(new Set(), a); B.makeBot(new Set(), b, null); ok(a() === b(), 'opts=null consumes rng like no opts'); }

// 2. seating counts
const W = B.CLUB_WEIGHTS, K = Object.keys(B.CLUB_PERSONAS);
ok(Math.abs(Object.values(W).reduce((a, b) => a + b, 0) - 1) < 1e-9 && K.join() === Object.keys(W).join(), 'CLUB_WEIGHTS sum to 1, same keys as CLUB_PERSONAS');
const cnt = Object.fromEntries(K.map(k => [k, 0])); let seats = 0;
const rng = mulberry32(4242); // not a gauge seed
for (let t = 0; t < TABLES; t++) { const taken = new Set(); for (let s = 0; s < 8; s++) { const b = B.makeBot(taken, rng, { pool: 'clubwpt' }); cnt[b.persona]++; seats++; if (!b.isBot || b.pool !== 'clubwpt' || !(b.persona in B.CLUB_PERSONAS)) ok(false, 'bad bot ' + JSON.stringify(b)); } }
for (const k of K) { const f = cnt[k] / seats; ok(Math.abs(f - W[k]) <= 0.03, `${k}: ${cnt[k]}/${seats} = ${(100 * f).toFixed(1)}% vs weight ${(100 * W[k]).toFixed(0)}% (within 3 points, ${TABLES} tables)`); }
ok(TABLES >= 1000, `tables >= 1000 (${TABLES})`);

// 3. club decide uses club params (fish differs from 6-max fish), default lookup unchanged
{ const g = new Game({ sb: 5, bb: 10, rng: mulberry32(1), rake: { pct: 0.05, capBB: 8 } });
  for (let i = 0; i < 8; i++) g.addPlayer({ ...B.makeBot(new Set(), mulberry32(i), { pool: 'clubwpt' }), stack: 1000 });
  g.startHand(); ok(typeof B.decide(g, g.toAct, mulberry32(2)).type === 'string', 'club decide returns an action at 8 seats'); }

// 4. persona never rendered: no render code reads persona/archetype names
const bad = [];
for (const f of fs.readdirSync(path.join(ROOT, 'js')).filter(f => f.endsWith('.js') && f !== 'bots.js' && !/^club-lessons/.test(f) && f !== 'club-post-ladder.js') /* R7-fix: lesson copy names archetypes generically; it does not say which seat is which; A-SHIP2: the Ladder rung names (club-post-ladder.js, W2-CURRICULUM) are the same generic lesson copy */) {
  fs.readFileSync(path.join(ROOT, 'js', f), 'utf8').split('\n').forEach((line, i) => {
    if (/\bpersona\b|archetype|bigfish|big fish|calling station/i.test(line) && !/^\s*\/\//.test(line)) bad.push(`${f}:${i + 1}: ${line.trim().slice(0, 120)}`);
  });
}
const allowed = bad.filter(l => /persona: p\.persona/.test(l) || /read-?table|reads/i.test(l.split(':')[0]));
const render = bad.filter(l => !allowed.includes(l) && /innerHTML|textContent|dataset|setAttribute|class|title|\$\{|aria/.test(l));
ok(render.length === 0, `no render code touches persona/archetype names (${bad.length} mentions outside bots.js, ${allowed.length} allowed: snapshot save / read-the-table module)`);
render.forEach(l => console.log('  ' + l));
const htmlHits = (fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').match(/\bpersona\b|archetype|bigfish|calling station/gi) || []).length;
ok(htmlHits === 0, 'index.html has no archetype text');
process.exit(fail);
