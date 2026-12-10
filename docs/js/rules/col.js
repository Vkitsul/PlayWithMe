// Col (from Winning Ways): take turns coloring a square of the field, never right next to a square of your own
// color (sharing a side). Whoever colors the last square wins.

export const COLS = 6, ROWS = 7

const near = i => {
  const r = Math.floor(i / COLS), c = i % COLS
  return [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].filter(([y, x]) => y >= 0 && y < ROWS && x >= 0 && x < COLS).map(([y, x]) => y * COLS + x)
}

export const initial = (turn = 0) => ({ board: Array(COLS * ROWS).fill(-1), turn })
export const moves = s => s.board.flatMap((v, to) => (v < 0 && !near(to).some(j => s.board[j] === s.turn) ? [{ to }] : []))

export function play(s, m) {
  const board = [...s.board]
  board[m.to] = s.turn
  return { board, turn: 1 - s.turn }
}

export const winner = s => (moves(s).length ? null : 1 - s.turn)
