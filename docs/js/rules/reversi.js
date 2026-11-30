// Reversi with the standard rules: place a disc so it flanks a line of the opponent's discs, which
// flip. A player with no legal move passes; when neither can move the game ends and most discs wins.
// board[64], index = row * 8 + col, row 0 nearest Blue. -1 empty, else player. Blue moves first.

const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]

export function initial() {
  const board = Array(64).fill(-1)
  board[27] = 1
  board[36] = 1
  board[28] = 0
  board[35] = 0
  return { board, turn: 0 }
}

/** Discs that would flip if `pl` played at `i` (empty if the move is illegal). */
export function flips(board, i, pl) {
  if (board[i] !== -1) return []
  const out = [], r0 = i >> 3, c0 = i % 8
  for (const [dr, dc] of DIRS) {
    const line = []
    let r = r0 + dr, c = c0 + dc
    while (r >= 0 && r < 8 && c >= 0 && c < 8 && board[r * 8 + c] === 1 - pl) {
      line.push(r * 8 + c)
      r += dr
      c += dc
    }
    if (line.length && r >= 0 && r < 8 && c >= 0 && c < 8 && board[r * 8 + c] === pl) out.push(...line)
  }
  return out
}

export const moves = (board, pl) => [...Array(64).keys()].filter(i => flips(board, i, pl).length)
export const count = (board, pl) => board.filter(v => v === pl).length

/** Plays at `i`. Returns the next state plus `flipped`, `passed` (the opponent had to pass) and `over`. */
export function play(s, i) {
  const flipped = flips(s.board, i, s.turn)
  const board = s.board.slice()
  board[i] = s.turn
  for (const j of flipped) board[j] = s.turn
  const opp = 1 - s.turn
  if (moves(board, opp).length) return { board, turn: opp, flipped, passed: false, over: false }
  if (moves(board, s.turn).length) return { board, turn: s.turn, flipped, passed: true, over: false }
  return { board, turn: opp, flipped, passed: false, over: true }
}
