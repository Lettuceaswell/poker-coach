// D21 shared by tools/mark-rated-dep.mjs (writes the marks) and tools/heal/data-invariant-test.js (fails when a re-price or a merge lost them,
// which happened on 2026-12-20: 238 drill marks went and shaky spots moved the Table Rating until v173).
import { createHash } from 'node:crypto';
import { MODEL } from '../../js/model.js';
export const RATED_FILES = ['postflop-club-drills.json', 'checkup-spots.json'];
export const RATED_DEP_DIR = 'research/optimal/experiments/e018-rated-dep';
// the check's answers hold for these exact spots, seeds and table model only
export const inputHash = (S) => createHash('sha256').update(JSON.stringify([MODEL, S.map(s => [s.id, s.seed, s._spot])])).digest('hex').slice(0, 16);
