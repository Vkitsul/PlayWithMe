// Corner the Queen (Wythoff's game): one queen on an 8 by 8 board, shared by both players. Each turn move it any
// distance left, down, or diagonally down-left. Whoever puts it on the corner wins.

export const N = 8

/** The queen starts on the top row or right column, away from the corner's lines. */
export function initial(turn = 0, random = Math.random) {
  const board = Array(N * N).fill(-1)
  const k = 2 + Math.floor(random() * (N - 2)), top = random() < 0.5
  board[top ? (N - 1) * N + k : k * N + N - 1] = 2
  return { board, turn }
}

export const queen = s => s.board.indexOf(2)

export function moves(s) {
  const from = queen(s), r = Math.floor(from / N), c = from % N, out = []
  for (let k = 1; k <= Math.max(r, c); k++) {
    if (c - k >= 0) out.push({ from, to: r * N + c - k })
    if (r - k >= 0) out.push({ from, to: (r - k) * N + c })
    if (c - k >= 0 && r - k >= 0) out.push({ from, to: (r - k) * N + c - k })
  }
  return out
}

export function play(s, m) {
  const board = [...s.board]
  board[m.from] = -1
  board[m.to] = 2
  return { board, turn: 1 - s.turn }
}

export const winner = s => (queen(s) === 0 ? 1 - s.turn : null)
