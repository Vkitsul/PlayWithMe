// Four Not Three: take turns placing stones on a hexagon of 61 cells. Four of yours in a straight line wins, but
// three in a line (and no four) loses at once. A full board is a draw.

export const N = 5
export const CELLS = []
for (let q = -(N - 1); q < N; q++) for (let r = -(N - 1); r < N; r++) if (Math.abs(q + r) < N) CELLS.push([q, r])
const INDEX = new Map(CELLS.map(([q, r], i) => [`${q},${r}`, i]))
const DIRS = [[1, 0], [0, 1], [1, -1]]

export const initial = (turn = 0) => ({ board: Array(CELLS.length).fill(-1), turn, result: null })

export const moves = s => (s.result !== null ? [] : s.board.flatMap((v, i) => (v < 0 ? [{ to: i }] : [])))

/** How many of `pl`'s stones lie in a row through cell `i` along direction `d`. */
export function lineLen(board, i, pl, d) {
  const [q, r] = CELLS[i], [dq, dr] = DIRS[d]
  let n = 1
  for (const k of [1, -1]) for (let s = 1; ; s++) {
    const j = INDEX.get(`${q + dq * s * k},${r + dr * s * k}`)
    if (j === undefined || board[j] !== pl) break
    n++
  }
  return n
}

export function play(s, m) {
  const board = [...s.board], pl = s.turn
  board[m.to] = pl
  const ls = DIRS.map((_, d) => lineLen(board, m.to, pl, d))
  const result = ls.some(n => n >= 4) ? pl : ls.includes(3) ? 1 - pl : board.includes(-1) ? null : -1
  return { board, turn: 1 - pl, result, last: m.to }
}

export const winner = s => s.result
