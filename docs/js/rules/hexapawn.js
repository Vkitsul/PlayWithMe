// Hexapawn (Martin Gardner's game): three pawns each on a 3 by 3 board. Step forward to an empty square or take
// diagonally forward. Win by reaching the far row, or when the other player has no move.

export const N = 3

/** Blue's pawns start on row 0 and move up; Red's start on row 2 and move down. */
export function initial(turn = 0) {
  const board = Array(N * N).fill(-1)
  for (let c = 0; c < N; c++) (board[c] = 0), (board[(N - 1) * N + c] = 1)
  return { board, turn }
}

export function moves(s) {
  const pl = s.turn, dr = pl ? -1 : 1
  return s.board.flatMap((v, from) => {
    if (v !== pl) return []
    const r = Math.floor(from / N) + dr, c = from % N
    if (r < 0 || r >= N) return []
    const out = s.board[r * N + c] < 0 ? [{ from, to: r * N + c }] : []
    for (const dc of [-1, 1]) if (c + dc >= 0 && c + dc < N && s.board[r * N + c + dc] === 1 - pl) out.push({ from, to: r * N + c + dc })
    return out
  })
}

export function play(s, m) {
  const board = [...s.board]
  board[m.to] = board[m.from]
  board[m.from] = -1
  return { board, turn: 1 - s.turn }
}

export function winner(s) {
  for (let c = 0; c < N; c++) {
    if (s.board[(N - 1) * N + c] === 0) return 0
    if (s.board[c] === 1) return 1
  }
  return moves(s).length ? null : 1 - s.turn
}
