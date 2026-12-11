// Isolation: each player has one piece on a 7 by 7 floor. On your turn slide it like a chess queen over open squares;
// the square you leave falls away. A player who cannot move loses.

export const N = 7, GONE = -2

export const initial = (turn = 0) => {
  const board = Array(N * N).fill(-1)
  board[3] = 0
  board[N * N - 4] = 1
  return { board, turn }
}

const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]

export function moves(s) {
  const from = s.board.indexOf(s.turn), out = []
  for (const [dr, dc] of DIRS) {
    let r = Math.floor(from / N) + dr, c = (from % N) + dc
    while (r >= 0 && r < N && c >= 0 && c < N && s.board[r * N + c] === -1) {
      out.push({ from, to: r * N + c })
      r += dr
      c += dc
    }
  }
  return out
}

export function play(s, m) {
  const board = [...s.board]
  board[m.to] = s.turn
  board[m.from] = GONE
  return { board, turn: 1 - s.turn }
}

export const winner = s => (moves(s).length ? null : 1 - s.turn)
