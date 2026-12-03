// Konane, Hawaiian checkers, on 6 by 6: the board starts full and checkered. The first player takes one of their own
// stones off the middle, the second one next to the hole. Then only jumps, along a line; without a jump, you lose.

export const N = 6, SIZE = N * N
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]]
const at = (c, r) => (c < 0 || r < 0 || c >= N || r >= N ? null : r * N + c)
export const CENTER = [14, 15, 20, 21]

export const initial = (turn = 0) => ({ turn, opening: 2, hole: null, board: Array.from({ length: SIZE }, (_, i) => (i % N + Math.floor(i / N)) % 2) })

/** The stones that may be taken off during the opening. */
export function openings(s) {
  if (s.opening === 2) return CENTER.filter(i => s.board[i] === s.turn)
  if (s.opening !== 1) return []
  const c = s.hole % N, r = Math.floor(s.hole / N)
  return DIRS.map(([dc, dr]) => at(c + dc, r + dr)).filter(i => i !== null && s.board[i] === s.turn)
}

export function take(s, i) {
  const board = [...s.board]
  board[i] = -1
  return { board, turn: 1 - s.turn, opening: s.opening - 1, hole: i }
}

/** Where the stone on `from` can land: square -> stones jumped on the way, in order. */
export function moves(s, from) {
  const out = new Map()
  if (s.opening || s.board[from] !== s.turn) return out
  for (const [dc, dr] of DIRS) {
    let c = from % N, r = Math.floor(from / N), over = []
    for (;;) {
      const mid = at(c + dc, r + dr), to = at(c + 2 * dc, r + 2 * dr)
      if (to === null || s.board[mid] !== 1 - s.turn || s.board[to] !== -1) break
      over = [...over, mid]
      out.set(to, over)
      c += 2 * dc
      r += 2 * dr
    }
  }
  return out
}

export const movable = s => s.board.flatMap((p, i) => (p === s.turn && moves(s, i).size ? [i] : []))

export function play(s, from, to) {
  const board = [...s.board]
  for (const i of moves(s, from).get(to)) board[i] = -1
  board[from] = -1
  board[to] = s.turn
  return { ...s, board, turn: 1 - s.turn }
}

/** The side to move loses when it cannot. */
export const winner = s => (!s.opening && !movable(s).length ? 1 - s.turn : null)
