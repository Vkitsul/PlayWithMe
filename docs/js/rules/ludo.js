// Ludo for two on the small cross board: 40 squares around, four home squares each, three pawns. A pawn's place is
// counted from its own start: -1 waits in the yard, 0 to 39 is on the way round, 40 to 43 is home.

export const LOOP = 40, HOME = 4, PAWNS = 3, TRIES = 3

/** One pawn of each player is already out, so the first roll always does something. */
export const initial = turn => ({ pawns: [[0, -1, -1], [0, -1, -1]], turn, tries: 0 })

/** The square of the loop a pawn stands on, the same for both players, or null off the loop. */
export const square = (pl, at) => (at < 0 || at >= LOOP ? null : (at + pl * (LOOP / 2)) % LOOP)

/** Nobody of `pl` can move whatever the roll, unless a six lets a pawn out. */
const stuck = (s, pl) => s.pawns[pl].every(at => at < 0 || at >= LOOP)

/** The pawns that can use `die`, as { pawn, to }. */
export function moves(s, die, pl = s.turn) {
  const mine = s.pawns[pl]
  return mine.flatMap((at, pawn) => {
    const to = at < 0 ? (die === 6 ? 0 : null) : at + die
    return to === null || to >= LOOP + HOME || mine.includes(to) ? [] : [{ pawn, to }]
  })
}

/** Plays a move. Returns the new state and the pawn sent back to its yard, if any. */
export function play(s, { pawn, to }) {
  const pl = s.turn, pawns = s.pawns.map(p => [...p]), sq = square(pl, to)
  pawns[pl][pawn] = to
  let hit = null
  if (sq !== null) pawns[1 - pl].forEach((at, i) => {
    if (square(1 - pl, at) !== sq) return
    pawns[1 - pl][i] = -1
    hit = i
  })
  return { state: { ...s, pawns }, hit }
}

/** Who rolls next: a six rolls again, and with every pawn waiting there are three tries for one. */
export function next(s, die) {
  if (die === 6) return { ...s, tries: 0 }
  if (stuck(s, s.turn) && s.tries + 1 < TRIES) return { ...s, tries: s.tries + 1 }
  return { ...s, turn: 1 - s.turn, tries: 0 }
}

export const winner = s => [0, 1].find(pl => s.pawns[pl].every(at => at >= LOOP)) ?? null
