// Gauge v4 vetoes (VAL-G4-009): LOG.md tests, FROZEN.sha256 checks (v1, v2, v4), v2 comparison vs fresh origin/main.
// Any veto => cappedTotal = min(total, 40). A check that could not run => vetoStatus "inconclusive"
// (cappedTotal still reported; the run counts as NOT passed for ships and keep decisions until rerun clean).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync, execFileSync } from 'node:child_process';
import { now, r3 } from './lib.js';

export const V2_MDE = { accuracy: 3.10, speed: 4.56, learning: 2.24, legibility: 0.50, coaching: 0.50, reach: 0.50 };
const CORES = '8-9,14-15';
const LOCK = '/tmp/poker-score.lock';
const sleep = ms => new Promise(r => setTimeout(r, ms));

// ---------- frozen files ----------
// The v4 manifest is pinned to the FREEZE COMMIT: every file the freeze-commit manifest lists, and the manifest itself, must be
// byte-identical to that commit's blobs (git object store of the GAUGE repo, so regenerating the manifest or editing the file in
// the candidate root cannot hide a change). A missing v4 manifest is a veto. The commit sha is hard-coded below and recorded in
// MEMORY.md; this line is normalized away only when comparing vetoes.js itself (the sha cannot be inside the commit it names).
const FREEZE_COMMIT = 'cb1eaf83c0e2889ec21d0c4ded1a7f84b433cfb0';
const FREEZE_LINE = /^const FREEZE_COMMIT = '[0-9a-f]{40}';$/m;
const norm = (name, buf) => name === 'vetoes.js' ? Buffer.from(buf.toString('utf8').replace(FREEZE_LINE, "const FREEZE_COMMIT = '<freeze>';")) : buf;
const GAUGE_REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../..');
const blobAt = (rel) => execFileSync('git', ['show', `${FREEZE_COMMIT}:${rel}`], { cwd: GAUGE_REPO, maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'pipe'] });

export function v4FrozenCheck(root) {
  const dir = path.join(root, 'tools/score/v4'), bad = [];
  if (!/^[0-9a-f]{40}$/.test(FREEZE_COMMIT) || /^0+$/.test(FREEZE_COMMIT)) return { name: 'v4', status: 'FREEZE_COMMIT not set', ok: false, bad: ['freeze commit constant missing'], freezeCommit: FREEZE_COMMIT };
  const manifest = path.join(dir, 'FROZEN.sha256');
  if (!fs.existsSync(manifest)) return { name: 'v4', status: 'MISSING manifest', ok: false, bad: ['tools/score/v4/FROZEN.sha256 missing'], freezeCommit: FREEZE_COMMIT };
  let frozenManifest;
  try { frozenManifest = blobAt('tools/score/v4/FROZEN.sha256').toString('utf8'); } catch (e) { return { name: 'v4', status: 'freeze commit unreadable', ok: false, bad: [String(e.message).slice(0, 150)], freezeCommit: FREEZE_COMMIT }; }
  const files = frozenManifest.split('\n').filter(Boolean).map(l => l.slice(66));
  // 1. manifest in the root must be the committed one (vetoes.js's own line is excluded: it carries the normalized constant)
  const strip = t => t.split('\n').filter(l => l && !l.endsWith('  vetoes.js')).join('\n');
  if (strip(fs.readFileSync(manifest, 'utf8')) !== strip(frozenManifest)) bad.push('manifest differs from the freeze-commit manifest');
  // 2. every file the freeze manifest lists is identical to the freeze commit's blob
  for (const f of files) {
    const fp = path.join(dir, f);
    if (!fs.existsSync(fp)) { bad.push(`${f}: missing`); continue; }
    let want; try { want = blobAt('tools/score/v4/' + f); } catch (e) { bad.push(`${f}: not in freeze commit`); continue; }
    if (!norm(f, fs.readFileSync(fp)).equals(norm(f, want))) bad.push(`${f}: differs from freeze commit ${FREEZE_COMMIT.slice(0, 8)}`);
  }
  // 3. the root manifest's own hashes still hold (catches stale/hand-edited manifest lines)
  const r = spawnSync('sha256sum', ['-c', manifest], { cwd: dir, encoding: 'utf8' });
  for (const l of (r.stdout + r.stderr).split('\n').filter(l => /FAILED|No such file|WARNING/.test(l))) bad.push('sha256sum: ' + l);
  return { name: 'v4', status: bad.length ? 'MISMATCH' : 'ok', ok: !bad.length, bad, freezeCommit: FREEZE_COMMIT, files: files.length };
}

