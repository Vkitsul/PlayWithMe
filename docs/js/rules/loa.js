// Lines of Action (Claude Soucie, 1969), on 8 by 8 with twelve pieces each. A piece moves in a straight line, any of
// eight ways, exactly as many squares as there are pieces (both colors) on that whole line. It may jump its own
// pieces but not the enemy's, and lands on an empty square or takes an enemy piece. Join all your pieces into one
// touching group (diagonals count) to win; if a move joins both groups at once, the mover wins.

export const N = 8, SIZE = N * N
const DIRS = [[1, 0], [0, 1], [1, 1], [1, -1]]

/** Blue (0) along the top and bottom edges, Red (1) along the left and right, corners empty. */
export function initial(turn = 0) {
  const board = Array(SIZE).fill(-1)
  for (let k = 1; k < N - 1; k++) {
    board[k] = board[(N - 1) * N + k] = 0
    board[k * N] = board[k * N + N - 1] = 1
  }
  return { board, turn }
}

const inside = (c, r) => c >= 0 && r >= 0 && c < N && r < N

/** Squares the piece on `i` may move to. */
export function moves(s, i) {
  const pl = s.board[i], c0 = i % N, r0 = Math.floor(i / N), out = []
  if (pl < 0) return out
  for (const [dc, dr] of DIRS) {
    // Count every piece on the full line through i.
    let count = 1
    for (const k of [1, -1]) for (let c = c0 + dc * k, r = r0 + dr * k; inside(c, r); c += dc * k, r += dr * k) if (s.board[r * N + c] >= 0) count++
    for (const k of [1, -1]) {
      const c1 = c0 + dc * k * count, r1 = r0 + dr * k * count
      if (!inside(c1, r1) || s.board[r1 * N + c1] === pl) continue
      let blocked = false
      for (let step = 1; step < count; step++) if (s.board[(r0 + dr * k * step) * N + c0 + dc * k * step] === 1 - pl) blocked = true
      if (!blocked) out.push(r1 * N + c1)
    }
  }
  return out
}

export const movers = s => s.board.flatMap((p, i) => (p === s.turn && moves(s, i).length ? [i] : []))

export function play(s, from, to) {
  const board = [...s.board]
  board[to] = board[from]
  board[from] = -1
  return { board, turn: 1 - s.turn }
}

/** Whether all of player pl's pieces touch as one group. */
export const joined = (board, pl) => biggest(board, pl) === board.filter(p => p === pl).length

/** The winner after the last move, or null. The player who just moved wins a tie; a player stuck loses. */
export function winner(s) {
  const mover = 1 - s.turn
  if (joined(s.board, mover)) return mover
  if (joined(s.board, s.turn)) return s.turn
  return movers(s).length ? null : mover
}

/** Size of each player's biggest group, for the HUD. */
export function biggest(board, pl) {
  const seen = new Set()
  let best = 0
  board.forEach((p, start) => {
    if (p !== pl || seen.has(start)) return
    let n = 0
    const q = [start]
    seen.add(start)
    while (q.length) {
      const i = q.pop(), c = i % N, r = Math.floor(i / N)
      n++
      for (let dc = -1; dc <= 1; dc++) for (let dr = -1; dr <= 1; dr++) {
        const j = (r + dr) * N + c + dc
        if (inside(c + dc, r + dr) && board[j] === pl && !seen.has(j)) {
          seen.add(j)
          q.push(j)
        }
      }
    }
    best = Math.max(best, n)
  })
  return best
}
