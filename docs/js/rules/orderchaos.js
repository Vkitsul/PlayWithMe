// Order and Chaos (Stephen Sniderman's game) on a 6 by 6 board: both players may place either an X or an O.
// Order wins with five of the same mark in a row; Chaos wins if the board fills without one.

export const N = 6, X = 2, O = 3

export const initial = (turn = 0) => ({ board: Array(N * N).fill(-1), turn, order: turn })

export const moves = s => s.board.flatMap((v, to) => (v < 0 ? [{ to, mark: X }, { to, mark: O }] : []))

export function play(s, m) {
  const board = [...s.board]
  board[m.to] = m.mark
  return { ...s, board, turn: 1 - s.turn }
}

/** Every run of five squares in a line. */
export const FIVES = (() => {
  const out = []
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
    const run = Array.from({ length: 5 }, (_, k) => [r + dr * k, c + dc * k])
    if (run.every(([y, x]) => y >= 0 && y < N && x >= 0 && x < N)) out.push(run.map(([y, x]) => y * N + x))
  }
  return out
})()

export const five = s => FIVES.find(l => s.board[l[0]] >= 0 && l.every(i => s.board[i] === s.board[l[0]])) ?? null

export function winner(s) {
  if (five(s)) return s.order
  return s.board.includes(-1) ? null : 1 - s.order
}
