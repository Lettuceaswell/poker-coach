// Regenerates tester-swarm/known-issues.md from backlog.md (every item not marked fixed) + AUDIT items still open.
// Run at the start of every test round:  node tester-swarm/kit/known-issues.mjs
// Fixed items are listed separately as "re-test these": a fixed item that is broken again is a NEW finding (regression) and scores.
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const b = fs.readFileSync(path.join(root, 'backlog.md'), 'utf8');
const open = [], fixed = [];
for (const line of b.split('\n')) {
  if (!line.startsWith('| B-')) continue;
  const c = line.split('|').map(s => s.trim());
  const id = c[1], title = c[3], status = c[c.length - 2] || '';
  (/fixed|decided|done|wontfix/i.test(status) ? fixed : open).push(`- ${id}: ${title}${/fixed/i.test(status) ? ` (${status})` : ''}`);
}
const out = `# Already known (generated ${new Date().toISOString().slice(0, 10)} by kit/known-issues.mjs; do not edit by hand)

A finding that repeats an OPEN item below scores 0. A new angle on one (a different screen, a worse consequence, a cheaper repro) scores as a new finding if you say which item it extends.

## Open backlog items (${open.length})
${open.join('\n')}

## Fixed or decided: RE-TEST these (${fixed.length})
Broken again = a regression, which scores as a major finding. Say "regression of B-xxx".
${fixed.join('\n') || '- (none yet)'}

## Also known (AUDIT-2026-12-05.md, still open, not in the backlog)
- Transfer from drills to the table is never measured; no held-out baseline.
- River "vs this table" answers are withheld or thin; Balanced has nothing for 3+ players postflop; first-in preflop table answers withheld UTG–SB.
- "+49 BB/100" edge is circular; pool model tuned to NL10/Vegas; one rake setting; preflop 100 BB only.
- A fresh install deals 6-max, not ClubWPT (AUDIT #2).
- Nothing measured on the real iPhone. Short phones (375x667) seat pairs overlap. Narrow bet-size menu.
- Feature sprawl (many menus, Analysis has 8 tabs): report a SPECIFIC cost of it, not the sprawl itself.
`;
fs.writeFileSync(path.join(root, 'known-issues.md'), out);
console.log(`known-issues.md: ${open.length} open, ${fixed.length} fixed/decided`);
