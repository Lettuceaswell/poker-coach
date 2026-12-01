// Gauge v6 vetoes (VAL-GAUGE-003). In-gauge page checks (network guard, clipping, green, rewards) + external veto set.
// Any veto caps the total at 40. Page-check functions run in Chromium via playwright pages the caller owns.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { spawn, spawnSync } from 'node:child_process';
const here = path.dirname(fileURLToPath(import.meta.url));
const GREEN_FILE = path.join(here, '../fixtures/green-exempt.json');
const sleep = ms => new Promise(r => setTimeout(r, ms));

// ---------- 1. network guard ----------
// context.route('**') aborts and records every request whose origin differs from `origin` (data:/blob:/about: allowed).
export async function installNetworkGuard(context, origin, sink) {
  await context.route('**', route => {
    const u = route.request().url();
    if (/^(data|blob|about):/.test(u)) return route.continue();
    let o = ''; try { o = new URL(u).origin; } catch { /* unparsable => treat as foreign */ }
    if (o === origin) return route.continue();
    sink.push({ url: u.slice(0, 200), method: route.request().method() });
    return route.abort();
  });
}

// ---------- 2. clipping ----------
// Every visible button/[role=button]/input and text leaf inside the active panel/screen must be inside the viewport minus
// the emulated safe area (47 top / 34 bottom when label says phone) and not cut by an overflow:hidden/clip ancestor.
export async function checkClipping(page, label) {
  const phone = /phone/i.test(label);
  return page.evaluate(({ label, top, bot }) => {
    const vw = innerWidth, vh = innerHeight, issues = [];
    const root = document.querySelector('#panel.on') || document.querySelector('[data-today]:not([hidden])') || document.body;
    const vis = (e) => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); return r.width > 0 && r.height > 0 && c.display !== 'none' && c.visibility !== 'hidden' && +c.opacity > 0.01; };
    const name = (e) => (e.id ? '#' + e.id : e.tagName.toLowerCase()) + (typeof e.className === 'string' && e.className.trim() ? '.' + e.className.trim().split(/\s+/).slice(0, 3).join('.') : '');
    const box = (r) => ({ x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) });
    const chain = (e) => { const a = []; for (let p = e.parentElement; p && p !== document.documentElement; p = p.parentElement) a.push(p); return a; };
    const seen = new Set();
    // NEW-screen scope (v6 re-freeze): hooks from HOOKS.md; everything else is a pre-existing screen (notes, not a veto)
    const NEWSEL = '[data-today],[data-rung-id],[data-rung-part],[data-earned],[data-leak-state="closed"],#menuData,#backupBtn,#restoreBtn,.drill-acts';
    const panelNew = !!root.querySelector('[data-today],[data-rung-id],[data-rung-part],#backupBtn') || !!root.closest('[data-today]');
    const isNewEl = (e) => panelNew || !!e.closest(NEWSEL);
    const report = (e, why, extra) => { const k = name(e) + why; if (seen.has(k)) return; seen.add(k); issues.push({ label, isNew: isNewEl(e), el: name(e), text: (e.innerText || e.value || '').trim().slice(0, 40), why, rect: box(e.getBoundingClientRect()), ...extra }); };
    const test = (e, isText) => {
      const r = e.getBoundingClientRect(); const anc = chain(e);
      // parked off-screen by a transform (closed sheet/panel) is not on screen: skip when wholly outside the viewport
      if ((r.top >= vh || r.bottom <= 0 || r.left >= vw || r.right <= 0) && anc.some(p => { const t = getComputedStyle(p).transform; return t && t !== 'none'; })) return;
      // behind a sheet/panel that is not the active one? skip elements that are covered entirely by an overlay is out of scope.
      let scrollY = false;
      for (const p of anc) {
        const c = getComputedStyle(p), pr = p.getBoundingClientRect();
        const clipX = /hidden|clip/.test(c.overflowX), clipY = /hidden|clip/.test(c.overflowY);
        if (/auto|scroll/.test(c.overflowY)) scrollY = true;
        if (pr.width === 0 || pr.height === 0) continue;
        if (clipX && (r.left < pr.left - 1 || r.right > pr.right + 1) && !(/auto|scroll/.test(c.overflowX))) return report(e, 'cut-by-overflow-x', { ancestor: name(p), ancRect: box(pr) });
        if (clipY && !scrollY && (r.top < pr.top - 1 || r.bottom > pr.bottom + 1)) return report(e, 'cut-by-overflow-y', { ancestor: name(p), ancRect: box(pr) });
      }
      if (r.left < -1 || r.right > vw + 1) return report(e, 'outside-viewport-x');
      if (!scrollY && (r.top < top - 1 || r.bottom > vh - bot + 1)) { if (r.bottom > 0 && r.top < vh) return report(e, top || bot ? 'inside-safe-area' : 'outside-viewport-y', { safe: [top, bot] }); }
      if (isText) { const c = getComputedStyle(e); if (/hidden|clip/.test(c.overflowX) && e.scrollWidth > e.clientWidth + 1 && e.clientWidth > 0) report(e, 'text-overflow-x', { scroll: e.scrollWidth, client: e.clientWidth }); if (/hidden|clip/.test(c.overflowY) && e.scrollHeight > e.clientHeight + 1 && e.clientHeight > 0) report(e, 'text-overflow-y', { scroll: e.scrollHeight, client: e.clientHeight }); }
    };
    for (const e of root.querySelectorAll('button, [role=button], input, select, textarea')) if (vis(e)) test(e, true);
    for (const e of root.querySelectorAll('*')) {
      if (!vis(e) || e.children.length) continue;
      if (![...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue;
      if (e.closest('button, [role=button]')) continue;
      test(e, true);
    }
    return issues;
  }, { label, top: phone ? 47 : 0, bot: phone ? 34 : 0 });
}

