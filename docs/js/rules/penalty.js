// A penalty shootout: five kicks each, taken in turn, then one each until somebody is ahead.

export const KICKS = 5

/** `shots` holds each player's kicks so far, true for a goal. Returns the winner once nobody can change it, else null. */
export function decided(shots) {
  const goals = shots.map(s => s.filter(Boolean).length), [a, b] = shots.map(s => s.length)
  if (a >= KICKS && b >= KICKS) return a === b && goals[0] !== goals[1] ? (goals[0] > goals[1] ? 0 : 1) : null
  for (const pl of [0, 1]) if (goals[pl] > goals[1 - pl] + KICKS - shots[1 - pl].length) return pl
  return null
}
