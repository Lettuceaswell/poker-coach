// HEAL A-SHIP2 phone shots (390x844, dsf 1). KIT_ORIGIN must point at a server on this worktree.
//   KIT_ORIGIN=http://127.0.0.1:<port> node heal/A-SHIP2/shots.mjs [drill|firstin|all] [outDir]
// drill: a heads-up river CALL drill reveal (drill spot 243, the one baked heads-up river call; the A-RIVER gate now shows it).
//   Staging: the served drills file is narrowed to copies of spot 243 so the Quick set serves it first; the reveal is the app's own code.
// firstin: a ClubWPT cash table, hero folded to in a first-in seat, the coach's "vs this table" answer (needs the re-solved pool file).
import { openApp, sleep } from '../../tester-swarm/kit/kit.mjs';
import fs from 'fs';
const what = process.argv[2] || 'all', out = process.argv[3] || 'heal/A-SHIP2/shots';
fs.mkdirSync(out, { recursive: true });
const log = [];
if (what === 'drill' || what === 'all') {
  const app = await openApp({ profile: 'fresh-club', shotDir: `${out}/drill` });
  await app.ctx.route('**/data/postflop-club-drills.json', async (r) => {
    const res = await r.fetch(); const d = await res.json(); const sp = d.spots.find(s => s.id === 243);
    d.spots = Array.from({ length: 24 }, (_, i) => ({ ...sp, id: 243 + i * 1000, seed: sp.seed + i }));
    r.fulfill({ response: res, json: d });
  });
  await app.page.reload(); await app.page.waitForSelector('#modeCash');
  await sleep(600); await app.page.evaluate(() => window.__poker.stage.set(1)); await sleep(600);
  await app.page.click('[data-club-quick]');
  await app.page.waitForSelector('.drill-acts button[data-i]', { timeout: 15000 }); await sleep(500);
  await app.shot('hu-river-call-item');
  const labels = await app.page.$$eval('.drill-acts button[data-i]', bs => bs.map(b => b.textContent.trim()));
  const ci = labels.findIndex(l => /^call/i.test(l));
  await app.page.evaluate((i) => document.querySelectorAll('.drill-acts button[data-i]')[i].click(), ci < 0 ? 0 : ci);
  await sleep(900);
  await app.page.evaluate(() => { const v = document.querySelector('.drill-out .rv-verdict') || document.querySelector('.drill-out'); if (v) v.scrollIntoView({ block: 'start' }); });
  await sleep(400); await app.shot('hu-river-call-reveal');
  log.push({ shot: 'drill', labels, reveal: await app.page.evaluate(() => (document.querySelector('.drill-out') || {}).innerText), errors: app.errors });
  await app.close();
}
if (what === 'firstin' || what === 'all') {
  const want = (process.env.SEATS || 'UTG,UTG1,MP,HJ,CO,BTN').split(',');
  // coach Always (a new install starts on "After I act", which hides the answer until he acts)
  const prof = '/tmp/ship2-firstin-profile.json'; fs.writeFileSync(prof, JSON.stringify({ 'poker-coach-v1': JSON.stringify({ settings: { table: 'clubwpt', seats: 8, coach: 'always' } }) }));
  const app = await openApp({ profile: prof, shotDir: `${out}/firstin${process.env.RAISE ? '-raise' : ''}` });
  await sleep(600); await app.page.evaluate(() => window.__poker.stage.set(1)); await sleep(400);
  await app.page.click('#modeCash'); await sleep(1500);
  let got = null;
  for (let k = 0; k < (process.env.RAISE ? 2400 : 400) && !got; k++) {
    const st = await app.page.evaluate(() => { const P = window.__poker, g = P.game(), cs = P.coach(); if (!g) return null;
      const h = g.players.find(p => p.isHero || p.hero) || g.players[g.heroSeat || 0];
      return { street: g.street, heroTurn: g.toAct === g.players.indexOf(h) || g.toAct === g.heroSeat, firstIn: g.players.every(p => p.bet <= g.bb), pos: cs && cs.pos, tbl: !!(cs && cs.tbl), tblRaise: cs && cs.tbl ? cs.tbl.filter(x => x.t === 'r').reduce((a, x) => a + x.freq, 0) : 0, why: cs && cs.why, hand: cs && cs.hand }; });
    if (st && st.street === 'preflop' && st.heroTurn && st.pos) {
      if (st.firstIn && want.includes(st.pos) && st.tbl && (!process.env.RAISE || st.tblRaise > 0.5)) { got = st; break; }
      await app.fold().catch(() => {}); await sleep(250);
    } else await sleep(250);
  }
  await sleep(600); await app.shot('firstin-table-answer');
  const coach = await app.page.evaluate(() => { const c = window.__poker.coach(); return c ? { hand: c.hand, pos: c.pos, tbl: c.tbl && c.tbl.map(x => [x.label, +x.freq.toFixed(3)]), bal: (c.bal || c.mix || []).map(x => [x.label, +x.freq.toFixed(3)]), why: c.why } : null; });
  log.push({ shot: 'firstin-coach', coach, errors: [] });
  // open the answer (tap the coach card) to show both blocks
  await app.page.evaluate(() => { const el = document.querySelector('#status [data-answer], #status .coach, #status'); if (el) el.click(); });
  await sleep(900); await app.shot('firstin-table-answer-open');
  await app.page.evaluate(() => { const b = document.getElementById('panelBody'); if (b) b.scrollTop = 0; });
  await app.shot('firstin-table-answer-open-full', true);
  log.push({ shot: 'firstin', got, status: await app.page.evaluate(() => (document.getElementById('status') || {}).innerText), errors: app.errors });
  await app.close();
}
fs.writeFileSync(`${out}/shots-${what}${process.env.RAISE ? "-raise" : ""}.json`, JSON.stringify(log, null, 1));
for (const l of log) console.log(l.shot, 'errors:', l.errors.length, JSON.stringify(l.got || l.labels || ''));
