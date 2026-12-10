// Treblecross: one row of squares, and both players place the same mark, X. Whoever makes three X in a row wins.

export const CELLS = 13, X = 2

export const initial = (turn = 0) => ({ board: Array(CELLS).fill(-1), turn })
export const moves = s => s.board.flatMap((v, to) => (v < 0 ? [{ to }] : []))

export function play(s, m) {
  const board = [...s.board]
  board[m.to] = X
  return { board, turn: 1 - s.turn }
}

export const three = s => {
  for (let i = 0; i + 2 < CELLS; i++) if (s.board[i] === X && s.board[i + 1] === X && s.board[i + 2] === X) return [i, i + 1, i + 2]
  return null
}

export const winner = s => (three(s) ? 1 - s.turn : s.board.includes(-1) ? null : -1)
