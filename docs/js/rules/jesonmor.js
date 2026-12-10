// Jeson Mor, from Mongolia: nine knights each on a 9 by 9 board, moving and capturing like chess knights. The
// first knight to land on the middle square and then leave it wins, or take every enemy knight. 200 moves is a draw.

export const N = 9, MID = 40, QUIET = 200
const JUMPS = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]]

export function initial(turn = 0) {
  const board = Array(N * N).fill(-1)
  for (let c = 0; c < N; c++) {
    board[c] = 0
    board[(N - 1) * N + c] = 1
  }
  return { board, turn, plies: 0, left: -1 }
}

export function moves(s) {
  return s.board.flatMap((v, from) => {
    if (v !== s.turn) return []
    const r = Math.floor(from / N), c = from % N
    return JUMPS.flatMap(([dr, dc]) => {
      const y = r + dr, x = c + dc, to = y * N + x
      return y >= 0 && y < N && x >= 0 && x < N && s.board[to] !== s.turn ? [{ from, to }] : []
    })
  })
}

export function play(s, m) {
  const board = [...s.board]
  board[m.to] = s.turn
  board[m.from] = -1
  return { board, turn: 1 - s.turn, plies: s.plies + 1, left: m.from === MID ? s.turn : -1 }
}

export function winner(s) {
  if (s.left >= 0) return s.left
  for (const pl of [0, 1]) if (!s.board.includes(pl)) return 1 - pl
  if (!moves(s).length) return 1 - s.turn
  return s.plies >= QUIET ? -1 : null
}
