// Notakto: three tic-tac-toe boards and only crosses, shared by both players. A board with three in a row is dead.
// Whoever kills the last board loses.

export const BOARDS = 3
const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]]

export const initial = (turn = 0) => ({ board: Array(BOARDS * 9).fill(-1), turn })
export const dead = (s, b) => LINES.some(l => l.every(k => s.board[b * 9 + k] === 2))

export const moves = s => s.board.flatMap((v, i) => (v < 0 && !dead(s, Math.floor(i / 9)) ? [{ to: i }] : []))

export function play(s, m) {
  const board = [...s.board]
  board[m.to] = 2
  return { board, turn: 1 - s.turn }
}

/** The player who killed the last board just moved, so the player to move wins. */
export const winner = s => (moves(s).length ? null : s.turn)
