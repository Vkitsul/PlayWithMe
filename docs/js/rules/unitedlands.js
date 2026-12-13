// United Lands: take turns taking a field of a triangular island until it is full. Fields side by side are one land. Who has fewer separate
// lands wins; with as many, who has the bigger one.

export const N = 9, SIZE = (N * (N + 1)) / 2
/** Row r (0 is the corner) and place k in it, for every field. */
export const CELLS = Array.from({ length: N }, (_, r) => Array.from({ length: r + 1 }, (_, k) => ({ r, k }))).flat()
const at = (r, k) => (r >= 0 && r < N && k >= 0 && k <= r ? (r * (r + 1)) / 2 + k : -1)
export const NEAR = CELLS.map(({ r, k }) => [[r, k - 1], [r, k + 1], [r - 1, k], [r - 1, k - 1], [r + 1, k], [r + 1, k + 1]].map(p => at(...p)).filter(i => i >= 0))

export const initial = (turn = 0) => ({ board: Array(SIZE).fill(-1), turn })

export const moves = s => s.board.flatMap((v, to) => (v < 0 ? [{ to }] : []))

export function play(s, { to }) {
  const board = [...s.board]
  board[to] = s.turn
  return { board, turn: 1 - s.turn }
}

/** The sizes of pl's lands, the biggest first: fields that hang together are one land. */
export function lands(board, pl) {
  const seen = new Set(), out = []
  for (let i = 0; i < SIZE; i++) {
    if (board[i] !== pl || seen.has(i)) continue
    const list = [i]
    seen.add(i)
    for (const a of list) for (const b of NEAR[a]) if (board[b] === pl && !seen.has(b)) { seen.add(b); list.push(b) }
    out.push(list.length)
  }
  return out.sort((a, b) => b - a)
}

/** Nobody has the same lands as the other: the number of fields is odd. */
export function winner(s) {
  if (s.board.includes(-1)) return null
  const [a, b] = [0, 1].map(pl => lands(s.board, pl)), k = a.findIndex((v, i) => v !== b[i])
  return a.length !== b.length ? Number(a.length > b.length) : Number(a[k] < b[k])
}
