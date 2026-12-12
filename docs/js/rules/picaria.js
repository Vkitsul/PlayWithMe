// Picaria, a game of the Zuni people: thirteen points, the nine of a square and one in the middle of each quarter. Three
// pieces each. Place them in turn, never on the centre; then step along a line to an empty point next to yours. Three in a
// row along a line wins. A player who cannot move loses; 60 moves are a draw.

export const HAND = 3, QUIET = 60
/** The points on a grid of five by five: 0 to 8 the square, 9 to 12 the quarters. 4 is the centre. */
export const AT = [[0, 0], [2, 0], [4, 0], [0, 2], [2, 2], [4, 2], [0, 4], [2, 4], [4, 4], [1, 1], [3, 1], [1, 3], [3, 3]]
const find = (x, y) => AT.findIndex(([a, b]) => a === x && b === y)
/** Three points side by side along a line: two apart on the straight lines, one apart on the slanting ones. */
export const LINES = AT.flatMap(([x, y], i) => [[2, 0], [0, 2], [1, 1], [1, -1]].map(([dx, dy]) => [i, find(x + dx, y + dy), find(x + 2 * dx, y + 2 * dy)]).filter(l => !l.includes(-1)))
export const NEXT = AT.map((_, i) => [...new Set(LINES.flatMap(([a, b, c]) => (i === a ? [b] : i === b ? [a, c] : i === c ? [b] : [])))])

export const initial = (turn = 0) => ({ board: Array(13).fill(-1), turn, hand: [HAND, HAND], plies: 0 })

export function moves(s) {
  if (s.hand[s.turn]) return s.board.flatMap((v, to) => (v < 0 && to !== 4 ? [{ to }] : []))
  return s.board.flatMap((v, from) => (v === s.turn ? NEXT[from].filter(to => s.board[to] < 0).map(to => ({ from, to })) : []))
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
  if (l) return s.board[l[0]]
  if (!moves(s).length) return 1 - s.turn
  return s.plies >= QUIET ? -1 : null
}
