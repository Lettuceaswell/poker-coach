// "vs this table" tree: the limp-aware 8-seat preflop tree. Base node ids (buildTree(8)) are preserved; one limper allowed
// ahead of the rest (LIMPS = 1) so a ClubWPT table's open-limps are on the tree. data/preflop-8-pool.bin is a full strategy
// over this tree, in node order, same byte layout as solve.js (169 x acts per decision node).
import { buildLimpTree } from './preflop-limp.js';

export const POOL_N = 8;
export const POOL_LIMPS = 1;
export function buildPoolTree(n = POOL_N) { return buildLimpTree(n, POOL_LIMPS); }
