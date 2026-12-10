// Ming Mang, from Tibet, on 8 by 8: pieces move like rooks. Trap a line of enemy pieces between the piece you moved
// and another of yours and they all turn to your color. A piece may safely move between two enemies. Leave the
// other player no move to win. After 150 moves with no capture, or 400 in all, whoever has more pieces wins.

export const N = 8, QUIET = 150, LIMIT = 400

/** Blue holds its back row and the right-hand column; Red the opposite row and column. */
export function initial(turn = 0) {
  const board = Array(N * N).fill(-1)
  for (let k = 0; k < N; k++) {
    board[k] = 0
    board[(N - 1) * N + k] = 1
  }
  for (let r = 1; r < N - 1; r++) {
    board[r * N + N - 1] = 0
    board[r * N] = 1
  }
  return { board, turn, quiet: 0, plies: 0 }
}

const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]]
const at = (r, c) => (r >= 0 && r < N && c >= 0 && c < N ? r * N + c : -1)

export function moves(s) {
  const out = []
  s.board.forEach((v, from) => {
    if (v !== s.turn) return
    const r = Math.floor(from / N), c = from % N
    for (const [dr, dc] of DIRS) for (let k = 1; ; k++) {
      const to = at(r + dr * k, c + dc * k)
      if (to < 0 || s.board[to] >= 0) break
      out.push({ from, to })
    }
  })
  return out
}

/** Enemy pieces turned by a piece of `pl` arriving on `to`. */
export function flips(board, to, pl) {
  const r = Math.floor(to / N), c = to % N, out = []
  for (const [dr, dc] of DIRS) {
    const line = []
    for (let k = 1; ; k++) {
      const i = at(r + dr * k, c + dc * k)
      if (i < 0 || board[i] < 0) break
      if (board[i] === pl) {
        out.push(...line)
        break
      }
      line.push(i)
    }
  }
  return out
}

export function play(s, m) {
  const board = [...s.board]
  board[m.from] = -1
  board[m.to] = s.turn
  const turned = flips(board, m.to, s.turn)
  for (const i of turned) board[i] = s.turn
  return { board, turn: 1 - s.turn, quiet: turned.length ? 0 : s.quiet + 1, plies: s.plies + 1 }
}

export function winner(s) {
  if (!moves(s).length) return 1 - s.turn
  if (s.quiet < QUIET && s.plies < LIMIT) return null
  const blue = s.board.filter(v => v === 0).length, red = s.board.filter(v => v === 1).length
  return blue === red ? -1 : blue > red ? 0 : 1
}