export function frozenCheck(root) {
  const sets = [['v1', root, 'tools/score/FROZEN.sha256'], ['v2', path.join(root, 'tools/score/v2'), 'tools/score/v2/FROZEN.sha256']];
  const res = [];
  for (const [name, cwd, rel] of sets) {
    const file = path.join(root, rel);
    if (!fs.existsSync(file)) { res.push({ name, status: 'missing', ok: false }); continue; }
    const r = spawnSync('sha256sum', ['-c', file], { cwd, encoding: 'utf8' });
    const bad = (r.stdout + r.stderr).split('\n').filter(l => /FAILED|No such file|WARNING/.test(l));
    res.push({ name, status: r.status === 0 ? 'ok' : 'MISMATCH', ok: r.status === 0, bad });
  }
  res.push(v4FrozenCheck(root));
  return res;
}

// ---------- LOG.md tests ----------
const FAST = [
  { name: 'rules-test', args: ['tools/rules-test.js'] },
  { name: 'sim 300', args: ['tools/sim.js', '300'], extra: o => !/HANG|CHIPS|DRIFT|LOST/.test(o) },
  { name: 'coach-test', args: ['tools/coach-test.js'] },
  { name: 'postflop-test --quick', args: ['tools/postflop-test.js', '--quick'], extra: o => !/^\s+FAIL/m.test(o), flaky: true },
  { name: 'mapcheck 6 300', args: ['tools/mapcheck.js', '6', '300'], extra: o => /exact [\d.]+%/.test(o) },
  { name: 'postflop-regress', args: ['tools/postflop-regress.js'] },
  { name: 'threeway-test --quick', args: ['tools/threeway-test.js', '--quick'] },
  { name: 'calib-verdict-test', args: ['tools/calib-verdict-test.js'] },
];
const BROWSER = [
  { name: 'shoot', args: ['tools/shoot.js'], port: 8765, flaky: true },
  { name: 'coach-shots', args: ['tools/coach-shots.js'], port: 8774 },
  { name: 'orbit-nav', args: ['tools/orbit-nav.js'], port: 8776 },
  { name: 'legib-chips', args: ['tools/legib-chips.js'] },
  { name: 'ripple-shots', args: ['tools/ripple-shots.js'] },
  { name: 'pt-table-check', args: ['tools/pt-table-check.js'] },
  { name: 'pt-assist-test', args: ['tools/pt-assist-test.js'], timeout: 900000 },
];
const PT_HUD = { name: 'pt-hud-test', args: ['tools/pt-hud-test.js'], timeout: 1800000 };

function portBusy(port) { const r = spawnSync('ss', ['-ltn'], { encoding: 'utf8' }); return new RegExp(`:${port}\\s`).test(r.stdout || ''); }

function exec(root, t, browser) {
  return new Promise(resolve => {
    const t0 = now();
    const base = ['taskset', '-c', CORES, 'nice', '-n', '10', process.execPath, ...t.args];
    const argv = browser ? ['flock', LOCK, ...base] : base;
    let out = '';
    const ch = spawn(argv[0], argv.slice(1), { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] });
    const kill = setTimeout(() => ch.kill('SIGKILL'), t.timeout || 300000);
    ch.stdout.on('data', d => { out += d; if (out.length > 2e6) out = out.slice(-1e6); });
    ch.stderr.on('data', d => { out += d; });
    ch.on('close', (code, sig) => {
      clearTimeout(kill);
      const ok = code === 0 && (!t.extra || t.extra(out));
      resolve({ name: t.name, cmd: 'node ' + t.args.join(' '), exit: code, signal: sig, ok, ms: Math.round(now() - t0), tail: ok ? undefined : out.slice(-1500), out });
    });
  });
}
const strip = r => { const { out, ...x } = r; return x; };
const defOf = r => [...FAST, ...BROWSER, PT_HUD].find(t => t.name === r.name) || r;

