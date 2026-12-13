// Three Shores, the old game of Y: a triangle of six-sided fields. Who joins all three sides with one chain wins, and somebody always does.
// The first field of a game is a great help, so the second player may take it over instead of taking one of their own.

export const N = 9, SIZE = (N * (N + 1)) / 2
/** Row r (0 is the corner) and place k in it, for every field. */
export const CELLS = Array.from({ length: N }, (_, r) => Array.from({ length: r + 1 }, (_, k) => ({ r, k }))).flat()
const at = (r, k) => (r >= 0 && r < N && k >= 0 && k <= r ? (r * (r + 1)) / 2 + k : -1)
export const NEAR = CELLS.map(({ r, k }) => [[r, k - 1], [r, k + 1], [r - 1, k], [r - 1, k - 1], [r + 1, k], [r + 1, k + 1]].map(p => at(...p)).filter(i => i >= 0))
const SIDES = [c => c.k === 0, c => c.k === c.r, c => c.r === N - 1]

export const initial = (turn = 0) => ({ board: Array(SIZE).fill(-1), turn, used: 0 })

/** Any free field; as the second move also the field just taken. */
export const moves = s => s.board.flatMap((v, to) => (v < 0 || s.used === 1 ? [{ to }] : []))

export function play(s, { to }) {
  const board = [...s.board]
  board[to] = s.turn
  return { board, turn: 1 - s.turn, used: s.used + 1 }
}

/** The fields of a chain of pl that touches all three sides, or null. */
export function chain(board, pl) {
  const seen = new Set()
  for (let i = 0; i < SIZE; i++) {
    if (board[i] !== pl || seen.has(i)) continue
    const list = [i]
    seen.add(i)
    for (const a of list) for (const b of NEAR[a]) if (board[b] === pl && !seen.has(b)) { seen.add(b); list.push(b) }
    if (SIDES.every(on => list.some(a => on(CELLS[a])))) return list
  }
  return null
}

export const winner = s => (chain(s.board, 1 - s.turn) ? 1 - s.turn : null)
