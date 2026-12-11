// Morabaraba, the southern African cousin of the mill (rules/mill.js): the same three squares, but the corners are
// joined by diagonals too, which make more lines and more mills, and each player has twelve men.

import { NINE, make } from './mill.js'

const corners = [0, 2, 4, 6]

export const BOARD = {
  men: 12,
  next: NINE.next.map((ns, i) => {
    const ring = i >> 3, p = i % 8
    if (p % 2) return ns
    return [...ns, ...(ring > 0 ? [i - 8] : []), ...(ring < 2 ? [i + 8] : [])]
  }),
  mills: [...NINE.mills, ...corners.map(p => [p, 8 + p, 16 + p])],
}

export const { MEN, NEXT, MILLS, initial, inMill, men, flying, takeable, targets, actions, play, outcome } = make(BOARD)
