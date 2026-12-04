// Trust gate (Levi, 2026-12-03: "I need to trust that this app will get my post-flop game where it needs to go").
// Run 8's table model agreed with only 3 of 8 sourced direction claims (tools/score/v8/claims.md). In the spot families whose
// claims still fail, the "vs this table" pick is shown only when it points the way the research says; otherwise it is withheld
// (labelled fallback, never graded). Families: river facing a bet (C3 passive raise, C4 maniac call-down, C7 passive double
// barrel: folding is the researched default, so a call or raise pick is withheld) and the turn with 3+ players (C8: check one
// pair more multiway, so a bet or raise pick is withheld).
export function untrustedPick({ street, toCall, nPlayers, pick }) {
  const a = String(pick || '').split(':')[0];
  if (street === 'river' && toCall > 0 && a !== 'fold') return 'calling or raising a river bet';
  if (street === 'turn' && nPlayers >= 3 && (a === 'bet' || a === 'raise')) return 'betting the turn with three or more players';
  return null;
}
export const keepSpot = (s) => !untrustedPick(s);
