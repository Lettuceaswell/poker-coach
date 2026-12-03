// Gauge v7 vetoes. In-page: network (via v6 guard, installed in lib.newPage), green (v6 fixture + ClubWPT rule), clipping on new ClubWPT screens.
// External (--vetoes): every LOG.md test exits 0, v2/v4/v6 vs main bands. Any veto caps the total at 40.
import fs from 'fs'; import os from 'os'; import path from 'path';
import { spawn, spawnSync } from 'child_process';
import { checkGreen } from '../v6/vetoes.js';
export const CORES = '2-7,14-15';
const LOCK = '/tmp/poker-score.lock';
const sleep = ms => new Promise(r => setTimeout(r, ms));
export const VETO_NAMES = ['tests', 'v2-reach', 'v2-drop', 'v4-drop', 'v6-drop', 'green', 'network', 'clipping', 'pool-targets'];

const NEWSEL = '[data-answer],[data-why-diff],[data-estimate],[data-read-table],[data-rung-id^="club-"],#modeClubWarmup';
// clipping on new ClubWPT screens: every visible new-hook element (and its text leaves) must sit inside the viewport minus safe area and not be cut by an overflow ancestor
export async function checkNewClipping(page, label) {
  const phone = /phone/i.test(label);
  return page.evaluate(({ NEWSEL, top, bot, label }) => {
    const vw = innerWidth, vh = innerHeight, out = [];
    const vis = (e) => { for (let n = e; n && n.nodeType === 1; n = n.parentElement) { const c = getComputedStyle(n); if (c.display === 'none' || c.visibility === 'hidden' || +c.opacity < 0.05) return false; } const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1; };
    const name = (e) => (e.id ? '#' + e.id : e.tagName.toLowerCase()) + (typeof e.className === 'string' && e.className.trim() ? '.' + e.className.trim().split(/\s+/)[0] : '');
    for (const root of document.querySelectorAll(NEWSEL)) {
      if (!vis(root)) continue;
      for (const e of [root, ...root.querySelectorAll('button,[role=button],input,.mixrow,p,span,b,div')]) {
        if (!vis(e) || (e !== root && e.children.length && !/^(BUTTON|INPUT)$/.test(e.tagName))) continue;
        const r = e.getBoundingClientRect(); let scrollY = false, why = '';
        for (let p = e.parentElement; p && p !== document.documentElement; p = p.parentElement) {
          const c = getComputedStyle(p), pr = p.getBoundingClientRect(); if (/auto|scroll/.test(c.overflowY)) scrollY = true; if (!pr.width || !pr.height) continue;
          if (/hidden|clip/.test(c.overflowX) && !/auto|scroll/.test(c.overflowX) && (r.left < pr.left - 1 || r.right > pr.right + 1)) { why = 'cut-x by ' + name(p); break; }
          if (/hidden|clip/.test(c.overflowY) && !scrollY && (r.top < pr.top - 1 || r.bottom > pr.bottom + 1)) { why = 'cut-y by ' + name(p); break; }
        }
        if (!why && (r.left < -1 || r.right > vw + 1)) why = 'outside viewport x';
        if (!why && !scrollY && r.bottom > 0 && r.top < vh && (r.top < top - 1 || r.bottom > vh - bot + 1)) why = 'inside safe area';
        if (!why && /hidden|clip/.test(getComputedStyle(e).overflowX) && e.scrollWidth > e.clientWidth + 1 && e.clientWidth > 0) why = 'text clipped x';
        if (why) out.push({ label, el: name(e), text: (e.innerText || '').trim().slice(0, 40), why });
      }
    }
    return out.slice(0, 5);
  }, { NEWSEL, top: phone ? 47 : 0, bot: phone ? 34 : 0, label });
}
// run all in-page veto checks on a screen; pushes to env.sink. ctx 'club' => ClubWPT rules too.
export async function screenVetoes(env, page, label, club) {
  try { for (const i of await checkGreen(page, label)) env.sink.push({ kind: 'green', label, issue: `${i.el} ${i.prop} ${i.color}` }); } catch (e) { env.notes.push('checkGreen ' + label + ': ' + e.message); }
  if (club) try { for (const i of await checkNewClipping(page, label)) env.sink.push({ kind: 'clipping', label, issue: `${i.el} ${i.why} "${i.text}"` }); } catch (e) { env.notes.push('newClipping ' + label + ': ' + e.message); }
}

