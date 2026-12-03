// Fanorona, from Madagascar: 22 pieces each on a board of 9 by 5 points. A piece moves along a line to the next point and
// captures a whole row either by approaching it or by backing away from it. Capturing is compulsory, and the same piece
// may go on capturing.

export const COLS = 9, ROWS = 5, SIZE = COLS * ROWS, QUIET = 30
const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0], [1, -1], [1, 1], [-1, 1], [-1, -1]]

/** Points where x + y is even also have the diagonals. */
export const strong = i => ((i % COLS) + Math.floor(i / COLS)) % 2 === 0

export function step(i, d) {
  const x = (i % COLS) + DIRS[d][0], y = Math.floor(i / COLS) + DIRS[d][1]
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS || (d > 3 && !strong(i))) return null
  return y * COLS + x
}

export function create() {
  // Row 0 is Red's; the middle row alternates around the empty center.
  const b = Array(SIZE).fill(null)
  for (let i = 0; i < COLS * 2; i++) b[i] = 1
  for (let i = COLS * 3; i < SIZE; i++) b[i] = 0
  ;[0, 1, 0, 1, null, 0, 1, 0, 1].forEach((p, x) => (b[COLS * 2 + x] = p))
  return { board: b, turn: 0, chain: null, quiet: 0, over: false, won: null }
}

const back = d => (d < 4 ? (d + 2) % 4 : 4 + ((d - 2) % 4))

/** The row of enemies from a point on, in a direction. */
function row(b, from, d, pl) {
  const out = []
  for (let i = step(from, d); i !== null && b[i] === 1 - pl; i = step(i, d)) out.push(i)
  return out
}

function captures(s, i) {
  const out = [], b = s.board, pl = s.turn
  for (let d = 0; d < 8; d++) {
    const to = step(i, d)
    if (to === null || b[to] !== null) continue
    if (s.chain && (s.chain.seen.includes(to) || s.chain.dir === d)) continue
    const near = row(b, to, d, pl), far = row(b, i, back(d), pl)
    if (near.length) out.push({ from: i, to, d, take: near, how: 'approach' })
    if (far.length) out.push({ from: i, to, d, take: far, how: 'withdraw' })
  }
  return out
}

/** Every legal move. During a chain only the same piece may go on, and only by capturing. */
export function moves(s) {
  if (s.over) return []
  if (s.chain) return captures(s, s.chain.at)
  const mine = s.board.map((p, i) => (p === s.turn ? i : -1)).filter(i => i >= 0), hits = mine.flatMap(i => captures(s, i))
  if (hits.length) return hits
  const out = []
  for (const i of mine) for (let d = 0; d < 8; d++) {
    const to = step(i, d)
    if (to !== null && s.board[to] === null) out.push({ from: i, to, d, take: [], how: null })
  }
  return out
}

/** Plays a move from moves(); the turn stays while the piece can go on capturing. */
export function play(s, m) {
  const pl = s.turn
  s.board[m.to] = pl
  s.board[m.from] = null
  for (const i of m.take) s.board[i] = null
  if (m.take.length) {
    s.quiet = 0
    s.chain = { at: m.to, dir: m.d, seen: [...(s.chain?.seen ?? [m.from]), m.to] }
    if (s.board.includes(1 - pl) && captures(s, m.to).length) return
  } else s.quiet++
  end(s)
}

/** Ends the turn: after a capture one may stop whenever one likes. */
export function end(s) {
  s.chain = null
  const n = [0, 1].map(pl => s.board.filter(p => p === pl).length)
  if (!n[0] || !n[1]) {
    s.over = true
    s.won = n[0] ? 0 : 1
    return
  }
  s.turn ^= 1
  if (!moves(s).length) {
    s.over = true
    s.won = 1 - s.turn
  } else if (s.quiet >= QUIET) {
    s.over = true
    s.won = n[0] === n[1] ? null : n[0] > n[1] ? 0 : 1
  }
}
