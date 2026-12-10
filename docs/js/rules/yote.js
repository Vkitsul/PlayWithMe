// Yote, from West Africa: twelve pieces each in hand, a 5 by 6 board. On your turn place a piece, step one square
// across or up and down, or jump an enemy next to you to take it. A capture also lets you take one more enemy piece
// of your choice (from the hand if none is on the board). Take every enemy piece to win; 50 moves with no capture is
// a draw.

export const ROWS = 5, COLS = 6, HAND = 12, QUIET = 50

export const initial = (turn = 0) => ({ board: Array(ROWS * COLS).fill(-1), hand: [HAND, HAND], turn, take: false, quiet: 0 })

const step = (i, dr, dc) => {
  const r = Math.floor(i / COLS) + dr, c = (i % COLS) + dc
  return r >= 0 && r < ROWS && c >= 0 && c < COLS ? r * COLS + c : -1
}

export function moves(s) {
  const pl = s.turn, out = []
  if (s.take) return s.board.flatMap((v, to) => (v === 1 - pl ? [{ to }] : []))
  s.board.forEach((v, i) => {
    if (v < 0 && s.hand[pl]) out.push({ to: i })
    if (v !== pl) return
    for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const a = step(i, dr, dc)
      if (a < 0) continue
      if (s.board[a] < 0) out.push({ from: i, to: a })
      else if (s.board[a] === 1 - pl) {
        const b = step(a, dr, dc)
        if (b >= 0 && s.board[b] < 0) out.push({ from: i, to: b, hit: a })
      }
    }
  })
  return out
}

export function play(s, m) {
  const pl = s.turn, board = [...s.board], hand = [...s.hand]
  if (s.take) {
    board[m.to] = -1
    return { board, hand, turn: 1 - pl, take: false, quiet: 0 }
  }
  if (m.from === undefined) hand[pl]--
  else board[m.from] = -1
  board[m.to] = pl
  if (m.hit === undefined) return { board, hand, turn: 1 - pl, take: false, quiet: s.quiet + 1 }
  board[m.hit] = -1
  // The bonus piece comes off the board if there is one there, otherwise out of the hand.
  if (board.includes(1 - pl)) return { board, hand, turn: pl, take: true, quiet: 0 }
  if (hand[1 - pl]) hand[1 - pl]--
  return { board, hand, turn: 1 - pl, take: false, quiet: 0 }
}

export const pieces = (s, pl) => s.hand[pl] + s.board.filter(v => v === pl).length

export function winner(s) {
  for (const pl of [0, 1]) if (!pieces(s, pl)) return 1 - pl
  if (!moves(s).length) return 1 - s.turn
  return s.quiet >= QUIET ? -1 : null
}
