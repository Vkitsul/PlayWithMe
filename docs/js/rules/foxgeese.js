// Fox & Geese, an old northern European hunt game, on the 33-point cross board with lines along rows and columns.
// Thirteen geese step forward or sideways, never back; the fox steps any way, or jumps a goose to take it.
// The fox wins by taking four geese or when the geese cannot move; the geese win by leaving the fox no move.
// The starting player is the fox. 200 moves is a draw.

export const N = 7, GEESE = 13, MEALS = 4, QUIET = 200, FOX_START = 4 * N + 3

/** Points of the cross: every square of the 7 by 7 grid but the four 2 by 2 corners. */
export const onBoard = i => {
  const r = Math.floor(i / N), c = i % N
  return i >= 0 && i < N * N && !((r < 2 || r > 4) && (c < 2 || c > 4))
}

/** Geese start on rows 0 to 2 and move toward row 6. */
export function initial(turn = 0) {
  const board = Array.from({ length: N * N }, (_, i) => (onBoard(i) ? -1 : null))
  for (let i = 0; i < N * N; i++) if (onBoard(i) && Math.floor(i / N) <= 2) board[i] = 1 - turn
  board[FOX_START] = turn
  return { board, turn, fox: turn, eaten: 0, plies: 0 }
}

const step = (i, dr, dc) => {
  const r = Math.floor(i / N) + dr, c = (i % N) + dc
  return r >= 0 && r < N && c >= 0 && c < N && onBoard(r * N + c) ? r * N + c : -1
}
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]]

export function moves(s) {
  if (s.turn === s.fox) {
    const from = s.board.indexOf(s.fox)
    return DIRS.flatMap(([dr, dc]) => {
      const a = step(from, dr, dc)
      if (a < 0) return []
      if (s.board[a] === -1) return [{ from, to: a }]
      const b = step(a, dr, dc)
      return s.board[a] === 1 - s.fox && b >= 0 && s.board[b] === -1 ? [{ from, to: b, over: a }] : []
    })
  }
  return s.board.flatMap((v, from) =>
    v === s.turn ? [[1, 0], [0, 1], [0, -1]].map(([dr, dc]) => step(from, dr, dc)).filter(to => to >= 0 && s.board[to] === -1).map(to => ({ from, to })) : [])
}

export function play(s, m) {
  const board = [...s.board]
  board[m.to] = board[m.from]
  board[m.from] = -1
  if (m.over !== undefined) board[m.over] = -1
  return { ...s, board, turn: 1 - s.turn, eaten: s.eaten + (m.over !== undefined ? 1 : 0), plies: s.plies + 1 }
}

export function winner(s) {
  if (s.eaten >= MEALS) return s.fox
  if (!moves(s).length) return 1 - s.turn
  return s.plies >= QUIET ? -1 : null
}
