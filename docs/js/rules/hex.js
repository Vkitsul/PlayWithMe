// Hex: cells (q, r) on a rhombus; each touches up to six others. Blue joins the sides q = 0 and q = N - 1,
// Red the sides r = 0 and r = N - 1. Someone always does.

export const N = 9
export const empty = () => Array(N * N).fill(-1)
export const cell = (q, r) => r * N + q

const STEPS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, -1], [-1, 1]]
export function neighbors(i) {
  const q = i % N, r = Math.floor(i / N)
  return STEPS.map(([dq, dr]) => [q + dq, r + dr]).filter(([a, b]) => a >= 0 && b >= 0 && a < N && b < N).map(([a, b]) => cell(a, b))
}

/** The shortest chain of `pl`'s cells joining their two sides, or null. */
export function chain(board, pl) {
  const along = i => (pl === 0 ? i % N : Math.floor(i / N))
  const from = new Map(), queue = []
  board.forEach((v, i) => {
    if (v !== pl || along(i) !== 0) return
    from.set(i, null)
    queue.push(i)
  })
  while (queue.length) {
    const i = queue.shift()
    if (along(i) === N - 1) {
      const path = []
      for (let k = i; k !== null; k = from.get(k)) path.push(k)
      return path
    }
    for (const n of neighbors(i)) if (board[n] === pl && !from.has(n)) {
      from.set(n, i)
      queue.push(n)
    }
  }
  return null
}

/** The swap rule: the second player takes the first stone, mirrored onto their own direction. */
export function swap(board) {
  const i = board.findIndex(v => v !== -1), pl = board[i], out = empty()
  out[cell(Math.floor(i / N), i % N)] = 1 - pl
  return out
}
