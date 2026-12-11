// Six Stones (Connect6): the first player places one stone, then each turn both players place two. Six or more in a
// row wins.

export const N = 13, ROW = 6

export const initial = (turn = 0) => ({ board: Array(N * N).fill(-1), turn, left: 1 })
export const moves = s => (s.won != null ? [] : s.board.flatMap((v, to) => (v < 0 ? [{ to }] : [])))

const DIRS = [[0, 1], [1, 0], [1, 1], [1, -1]]

export function play(s, m) {
  const board = [...s.board], me = s.turn, r = Math.floor(m.to / N), c = m.to % N
  board[m.to] = me
  const at = (y, x) => (y >= 0 && y < N && x >= 0 && x < N ? board[y * N + x] : -2)
  const six = DIRS.some(([dr, dc]) => {
    let n = 1
    for (const k of [1, -1]) for (let d = 1; at(r + dr * d * k, c + dc * d * k) === me; d++) n++
    return n >= ROW
  })
  const left = s.left - 1
  return { board, turn: left ? me : 1 - me, left: left || 2, won: six ? me : null }
}

export const winner = s => (s.won != null ? s.won : s.board.includes(-1) ? null : -1)
