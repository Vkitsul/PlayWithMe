// Main Tapal Empat, a quick game from Malaysia on four by four points. Four men each on the first row step one point along the lines. When a
// man arrives so that just two of yours stand side by side on a line and a single enemy right next to them, the fourth point empty, that
// enemy is taken. Down to one man, or no way to go: lost. QUIET moves without a take: more men win.

export const N = 4, QUIET = 40
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]]

export const initial = (turn = 0) => ({ board: Array.from({ length: N * N }, (_, i) => (i < N ? 0 : i >= N * (N - 1) ? 1 : -1)), turn, quiet: 0 })

export const NEAR = Array.from({ length: N * N }, (_, i) => DIRS.map(([dc, dr]) => [(i % N) + dc, Math.floor(i / N) + dr]).filter(([c, r]) => c >= 0 && c < N && r >= 0 && r < N).map(([c, r]) => r * N + c))

export const moves = s => s.board.flatMap((v, from) => (v === s.turn ? NEAR[from].filter(to => s.board[to] < 0).map(to => ({ from, to })) : []))

/** The enemies a man of pl who has just come to `to` takes, along its row and its column. */
export function takes(board, to, pl) {
  const r = Math.floor(to / N), c = to % N, lines = [[0, 1, 2, 3].map(k => r * N + k), [0, 1, 2, 3].map(k => k * N + c)]
  return lines.flatMap(l => {
    const t = l.map(i => (board[i] < 0 ? '.' : board[i] === pl ? 'm' : 'e')).join('')
    return /^\.?(mme|emm)\.?$/.test(t) ? [l[t.indexOf('e')]] : []
  })
}

export function play(s, { from, to }) {
  const board = [...s.board]
  board[to] = s.turn
  board[from] = -1
  const taken = takes(board, to, s.turn)
  for (const i of taken) board[i] = -1
  return { board, turn: 1 - s.turn, quiet: taken.length ? 0 : s.quiet + 1, taken }
}

export const count = (s, pl) => s.board.filter(v => v === pl).length

export function winner(s) {
  if (count(s, s.turn) < 2 || !moves(s).length) return 1 - s.turn
  if (s.quiet < QUIET) return null
  const d = count(s, 0) - count(s, 1)
  return d > 0 ? 0 : d < 0 ? 1 : -1
}
