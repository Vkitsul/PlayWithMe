// Achi, from Ghana: a 3 by 3 board with its diagonals. Each player places four pieces, then slides them along the
// lines to the one empty point. Three in a row wins; a player who cannot move loses; 60 moves is a draw.

export const N = 9, PIECES = 4, QUIET = 60
export const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]]
/** Points joined by a line on the board: rows, columns and both diagonals. */
export const LINKS = Array.from({ length: N }, (_, i) => LINES.flatMap(l => {
  const k = l.indexOf(i)
  return k < 0 ? [] : [l[k - 1], l[k + 1]].filter(j => j !== undefined)
}))

export const initial = (turn = 0) => ({ board: Array(N).fill(-1), turn, placed: [0, 0], plies: 0 })

export function moves(s) {
  const empty = s.board.flatMap((v, i) => (v < 0 ? [i] : []))
  if (s.placed[s.turn] < PIECES) return empty.map(to => ({ to }))
  return s.board.flatMap((v, from) => (v === s.turn ? LINKS[from].filter(to => s.board[to] < 0).map(to => ({ from, to })) : []))
}

export function play(s, m) {
  const board = [...s.board], placed = [...s.placed]
  if (m.from === undefined) placed[s.turn]++
  else board[m.from] = -1
  board[m.to] = s.turn
  return { board, turn: 1 - s.turn, placed, plies: s.plies + 1 }
}

export function winner(s) {
  for (const [a, b, c] of LINES) if (s.board[a] >= 0 && s.board[a] === s.board[b] && s.board[a] === s.board[c]) return s.board[a]
  if (!moves(s).length) return 1 - s.turn
  return s.plies >= QUIET ? -1 : null
}