export async function runTests(root, opts = {}) {
  const results = [], inconclusive = [];
  const fast = await Promise.all(FAST.map(t => exec(root, t, false)));
  // flake rule: a LONE failure of postflop-test that passes alone on rerun is a flake (both runs recorded)
  const failed = fast.filter(r => !r.ok);
  for (const r of fast) {
    if (!r.ok && failed.length === 1 && FAST.find(t => t.name === r.name).flaky) {
      const again = await exec(root, FAST.find(t => t.name === r.name), false);
      results.push({ ...strip(r), flake: again.ok, rerun: strip(again) });
      if (again.ok) results[results.length - 1].ok = true;
    } else results.push(strip(r));
  }
  const list = [...BROWSER, ...(opts.ptHud ? [PT_HUD] : [])];
  for (const t of list) {
    if (opts.skipBrowser) { inconclusive.push(`${t.name}: skipped (--skip-browser)`); results.push({ name: t.name, ok: false, skipped: true }); continue; }
    if (t.port) {
      const deadline = Date.now() + (opts.portWaitMs ?? 15 * 60000);
      while (portBusy(t.port) && Date.now() < deadline) await sleep(10000);
      if (portBusy(t.port)) { inconclusive.push(`${t.name}: port ${t.port} busy, not run`); results.push({ name: t.name, ok: false, notRun: 'port busy' }); continue; }
    }
    let r = await exec(root, t, true);
    if (!r.ok && t.flaky && /waitTurn/.test(r.out || '')) { // lone shoot waitTurn timeout -> rerun alone
      const again = await exec(root, t, true);
      r = { ...r, flake: again.ok, rerun: strip(again), ok: again.ok };
    }
    results.push(strip(r));
  }
  const real = results.filter(r => !r.ok && !r.skipped && !r.notRun).map(r => r.name);
  return { results, failed: real, inconclusive };
}

// ---------- D-002 paired attribution ----------
// A failing LOG.md test is re-run on the fresh origin/main snapshot (back to back, same load). Fails there too => 'environmental'
// (recorded with both logs, NOT a veto). Passes there => 'candidate' (veto). Mutates and returns `results`.
export async function attributeFailures(mainRoot, results) {
  for (const r of results) {
    if (r.ok || r.skipped || r.notRun) continue;
    const def = defOf(r), browser = !!def.port || BROWSER.some(t => t.name === r.name) || r.name === PT_HUD.name;
    const m = await exec(mainRoot, def, browser);
    r.main = strip(m);
    r.attribution = m.ok ? 'candidate' : 'environmental';
    if (!m.ok) r.environmental = true;
  }
  return results;
}

// ---------- v2 comparison against fresh origin/main ----------
function sh(cwd, cmd, args) { return execFileSync(cmd, args, { cwd, encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'pipe'] }).trim(); }
function runV2(script, snap, out) {
  return spawnSync('flock', [LOCK, 'taskset', '-c', CORES, process.execPath, script, '--root', snap, '--json', out], { encoding: 'utf8', timeout: 1500000, maxBuffer: 1 << 28 });
}
// Fresh snapshots: candidate (HEAD) and origin/main, symlinked node_modules and data. Used by the v2 comparison and by the
// paired attribution of failing LOG.md tests.
export async function buildSnapshots(root) {
  const tag = `g4v2-${process.pid}`;
  const S = { cand: `/tmp/${tag}-cand`, main: `/tmp/${tag}-main`, ddir: `/tmp/${tag}-maindata` };
  S.cleanup = () => { for (const s of [S.cand, S.main]) { try { sh(root, 'git', ['worktree', 'remove', '--force', s]); } catch {} } try { fs.rmSync(S.ddir, { recursive: true, force: true }); } catch {} };
  try {
    try { sh(root, 'git', ['fetch', 'origin']); } catch (e) { S.cleanup(); return { error: 'git fetch origin failed: ' + String(e.message).slice(0, 200) }; }
    const mainSha = sh(root, 'git', ['rev-parse', 'origin/main']), candSha = sh(root, 'git', ['rev-parse', 'HEAD']);
    Object.assign(S, { mainSha, candSha, dirtyTracked: sh(root, 'git', ['status', '--porcelain', '--untracked-files=no']).length > 0 });
    sh(root, 'git', ['worktree', 'add', '--detach', S.cand, candSha]);
    sh(root, 'git', ['worktree', 'add', '--detach', S.main, mainSha]);
    fs.mkdirSync(S.ddir, { recursive: true });
    const link = (snap, name, target) => { try { fs.unlinkSync(path.join(snap, name)); } catch {} fs.mkdirSync(path.dirname(path.join(snap, name)), { recursive: true }); fs.symlinkSync(target, path.join(snap, name)); };
    if (fs.existsSync(path.join(root, 'node_modules'))) for (const s of [S.cand, S.main]) link(s, 'node_modules', path.join(root, 'node_modules'));
    for (const f of fs.readdirSync(path.join(root, 'data')).filter(f => /^preflop-\d\.(bin|vis)$/.test(f))) link(S.cand, 'data/' + f, path.join(root, 'data', f));
    if (fs.existsSync(path.join(root, 'data/eq169.bin'))) for (const s of [S.cand, S.main]) link(s, 'data/eq169.bin', path.join(root, 'data/eq169.bin'));
    // main's bins: unpack the tracked .gz of origin/main
    for (const n of [3, 4, 5, 6]) for (const ext of ['bin', 'vis']) {
      const gz = execFileSync('git', ['show', `${mainSha}:data/preflop-${n}.${ext}.gz`], { cwd: root, maxBuffer: 1 << 28 });
      const dst = path.join(S.ddir, `preflop-${n}.${ext}`);
      fs.writeFileSync(dst, execFileSync('gzip', ['-dc'], { input: gz, maxBuffer: 1 << 28 }));
      link(S.main, `data/preflop-${n}.${ext}`, dst);
    }
    return S;
  } catch (e) { S.cleanup(); return { error: String(e.stack || e).slice(0, 400) }; }
}

