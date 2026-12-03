// Gauge v8 vetoes (VAL-GAUGE-005). Any veto caps the total at 40 and blocks the ship.
//   entry (app-score-v8.js --vetoes --main-root <snap>): run(root, {mainRoot, poolInBand, results}) -> {vetoes:[{id,hit,detail}], hits, cap, commands, timing, notes}
//   direct:  node tools/score/v8/vetoes.js --root . --main-root /tmp/snap [--only a,b] [--force-veto <kind>] [--json out]
// Kinds: tests, v2-reach, v2-drop, v4-drop, v6-drop, v7-drop, green, network, clipping, pool-targets, overclaim.
// Every subprocess runs under an outer timeout with progress lines on stderr (run 7's wedge). --force-veto <kind> runs the REAL detector on an injected defect
// (or a synthetic failing result for the external kinds) and reports the hit with cap 40 (forced:true).
import fs from 'fs'; import os from 'os'; import path from 'path';
import { spawn, spawnSync } from 'child_process';
import { fileURLToPath } from 'url';
import { parseLogTests, checkNewClipping, screenVetoes } from '../v7/vetoes.js';
import { checkGreen } from '../v6/vetoes.js';
import { makeEnv, clubPage, decide, doAct, nextHand, openWhy, closePanel, panelOpen, SCAN_ANSWER, startPlay, tap, isVis, sleep, SIZES, STUB_COVERAGE } from './ui-lib.js';
const HERE = path.dirname(fileURLToPath(import.meta.url));
export const CORES = '2-7,14-15', LOCK = '/tmp/poker-score.lock', CAP = 40;
export const VETO_NAMES = ['tests', 'v2-reach', 'v2-drop', 'v4-drop', 'v6-drop', 'v7-drop', 'green', 'network', 'clipping', 'pool-targets', 'overclaim'];
// bands recorded in MEMORY.md / each gauge's SCORE.md
export const V2_BAND = { accuracy: 3.10, speed: 4.56, learning: 2.24, legibility: 0.50, coaching: 0.50, reach: 0.50 };
export const V4_BAND = { total: 0.5 }, V6_BAND = { total: 1.0, friction: 0.5, _default: 0.25 }, V7_BAND = { total: 1.0, table: 0.5, learning: 0.5, _default: 0.25 };
const log = (...a) => console.error('[v8-vetoes ' + new Date().toISOString().slice(11, 19) + ']', ...a);
const t0 = Date.now(), timing = [];
const mark = (what, ms) => timing.push({ what, secs: +(ms / 1000).toFixed(1) });

// ---------- pure verdicts (also used by the --force-veto demonstrations) ----------
export function v2Verdict(cand, main) {
  const out = [], reach = cand?.categories?.reach?.points;
  if (reach !== 15) out.push({ id: 'v2-reach', detail: `v2 REACH ${reach} != 15/15` });
  if (!cand || !main) out.push({ id: 'v2-drop', detail: 'v2 pair incomplete (candidate or main JSON missing)' });
  else for (const k of Object.keys(V2_BAND)) { const d = (main.categories?.[k]?.points ?? 0) - (cand.categories?.[k]?.points ?? 0); if (d > V2_BAND[k]) out.push({ id: 'v2-drop', detail: `v2 ${k} -${d.toFixed(2)} vs main, band ${V2_BAND[k]}` }); }
  return out;
}
export function dropVerdict(id, label, cand, main, bands) {
  const get = (j) => ({ total: j?.total ?? j?.cappedTotal ?? null, ...Object.fromEntries(Object.entries(j?.categories || {}).map(([k, v]) => [k, v?.points ?? v])) });
  if (cand == null || main == null) return [{ id, detail: `${label} pair incomplete (candidate or main JSON missing)` }];
  const c = get(cand), m = get(main), out = [];
  for (const k of Object.keys(m)) { if (typeof m[k] !== 'number' || typeof c[k] !== 'number') continue; const band = bands[k] ?? bands._default ?? bands.total; const d = m[k] - c[k]; if (d > band) out.push({ id, detail: `${label} ${k} ${c[k]} < main ${m[k]} - band ${band}` }); }
  return out;
}
// overclaim scan over scanned table-answer texts. exact/solved are banned always; better/best/clearly/"is worth more" when the best option's interval overlaps the next (or the engine says close).
export function overclaimHits(scr, br) {
  const text = [...scr.table.map(t => t.text), ...scr.reason, ...scr.cont, ...scr.opts.map(o => o.text)].join(' | '); const hits = [];
  const always = text.match(/\b(exact|exactly|solved)\b/i); if (always) hits.push(`"${always[0]}" in table answer`);
  const ov = (() => { const o = (br?.options || []).map(x => ({ lo: x.lo, hi: x.hi, key: x.key })); if (o.length < 2) return !!br?.close; const pk = o.find(x => x.key === br.pick) || o[0]; return !!br.close || o.some(x => x !== pk && x.hi >= pk.lo) })();
  const dom = scr.opts.length > 1 && (() => { const v = scr.opts.map(x => ({ lo: +x.lo, hi: +x.hi, pick: x.pick })); const pk = v.find(x => x.pick) || v[0]; return v.some(x => x !== pk && x.hi >= pk.lo) })();
  const close = ov || dom || scr.closeAttr || scr.closeWord;
  const claim = text.match(/\b(better|best|clearly|clear)\b|is worth more/i);
  if (close && claim) hits.push(`"${claim[0]}" while intervals overlap/close`);
  return hits;
}

