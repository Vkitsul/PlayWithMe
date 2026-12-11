// Coin Line: fourteen coins lie along a winding line. Take turns taking a coin from either end of what is left.
// When the line is empty the bigger total wins; equal totals draw.

export const COINS = 14

export const initial = (turn = 0, random = Math.random) => ({
  board: Array.from({ length: COINS }, () => 1 + Math.floor(random() * 9)),
  turn,
  score: [0, 0],
})

export function moves(s) {
  const left = s.board.findIndex(v => v > 0), right = s.board.findLastIndex(v => v > 0)
  return left < 0 ? [] : left === right ? [{ to: left }] : [{ to: left }, { to: right }]
}

export function play(s, m) {
  const board = [...s.board], score = [...s.score]
  score[s.turn] += board[m.to]
  board[m.to] = -1
  return { board, turn: 1 - s.turn, score }
}

export const winner = s => (s.board.some(v => v > 0) ? null : s.score[0] === s.score[1] ? -1 : s.score[0] > s.score[1] ? 0 : 1)
