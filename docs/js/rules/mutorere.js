// Mū tōrere, the Māori blocking game: eight points around a star and the center. Each player has four pieces. Move a
// piece to the empty spot: along the rim to a neighboring point, from the center to any point, or from a point to
// the center, but only when that piece sits next to an enemy piece. Whoever cannot move loses. 60 moves is a draw.

export const POINTS = 8, CENTER = 8, QUIET = 60

/** Blue (0) holds points 0 to 3, Red (1) points 4 to 7; the center starts empty. */
export function initial(turn = 0) {
  return { board: [0, 0, 0, 0, 1, 1, 1, 1, -1], turn, plies: 0 }
}

const next = i => (i + 1) % POINTS, prev = i => (i + POINTS - 1) % POINTS

export function moves(s, i) {
  const b = s.board, pl = s.turn
  if (b[i] !== pl) return []
  if (i === CENTER) return b.slice(0, POINTS).flatMap((p, k) => (p < 0 ? [k] : []))
  const out = [next(i), prev(i)].filter(k => b[k] < 0)
  if (b[CENTER] < 0 && (b[next(i)] === 1 - pl || b[prev(i)] === 1 - pl)) out.push(CENTER)
  return out
}

export const movers = s => s.board.flatMap((p, i) => (p === s.turn && moves(s, i).length ? [i] : []))

export function play(s, from, to) {
  const board = [...s.board]
  board[to] = board[from]
  board[from] = -1
  return { board, turn: 1 - s.turn, plies: s.plies + 1 }
}

export function winner(s) {
  if (!movers(s).length) return 1 - s.turn
  return s.plies >= QUIET ? -1 : null
}
