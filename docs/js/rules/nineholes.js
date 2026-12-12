// Nine Holes, an old English game scratched into church benches: three by three holes, three pieces each. Place them in turn,
// then move one of yours to any empty hole, near or far. Three in a row, along a row or a column but not slanting, wins.
// Sixty moves are a draw.

export const HAND = 3, QUIET = 60
export const LINES = [0, 1, 2].flatMap(k => [[k * 3, k * 3 + 1, k * 3 + 2], [k, k + 3, k + 6]])

export const initial = (turn = 0) => ({ board: Array(9).fill(-1), turn, hand: [HAND, HAND], plies: 0 })

export function moves(s) {
  const empty = s.board.flatMap((v, i) => (v < 0 ? [i] : []))
  return s.hand[s.turn] ? empty.map(to => ({ to })) : s.board.flatMap((v, from) => (v === s.turn ? empty.map(to => ({ from, to })) : []))
}

export function play(s, m) {
  const board = [...s.board], hand = [...s.hand]
  if (m.from === undefined) hand[s.turn]--
  else board[m.from] = -1
  board[m.to] = s.turn
  return { board, turn: 1 - s.turn, hand, plies: s.plies + 1 }
}

export function winner(s) {
  const l = LINES.find(([a, b, c]) => s.board[a] >= 0 && s.board[a] === s.board[b] && s.board[b] === s.board[c])
  return l ? s.board[l[0]] : s.plies >= QUIET ? -1 : null
}