// ---------- 3. green ----------
export async function checkGreen(page, label) {
  const cfg = JSON.parse(fs.readFileSync(GREEN_FILE, 'utf8'));
  // v6 extra exempt: +BB review elements and earned gold is not green; coach pick selectors come from the frozen file.
  const extra = ['#panel .bb-saved', '[data-bb-saved]', '[data-bb-saved] *', '#panel [data-plus-bb]', '.grade.g', '.grade.g *', '.dot.g'];
  const r = await page.evaluate((cfg) => {
    const hsl = (c) => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const [r, g, b, a = 1] = m[1].split(/[ ,\/]+/).filter(Boolean).map(Number); if (a < 0.15) return null;
      const R = r / 255, G = g / 255, B = b / 255, mx = Math.max(R, G, B), mn = Math.min(R, G, B), l = (mx + mn) / 2, d = mx - mn; if (!d) return null;
      const s = d / (1 - Math.abs(2 * l - 1)); let h = mx === R ? ((G - B) / d) % 6 : mx === G ? (B - R) / d + 2 : (R - G) / d + 4; h = (h * 60 + 360) % 360; return { h, s, l }; };
    const green = (c) => { const x = hsl(c); return x && x.h >= 90 && x.h <= 160 && x.s > 0.35 && x.l >= 0.2 && x.l <= 0.8; };
    const sel = (e) => (e.id ? '#' + e.id : e.tagName.toLowerCase()) + (typeof e.className === 'string' && e.className.trim() ? '.' + e.className.trim().split(/\s+/).join('.') : '');
    const m = (e, list) => list.some(s => { try { return e.matches(s); } catch { return false; } });
    const viol = [], picks = [];
    for (const e of document.querySelectorAll('body *')) {
      const r = e.getBoundingClientRect(), cs = getComputedStyle(e);
      if (!(r.width > 0 && r.height > 0) || cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) continue;
      const found = [];
      if ([...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && green(cs.color)) found.push(['color', cs.color]);
      if (green(cs.backgroundColor)) found.push(['background', cs.backgroundColor]);
      for (const side of ['Top', 'Right', 'Bottom', 'Left']) if (parseFloat(cs['border' + side + 'Width']) > 0 && cs['border' + side + 'Style'] !== 'none' && green(cs['border' + side + 'Color'])) { found.push(['border', cs['border' + side + 'Color']]); break; }
      if (parseFloat(cs.outlineWidth) > 0 && cs.outlineStyle !== 'none' && green(cs.outlineColor)) found.push(['outline', cs.outlineColor]);
      for (const x of (cs.boxShadow || '').match(/rgba?\([^)]*\)/g) || []) if (green(x)) { found.push(['shadow', x]); break; }
      for (const x of (cs.backgroundImage || '').match(/rgba?\([^)]*\)/g) || []) if (green(x)) { found.push(['gradient', x]); break; }
      if (e instanceof SVGElement) { if (cs.fill !== 'none' && green(cs.fill)) found.push(['fill', cs.fill]); if (cs.stroke !== 'none' && green(cs.stroke)) found.push(['stroke', cs.stroke]); }
      for (const f of found) { const o = { el: sel(e), prop: f[0], color: f[1], text: (e.innerText || '').slice(0, 24) }; if (m(e, cfg.pick)) picks.push(o); else if (!m(e, cfg.exempt)) viol.push(o); }
    }
    return { viol, picks };
  }, { pick: cfg.pick, exempt: [...cfg.exempt.map(x => x.selector), ...extra] });
  return r.viol.map(v => ({ label, ...v }));
}

