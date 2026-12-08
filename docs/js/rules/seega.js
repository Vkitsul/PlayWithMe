// Seega, from Egypt: a 5 by 5 board, twelve stones each. First the players fill the board two stones at a time,
// leaving the middle empty. Then stones step one square (not diagonally); a stone caught between the stone that just
// moved and another of the mover's is taken. The middle square is safe. Whoever cannot move passes.

export const N = 5, SIZE = N * N, MID = 12, STONES = 12, QUIET = 40
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]]
const at = (c, r) => (c < 0 || r < 0 || c >= N || r >= N ? null : r * N + c)
export const near = i => DIRS.map(([dc, dr]) => at(i % N + dc, Math.floor(i / N) + dr)).filter(j => j !== null)

export const initial = (turn = 0) => ({ board: Array(SIZE).fill(-1), turn, placing: true, left: [STONES, STONES], quiet: 0 })

/** Where the side to move may put a stone while placing. */
export const spots = s => (s.placing ? s.board.flatMap((p, i) => (p === -1 && i !== MID ? [i] : [])) : [])

/** Two stones a turn; when all 24 are down, the player who placed last lets the other move first. */
export function place(s, i) {
  const board = [...s.board], left = [...s.left]
  board[i] = s.turn
  left[s.turn]--
  const placed = 2 * STONES - left[s.turn] - left[1 - s.turn]
  const done = !left[0] && !left[1]
  return { ...s, board, left, placing: !done, turn: done || placed % 2 === 0 ? 1 - s.turn : s.turn }
}

export function moves(s, pl = s.turn) {
  if (s.placing) return []
  return s.board.flatMap((p, from) => (p === pl ? near(from).filter(to => s.board[to] === -1).map(to => ({ from, to })) : []))
}

/** The stones a move takes. */
export function takes(s, m) {
  const out = []
  const c = m.to % N, r = Math.floor(m.to / N)
  for (const [dc, dr] of DIRS) {
    const mid = at(c + dc, r + dr), far = at(c + 2 * dc, r + 2 * dr)
    if (far !== null && mid !== MID && s.board[mid] === 1 - s.turn && s.board[far] === s.turn && far !== m.from) out.push(mid)
  }
  return out
}

export function play(s, m) {
  const board = [...s.board], taken = takes(s, m)
  board[m.to] = s.turn
  board[m.from] = -1
  for (const i of taken) board[i] = -1
  const next = { ...s, board, quiet: taken.length ? 0 : s.quiet + 1, turn: 1 - s.turn }
  // A side that is walled in passes.
  if (!moves(next).length && moves(next, s.turn).length) next.turn = s.turn
  return next
}

export const count = (s, pl) => s.board.filter(p => p === pl).length

/** The winner, null while play goes on, or 'draw'. Down to one stone loses; if nobody can move, or nothing is taken
 *  for a long while, more stones wins. */
export function winner(s) {
  if (s.placing) return null
  const a = count(s, 0), b = count(s, 1)
  if (a <= 1 || b <= 1) return a <= 1 ? 1 : 0
  if (s.quiet >= QUIET || !moves(s).length) return a === b ? 'draw' : a > b ? 0 : 1
  return null
}
