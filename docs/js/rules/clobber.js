// Clobber (Albert, Grossman and Nowakowski, 2001): the board starts full, stones of the two colors in a checkerboard.
// On your turn move one of your stones onto an orthogonally adjacent enemy stone, which is taken off. Whoever
// cannot move loses, so the last player to move wins.

export const COLS = 5, ROWS = 6, SIZE = COLS * ROWS

export function initial(turn = 0) {
  return { board: Array.from({ length: SIZE }, (_, i) => (i % COLS + Math.floor(i / COLS)) % 2), turn }
}

/** Squares the stone on `i` may clobber. */
export function moves(s, i) {
  const pl = s.board[i], c = i % COLS, r = Math.floor(i / COLS)
  if (pl < 0) return []
  return [[1, 0], [-1, 0], [0, 1], [0, -1]]
    .filter(([dc, dr]) => c + dc >= 0 && c + dc < COLS && r + dr >= 0 && r + dr < ROWS)
    .map(([dc, dr]) => (r + dr) * COLS + c + dc)
    .filter(j => s.board[j] === 1 - pl)
}

export const movers = s => s.board.flatMap((p, i) => (p === s.turn && moves(s, i).length ? [i] : []))

export function play(s, from, to) {
  const board = [...s.board]
  board[to] = board[from]
  board[from] = -1
  return { board, turn: 1 - s.turn }
}

/** The player who just moved wins when the other is stuck; null while the game goes on. */
export const winner = s => (movers(s).length ? null : 1 - s.turn)
