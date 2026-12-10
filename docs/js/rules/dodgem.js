// Dodgem (Colin Vout's game) on a 4 by 4 board: Blue's three cars start on the bottom row and drive up, left or
// right; Red's start on the left column and drive right, up or down. A car leaves the board from its far side.
// First to get every car off wins, but whoever leaves the other player without a move loses. 100 moves is a draw.

export const N = 4, CARS = 3, QUIET = 100
/** Exit spots after the 16 squares: Blue leaves past the top, Red past the right. */
export const EXIT = [N * N, N * N + 1]
const DIRS = [[[1, 0], [0, -1], [0, 1]], [[0, 1], [1, 0], [-1, 0]]]

export function initial(turn = 0) {
  const board = Array(N * N + 2).fill(-1)
  for (let k = 1; k <= CARS; k++) {
    board[k] = 0
    board[k * N] = 1
  }
  return { board, turn, off: [0, 0], plies: 0 }
}

export function moves(s) {
  const pl = s.turn
  return s.board.flatMap((v, from) => {
    if (v !== pl || from >= N * N) return []
    const r = Math.floor(from / N), c = from % N
    return DIRS[pl].flatMap(([dr, dc]) => {
      const y = r + dr, x = c + dc
      if ((pl === 0 && y === N) || (pl === 1 && x === N)) return [{ from, to: EXIT[pl] }]
      return y >= 0 && y < N && x >= 0 && x < N && s.board[y * N + x] < 0 ? [{ from, to: y * N + x }] : []
    })
  })
}

export function play(s, m) {
  const board = [...s.board], off = [...s.off]
  if (m.to === EXIT[s.turn]) off[s.turn]++
  else board[m.to] = s.turn
  board[m.from] = -1
  return { board, turn: 1 - s.turn, off, plies: s.plies + 1 }
}

export function winner(s) {
  for (const pl of [0, 1]) if (s.off[pl] === CARS) return pl
  if (!moves(s).length) return s.turn
  return s.plies >= QUIET ? -1 : null
}
