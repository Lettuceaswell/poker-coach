// L4 (lead s23): nothing engine-derived on the pre-answer screen. Reads the gauge export (every served spot, both variants, read from
// the real UI) and checks the text before "Your play?" for reveal-only phrases. "To call you need X%" is the pot-odds line main had.
import fs from 'fs';
const f = process.argv[2] || 'tools/score/v18-reasons/out/export.json';
const j = JSON.parse(fs.readFileSync(f));
const BAD = [/beats it often/i, /\bbeat(?:s)? \d+%/i, /\bwin(?:s)? (?:about )?\d+%/i, /\blose to \d+%/i, /beats it\b/i, /makes? a straight/i, /\bneed \d+%/i];
let n = 0, bad = 0; const ex = [];
for (const s of Object.values(j.spots)) for (const [v, x] of Object.entries(s)) {
  if (!x || typeof x.text !== 'string') continue;
  const i = x.text.indexOf('Your play?'); if (i < 0) continue; n++;
  const pre = x.text.slice(0, i).split('\n').filter(l => !/^To call you need \d+%$/.test(l.trim())).join('\n');
  const hit = BAD.find(r => r.test(pre)); if (hit) { bad++; if (ex.length < 6) ex.push(`#${s.id} ${v}: ${hit} in "${(pre.match(hit) || [''])[0]}"`); }
}
console.log(ex.join('\n'));
console.log(`pre-answer-test: ${n - bad}/${n} pre-answer screens carry nothing engine-derived`);
process.exit(bad || !n ? 1 : 0);
