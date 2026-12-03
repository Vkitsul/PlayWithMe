// Tigers & Goats (Bagh Chal, from Nepal): 4 tigers against 20 goats on 5 by 5 points. Goats are first put down one by one,
// then they walk. Tigers walk too, or jump over a goat to take it. Five goats taken win for the tigers; a tiger pack
// that cannot move has lost.

export const N = 5, SIZE = 25, GOATS = 20, MEALS = 5, QUIET = 60
export const TIGER = 't', GOAT = 'g'
const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0], [1, -1], [1, 1], [-1, 1], [-1, -1]]

export function step(i, d) {
  if (i === null) return null
  const x = (i % N) + DIRS[d][0], y = Math.floor(i / N) + DIRS[d][1]
  if (x < 0 || y < 0 || x >= N || y >= N || (d > 3 && ((i % N) + Math.floor(i / N)) % 2)) return null
  return y * N + x
}

export function create() {
  const board = Array(SIZE).fill(null)
  for (const i of [0, 4, 20, 24]) board[i] = TIGER
  return { board, turn: GOAT, hand: GOATS, eaten: 0, quiet: 0, seen: {}, over: false, won: null, why: null }
}

/** The moves of the side to play: {to} puts a goat down, {from, to} walks, {from, to, over} jumps. */
export function moves(s, side = s.turn) {
  if (s.over) return []
  const b = s.board, out = []
  if (side === GOAT && s.hand) return b.flatMap((p, i) => (p === null ? [{ to: i }] : []))
  for (let i = 0; i < SIZE; i++) if (b[i] === side) for (let d = 0; d < 8; d++) {
    const n = step(i, d), far = step(n, d)
    if (n === null) continue
    if (b[n] === null) out.push({ from: i, to: n })
    else if (side === TIGER && b[n] === GOAT && far !== null && b[far] === null) out.push({ from: i, to: far, over: n })
  }
  return out
}

/** Tigers with no way to move. */
export function trapped(s) {
  const free = new Set(moves({ ...s, over: false }, TIGER).map(m => m.from))
  return s.board.flatMap((p, i) => (p === TIGER && !free.has(i) ? [i] : []))
}

export function play(s, m) {
  if (m.from === undefined) s.hand--
  else s.board[m.from] = null
  s.board[m.to] = s.turn
  if (m.over !== undefined) {
    s.board[m.over] = null
    s.eaten++
  }
  s.quiet = m.over !== undefined || m.from === undefined ? 0 : s.quiet + 1
  s.turn = s.turn === TIGER ? GOAT : TIGER
  const end = (won, why) => Object.assign(s, { over: true, won, why })
  const k = s.turn + s.hand + s.board.map(p => p ?? '.').join('')
  s.seen[k] = (s.seen[k] ?? 0) + 1
  if (s.eaten >= MEALS) end(TIGER, 'fed')
  else if (!moves(s).length) s.turn === TIGER ? end(GOAT, 'trapped') : end(TIGER, 'stuck')
  else if (s.seen[k] >= 3) end(null, 'repeat')
  else if (s.quiet >= QUIET) end(null, 'quiet')
}