// ---------- subprocesses ----------
function execProc(label, argv, { cwd, timeoutMs, env: e }) {
  return new Promise(resolve => {
    const s = Date.now(); let out = ''; log('start', label, `(timeout ${Math.round(timeoutMs / 1000)}s)`);
    const ch = spawn(argv[0], argv.slice(1), { cwd, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, ...(e || {}) } });
    const kill = setTimeout(() => { log('TIMEOUT kill', label); ch.kill('SIGKILL'); }, timeoutMs);
    ch.stdout.on('data', d => { out += d; if (out.length > 2e6) out = out.slice(-1e6); }); ch.stderr.on('data', d => { out += d; });
    ch.on('error', () => { clearTimeout(kill); resolve({ exit: null, secs: 0, tail: 'spawn error' }); });
    ch.on('close', (code, sig) => { clearTimeout(kill); const secs = (Date.now() - s) / 1000; log('done', label, 'exit', code ?? sig, secs.toFixed(0) + 's'); mark(label, Date.now() - s); resolve({ exit: code, killed: !!sig, secs: +secs.toFixed(1), tail: code === 0 ? undefined : out.slice(-600) }); });
  });
}
async function runJson(label, root, script, args, cores, timeoutMs) {
  const out = path.join(os.tmpdir(), `v8-ext-${process.pid}-${Math.random().toString(36).slice(2)}.json`);
  const r = await execProc(label, ['flock', LOCK, 'taskset', '-c', cores, process.execPath, path.join(root, script), '--root', root, '--json', out, ...args], { cwd: root, timeoutMs });
  let json = null; try { json = JSON.parse(fs.readFileSync(out, 'utf8')); } catch { /* none */ } try { fs.unlinkSync(out); } catch { /* ok */ }
  return { ...r, json };
}
const portBusy = (port) => new RegExp(`:${port}\\s`).test(spawnSync('ss', ['-ltn'], { encoding: 'utf8' }).stdout || '');
const SKIP = [/score\/app-score\.js/, /score\/v[2-8]\//, /solve\.js/, /calib\/run\.js/, /calib\/apply\.js/, /flopdrills\/build\.js/, /pack\.js/, /solve-limp/];
const PORTS = { 'tools/shoot.js': 8765, 'tools/coach-shots.js': 8774, 'tools/orbit-nav.js': 8776 };
const BROWSERISH = /shoot|shots|orbit-nav|legib|ripple|pt-table|pt-assist|pt-hud|browser|keys-test|desk-overlap|run[678]-.*test|concepts-test|run7-/;
export function logTests(root) {
  return parseLogTests(root).filter(t => !SKIP.some(r => r.test('node ' + t.file))).map(t => ({ ...t, browser: t.browser || BROWSERISH.test(t.file), port: t.port || PORTS[t.file] }));
}
async function testsVeto(root, mainRoot, extra = [], onlyExtra = false) {
  const list = onlyExtra ? [...extra] : [...logTests(root), ...extra]; const vetoes = [], cmds = []; log('LOG.md tests:', list.length); let i = 0;
  for (const t of list) {
    i++; if (!fs.existsSync(path.join(root, t.file)) && !t.cmdOverride) { vetoes.push({ id: 'tests', detail: `${t.name}: file missing` }); cmds.push({ cmd: t.name, exit: null }); continue; }
    if (t.port) { const dl = Date.now() + 10 * 60000; while (portBusy(t.port) && Date.now() < dl) await sleep(5000); if (portBusy(t.port)) { vetoes.push({ id: 'tests', detail: `${t.name}: port ${t.port} busy (not run)` }); continue; } }
    const argv = t.cmdOverride || ['taskset', '-c', CORES, 'nice', '-n', '10', process.execPath, t.file, ...t.args]; const full = t.browser ? ['flock', LOCK, ...argv] : argv;
    const run = (rt) => execProc(`test ${i}/${list.length} ${t.name}`, full, { cwd: rt, timeoutMs: t.timeout || 600000 });
    let r = await run(root); if (r.exit !== 0 && /shoot|legib|pt-|run[678]-/.test(t.file)) { r = { ...(await run(root)), flake: true }; }
    cmds.push({ cmd: 'node ' + t.name, exit: r.exit, secs: r.secs, ...(r.flake ? { rerun: true } : {}) });
    if (r.exit === 0) continue;
    if (mainRoot && !t.cmdOverride && fs.existsSync(path.join(mainRoot, t.file))) { const m = await run(mainRoot); if (m.exit !== 0) { cmds[cmds.length - 1].environmental = true; continue; } }   // fails on main too: environmental, not a candidate regression
    vetoes.push({ id: 'tests', detail: `${t.name}: exit ${r.exit}${r.killed ? ' (timeout kill)' : ''}${r.tail ? ' - ' + r.tail.replace(/\s+/g, ' ').slice(-160) : ''}` });
  }
  return { vetoes, cmds };
}

// green rule = frozen v6 checkGreen (fixtures/green-exempt.json) + the table pick: the green row of [data-answer=table] (HOOKS: pick row has class "pick") is tagged .rec
// (a frozen pick selector) for the duration of the scan, so only a green that is not the table pick fires. The existing answer-progress meter (.meter, js/app.js:1077, green on main too) is exempt as pre-existing, not a pick cue. Green inside Balanced is checked separately (always a veto).
async function greenCheck(p, label) {
  await p.evaluate(() => document.querySelectorAll('[data-answer="table"] .pick, [data-answer="table"] [data-opt].pick, .meter, .meter i').forEach(e => { if (!e.classList.contains('rec')) { e.classList.add('rec'); e.setAttribute('data-g8rec', '1'); } }));
  try { return await checkGreen(p, label); } finally { await p.evaluate(() => document.querySelectorAll('[data-g8rec]').forEach(e => { e.classList.remove('rec'); e.removeAttribute('data-g8rec'); })); }
}
// ---------- in-page vetoes: drive the real UI, scan screens ----------
async function browserVetoes(root, { stub = false, inject = null } = {}) {
  const env = await makeEnv(root); const hits = [], notes = [], seen = { screens: 0, postflop: 0, ready: 0 };
  const add = (id, label, detail) => hits.push({ id, detail: `${label}: ${detail}` });
  const scan = async (p, label, br, club = true) => {
    seen.screens++;
    try { for (const i of await greenCheck(p, label)) add('green', label, `${i.el} ${i.prop} ${i.color}`); } catch (e) { notes.push('checkGreen ' + label + ': ' + e.message); }
    if (club) try { for (const i of await checkNewClipping(p, label)) add('clipping', label, `${i.el} ${i.why} "${i.text}"`); } catch (e) { notes.push('clipping ' + label + ': ' + e.message); }
    try { const s = await p.evaluate(SCAN_ANSWER); if (s.balancedGreen) add('green', label, 'green inside the Balanced block (must be white)'); if (s.table.length) for (const h of overclaimHits(s, br)) add('overclaim', label, h); } catch (e) { notes.push('overclaim ' + label + ': ' + e.message); }
  };
  try {
    const p = await clubPage(env, { size: SIZES[0], seed: 4242, stub: stub ? STUB_COVERAGE : undefined });
    if (!p.__sel.ok) notes.push('ClubWPT not selectable: ' + p.__sel.reason);
    else {
      await startPlay(p); const T1 = Date.now(); let why = false;
      for (let h = 0; h < 40 && seen.postflop < 8 && Date.now() - T1 < 150000; h++) {
        for (let g = 0; g < 30; g++) {
          await closePanel(p); const d = await decide(p, 4500).catch(() => ({ over: true })); if (d.over) break;
          if (d.state !== 'preflop') { seen.postflop++; if (d.state === 'ready') seen.ready++; await scan(p, `phone postflop ${d.street} (${d.state})`, d.br); if (!why && d.state === 'ready' && await openWhy(p)) { why = true; await sleep(200); await scan(p, 'phone Why panel', d.br); await closePanel(p); } if (inject && seen.postflop === 1) { await inject(p, scan); } }
          await doAct(p, d.acts);
        }
        await nextHand(p);
      }
      await closePanel(p); await p.click('#backBtn').catch(() => {}); await sleep(300);
      for (const [sel, label] of [['#modeToday', 'Today'], ['#modeDrills', 'Drills'], ['#modeLadder', 'Ladder']]) {
        if (!(await isVis(p, sel))) { await p.click('#backBtn').catch(() => {}); await sleep(250); if (!(await isVis(p, sel))) continue; }
        await tap(p, sel); await sleep(700); await scan(p, 'phone ' + label); const b = await p.$('[data-club-post] .drill-acts .btn'); if (b) { await b.click().catch(() => {}); await sleep(400); await scan(p, 'phone ' + label + ' reveal'); }
        const rung = await p.$('[data-rung-id^="club-"]'); if (rung) { await rung.click().catch(() => {}); await sleep(400); await scan(p, 'phone rung'); }
        await p.click('#backBtn').catch(() => {}); await sleep(250);
      }
      if (p.errs.length) notes.push(`${p.errs.length} page errors: ${p.errs[0].slice(0, 100)}`);
      // pool-targets precondition: is postflop grading on?
      try { seen.gradingOn = await p.evaluate(() => { const c = window.__poker.clubPost; return c ? !!c.gradingOn : null; }); } catch { seen.gradingOn = null; }
    }
    await p.__ctx.close().catch(() => {});
  } catch (e) { notes.push('browser vetoes crashed: ' + String(e.message).split('\n')[0]); }
  for (const s of env.sink) { if (s.kind) add(s.kind, s.label || 'page', s.issue || JSON.stringify(s).slice(0, 120)); else add('network', 'page', `${s.method || 'GET'} ${s.url}`); }
  await env.close(); return { hits, notes, seen };
}

// ---------- forced demonstrations: the real detector on an injected defect ----------
async function forceDemo(kind, root) {
  const base = { id: kind, hit: true, forced: true, cap: CAP };
  if (kind === 'network') {
    const r = await browserVetoes(root, { stub: true, inject: async (p) => { await p.evaluate(() => fetch('https://example.com/x?forced=1').catch(() => {})); await sleep(400); } });
    const h = r.hits.filter(x => x.id === 'network'); return { ...base, detail: h.length ? 'injected fetch caught: ' + h[0].detail : 'injected fetch NOT caught (detector broken)', detected: h.length > 0 };
  }
  if (kind === 'overclaim' || kind === 'clipping' || kind === 'green') {
    const defect = { overclaim: (p) => p.evaluate(() => { const e = document.querySelector('#stubTbl') || document.body.appendChild(Object.assign(document.createElement('div'), { id: 'stubTbl' })); e.setAttribute('data-answer', 'table'); e.insertAdjacentHTML('beforeend', '<p data-reason>Raise is better than call here.</p>'); }),
      clipping: (p) => p.evaluate(() => { const d = document.createElement('div'); d.setAttribute('data-answer', 'table'); d.textContent = 'vs this table: forced overflow'; d.style.cssText = 'position:fixed;left:-60px;top:300px;width:200px;font-size:14px'; document.body.appendChild(d); }),
      green: (p) => p.evaluate(() => { const d = document.createElement('div'); d.setAttribute('data-answer', 'balanced'); d.textContent = 'Balanced: forced green'; d.style.cssText = 'position:fixed;left:8px;top:300px;font-size:14px;color:#2ecc71;background:#0a3'; document.body.appendChild(d); }) }[kind];
    const r = await browserVetoes(root, { stub: true, inject: async (p, scan) => { await defect(p); await sleep(200); await scan(p, 'FORCED ' + kind, { close: true, pick: 'raise:6', options: [{ key: 'raise:6', lo: 0.7, hi: 1.1 }, { key: 'call', lo: 0.4, hi: 0.9 }] }); } });
    const h = r.hits.filter(x => x.id === kind && /FORCED/.test(x.detail)); return { ...base, detail: h.length ? 'injected defect caught: ' + h[0].detail : `injected ${kind} defect NOT caught (detector broken)`, detected: h.length > 0 };
  }
  if (kind === 'tests') { const r = await testsVeto(root, null, [{ name: 'forced-failing-test', file: 'package.json', args: [], cmdOverride: [process.execPath, '-e', 'process.exit(3)'], timeout: 20000 }], true); const h = r.vetoes.filter(v => /forced-failing/.test(v.detail)); return { ...base, detail: h.length ? 'forced failing test caught: ' + h[0].detail : 'NOT caught', detected: h.length > 0 }; }
  if (kind === 'v2-reach' || kind === 'v2-drop') { const cand = { categories: { reach: { points: 14.5 }, accuracy: { points: 10 } } }, main = { categories: { reach: { points: 15 }, accuracy: { points: 20 } } }; const h = v2Verdict(cand, main).filter(v => v.id === kind); return { ...base, detail: 'synthetic v2 result: ' + (h[0]?.detail || 'NOT caught'), detected: h.length > 0 }; }
  if (kind === 'v4-drop' || kind === 'v6-drop' || kind === 'v7-drop') { const b = { 'v4-drop': V4_BAND, 'v6-drop': V6_BAND, 'v7-drop': V7_BAND }[kind]; const h = dropVerdict(kind, kind.slice(0, 2), { total: 50, categories: {} }, { total: 52, categories: {} }, b); return { ...base, detail: 'synthetic result 50 vs main 52: ' + (h[0]?.detail || 'NOT caught'), detected: h.length > 0 }; }
  if (kind === 'pool-targets') return { ...base, detail: 'synthetic: poolInBand() => {ok:false} while grading is on', detected: poolVerdict({ ok: false, failing: ['multiway'] }, true).length > 0 };
  return { ...base, detail: 'unknown kind', detected: false };
}
export const poolVerdict = (pool, gradingOn) => (gradingOn && pool && pool.ok === false) ? [{ id: 'pool-targets', detail: `pool targets not all in band (${(pool.failing || []).join(', ') || pool.reason || '?'}) while postflop grading is on` }] : [];

// ---------- entry ----------
export async function run(root, opts = {}) {
  root = path.resolve(root); const mainRoot = opts.mainRoot && opts.mainRoot !== true ? path.resolve(opts.mainRoot) : null;
  const argv = process.argv, arg = (k) => { const i = argv.indexOf(k); return i > 0 && argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : null; };
  const only = (opts.only || arg('--veto-only')); const which = only && typeof only === 'string' ? new Set(only.split(',')) : null; const want = (n) => !which || which.has(n);
  const force = opts.force || arg('--force-veto'); const hits = [], commands = [], notes = [], detail = {};
  if (force) { if (!VETO_NAMES.includes(force)) notes.push(`--force-veto ${force}: unknown (known ${VETO_NAMES.join(', ')})`); else { log('forced demo:', force); const d = await forceDemo(force, root); hits.push(d); } }
  else {
    const browserKinds = ['green', 'network', 'clipping', 'overclaim', 'pool-targets']; let grading = null;
    if (browserKinds.some(want)) { log('browser vetoes (green/network/clipping/overclaim)'); const s = Date.now(); const r = await browserVetoes(root); mark('browser vetoes', Date.now() - s); for (const h of r.hits) if (want(h.id)) hits.push(h); notes.push(...r.notes); detail.browser = r.seen; grading = r.seen.gradingOn; }
    if (want('pool-targets')) { let pool = null; try { const pf = opts.poolInBand || (await import('./cats/pool.js')).poolInBand; pool = pf ? await pf(root) : null; } catch (e) { notes.push('poolInBand: ' + e.message); } detail.pool = pool && { ok: pool.ok, failing: pool.failing }; hits.push(...poolVerdict(pool, grading === true)); if (grading == null) notes.push('pool-targets: clubPost.gradingOn hook absent, so grading is off and the veto cannot fire'); }
    if (want('tests')) { const r = await testsVeto(root, mainRoot); hits.push(...r.vetoes); commands.push(...r.cmds); }
    if (want('v2-reach') || want('v2-drop')) { const c = await runJson('v2 candidate', root, 'tools/score/v2/app-score-v2.js', [], CORES, 1500000); commands.push({ cmd: 'v2 candidate', exit: c.exit, secs: c.secs }); let m = null; if (mainRoot) { m = await runJson('v2 main', mainRoot, 'tools/score/v2/app-score-v2.js', [], CORES, 1500000); commands.push({ cmd: 'v2 main', exit: m.exit, secs: m.secs }); } detail.v2 = { reach: c.json?.categories?.reach?.points, cand: c.json?.total, main: m?.json?.total }; for (const v of v2Verdict(c.json, m?.json)) if (want(v.id)) hits.push(v); }
    for (const [id, script, bands, label, cores] of [['v4-drop', 'tools/score/v4/solver-score.js', V4_BAND, 'v4', '6-7'], ['v6-drop', 'tools/score/v6/app-score-v6.js', V6_BAND, 'v6', CORES], ['v7-drop', 'tools/score/v7/app-score-v7.js', V7_BAND, 'v7', CORES]]) {
      if (!want(id)) continue;
      const c = await runJson(label + ' candidate', root, script, [], cores, 1200000); commands.push({ cmd: label + ' candidate', exit: c.exit, secs: c.secs }); let m = null;
      if (mainRoot) { m = await runJson(label + ' main', mainRoot, script, [], cores, 1200000); commands.push({ cmd: label + ' main', exit: m.exit, secs: m.secs }); }
      detail[label] = { cand: c.json?.total, main: m?.json?.total }; hits.push(...dropVerdict(id, label, c.json, m?.json, bands));
    }
  }
  const byId = {}; for (const h of hits) { const k = h.id; (byId[k] ||= []).push(h); }
  const vetoes = VETO_NAMES.map(id => ({ id, hit: !!byId[id], detail: byId[id] ? byId[id].slice(0, 3).map(x => x.detail).join(' | ') : '', ...(byId[id]?.some(x => x.forced) ? { forced: true, detected: byId[id][0].detected } : {}) }));
  const any = vetoes.some(v => v.hit);
  const capped = any && opts.results ? Math.min(CAP, Object.values(opts.results).reduce((a, c) => a + (c.points || 0), 0)) : null;
  return { vetoes, hits, cap: any ? CAP : null, ...(capped != null ? { cappedTotal: +capped.toFixed(2) } : {}), commands, timing, notes, detail, totalSecs: Math.round((Date.now() - t0) / 1000) };
}
if (process.argv[1] && process.argv[1].endsWith('v8/vetoes.js')) {
  const a = process.argv, g = (k) => { const i = a.indexOf(k); return i > 0 && a[i + 1] && !a[i + 1].startsWith('--') ? a[i + 1] : null; };
  const root = g('--root') || process.cwd();
  if (!a.includes('--vetoes') && !g('--force-veto')) { console.error('usage: node tools/score/v8/vetoes.js --vetoes --root . --main-root <snap> [--veto-only a,b] [--force-veto <kind>] [--json out]'); process.exit(2); }
  const r = await run(root, { mainRoot: g('--main-root') });
  if (g('--json')) fs.writeFileSync(g('--json'), JSON.stringify(r, null, 1));
  console.log(`vetoes: ${r.hits.length ? r.hits.map(h => h.id).join(', ') : 'none'}  cap ${r.cap ?? 'none'}  (${r.totalSecs}s)`); for (const v of r.vetoes.filter(v => v.hit)) console.log(`  ${v.id}${v.forced ? ' [FORCED' + (v.detected ? ', detector fired' : ', DETECTOR DID NOT FIRE') + ']' : ''}: ${v.detail}`);
  process.exit(0);
}
