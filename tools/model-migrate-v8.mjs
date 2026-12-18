#!/usr/bin/env node
// One-off (D17, 2026-12-18): the model stamp widened from PERSONA_HASH (personas + weights + CLUB_MODEL_VERSION) to MODEL
// (js/model.js: + CLUB_OPEN_SIZES + PRICE_VERSION). A file stamped with the old hash of THIS tree's personas, weights and
// version 8 was priced on exactly today's model (CLUB_OPEN_SIZES is unchanged since it came in with v8, e119c66f; PRICE_VERSION
// starts at 1), so its stamp is renamed to MODEL. Any other stamp (or none) is left as it is: the app then refuses it (D16).
//   node tools/model-migrate-v8.mjs [--check]
import fs from 'node:fs';
import * as BOTS from '../js/bots.js';
import { hash64, MODEL, MODEL_HASH } from '../js/model.js';
const OLD = hash64(JSON.stringify(BOTS.CLUB_PERSONAS) + JSON.stringify(BOTS.CLUB_WEIGHTS) + 'v' + BOTS.CLUB_MODEL_VERSION);
if (BOTS.CLUB_MODEL_VERSION !== 8) { console.log(`model-migrate-v8: bots.js is v${BOTS.CLUB_MODEL_VERSION}, nothing to rename`); process.exit(0); }
const check = process.argv.includes('--check');
let n = 0;
for (const f of ['data/postflop-club-drills.json', 'data/checkup-spots.json', 'data/club-post-items.json']) {
  const txt = fs.readFileSync(f, 'utf8'), from = `"model":"clubwpt-${OLD}"`, from1 = `"model": "clubwpt-${OLD}"`;
  const k = txt.split(from).length - 1 + txt.split(from1).length - 1;
  if (k > 1) throw new Error(`${f}: ${k} model stamps`);
  if (k === 1 && !check) { fs.writeFileSync(f, txt.replace(from, `"model":"${MODEL}"`).replace(from1, `"model": "${MODEL}"`)); n++; }
  console.log(`${f}: ${k ? `clubwpt-${OLD} -> ${MODEL}` : 'left as is'}`);
}
{ const f = 'data/pool-check.json', j = JSON.parse(fs.readFileSync(f, 'utf8'));
  if (j.hash === OLD) { const txt = fs.readFileSync(f, 'utf8'); if (txt.split(OLD).length !== 2) throw new Error(f + ': hash not found once'); if (!check) { fs.writeFileSync(f, txt.replace(OLD, MODEL_HASH)); n++; } console.log(`${f}: ${OLD} -> ${MODEL_HASH}`); } else console.log(`${f}: left as is (${j.hash})`); }
console.log(`model-migrate-v8: ${n} files renamed`);
