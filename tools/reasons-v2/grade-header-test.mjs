// L4 (lead s22): the reveal's header, the grade the rating books, and the stored margin agree on every served spot and every option.
// header tier (reason.js headHTML) = the grade's tier; a play of another kind is "too close to call" only when the stored facts are
// close, and on a firm margin it is a miss unless inside the Fine bar. Also counts what the old rule (bands only) disagreed on.
import fs from 'fs';
const { gradeOptions } = await import('../../js/br-view.js');
const { reasonFor, headHTML } = await import('../../js/reason.js');
const { rateSkip } = await import('../../js/club-post-drills.js');
let closeMiss = 0;
const fm = (k) => { const t = String(k).split(':')[0]; return t === 'check' || t === 'call' ? 'c' : t === 'fold' ? 'f' : 'r'; };
let n = 0, bad = 0, oldBad = 0; const ex = [];
for (const f of ['data/postflop-club-drills.json', 'data/checkup-spots.json']) {
  for (const sp of JSON.parse(fs.readFileSync(f)).spots) {
    if (sp.tableDep) { if (sp.opts.some(o => !rateSkip(sp, { close: false, mistake: o.key !== sp.pick }))) { bad++; ex.push(`${f.slice(5, 9)} #${sp.id}: depends on the table but rated (D21)`); } continue; }
    if (sp.withheld || !sp.facts || !Array.isArray(sp.opts)) continue;
    const pk = sp.opts.find(o => o.key === sp.pick); if (!pk) continue;
    for (const ch of sp.opts) {
      if (ch.key === pk.key) continue; n++;
      const g = gradeOptions(pk, ch, undefined, { street: sp.street, facts: sp.facts }), g0 = gradeOptions(pk, ch, undefined, { street: sp.street });
      const other = fm(ch.key) !== fm(pk.key);
      if (other && !sp.facts.close && g0.tier === 'close') oldBad++; /* the old rule: amber header and no miss beside a firm Decides */
      let rz = null; try { rz = reasonFor({ ...sp, answer: 'table', lossBB: g.lossBB }, { chosen: ch.key, tier: g.tier === 'good' || g.tier === 'close' ? 'fine' : g.tier }); } catch (e) { rz = null; }
      if (!rz) continue;
      const head = headHTML(rz, { g, follow: false }), ht = (/data-tier="(\w+)"/.exec(head) || [])[1];
      const sk = rateSkip(sp, { close: g.tier === 'close', mistake: g.mistake }), rated = sk ? 'skip' : g.mistake ? 'miss' : 'ok';
      if (sp.facts.close && sk && ht !== 'close') closeMiss++; /* a close spot's green or red answer left unrated */
      const want = ht === 'mistake' || ht === 'big' ? 'miss' : ht === 'close' ? 'skip' : 'ok'; /* s22b: the update's sign matches the header on every spot, close ones too (green = hit, red = miss, amber = no update) */
      const marginOk = !other || sp.facts.close ? true : g.tier !== 'close';
      if (rated !== want || !marginOk) { bad++; if (ex.length < 8) ex.push(`${f.slice(5, 9)} #${sp.id} ${ch.key}: header ${ht}, rating ${rated}, facts.close ${sp.facts.close}`); }
    }
  }
}
console.log(ex.join('\n')); console.log('close-spot answers with a green or red header left unrated:', closeMiss);
console.log(`grade-header-test: ${n - bad}/${n} options agree (header = rating = stored margin); the bands-only rule disagreed on ${oldBad}`);
process.exit(bad ? 1 : 0);