// ---------- 4. rewards ----------
// Any visible [data-earned] plus main's current reward/personal-best elements ([data-reward] from reward.js, .pg-best from progress.js).
export async function detectRewards(page) {
  return page.evaluate(() => {
    const vis = (e) => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); return r.width > 0 && r.height > 0 && c.display !== 'none' && c.visibility !== 'hidden' && +c.opacity > 0.01; };
    const out = [];
    const RX = /personal best|accuracy (is )?(up|moved|rose)|leak closed|streak/i;
    for (const e of document.querySelectorAll('body *')) {
      if (e.children.length || !vis(e) || !RX.test(e.textContent || '')) continue;
      if (e.closest('[data-earned],[data-reward],.pg-best,[data-judgment] .drill-fb,.drill-explain,#feedback,.fb')) continue;
      out.push({ kind: 'text', text: (e.innerText || '').trim().slice(0, 80) });
    }
    for (const [kind, s] of [['earned', '[data-earned]'], ['reward', '[data-reward]'], ['personal-best', '.pg-best']])
      for (const e of document.querySelectorAll(s)) if (vis(e)) out.push({ kind: kind === 'earned' ? 'earned:' + (e.getAttribute('data-earned') || '') : kind, text: (e.innerText || '').trim().slice(0, 80) });
    return out;
  });
}

// ---------- 5. external vetoes ----------
const CORES = '8-9,14-15';
const LOCK = '/tmp/poker-score.lock';
// LOG.md test lists, replicated from tools/score/v4/vetoes.js (not exported there) + the later tests ship1 ran.
const FAST = [
  { name: 'rules-test', args: ['tools/rules-test.js'] },
  { name: 'sim 300', args: ['tools/sim.js', '300'], extra: o => !/HANG|CHIPS|DRIFT|LOST/.test(o) },
  { name: 'coach-test', args: ['tools/coach-test.js'] },
  { name: 'postflop-test --quick', args: ['tools/postflop-test.js', '--quick'], extra: o => !/^\s+FAIL/m.test(o), flaky: true },
  { name: 'mapcheck 6 300', args: ['tools/mapcheck.js', '6', '300'], extra: o => /exact [\d.]+%/.test(o) },
  { name: 'postflop-regress', args: ['tools/postflop-regress.js'] },
  { name: 'threeway-test --quick', args: ['tools/threeway-test.js', '--quick'] },
  { name: 'calib-verdict-test', args: ['tools/calib-verdict-test.js'] },
  { name: 'wasm-parity-test', args: ['tools/wasm-parity-test.js'] },
  { name: 'nashconv-test', args: ['tools/calib/nashconv-test.js'] },
  { name: 'offtree-test', args: ['tools/offtree-test.js'] },
  { name: 'multiway-narrow-test', args: ['tools/multiway-narrow-test.js'] },
  { name: 'limp-lock-test', args: ['tools/limp-lock-test.js'] },
  { name: 'coach-test-limp', args: ['tools/coach-test-limp.js'] },
  { name: 'limp-compat-test', args: ['tools/limp-compat-test.js'] },
];
const BROWSER = [
  { name: 'shoot', args: ['tools/shoot.js'], port: 8765, flaky: true },
  { name: 'coach-shots', args: ['tools/coach-shots.js'], port: 8774 },
  { name: 'orbit-nav', args: ['tools/orbit-nav.js'], port: 8776 },
  { name: 'legib-chips', args: ['tools/legib-chips.js'] },
  { name: 'ripple-shots', args: ['tools/ripple-shots.js'] },
  { name: 'pt-table-check', args: ['tools/pt-table-check.js'] },
  { name: 'pt-assist-test', args: ['tools/pt-assist-test.js'], timeout: 900000 },
  { name: 'wasm-browser-test', args: ['tools/wasm-browser-test.js'] },
  { name: 'limp-browser-test', args: ['tools/limp-browser-test.js'] },
  { name: 'limp-hands-test', args: ['tools/limp-hands-test.js'], timeout: 900000 },
  { name: 'keys-test', args: ['tools/keys-test.js'] },
  { name: 'desk-overlap', args: ['tools/desk-overlap.js'] },
];
export const TEST_LISTS = { FAST, BROWSER };
const portBusy = (port) => new RegExp(`:${port}\\s`).test(spawnSync('ss', ['-ltn'], { encoding: 'utf8' }).stdout || '');

