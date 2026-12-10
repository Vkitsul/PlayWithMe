// Five Field Kono, from Korea: seven pieces each on a 5 by 5 grid, moving one step diagonally, no captures.
// Race to take over the other player's home spots: you win when every home spot of theirs is either yours or still
// held by one of their pieces, and at least one is yours. A player who cannot move loses; 100 moves is a draw.

export const N = 5, SIZE = N * N, QUIET = 100
/** Blue's home is the bottom row and the two ends of the row above it, Red's the mirror at the top. */
export const HOMES = [[20, 21, 22, 23, 24, 15, 19], [0, 1, 2, 3, 4, 5, 9]]

export function initial(turn = 0) {
  const board = Array(SIZE).fill(-1)
  HOMES.forEach((home, pl) => home.forEach(i => (board[i] = pl)))
  return { board, turn, plies: 0 }
}

export function moves(s) {
  return s.board.flatMap((v, from) => {
    if (v !== s.turn) return []
    const r = Math.floor(from / N), c = from % N
    return [[1, 1], [1, -1], [-1, 1], [-1, -1]].flatMap(([dr, dc]) => {
      const y = r + dr, x = c + dc
      return y >= 0 && y < N && x >= 0 && x < N && s.board[y * N + x] < 0 ? [{ from, to: y * N + x }] : []
    })
  })
}

export function play(s, m) {
  const board = [...s.board]
  board[m.to] = board[m.from]
  board[m.from] = -1
  return { board, turn: 1 - s.turn, plies: s.plies + 1 }
}

/** How many of the other player's home spots `pl` holds. */
export const taken = (s, pl) => HOMES[1 - pl].filter(i => s.board[i] === pl).length

export function winner(s) {
  for (const pl of [0, 1]) if (taken(s, pl) && HOMES[1 - pl].every(i => s.board[i] === pl || s.board[i] === 1 - pl)) return pl
  if (!moves(s).length) return 1 - s.turn
  return s.plies >= QUIET ? -1 : null
}
