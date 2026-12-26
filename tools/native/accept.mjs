// Accept check for the v3 pilot files (tools/native/night.mjs). Same checks as tools/solve9/accept.js, against the draft recipe:
// the larger player's gain <= 0.5% of pot (DECISIONS D3, D4), river betting in, the line's own flop sizes, the core's sha.
// Writes <dir>/manifest.json (accepted files only) and <dir>/rejects.json. The app does not read either yet.
//   node tools/native/accept.mjs [--dir data/club-flop-lib-v3-pilot] [--bar 0.5] [--dry]
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { checkFile } from '../solve9/accept.js';
import { RECIPE, v3Spec } from './night.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const dir = path.resolve(ROOT, arg('dir', 'data/club-flop-lib-v3-pilot')), bar = +arg('bar', 0.5);
const head = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim();
const v3 = { recipe: RECIPE, sizesOf: line => v3Spec(line).sizes };
const man = { v: 1, kind: 'club-flop-lib-v3', recipe: RECIPE, checkedAt: head, bar, built: new Date().toISOString(), lines: {}, files: {} }, rejects = {};
for (const line of fs.readdirSync(dir).filter(f => fs.statSync(path.join(dir, f)).isDirectory()).sort()) {
  for (const f of fs.readdirSync(path.join(dir, line)).filter(x => x.endsWith('.json')).sort()) {
    const rel = `${line}/${f}`, buf = fs.readFileSync(path.join(dir, rel));
    let body, why;
    try { body = JSON.parse(buf); why = checkFile(rel, body, { bar, head, v3 }); } catch (e) { why = ['unreadable: ' + e.message]; }
    if (why.length) { rejects[rel] = why; continue; }
    const L = (man.lines[body.acts] ||= { line, pot: body.pot, stack: body.stack, oop: body.oop, ip: body.ip, files: {} });
    L.files[body.flop] = rel;
    man.files[rel] = { sha256: crypto.createHash('sha256').update(buf).digest('hex'), bytes: buf.length, maxGainPct: body.stamp.maxGainPct, seconds: body.stamp.seconds, commit: body.stamp.commit.slice(0, 12), reach: body.__reach };
  }
}
man.accepted = Object.keys(man.files).length; man.rejected = Object.keys(rejects).length;
if (!process.argv.includes('--dry')) { fs.writeFileSync(path.join(dir, 'manifest.json'), JSON.stringify(man)); fs.writeFileSync(path.join(dir, 'rejects.json'), JSON.stringify(rejects, null, 1)); }
console.log(`accepted ${man.accepted}, rejected ${man.rejected} (bar ${bar}% of pot)`);
for (const [f, w] of Object.entries(rejects)) console.log(`  ${f}: ${w.join('; ')}`);
