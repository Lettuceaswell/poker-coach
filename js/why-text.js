// The words of the why tag (gauge v12-why). Pure strings, no imports. A line (the two numbers), a verdict (which kind, and when), and one
// next step that differs by kind. Plain words, at most 15 a sentence, "right N of M" with the count first. The three "when" reads are
// speculative (thin evidence, SPEC.md) and say "Early read." Neither "Balanced" nor "vs this table" is repeated: the card already carries
// its label.
const num = (x) => `${x.k} of ${x.n}`;
export function whyText(w) {
  const d = w.drill, t = w.table, c = w.when;
  const line = `In drills you are right ${num(d)} times. At the table, ${num(t)}.`;
  if (c) {
    const other = `Otherwise, ${num(c.base)}.`;
    if (c.kind === 'tilt') return { line, verdict: `It slips after a big loss. Right ${num(c.cond)} in the 12 hands after losing 50 BB. ${other} Early read.`, next: 'Next: after a big loss, stop for a few minutes.' };
    if (c.kind === 'fade') return { line, verdict: `It slips late in a sitting. Right ${num(c.cond)} after 90 minutes of play. ${other} Early read.`, next: 'Next: play shorter sessions. Stop at about 90 minutes.' };
    return { line, verdict: `It slips when you act fast. Right ${num(c.cond)} on your quickest decisions. ${other} Early read.`, next: 'Next: take a few more seconds on this spot before you act.' };
  }
  if (w.kind === 'unknown') return { line, verdict: 'You have not learned this one yet.', next: 'Next: do the lesson on it first, then the drills.' };
  return { line, verdict: 'You know this one. It slips at the table, not in drills.', next: 'Next: play it at the table. More drills will not fix it.' };
}