export async function v2Compare(root, S) {
  const info = {};
  try {
    if (S.error) return { status: 'inconclusive', why: S.error };
    const { cand, main, ddir, mainSha, candSha, dirtyTracked } = S; Object.assign(info, { mainSha, candSha, dirtyTracked });
    const script = path.join(root, 'tools/score/v2/app-score-v2.js');
    const oM = path.join(ddir, 'main.json'), oC = path.join(ddir, 'cand.json');
    const t0 = now();
    const rm = runV2(script, main, oM), rc = runV2(script, cand, oC);
    info.wall_s = r3((now() - t0) / 1000);
    if (!fs.existsSync(oM) || !fs.existsSync(oC)) return { status: 'inconclusive', why: `v2 produced no JSON (main exit ${rm.status}, cand exit ${rc.status})`, ...info };
    const M = JSON.parse(fs.readFileSync(oM, 'utf8')), C = JSON.parse(fs.readFileSync(oC, 'utf8'));
    const drops = {}, bad = [];
    for (const k of Object.keys(V2_MDE)) {
      const d = (M.categories[k]?.points ?? 0) - (C.categories[k]?.points ?? 0);
      drops[k] = { main: M.categories[k]?.points, cand: C.categories[k]?.points, drop: r3(d), mde: V2_MDE[k] };
      if (d > V2_MDE[k]) bad.push(k);
    }
    const newVetoes = (C.vetoes || []).filter(v => !(M.vetoes || []).includes(v));
    return { status: bad.length || newVetoes.length ? 'veto' : 'clean', drops, bad, newVetoes, mainTotal: M.total, candTotal: C.total, ...info };
  } catch (e) {
    return { status: 'inconclusive', why: String(e.stack || e).slice(0, 400), ...info };
  }
}

/** checks: subset of ['frozen','tests','v2']. Returns {vetoes:[{id,why}], vetoStatus, detail}. */
export async function runVetoes(ctx, checks = ['frozen', 'tests', 'v2'], opts = {}) {
  const vetoes = [], inconclusive = [], detail = {}; let S = null;
  if (checks.includes('frozen')) {
    detail.frozen = frozenCheck(ctx.root);
    for (const f of detail.frozen) if (!f.ok) vetoes.push({ id: 'frozen-change', why: `${f.name}: ${f.status} ${(f.bad || []).join('; ')}` });
  }
  if (checks.includes('tests')) {
    detail.tests = await runTests(ctx.root, opts);
    if (detail.tests.failed.length) { // D-002: re-run each failing test on the fresh origin/main snapshot
      S = await buildSnapshots(ctx.root);
      if (S.error) inconclusive.push('paired attribution: ' + S.error);
      else {
        await attributeFailures(S.main, detail.tests.results);
        detail.tests.environmental = detail.tests.results.filter(r => r.environmental).map(r => r.name);
        detail.tests.failed = detail.tests.results.filter(r => !r.ok && !r.skipped && !r.notRun && !r.environmental).map(r => r.name);
      }
    }
    for (const n of detail.tests.failed) vetoes.push({ id: 'test-failure', why: n });
    inconclusive.push(...detail.tests.inconclusive);
  }
  if (checks.includes('v2')) {
    if (!S) S = await buildSnapshots(ctx.root);
    detail.v2 = await v2Compare(ctx.root, S);
    if (detail.v2.status === 'veto') vetoes.push({ id: 'v2-drop', why: [...(detail.v2.bad || []).map(k => `${k} -${detail.v2.drops[k].drop} > MDE ${V2_MDE[k]}`), ...(detail.v2.newVetoes || []).map(v => 'v2 veto ' + v)].join('; ') });
    else if (detail.v2.status !== 'clean') inconclusive.push('v2: ' + detail.v2.why);
  }
  if (S && !S.error) S.cleanup();
  const vetoStatus = vetoes.length ? 'vetoed' : inconclusive.length ? 'inconclusive' : 'clean';
  return { vetoes, vetoStatus, inconclusive, detail, checks };
}
