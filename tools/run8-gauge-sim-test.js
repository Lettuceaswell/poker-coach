#!/usr/bin/env node
// Checks for gauge v8 part 1 (VAL-GAUGE-001/002): oracle closed forms, claims shape, targets shape, git order, JSON shape of a finished run (optional file args).
import fs from 'node:fs'; import { execSync } from 'node:child_process';
import { CLAIMS, selfCheck } from './score/v8/claims.js';
import * as C from './score/v8/pool-config.js';
let bad = 0; const ok = (n, c, d = '') => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', n, d); };
ok('claims: 8 with sources + rule', CLAIMS.length === 8 && CLAIMS.every(c => c.sources.length && c.rule && typeof c.run === 'function'));
ok('claims: boards duplicate-free', selfCheck());
ok('pool targets: bands for all archetypes', ['reg', 'casual', 'fish', 'bigfish', 'maniac'].every(k => C.FOLD_TO_CBET[k] && C.WTSD[k]) && C.WTSD_TABLE && C.PASSIVE_RIVER_RAISE && C.MULTIWAY_FLOP[0] === 40 && C.PRE_BANDS.vpip[0] === 32);
try { execSync('node tools/run8-brute-test.js', { stdio: 'pipe' }); ok('brute closed forms', true); } catch { ok('brute closed forms', false); }
const src = fs.readFileSync('tools/score/v8/brute.js', 'utf8'); ok('brute.js imports nothing from poolbr', !/poolbr/.test(src.replace(/\/\/.*$/gm, '')));
// git order: claims/POOL commit precedes the first poolbr.js commit
const log = execSync("git log --format='%H %ct' --reverse -- tools/score/v8/claims.md tools/score/v8/POOL.md", { encoding: 'utf8' }).trim().split('\n').filter(Boolean);
const brLog = execSync("git log --format='%H %ct' --reverse -- js/postflop/poolbr.js", { encoding: 'utf8' }).trim().split('\n').filter(Boolean);
if (!brLog.length) ok('claims committed (poolbr.js not committed yet)', log.length > 0);
else { const a = log[0].split(' '), b = brLog[0].split(' '); let anc = true; try { execSync(`git merge-base --is-ancestor ${a[0]} ${b[0]}`); } catch { anc = false; } ok('claims commit is an ancestor of the first poolbr.js commit', anc && +a[1] <= +b[1]); }
for (const f of process.argv.slice(2)) { const j = JSON.parse(fs.readFileSync(f, 'utf8')); ok(`${f}: JSON shape`, j.gauge === 'v8' && j.cats && Object.values(j.cats).every(c => typeof c.points === 'number' && typeof c.max === 'number' && c.subs)); }
process.exit(bad ? 1 : 0);
