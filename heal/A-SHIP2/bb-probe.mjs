// HEAL A-SHIP2 sendback probe: the BB in an unraised pot (limps / SB complete) shows no vs-this-table answer; Balanced is shown.
//   KIT_ORIGIN=http://127.0.0.1:<port> node heal/A-SHIP2/bb-probe.mjs
import { openApp, sleep } from '../../tester-swarm/kit/kit.mjs';
import fs from 'fs';
const prof = '/tmp/ship2-firstin-profile.json'; fs.writeFileSync(prof, JSON.stringify({ 'poker-coach-v1': JSON.stringify({ settings: { table: 'clubwpt', seats: 8, coach: 'always' } }) }));
const app = await openApp({ profile: prof, shotDir: 'heal/A-SHIP2/shots/bb-unraised' });
await sleep(500); await app.page.click('#modeCash'); await sleep(1500);
const seen = []; let shot = false;
for (let k = 0; k < 6000 && seen.length < 4; k++) {
  const st = await app.page.evaluate(() => { const P = window.__poker, g = P.game(), cs = P.coach(); if (!g || g.street !== 'preflop' || !cs || cs.loading || !cs.hand) return null; const h = g.players.find(p => p.isHero); if (g.players.indexOf(h) !== g.toAct) return null;
    return { pos: cs.pos, unraised: g.players.every(p => p.bet <= g.bb), hand: cs.hand, tbl: !!cs.tbl, bal: !!(cs.mix && cs.mix.length), status: (document.getElementById('status') || {}).innerText.replace(/\s+/g, ' ').slice(0, 140) }; });
  if (st) {
    if (st.pos === 'BB' && st.unraised) { seen.push(st); if (!shot) { await app.shot('bb-unraised'); shot = true; } }
    if (st.pos === 'BB' && st.unraised) await app.act('check', { fast: true }).catch(() => {}); else await app.fold().catch(() => {});
  }
  await sleep(150);
}
console.log(JSON.stringify(seen, null, 0));
console.log(`BB unraised spots ${seen.length}, with a table answer ${seen.filter(x => x.tbl).length}`);
await app.close();
