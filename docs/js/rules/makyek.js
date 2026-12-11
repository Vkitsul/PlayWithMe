// Mak-yek, the traditional Thai game on an 8 by 8 board. Each player has sixteen pieces on their first and third
// rows. A piece slides any distance along a row or column. Captures: an enemy piece caught between the piece you
// moved and another of yours is taken (custodian), and moving in between two enemy pieces in a line takes both
// (intervention). Moving into a trap yourself is safe. First to take ten wins; whoever cannot move loses; 100 moves
// without a capture is a draw.

export const N = 8, SIZE = N * N, GOAL = 10, QUIET = 100

/** Blue (0) starts on rows 8 and 6 from the top, Red (1) on rows 1 and 3. */
export function initial(turn = 0) {
  const board = Array(SIZE).fill(-1)
  for (let c = 0; c < N; c++) {
    board[c] = board[2 * N + c] = 1
    board[(N - 1) * N + c] = board[(N - 3) * N + c] = 0
  }
  return { board, turn, taken: [0, 0], quiet: 0 }
}

const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]]
const inside = (r, c) => r >= 0 && r < N && c >= 0 && c < N
const at = (board, r, c) => (inside(r, c) ? board[r * N + c] : -2)

export function moves(s, i) {
  if (s.board[i] !== s.turn) return []
  const out = [], r0 = Math.floor(i / N), c0 = i % N
  for (const [dr, dc] of DIRS) for (let r = r0 + dr, c = c0 + dc; inside(r, c) && s.board[r * N + c] < 0; r += dr, c += dc) out.push(r * N + c)
  return out
}

export const movers = s => s.board.flatMap((p, i) => (p === s.turn && moves(s, i).length ? [i] : []))

/** The enemy squares a piece arriving on `to` takes. */
export function captures(board, to, pl) {
  const out = new Set(), r0 = Math.floor(to / N), c0 = to % N
  for (const [dr, dc] of DIRS) {
    // Custodian: one enemy, then one of ours.
    if (at(board, r0 + dr, c0 + dc) === 1 - pl && at(board, r0 + 2 * dr, c0 + 2 * dc) === pl) out.add((r0 + dr) * N + c0 + dc)
  }
  for (const [dr, dc] of [[1, 0], [0, 1]]) {
    // Intervention: enemies on both sides along a line.
    if (at(board, r0 + dr, c0 + dc) === 1 - pl && at(board, r0 - dr, c0 - dc) === 1 - pl) {
      out.add((r0 + dr) * N + c0 + dc)
      out.add((r0 - dr) * N + c0 - dc)
    }
  }
  return [...out]
}

export function play(s, from, to) {
  if (!moves(s, from).includes(to)) throw new Error('cannot move there')
  const board = [...s.board], pl = s.turn
  board[to] = pl
  board[from] = -1
  const hit = captures(board, to, pl)
  for (const k of hit) board[k] = -1
  const taken = [...s.taken]
  taken[pl] += hit.length
  return { board, turn: 1 - pl, taken, quiet: hit.length ? 0 : s.quiet + 1, hit }
}

/** 0 or 1 for a winner, -1 for a draw, null while the game goes on. */
export function winner(s) {
  for (const pl of [0, 1]) if (s.taken[pl] >= GOAL) return pl
  if (!movers(s).length) return 1 - s.turn
  return s.quiet >= QUIET ? -1 : null
}