function exec(root, t, browser, cores = CORES) {
  return new Promise(resolve => {
    const t0 = Date.now();
    const base = ['taskset', '-c', cores, 'nice', '-n', '10', process.execPath, ...t.args];
    const argv = browser ? ['flock', LOCK, ...base] : base;
    let out = '';
    if (!fs.existsSync(path.join(root, t.args[0]))) return resolve({ name: t.name, cmd: 'node ' + t.args.join(' '), exit: null, ok: false, missing: true, secs: 0 });
    const ch = spawn(argv[0], argv.slice(1), { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] });
    const kill = setTimeout(() => ch.kill('SIGKILL'), t.timeout || 300000);
    ch.stdout.on('data', d => { out += d; if (out.length > 2e6) out = out.slice(-1e6); });
    ch.stderr.on('data', d => { out += d; });
    ch.on('close', (code) => { clearTimeout(kill); const ok = code === 0 && (!t.extra || t.extra(out)); resolve({ name: t.name, cmd: 'node ' + t.args.join(' '), exit: code, ok, secs: +((Date.now() - t0) / 1000).toFixed(1), tail: ok ? undefined : out.slice(-1200) }); });
  });
}

function runJsonScorer(root, script, args, cores) {
  const out = path.join(os.tmpdir(), `v6-ext-${process.pid}-${Math.random().toString(36).slice(2)}.json`);
  const t0 = Date.now();
  const r = spawnSync('flock', [LOCK, 'taskset', '-c', cores, process.execPath, path.join(root, script), '--root', root, '--json', out, ...args], { encoding: 'utf8', timeout: 1500000, maxBuffer: 1 << 28 });
  let j = null; try { j = JSON.parse(fs.readFileSync(out, 'utf8')); } catch { /* none */ }
  try { fs.unlinkSync(out); } catch { /* ok */ }
  return { json: j, exit: r.status, secs: +((Date.now() - t0) / 1000).toFixed(1) };
}

// v2 category noise bands (MDE) mirrored from tools/score/v4/vetoes.js V2_MDE (tools/score/v2/SCORE.md bands)
const V2_BAND = { accuracy: 3.10, speed: 4.56, learning: 2.24, legibility: 0.50, coaching: 0.50, reach: 0.50 };
const V4_BASE = 58.57, V4_BAND = 0.5;

