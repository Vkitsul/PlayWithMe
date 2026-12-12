// Watermelon Chess (Xigua Qi), an old Chinese game drawn on the ground. Step to a free point next to you. Pieces left without a
// single free point beside them, alone or in a group, are taken. With fewer than three pieces you have lost; after forty moves
// without a capture the bigger side wins.

export const POINTS = 21, MEN = 6, QUIET = 40

/** Points: 0 the middle, 1-4 the small ring, 5-8 the bows, 9-12 the ends, 13-16 and 17-20 where the bows meet the rim. */
export const LINKS = [0, 1, 2, 3].flatMap(k => [[0, 1 + k], [1 + k, 1 + ((k + 1) % 4)], [1 + k, 5 + k], [5 + k, 9 + k], [5 + k, 13 + k], [5 + k, 17 + k], [9 + k, 13 + k], [9 + k, 17 + k], [17 + k, 13 + ((k + 1) % 4)]])
export const NEXT = Array.from({ length: POINTS }, (_, i) => LINKS.flatMap(([a, b]) => (a === i ? [b] : b === i ? [a] : [])))
const HOME = [[5, 9, 13, 17, 14, 20], [7, 11, 15, 19, 16, 18]]

export const initial = (turn = 0) => ({ turn, quiet: 0, board: Array.from({ length: POINTS }, (_, i) => HOME.findIndex(h => h.includes(i))) })
export const men = (s, pl) => s.board.filter(v => v === pl).length

/** The pieces of one player that have no free point beside their group. */
export function stuck(board, pl) {
  const free = board.flatMap((v, i) => (v === pl && NEXT[i].some(j => board[j] === -1) ? [i] : []))
  for (const i of free) for (const j of NEXT[i]) if (board[j] === pl && !free.includes(j)) free.push(j)
  return board.flatMap((v, i) => (v === pl && !free.includes(i) ? [i] : []))
}

export function play(s, { from, to }) {
  const board = [...s.board], them = 1 - s.turn
  board[to] = s.turn
  board[from] = -1
  const taken = stuck(board, them)
  for (const i of taken) board[i] = -1
  return { turn: them, quiet: taken.length ? 0 : s.quiet + 1, board, taken }
}

/** Every step that does not shut in one's own pieces. */
export const moves = s => s.board.flatMap((v, from) => (v === s.turn ? NEXT[from].filter(to => s.board[to] === -1).map(to => ({ from, to })) : [])).filter(m => !stuck(play(s, m).board, s.turn).length)

export function winner(s) {
  const [a, b] = [men(s, 0), men(s, 1)]
  if (a < 3 || b < 3) return a < b ? 1 : 0
  if (s.quiet >= QUIET) return a === b ? -1 : a > b ? 0 : 1
  return moves(s).length ? null : 1 - s.turn
}
