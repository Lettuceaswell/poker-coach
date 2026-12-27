// Heads-up turns are worked out in full (gauge v31-exactturn): the answer says so, needs no seed, and its price loses the "at least".  node tools/exact-turn-test.mjs
import fs from 'node:fs';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const { brAnswer, turnInFull } = await import('../js/postflop/poolbr.js'), { gradeBr } = await import('../js/br-view.js'), { recordGrade } = await import('../js/grade.js'), RG = await import('../js/regrade.js'), { PRICE_VERSION } = await import('../js/model.js');
let bad = 0; const ok = (c, m, x = '') => { if (!c) bad++; console.log(`${c ? 'ok  ' : 'FAIL'} ${m}${c ? '' : ' ' + JSON.stringify(x)}`); };
const D = JSON.parse(fs.readFileSync(new URL('../data/postflop-club-drills.json', import.meta.url))).spots, Q = { pool: 'clubwpt', robust: false, sensitivity: false, flips: false };
const hu = D.filter(s => s.street === 'turn' && s.nPlayers === 2), mw = D.find(s => s.street === 'turn' && s.nPlayers > 2), fl = D.find(s => s.street === 'flop' && s.nPlayers === 2);
const s = hu.find(x => { const v = x.opts.map(o => o.bb).sort((a, b) => b - a); return v[0] - v.at(-1) > 8; }), a = brAnswer(s._spot, { ...Q, samples: 64, seed: 1 }), b = brAnswer(s._spot, { ...Q, draws: 6 });
ok(a.full === 1 && b.full === 1 && a.options.every((o, i) => o.bb === b.options[i].bb), 'stored and live prices are one number, whatever the seed');
ok(a.options.every(o => { const x = s.opts.find(y => y.key === o.key); return x && Math.abs(x.bb - o.bb) < 0.006; }), `the stored drill holds the same number (${s.id})`, [s.opts, a.options.map(o => [o.key, o.bb])]);
ok(hu.every(x => x.full === 1) && !D.some(x => x.full && !(x.street === 'turn' && x.nPlayers === 2)), `all ${hu.length} heads-up turn drills are marked, nothing else is`);
ok(!turnInFull(mw._spot) && !turnInFull(fl._spot), 'flops and turns with more players are still dealt');
const worst = a.options.reduce((x, o) => (o.bb < x.bb ? o : x)), [k, to] = worst.key.split(':'), type = k === 'bet' ? 'raise' : k, g = (r) => gradeBr(r, type, +to || 0, { pot: s.pot, street: 'turn' });
ok(g(a).mistake && !/at least/.test(g(a).label), `his mistake there is priced flat: ${g(a).label}`); ok(/at least/.test(g({ ...a, full: 0 }).label), `a dealt answer still says so: ${g({ ...a, full: 0 }).label}`);
const rec = { street: 'turn', answerKind: 'table', pot: s.pot, br: RG.brRecord(a, g(a)) }; ok(rec.br.full === 1 && !/at least/.test(JSON.stringify(recordGrade(rec))), 'the hand review says the same');
const d = (o) => ({ street: 'turn', answerKind: 'table', rg: 1, br: { chosen: 'fold', pick: 'call' }, players: 2, pv: PRICE_VERSION - 1, ...o }), h = { t: Date.now() };
ok(RG.needs(h, d({})) && !RG.needs(h, d({ pv: PRICE_VERSION })) && !RG.needs(h, d({ players: 3 })) && !RG.needs(h, d({ street: 'river' })), 'his old heads-up turn grades are checked again, once, and no others');
const t = Date.now(), c = brAnswer(s._spot, { ...Q, draws: 6, fullMs: 0 }); ok(!c.full && c.options.every(o => Number.isFinite(o.bb)), `out of time: the dealt answer takes over (${Date.now() - t} ms)`);
console.log(bad ? `${bad} FAILED` : 'ALL PASS'); process.exit(bad ? 1 : 0);
