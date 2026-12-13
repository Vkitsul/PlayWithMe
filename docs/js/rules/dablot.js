// Dablot, the old war game of the Sámi, on a smaller board: four by five squares with their diagonals, so thirty corners and twenty middles. Each
// side has sixteen warriors, a prince and a king. Step along a line, or jump along it over a neighbour of your rank or lower to take it, and go
// on while you can. Here taking is compulsory and warriors only step forward (they may jump back): otherwise careful players just wait. For the
// same reason the prince and the king stay put until the first man falls. No men or no move loses; after QUIET moves without a take the stronger side wins,
// and of two equal ones the one that took last.

export const COLS = 5, ROWS = 6, SIZE = COLS * ROWS + (COLS - 1) * (ROWS - 1), QUIET = 30
const WIDE = 2 * COLS - 1

/** Point i in half squares, from Blue's left corner: corners at even places, middles at odd ones. */
export const place = i => { const b = Math.floor(i / WIDE), k = i % WIDE; return k < COLS ? { x: 2 * k, y: 2 * b } : { x: 2 * (k - COLS) + 1, y: 2 * b + 1 } }
const at = (x, y) => (x < 0 || y < 0 || x > 2 * COLS - 2 || y > 2 * ROWS - 2 || (x + y) % 2 ? -1 : y % 2 ? ((y - 1) / 2) * WIDE + COLS + (x - 1) / 2 : (y / 2) * WIDE + x / 2)

/** From every point the lines: [neighbour, the point behind it or -1]. Corners also have the straight ones. */
const LINES = Array.from({ length: SIZE }, (_, i) => {
  const { x, y } = place(i), dirs = [[1, 1], [1, -1], [-1, 1], [-1, -1], ...(x % 2 ? [] : [[2, 0], [-2, 0], [0, 2], [0, -2]])]
  return dirs.map(([dx, dy]) => [at(x + dx, y + dy), at(x + 2 * dx, y + 2 * dy)]).filter(([a]) => a >= 0)
})

export function initial(turn = 0) {
  const board = Array(SIZE).fill(-1)
  for (let i = 0; i < 2 * WIDE; i++) {
    const rank = i === 2 ? 2 : i === 6 ? 1 : 0
    board[i] = { pl: 0, rank }
    board[SIZE - 1 - i] = { pl: 1, rank }
  }
  return { board, turn, chain: null, quiet: 0, last: -1 }
}

const forward = (pl, from, to) => (pl ? place(to).y < place(from).y : place(to).y > place(from).y)

const jumps = (s, from) => LINES[from].flatMap(([a, b]) => (b >= 0 && s.board[a].pl === 1 - s.turn && s.board[a].rank <= s.board[from].rank && s.board[b] === -1 ? [{ from, to: b, over: a }] : []))

export function moves(s) {
  if (s.chain !== null) return jumps(s, s.chain)
  const mine = s.board.flatMap((v, i) => (v.pl === s.turn ? [i] : [])), takes = mine.flatMap(i => jumps(s, i))
  if (takes.length) return takes
  const steps = mine.flatMap(from => LINES[from].flatMap(([to]) => (s.board[to] === -1 && (s.board[from].rank || forward(s.turn, from, to)) ? [{ from, to, over: null }] : []))), march = steps.filter(m => !s.board[m.from].rank)
  return s.last < 0 && march.length ? march : steps
}

export function play(s, m) {
  const board = [...s.board]
  board[m.to] = board[m.from]
  board[m.from] = -1
  if (m.over === null) return { ...s, board, turn: 1 - s.turn, chain: null, quiet: s.quiet + 1 }
  board[m.over] = -1
  const n = { board, turn: s.turn, chain: null, quiet: 0, last: s.turn }
  return jumps(n, m.to).length ? { ...n, chain: m.to } : { ...n, turn: 1 - s.turn }
}

export const men = (s, pl) => s.board.filter(v => v.pl === pl).length
/** A prince counts for three warriors, a king for five. */
export const strength = (s, pl) => s.board.reduce((n, v) => n + (v.pl === pl ? [1, 3, 5][v.rank] : 0), 0)

export function winner(s) {
  if (!moves(s).length) return 1 - s.turn
  if (s.quiet < QUIET) return null
  const d = strength(s, 0) - strength(s, 1)
  return d > 0 ? 0 : d < 0 ? 1 : s.last
}