/** runExternalVetoes({root, mainRoot, json, skipBrowser, only}) -> {vetoes:[{id,why}], commands:[{cmd,exit,secs}], detail} */
export async function runExternalVetoes({ root, mainRoot, json, skipBrowser = false, v4 = true, v2 = true } = {}) {
  const vetoes = [], commands = [], detail = {};
  const fast = await Promise.all(FAST.map(t => exec(root, t, false)));
  for (let r of fast) {
    if (!r.ok && !r.missing && FAST.find(t => t.name === r.name).flaky) { const again = await exec(root, FAST.find(t => t.name === r.name), false); r = { ...again, flake: true, first: { exit: r.exit } }; }
    commands.push(r);
  }
  if (!skipBrowser) for (const t of BROWSER) {
    if (t.port) { const dl = Date.now() + 15 * 60000; while (portBusy(t.port) && Date.now() < dl) await sleep(10000); if (portBusy(t.port)) { commands.push({ name: t.name, cmd: 'node ' + t.args.join(' '), exit: null, ok: false, notRun: 'port ' + t.port + ' busy', secs: 0 }); continue; } }
    let r = await exec(root, t, true);
    if (!r.ok && t.flaky) { const again = await exec(root, t, true); r = { ...again, flake: true, first: { exit: r.exit } }; }
    commands.push(r);
  }
  for (const r of commands) {
    if (r.ok) continue;
    if (r.missing) { vetoes.push({ id: 'test-missing', why: r.name + ' (tools file absent)' }); continue; }
    if (r.notRun) { vetoes.push({ id: 'test-not-run', why: `${r.name}: ${r.notRun}` }); continue; }
    // paired attribution on main: failing on main too => environmental, not a veto
    if (mainRoot) { const def = [...FAST, ...BROWSER].find(t => t.name === r.name); const m = await exec(mainRoot, def, BROWSER.includes(def)); r.main = { exit: m.exit, ok: m.ok }; if (!m.ok) { r.environmental = true; continue; } }
    vetoes.push({ id: 'test-failure', why: r.name });
  }
  if (v2) {
    const pair = {};
    if (mainRoot) { const m = runJsonScorer(mainRoot, 'tools/score/v2/app-score-v2.js', [], CORES); pair.main = m.json; commands.push({ cmd: 'node tools/score/v2/app-score-v2.js (main)', exit: m.exit, secs: m.secs }); }
    const c = runJsonScorer(root, 'tools/score/v2/app-score-v2.js', [], CORES); pair.cand = c.json; commands.push({ cmd: 'node tools/score/v2/app-score-v2.js (candidate)', exit: c.exit, secs: c.secs });
    const drops = {};
    if (!pair.cand) vetoes.push({ id: 'v2-no-result', why: 'candidate v2 produced no JSON' });
    else {
      const reach = pair.cand.categories?.reach?.points;
      if (reach !== 15) vetoes.push({ id: 'v2-reach', why: `REACH ${reach} != 15` });
      if (pair.main) for (const k of Object.keys(V2_BAND)) { const d = (pair.main.categories[k]?.points ?? 0) - (pair.cand.categories[k]?.points ?? 0); drops[k] = { main: pair.main.categories[k]?.points, cand: pair.cand.categories[k]?.points, drop: +d.toFixed(3), band: V2_BAND[k] }; if (d > V2_BAND[k]) vetoes.push({ id: 'v2-drop', why: `${k} -${d.toFixed(2)} > band ${V2_BAND[k]}` }); }
      else vetoes.push({ id: 'v2-no-main', why: 'no mainRoot given: categories not compared to bands' });
    }
    detail.v2 = { drops, reach: pair.cand?.categories?.reach?.points, mainTotal: pair.main?.total, candTotal: pair.cand?.total };
  }
  if (v4) {
    const r = runJsonScorer(root, 'tools/score/v4/solver-score.js', [], '6-7');
    commands.push({ cmd: 'taskset -c 6-7 node tools/score/v4/solver-score.js', exit: r.exit, secs: r.secs });
    const total = r.json?.total ?? null;
    detail.v4 = { total, base: V4_BASE, band: V4_BAND };
    if (total == null) vetoes.push({ id: 'v4-no-result', why: 'solver-score produced no total' });
    else if (total < V4_BASE - V4_BAND) vetoes.push({ id: 'v4-drop', why: `v4 total ${total} < ${V4_BASE} - ${V4_BAND}` });
  }
  const res = { vetoes, commands: commands.map(c => ({ cmd: c.cmd, exit: c.exit, secs: c.secs, ...(c.flake ? { flake: true } : {}), ...(c.environmental ? { environmental: true } : {}) })), detail };
  if (json) fs.writeFileSync(json, JSON.stringify(res, null, 2));
  return res;
}
