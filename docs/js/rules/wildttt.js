// Wild Tic-Tac-Toe: on each turn place either an X or an O. Whoever completes a line of three of the same mark wins.

export const X = 2, O = 3
export const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]]

export const initial = (turn = 0) => ({ board: Array(9).fill(-1), turn })
export const moves = s => s.board.flatMap((v, to) => (v < 0 ? [{ to, mark: X }, { to, mark: O }] : []))

export function play(s, m) {
  const board = [...s.board]
  board[m.to] = m.mark
  return { board, turn: 1 - s.turn }
}

export const line = s => LINES.find(l => s.board[l[0]] >= 0 && l.every(i => s.board[i] === s.board[l[0]])) ?? null

/** The line was made by whoever just moved. */
export const winner = s => (line(s) ? 1 - s.turn : s.board.includes(-1) ? null : -1)

/** The winning line, under the name Order & Chaos uses for its highlight. */
export const five = line
