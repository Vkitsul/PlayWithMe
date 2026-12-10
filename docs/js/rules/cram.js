// Cram: take turns laying a domino on two empty squares side by side, either way round. Whoever lays the last
// domino wins.

export const COLS = 5, ROWS = 6

const near = i => {
  const r = Math.floor(i / COLS), c = i % COLS
  return [c + 1 < COLS ? i + 1 : -1, r + 1 < ROWS ? i + COLS : -1, c > 0 ? i - 1 : -1, r > 0 ? i - COLS : -1].filter(j => j >= 0)
}

export const initial = (turn = 0) => ({ board: Array(COLS * ROWS).fill(-1), turn, laid: [] })

/** Both orders of every free pair, so either square can be tapped first. */
export const moves = s => s.board.flatMap((v, from) => (v < 0 ? near(from).filter(to => s.board[to] < 0).map(to => ({ from, to })) : []))

export function play(s, m) {
  const board = [...s.board]
  board[m.from] = board[m.to] = s.turn
  return { board, turn: 1 - s.turn, laid: [...s.laid, [m.from, m.to, s.turn]] }
}

export const winner = s => (moves(s).length ? null : 1 - s.turn)
