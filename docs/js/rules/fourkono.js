// Four Field Kono, from Korea: eight pieces each fill the two rows on a 4 by 4 board. Step to an empty point next
// door, or take by jumping over one of your own pieces onto an enemy just beyond it. Leave the other player no move
// (or no pieces) to win; 60 moves with no capture is a draw.

export const N = 4, QUIET = 60

export function initial(turn = 0) {
  const board = Array.from({ length: N * N }, (_, i) => (i < 8 ? 0 : 1))
  return { board, turn, quiet: 0 }
}

const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]]
const at = (r, c) => (r >= 0 && r < N && c >= 0 && c < N ? r * N + c : -1)

export function moves(s) {
  const out = []
  s.board.forEach((v, from) => {
    if (v !== s.turn) return
    const r = Math.floor(from / N), c = from % N
    for (const [dr, dc] of DIRS) {
      const a = at(r + dr, c + dc)
      if (a < 0) continue
      if (s.board[a] < 0) out.push({ from, to: a })
      const b = at(r + 2 * dr, c + 2 * dc)
      if (s.board[a] === s.turn && b >= 0 && s.board[b] === 1 - s.turn) out.push({ from, to: b, take: true })
    }
  })
  return out
}

export function play(s, m) {
  const board = [...s.board]
  board[m.from] = -1
  board[m.to] = s.turn
  return { board, turn: 1 - s.turn, quiet: m.take ? 0 : s.quiet + 1 }
}

export function winner(s) {
  if (!moves(s).length) return 1 - s.turn
  return s.quiet >= QUIET ? -1 : null
}
