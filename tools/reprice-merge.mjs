#!/usr/bin/env node
// D14/D15 (2026-12-18): folds a whole-model re-price of the lesson files into the shipped data, keeping history.
//   node tools/reprice-merge.mjs <club-post-lessons pass file> <old club-lessons.json copy> <label>
// club-post-lessons.json: every row the pass priced replaces its old row, and the old row (minus its own passes) goes first
// in `passes` (earlier passes kept); rows the pass did not price (iso-raise: dropped from the Ladder, preflop) keep their
// numbers and say what they were priced on (pricedOn). The file is stamped model = MODEL (js/model.js).
// club-lessons.json (just rewritten by tools/club-lessons.js): the iso-raise `dropped` mark comes back from the old copy.
// Then js/rung-value.js is rebuilt from the new Ladder values (tools/build-rung-value.js).
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { MODEL, MODEL_VERSION } from '../js/model.js';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const [passFile, oldClubLessons, label = 'v' + MODEL_VERSION] = process.argv.slice(2);
const LES = path.join(ROOT, 'data/club-post-lessons.json');
const old = JSON.parse(fs.readFileSync(LES, 'utf8')), pass = JSON.parse(fs.readFileSync(passFile, 'utf8'));
if (pass.model !== MODEL) throw new Error(`pass ${passFile} model ${pass.model} != ${MODEL}`);
const strip = (o) => ({ rule: o.rule, mistake: o.mistake, bbPer100Spots: o.bbPer100Spots, ci95: o.ci95, n: o.n, hands: o.hands, seeds: o.seeds,
  note: `before the ${label} re-price (${String(old.modelNote || old.model).slice(0, 80)})` });
const newBy = Object.fromEntries(pass.lessons.map(r => [r.id, r]));
const rows = old.lessons.map(r => {
  const n = newBy[r.id];
  if (!n) return { ...r, pricedOn: `not re-run at ${label}: ${String(old.modelNote || old.model).slice(0, 80)}` };
  const { passes, rank, ...prev } = r; void rank;
  return { ...n, passes: [strip(prev), ...(passes || [])] };
});
for (const r of pass.lessons) if (!old.lessons.some(x => x.id === r.id)) rows.push(r);
const post = rows.filter(r => r.id !== 'iso-raise').sort((a, b) => b.bbPer100Spots - a.bbPer100Spots); post.forEach((r, i) => { r.rank = i + 1; });
const doc = { v: 1, model: MODEL, modelNote: pass.modelNote, method: pass.method, seeds: pass.seeds, lessons: [...post, ...rows.filter(r => r.id === 'iso-raise')],
  repriced: { date: new Date().toISOString().slice(0, 10), by: 'DECISIONS D14/D27', file: path.relative(ROOT, passFile), note: `six postflop lessons re-run on model ${label} (${MODEL}) at the 6 BB cap, same seeds as before (paired), earlier numbers kept in passes; iso-raise (dropped from the Ladder) not re-run` },
  ...(old.examples ? { examples: old.examples } : {}) };
fs.writeFileSync(LES, JSON.stringify(doc, null, 1) + '\n');
for (const r of doc.lessons) console.log(r.id.padEnd(28), String(r.bbPer100Spots).padStart(8), '±' + r.ci95, r.passes ? 'was ' + r.passes[0].bbPer100Spots + ' ±' + r.passes[0].ci95 : r.pricedOn || '');
if (oldClubLessons) {
  const CLF = path.join(ROOT, 'data/club-lessons.json'), cl = JSON.parse(fs.readFileSync(CLF, 'utf8')), o = JSON.parse(fs.readFileSync(oldClubLessons, 'utf8'));
  if (cl.model !== MODEL) throw new Error(`data/club-lessons.json model ${cl.model} != ${MODEL}`);
  for (const l of cl.lessons) { const p = o.lessons.find(x => x.id === l.id); if (p && p.dropped) l.dropped = p.dropped; if (p) l.before = { bbPer100: p.bbPer100, ci95: p.ci95, n: p.n, note: 'before the ' + label + ' re-price (pool model before v7, 8 BB cap)' }; }
  fs.writeFileSync(CLF, JSON.stringify(cl, null, 1) + '\n');
  for (const l of cl.lessons) console.log('club-lessons', l.id.padEnd(14), String(l.bbPer100).padStart(7), '±' + l.ci95, 'was', l.before ? l.before.bbPer100 + ' ±' + l.before.ci95 : '-', l.dropped ? '(dropped)' : '');
}
console.log(execFileSync(process.execPath, [path.join(ROOT, 'tools/build-rung-value.js')], { cwd: ROOT, encoding: 'utf8' }).trim());
