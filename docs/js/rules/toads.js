// Toads and Frogs (from Winning Ways): a strip of squares, Blue's toads at the bottom moving up, Red's frogs at the
// top moving down. Step into the empty square ahead, or hop over one enemy into the empty square behind it.
// Whoever cannot move loses.

export const N = 12, EACH = 4

export function initial(turn = 0) {
  const board = Array(N).fill(-1)
  for (let k = 0; k < EACH; k++) {
    board[k] = 0
    board[N - 1 - k] = 1
  }
  return { board, turn }
}

export function moves(s) {
  const d = s.turn ? -1 : 1
  return s.board.flatMap((v, from) => {
    if (v !== s.turn) return []
    if (s.board[from + d] === -1) return [{ from, to: from + d }]
    if (s.board[from + d] === 1 - s.turn && s.board[from + 2 * d] === -1) return [{ from, to: from + 2 * d }]
    return []
  })
}

export function play(s, m) {
  const board = [...s.board]
  board[m.to] = board[m.from]
  board[m.from] = -1
  return { board, turn: 1 - s.turn }
}

export const winner = s => (moves(s).length ? null : 1 - s.turn)
