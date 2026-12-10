// Senet, the ancient Egyptian race game, in a common modern form: 30 squares in an S, five pieces each starting
// on the first ten squares. Throw four sticks (1 to 5) and move a piece forward. Landing on a lone enemy swaps you
// with it; two enemies side by side are safe. Square 27, the water, sends a piece back to square 15. Throws of 1,
// 4 and 5 throw again. Pieces leave the board past square 30; first to bear off all five wins.

export const SQUARES = 30, PIECES = 5, OFF = 30, WATER = 26, REBIRTH = 14

/** Four sticks, each light or dark side up: the light count, with no lights counting 5. */
export function throwSticks(random = Math.random) {
  const light = [0, 1, 2, 3].filter(() => random() < 0.5).length
  return light || 5
}

export function initial(turn = 0) {
  const board = Array(SQUARES + 1).fill(-1)
  for (let k = 0; k < 10; k++) board[k] = (k + turn) % 2
  return { board, turn, roll: null, off: [0, 0] }
}

/** A piece is safe when a friend stands right before or after it on the track. */
const safe = (board, i) => board[i] >= 0 && (board[i - 1] === board[i] || board[i + 1] === board[i])

export function moves(s) {
  if (!s.roll) return []
  const pl = s.turn
  return s.board.flatMap((v, from) => {
    if (v !== pl || from >= SQUARES) return []
    const to = from + s.roll
    if (to >= SQUARES) return [{ from, to: OFF }]
    if (s.board[to] === pl || (s.board[to] === 1 - pl && safe(s.board, to))) return []
    return [{ from, to }]
  })
}

export function play(s, m) {
  const pl = s.turn, board = [...s.board], off = [...s.off]
  const enemy = m.to < SQUARES && board[m.to] === 1 - pl
  board[m.from] = enemy ? 1 - pl : -1
  if (m.to === OFF) off[pl]++
  else if (m.to === WATER) {
    let back = REBIRTH
    while (board[back] >= 0) back--
    board[back] = pl
  } else board[m.to] = pl
  const again = [1, 4, 5].includes(s.roll)
  return { board, turn: again ? pl : 1 - pl, roll: null, off }
}

/** With no move for this throw, the turn passes. */
export const pass = s => ({ ...s, turn: 1 - s.turn, roll: null })

export const winner = s => (s.off[0] === PIECES ? 0 : s.off[1] === PIECES ? 1 : null)
