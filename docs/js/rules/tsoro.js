// Tsoro Yematatu, from Zimbabwe: seven points on a triangle, three pieces each. Place them all, then move: step
// along a line to the empty point, or jump over one piece of either color. Three in a line wins. A player with no
// move loses; 60 moves is a draw.

export const HAND = 3, QUIET = 60
/** Point 0 is the apex; 1 to 3 the middle row; 4 to 6 the base. */
export const LINES = [[0, 1, 4], [0, 2, 5], [0, 3, 6], [1, 2, 3], [4, 5, 6]]

export const initial = (turn = 0) => ({ board: Array(7).fill(-1), turn, hand: [HAND, HAND], plies: 0 })

export function moves(s) {
  const empty = s.board.flatMap((v, i) => (v < 0 ? [i] : []))
  if (s.hand[s.turn]) return empty.map(to => ({ to }))
  const out = []
  for (const l of LINES) for (const [a, b] of [[0, 1], [1, 2], [0, 2]]) for (const [f, t] of [[l[a], l[b]], [l[b], l[a]]]) {
    if (s.board[f] !== s.turn || s.board[t] >= 0) continue
    // A two-apart move jumps the middle point, which must hold a piece.
    if (b - a === 2 && s.board[l[1]] < 0) continue
    out.push({ from: f, to: t })
  }
  return out
}

export function play(s, m) {
  const board = [...s.board], hand = [...s.hand]
  if (m.from === undefined) hand[s.turn]--
  else board[m.from] = -1
  board[m.to] = s.turn
  return { board, turn: 1 - s.turn, hand, plies: s.plies + 1 }
}

export const line = s => LINES.find(l => s.board[l[0]] >= 0 && l.every(i => s.board[i] === s.board[l[0]])) ?? null

export function winner(s) {
  const l = line(s)
  if (l) return s.board[l[0]]
  if (!moves(s).length) return 1 - s.turn
  return s.plies >= QUIET ? -1 : null
}