// ---------- LOG.md test list ----------
const SKIP = [/score\/app-score\.js/, /score\/v[2-7]\//, /solve\.js/, /calib\/run\.js/, /calib\/apply\.js/, /flopdrills\/build\.js/, /pack\.js/, /solve-limp/];
const DEFAULT_ARGS = { 'tools/sim.js': ['300'], 'tools/mapcheck.js': ['6', '300'], 'tools/postflop-test.js': ['--quick'], 'tools/threeway-test.js': ['--quick'] };
const PORTS = { 'tools/shoot.js': 8765, 'tools/coach-shots.js': 8774, 'tools/orbit-nav.js': 8776 };
const BROWSERISH = /shoot|shots|orbit-nav|legib|ripple|pt-table|pt-assist|pt-hud|browser|keys-test|desk-overlap|run[67]-.*test|concepts-test|run7-/;
export function parseLogTests(root) {
  const md = fs.readFileSync(path.join(root, 'LOG.md'), 'utf8'); const out = [], seen = new Set();
  for (const line of md.split('\n')) {
    const m = line.match(/^\|\s*`(node [^`]+)`\s*\|/); if (!m) continue;
    let cmd = m[1].trim(); const file = (cmd.match(/node (\S+)/) || [])[1]; if (!file || SKIP.some(r => r.test(cmd)) || seen.has(file)) continue;
    let args = cmd.replace(/^node \S+\s*/, '').replace(/\[[^\]]*\]/g, '').replace(/<[^>]*>/g, '').trim().split(/\s+/).filter(Boolean);
    if (DEFAULT_ARGS[file]) args = DEFAULT_ARGS[file];
    seen.add(file); out.push({ name: file.replace(/^tools\//, '').replace(/\.js$/, '') + (args.length ? ' ' + args.join(' ') : ''), file, args, browser: BROWSERISH.test(file), port: PORTS[file], timeout: /pt-hud|pt-assist|today|limp-hands/.test(file) ? 1200000 : 600000 });
  }
  return out;
}
const portBusy = (port) => new RegExp(`:${port}\\s`).test(spawnSync('ss', ['-ltn'], { encoding: 'utf8' }).stdout || '');
function exec(root, t) {
  return new Promise(resolve => {
    const t0 = Date.now();
    if (!fs.existsSync(path.join(root, t.file))) return resolve({ name: t.name, exit: null, ok: false, missing: true, secs: 0 });
    const base = ['taskset', '-c', CORES, 'nice', '-n', '10', process.execPath, t.file, ...t.args];
    const argv = t.browser ? ['flock', LOCK, ...base] : base; let out = '';
    const ch = spawn(argv[0], argv.slice(1), { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] });
    const kill = setTimeout(() => ch.kill('SIGKILL'), t.timeout);
    ch.stdout.on('data', d => { out += d; if (out.length > 2e6) out = out.slice(-1e6); }); ch.stderr.on('data', d => { out += d; });
    ch.on('close', code => { clearTimeout(kill); resolve({ name: t.name, exit: code, ok: code === 0, secs: +((Date.now() - t0) / 1000).toFixed(1), tail: code === 0 ? undefined : out.slice(-800) }); });
  });
}
function runJson(root, script, args, cores) {
  const out = path.join(os.tmpdir(), `v7-ext-${process.pid}-${Math.random().toString(36).slice(2)}.json`); const t0 = Date.now();
  const r = spawnSync('flock', [LOCK, 'taskset', '-c', cores, process.execPath, path.join(root, script), '--root', root, '--json', out, ...args], { encoding: 'utf8', timeout: 1800000, maxBuffer: 1 << 28 });
  let j = null; try { j = JSON.parse(fs.readFileSync(out, 'utf8')); } catch { /* none */ } try { fs.unlinkSync(out); } catch { /* ok */ }
  return { json: j, exit: r.status, secs: +((Date.now() - t0) / 1000).toFixed(1) };
}
const V2_BAND = { accuracy: 3.10, speed: 4.56, learning: 2.24, legibility: 0.50, coaching: 0.50, reach: 0.50 };
const V4_BAND = 0.5, V6_BAND = 1.0;

/** runExternalVetoes({root, mainRoot, which:Set|null}) -> {vetoes:[{name,detail}], commands, detail} */
export async function runExternalVetoes({ root, mainRoot, which } = {}) {
  const want = (n) => !which || which.has(n); const vetoes = [], commands = [], detail = {};
  if (want('tests')) {
    const list = parseLogTests(root); detail.logTests = list.map(t => t.name);
    const results = []; const q = [...list];
    const worker = async (browserLane) => { for (;;) { const i = q.findIndex(t => !!t.browser === browserLane); if (i < 0) return; const t = q.splice(i, 1)[0];
      if (t.port) { const dl = Date.now() + 15 * 60000; while (portBusy(t.port) && Date.now() < dl) await sleep(10000); if (portBusy(t.port)) { results.push({ name: t.name, ok: false, exit: null, notRun: `port ${t.port} busy` }); continue; } }
      let r = await exec(root, t); if (!r.ok && !r.missing && /shoot/.test(t.file)) { const again = await exec(root, t); r = { ...again, flake: true }; }
      if (!r.ok) { if (r.missing) {} else if (mainRoot) { const m = await exec(mainRoot, t); r.main = { exit: m.exit, ok: m.ok }; if (!m.ok) r.environmental = true; } }
      results.push(r); } };
    await Promise.all([worker(false), worker(true)]);
    for (const r of results) { commands.push({ cmd: 'node ' + r.name, exit: r.exit, secs: r.secs, ...(r.environmental ? { environmental: true } : {}), ...(r.flake ? { flake: true } : {}) }); if (r.ok || r.environmental) continue; vetoes.push({ name: 'tests', detail: `${r.name}: ${r.missing ? 'file missing' : r.notRun || 'exit ' + r.exit}` }); }
  }
  const v2 = want('v2-reach') || want('v2-drop');
  if (v2) {
    const m = mainRoot ? runJson(mainRoot, 'tools/score/v2/app-score-v2.js', [], CORES) : null; const c = runJson(root, 'tools/score/v2/app-score-v2.js', [], CORES);
    commands.push({ cmd: 'v2 (candidate)', exit: c.exit, secs: c.secs }); if (m) commands.push({ cmd: 'v2 (main)', exit: m.exit, secs: m.secs });
    const reach = c.json?.categories?.reach?.points; detail.v2 = { reach, cand: c.json?.total, main: m?.json?.total, drops: {} };
    if (reach !== 15) vetoes.push({ name: 'v2-reach', detail: `REACH ${reach} != 15` });
    if (m?.json && c.json) for (const k of Object.keys(V2_BAND)) { const d = (m.json.categories[k]?.points ?? 0) - (c.json.categories[k]?.points ?? 0); detail.v2.drops[k] = +d.toFixed(2); if (d > V2_BAND[k]) vetoes.push({ name: 'v2-drop', detail: `${k} -${d.toFixed(2)} > band ${V2_BAND[k]}` }); }
    else vetoes.push({ name: 'v2-drop', detail: 'v2 pair incomplete (no main root or no JSON)' });
  }
  if (want('v4-drop')) {
    const m = mainRoot ? runJson(mainRoot, 'tools/score/v4/solver-score.js', [], '6-7') : null; const c = runJson(root, 'tools/score/v4/solver-score.js', [], '6-7');
    detail.v4 = { cand: c.json?.total, main: m?.json?.total }; commands.push({ cmd: 'v4 (candidate)', exit: c.exit, secs: c.secs });
    if (c.json?.total == null || m?.json?.total == null) vetoes.push({ name: 'v4-drop', detail: 'v4 pair incomplete' }); else if (m.json.total - c.json.total > V4_BAND) vetoes.push({ name: 'v4-drop', detail: `v4 ${c.json.total} < main ${m.json.total} - ${V4_BAND}` });
  }
  if (want('v6-drop')) {
    const m = mainRoot ? runJson(mainRoot, 'tools/score/v6/app-score-v6.js', [], CORES) : null; const c = runJson(root, 'tools/score/v6/app-score-v6.js', [], CORES);
    detail.v6 = { cand: c.json?.total, main: m?.json?.total }; commands.push({ cmd: 'v6 (candidate)', exit: c.exit, secs: c.secs });
    if (c.json?.total == null || m?.json?.total == null) vetoes.push({ name: 'v6-drop', detail: 'v6 pair incomplete' }); else if (m.json.rawTotal != null && m.json.total - c.json.total > V6_BAND) vetoes.push({ name: 'v6-drop', detail: `v6 ${c.json.total} < main ${m.json.total} - ${V6_BAND}` });
  }
  return { vetoes, commands, detail };
}
