// Hasami Shogi, the traditional Japanese "sandwich" game on a 9 by 9 board. Each player has nine pieces on their
// home row. A piece slides any distance along a row or column. Trap a line of enemy pieces between the piece you
// moved and another of yours to take them all; a piece in a corner is taken by blocking both its exits.
// First to take five wins; whoever cannot move loses; 100 moves without a capture is a draw.

export const N = 9, SIZE = N * N, GOAL = 5, QUIET = 100

/** Blue (0) starts on the bottom row, Red (1) on the top row. */
export function initial(turn = 0) {
  const board = Array(SIZE).fill(-1)
  for (let c = 0; c < N; c++) {
    board[c] = 1
    board[(N - 1) * N + c] = 0
  }
  return { board, turn, taken: [0, 0], quiet: 0 }
}

const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]]
const inside = (r, c) => r >= 0 && r < N && c >= 0 && c < N

export function moves(s, i) {
  if (s.board[i] !== s.turn) return []
  const out = [], r0 = Math.floor(i / N), c0 = i % N
  for (const [dr, dc] of DIRS) for (let r = r0 + dr, c = c0 + dc; inside(r, c) && s.board[r * N + c] < 0; r += dr, c += dc) out.push(r * N + c)
  return out
}

export const movers = s => s.board.flatMap((p, i) => (p === s.turn && moves(s, i).length ? [i] : []))

/** The enemy squares a piece arriving on `to` takes. */
export function captures(board, to, pl) {
  const out = [], r0 = Math.floor(to / N), c0 = to % N
  for (const [dr, dc] of DIRS) {
    const line = []
    let r = r0 + dr, c = c0 + dc
    while (inside(r, c) && board[r * N + c] === 1 - pl) {
      line.push(r * N + c)
      r += dr
      c += dc
    }
    if (line.length && inside(r, c) && board[r * N + c] === pl) out.push(...line)
  }
  // Corners: an enemy in a corner next to `to` is taken when its other exit is ours too.
  for (const [cr, cc] of [[0, 0], [0, N - 1], [N - 1, 0], [N - 1, N - 1]]) {
    const k = cr * N + cc
    if (board[k] !== 1 - pl) continue
    const exits = [(cr ? cr - 1 : 1) * N + cc, cr * N + (cc ? cc - 1 : 1)]
    if (exits.includes(to) && exits.every(e => e === to || board[e] === pl)) out.push(k)
  }
  return out
}

export function play(s, from, to) {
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
