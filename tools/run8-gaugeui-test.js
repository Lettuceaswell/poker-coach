// Gauge v8 browser-side checks: pure veto verdicts + the ClubWPT table selector works on this tree. node tools/run8-gaugeui-test.js [--root .]   (exit 0/1)
import path from 'path';
import { v2Verdict, dropVerdict, overclaimHits, poolVerdict, V4_BAND, V6_BAND, V7_BAND, VETO_NAMES, logTests } from './score/v8/vetoes.js';
import { makeEnv, clubPage, SIZES } from './score/v8/ui-lib.js';
const a = process.argv, root = path.resolve(a.includes('--root') ? a[a.indexOf('--root') + 1] : '.');
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('FAIL', m); } else console.log('ok  ', m); };
const scr = (txt, o = {}) => ({ table: [{ text: txt }], reason: [], cont: [], opts: o.opts || [], closeAttr: !!o.close, closeWord: !!o.close });
ok(v2Verdict({ categories: { reach: { points: 15 }, accuracy: { points: 20 } } }, { categories: { accuracy: { points: 20 } } }).length === 0, 'v2 equal to main: no veto');
ok(v2Verdict({ categories: { reach: { points: 14 } } }, { categories: {} }).some(v => v.id === 'v2-reach'), 'v2 REACH 14 -> v2-reach');
ok(v2Verdict({ categories: { reach: { points: 15 }, accuracy: { points: 10 } } }, { categories: { accuracy: { points: 20 } } }).some(v => v.id === 'v2-drop'), 'v2 accuracy -10 -> v2-drop');
ok(dropVerdict('v7-drop', 'v7', { total: 50, categories: {} }, { total: 52, categories: {} }, V7_BAND).length === 1, 'v7 total -2 -> drop');
ok(dropVerdict('v6-drop', 'v6', { total: 51.5, categories: { friction: { points: 1 } } }, { total: 52, categories: { friction: { points: 1.4 } } }, V6_BAND).length === 0, 'v6 within bands: no drop');
ok(dropVerdict('v4-drop', 'v4', null, { total: 1 }, V4_BAND).length === 1, 'incomplete pair is a veto');
ok(overclaimHits(scr('vs this table: raise is exactly right')).length === 1, 'exact always banned');
ok(overclaimHits(scr('vs this table: raise is better than call', { close: true })).length === 1, 'better + close = overclaim');
ok(overclaimHits(scr('vs this table: raise, close with call', { close: true })).length === 0, 'close wording is fine');
ok(overclaimHits(scr('vs this table: raise is better', { opts: [{ lo: 0.7, hi: 1.1, pick: true }, { lo: 0.4, hi: 0.9 }] })).length === 1, 'overlapping intervals count as close even without the attribute');
ok(overclaimHits(scr('vs this table: raise is better', { opts: [{ lo: 0.9, hi: 1.4, pick: true }, { lo: -0.4, hi: 0.2 }] })).length === 0, 'separated intervals may say better');
ok(poolVerdict({ ok: false, failing: ['multiway'] }, true).length === 1 && poolVerdict({ ok: false }, false).length === 0, 'pool-targets only while grading is on');
ok(['tests', 'v2-reach', 'v2-drop', 'v4-drop', 'v6-drop', 'v7-drop', 'green', 'network', 'clipping', 'pool-targets', 'overclaim'].every(k => VETO_NAMES.includes(k)), 'all veto kinds present');
ok(logTests(root).length > 20, 'LOG.md test table parsed (' + logTests(root).length + ' tests)');
// selector: the ClubWPT table can be chosen through the real Settings DOM ([data-key=table][data-v=clubwpt]) on this tree
const env = await makeEnv(root);
try { const p = await clubPage(env, { size: SIZES[0], seed: 1 }); ok(p.__sel.ok && p.__sel.bodyTable === 'clubwpt', `ClubWPT selector works (body[data-table]=${p.__sel.bodyTable}${p.__sel.reason ? ', ' + p.__sel.reason : ''})`); await p.__ctx.close(); } finally { await env.close(); }
console.log(bad ? `${bad} FAILED` : 'all passed'); process.exit(bad ? 1 : 0);
