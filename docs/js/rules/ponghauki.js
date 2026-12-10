// Pong Hau K'i, from China: five points, two pieces each. Slide along a line to the empty point; whoever cannot
// move loses. 40 moves is a draw.

export const QUIET = 40
/** Points: 0 top left, 1 top right, 2 middle, 3 bottom left, 4 bottom right. The top has no line. */
export const LINKS = [[2, 3], [2, 4], [0, 1, 3, 4], [0, 2, 4], [1, 2, 3]]

export const initial = (turn = 0) => ({ board: [1, 1, -1, 0, 0], turn, plies: 0 })

export const moves = s => s.board.flatMap((v, from) => (v === s.turn ? LINKS[from].filter(to => s.board[to] < 0).map(to => ({ from, to })) : []))

export function play(s, m) {
  const board = [...s.board]
  board[m.to] = board[m.from]
  board[m.from] = -1
  return { board, turn: 1 - s.turn, plies: s.plies + 1 }
}

export const winner = s => (!moves(s).length ? 1 - s.turn : s.plies >= QUIET ? -1 : null)
