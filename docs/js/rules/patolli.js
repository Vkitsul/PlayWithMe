// Patolli, after the Aztec race game: throw five marked beans and move one of your three stones that many squares
// (all five marked moves ten). A stone off the board enters with any throw. Land on an enemy stone to send it home;
// land on a sun square to throw again. Take all three stones once round the cross and off to win.

export const TRACK = 36, STONES = 3, SUNS = [8, 17, 26, 35]
/** Spots: 0..35 the track, then each player's home and finished slots. */
export const HOME = TRACK, DONE = TRACK + 2 * STONES, COUNT = TRACK + 4 * STONES
export const START = [0, TRACK / 2]

export function throwBeans(random = Math.random) {
  const n = [0, 1, 2, 3, 4].filter(() => random() < 0.5).length
  return n === 5 ? 10 : n
}

/** pos: steps travelled per stone, -1 at home, TRACK when finished. */
export function initial(turn = 0) {
  return withBoard({ pos: [Array(STONES).fill(-1), Array(STONES).fill(-1)], turn, roll: null })
}

export const square = (pl, step) => (START[pl] + step) % TRACK
export const spotOf = (pl, k, step) => (step < 0 ? HOME + pl * STONES + k : step >= TRACK ? DONE + pl * STONES + k : square(pl, step))

function withBoard(s) {
  const board = Array(COUNT).fill(-1)
  s.pos.forEach((ps, pl) => ps.forEach((step, k) => (board[spotOf(pl, k, step)] = pl)))
  return { ...s, board }
}

export function moves(s) {
  if (!s.roll) return []
  const pl = s.turn, out = []
  s.pos[pl].forEach((step, k) => {
    if (step >= TRACK) return
    const next = step < 0 ? s.roll - 1 : Math.min(TRACK, step + s.roll)
    if (next < TRACK && s.pos[pl].some((o, j) => j !== k && o === next)) return
    // Two home stones make the same move: offer only the first.
    if (step < 0 && s.pos[pl].indexOf(-1) !== k) return
    out.push({ from: spotOf(pl, k, step), to: spotOf(pl, k, next), k, next })
  })
  return out
}

export function play(s, m) {
  const pl = s.turn, pos = s.pos.map(p => [...p])
  pos[pl][m.k] = m.next
  if (m.next < TRACK) {
    const sq = square(pl, m.next)
    pos[1 - pl] = pos[1 - pl].map(o => (o >= 0 && o < TRACK && square(1 - pl, o) === sq ? -1 : o))
  }
  const again = m.next < TRACK && SUNS.includes(square(pl, m.next))
  return withBoard({ pos, turn: again ? pl : 1 - pl, roll: null })
}

export const pass = s => withBoard({ ...s, turn: 1 - s.turn, roll: null })

export const winner = s => (s.pos[0].every(p => p >= TRACK) ? 0 : s.pos[1].every(p => p >= TRACK) ? 1 : null)
