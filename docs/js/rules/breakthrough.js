// Breakthrough (Dan Troyka, 2000), on 8 by 8 with two rows of pawns each. A pawn steps one square forward, straight
// or slanting, onto an empty square; it captures only slanting forward. Reach the far row, or take every enemy pawn.

export const N = 8, SIZE = N * N

/** Blue (0) fills the bottom two rows and moves up; Red (1) fills the top two and moves down. */
export function initial(turn = 0) {
  const board = Array(SIZE).fill(-1)
  for (let i = 0; i < 2 * N; i++) {
    board[i] = 1
    board[SIZE - 1 - i] = 0
  }
  return { board, turn }
}

const ahead = pl => (pl === 0 ? -1 : 1)

/** Squares the pawn on `i` may move to. */
export function moves(s, i) {
  const pl = s.board[i], c = i % N, r = Math.floor(i / N) + ahead(pl), out = []
  if (pl < 0 || r < 0 || r >= N) return out
  for (const dc of [-1, 0, 1]) {
    const cc = c + dc, j = r * N + cc
    if (cc < 0 || cc >= N) continue
    if (s.board[j] === -1 || (dc && s.board[j] === 1 - pl)) out.push(j)
  }
  return out
}

/** Pawns of the player to move that have a move. */
export const movers = s => s.board.flatMap((p, i) => (p === s.turn && moves(s, i).length ? [i] : []))

export function play(s, from, to) {
  const board = [...s.board]
  board[to] = board[from]
  board[from] = -1
  return { board, turn: 1 - s.turn }
}

/** The winner, or null: a pawn on the far row, no enemy pawns left, or the player to move stuck. */
export function winner(s) {
  for (let c = 0; c < N; c++) {
    if (s.board[c] === 0) return 0
    if (s.board[SIZE - N + c] === 1) return 1
  }
  for (const pl of [0, 1]) if (!s.board.includes(pl)) return 1 - pl
  return movers(s).length ? null : 1 - s.turn
}
