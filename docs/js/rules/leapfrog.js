// Leapfrog, an old parlour game: every pebble on the board belongs to nobody. On your turn jump any pebble over a
// pebble next to it (in any of eight directions) onto an empty square beyond, and take the jumped pebble. Whoever
// makes the last jump wins.

export const N = 6, PEBBLE = 2

/** All full but two squares in the middle. */
export function initial(turn = 0) {
  const board = Array(N * N).fill(PEBBLE)
  board[2 * N + 2] = board[3 * N + 3] = -1
  return { board, turn, taken: [0, 0] }
}

const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]

export function moves(s) {
  const out = []
  s.board.forEach((v, from) => {
    if (v !== PEBBLE) return
    const r = Math.floor(from / N), c = from % N
    for (const [dr, dc] of DIRS) {
      const r2 = r + 2 * dr, c2 = c + 2 * dc
      if (r2 < 0 || r2 >= N || c2 < 0 || c2 >= N) continue
      const over = (r + dr) * N + c + dc, to = r2 * N + c2
      if (s.board[over] === PEBBLE && s.board[to] === -1) out.push({ from, to, over })
    }
  })
  return out
}

export function play(s, m) {
  const board = [...s.board], taken = [...s.taken]
  board[m.to] = PEBBLE
  board[m.from] = board[m.over] = -1
  taken[s.turn]++
  return { board, turn: 1 - s.turn, taken }
}

export const winner = s => (moves(s).length ? null : 1 - s.turn)
