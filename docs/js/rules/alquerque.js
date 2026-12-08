// Alquerque, the old Moorish game behind checkers: twelve men each on a 5 by 5 board of lines, the middle point empty.
// Step along a line forward or sideways; jump over a neighbour to the empty point behind it to take it, in any
// direction. Taking is compulsory, and a man that took must go on while it can.

export const N = 5, SIZE = N * N, QUIET = 40
const r = i => Math.floor(i / N), c = i => i % N
const at = (cc, rr) => (cc < 0 || rr < 0 || cc >= N || rr >= N ? null : rr * N + cc)
/** Every point has its four lines; points where row + column is even also have the diagonals. */
export const DIRS = Array.from({ length: SIZE }, (_, i) => [[1, 0], [-1, 0], [0, 1], [0, -1], ...((r(i) + c(i)) % 2 ? [] : [[1, 1], [1, -1], [-1, 1], [-1, -1]])])

/** Blue (0) starts on the bottom two rows and the right of the middle row, Red (1) the same seen from its end. */
export function initial(turn = 0) {
  const board = Array.from({ length: SIZE }, (_, i) => (r(i) > 2 || (r(i) === 2 && c(i) > 2) ? 0 : r(i) < 2 || (r(i) === 2 && c(i) < 2) ? 1 : -1))
  return { board, turn, chain: null, quiet: 0 }
}

/** Blue moves up the screen, Red down. */
const ahead = pl => (pl === 0 ? -1 : 1)

function jumps(s, from) {
  const out = []
  for (const [dc, dr] of DIRS[from]) {
    const mid = at(c(from) + dc, r(from) + dr), to = at(c(from) + 2 * dc, r(from) + 2 * dr)
    if (to !== null && s.board[mid] === 1 - s.turn && s.board[to] === -1) out.push({ from, to, over: mid })
  }
  return out
}

/** Legal moves as {from, to, over} (over is null for a step). */
export function moves(s) {
  if (s.chain !== null) return jumps(s, s.chain)
  const mine = s.board.flatMap((p, i) => (p === s.turn ? [i] : []))
  const takes = mine.flatMap(i => jumps(s, i))
  if (takes.length) return takes
  return mine.flatMap(from => DIRS[from].flatMap(([dc, dr]) => {
    const to = at(c(from) + dc, r(from) + dr)
    return to !== null && s.board[to] === -1 && dr !== -ahead(s.turn) ? [{ from, to, over: null }] : []
  }))
}

export function play(s, m) {
  const board = [...s.board]
  board[m.to] = board[m.from]
  board[m.from] = -1
  if (m.over !== null) board[m.over] = -1
  const next = { board, turn: s.turn, chain: null, quiet: m.over === null ? s.quiet + 1 : 0 }
  if (m.over !== null && jumps(next, m.to).length) next.chain = m.to
  else next.turn = 1 - s.turn
  return next
}

export const count = (s, pl) => s.board.filter(p => p === pl).length

/** The winner, null while play goes on, or 'draw'. Without a take for a long while, more men wins. */
export function winner(s) {
  if (!count(s, s.turn) || !moves(s).length) return 1 - s.turn
  if (s.quiet >= QUIET) {
    const a = count(s, 0), b = count(s, 1)
    return a === b ? 'draw' : a > b ? 0 : 1
  }
  return null
}
