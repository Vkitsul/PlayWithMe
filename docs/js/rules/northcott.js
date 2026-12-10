// Northcott's Game: six lanes, one Blue and one Red piece in each, Blue below Red. Slide your piece in any lane as
// far as you like toward the other piece, never onto or past it. You may also back away, but only five times a
// game, so it always ends. Whoever cannot move loses.

export const LANES = 6, LEN = 8, BACKS = 5

export function initial(turn = 0, random = Math.random) {
  const board = Array(LANES * LEN).fill(-1)
  for (let l = 0; l < LANES; l++) {
    board[l * LEN + Math.floor(random() * 3)] = 0
    board[l * LEN + LEN - 1 - Math.floor(random() * 3)] = 1
  }
  return { board, turn, backs: [BACKS, BACKS] }
}

/** Blue moves up the lane toward Red; Red moves down. */
const forward = (pl, from, to) => (pl ? to < from : to > from)

export function moves(s) {
  const out = []
  for (let l = 0; l < LANES; l++) {
    const lane = s.board.slice(l * LEN, l * LEN + LEN), b = lane.indexOf(0), r = lane.indexOf(1)
    const [from, lo, hi] = s.turn ? [r, b + 1, LEN - 1] : [b, 0, r - 1]
    for (let p = lo; p <= hi; p++) if (p !== from && (s.backs[s.turn] || forward(s.turn, from, p))) out.push({ from: l * LEN + from, to: l * LEN + p })
  }
  return out
}

export function play(s, m) {
  const board = [...s.board], backs = [...s.backs]
  if (!forward(s.turn, m.from, m.to)) backs[s.turn]--
  board[m.to] = board[m.from]
  board[m.from] = -1
  return { board, turn: 1 - s.turn, backs }
}

export const winner = s => (moves(s).length ? null : 1 - s.turn)
