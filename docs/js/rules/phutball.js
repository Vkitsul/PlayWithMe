// Phutball (Philosopher's Football), on a small board: both players share the men and the one ball. On your turn
// either place a man on any empty dot, or jump the ball over a straight line of men next to it (any of eight
// directions), taking the men it jumps; after a jump you may jump again or stop. Blue scores by getting the ball onto
// or past the top row, Red the bottom.

export const COLS = 9, ROWS = 13, MAN = 2, BALL = 3, LIMIT = 300

/** Dots run y -1..ROWS: rows -1 and ROWS are just past the goal lines, for jumps that land off the board. */
export const index = (x, y) => (y + 1) * COLS + x
export const point = i => ({ x: i % COLS, y: Math.floor(i / COLS) - 1 })
const inside = (x, y) => x >= 0 && x < COLS && y >= -1 && y <= ROWS

export function initial(turn = 0) {
  const board = Array(COLS * (ROWS + 2)).fill(-1)
  for (let x = 0; x < COLS; x++) board[index(x, -1)] = board[index(x, ROWS)] = null
  board[index((COLS - 1) / 2, (ROWS - 1) / 2)] = BALL
  return { board, turn, chain: false, plies: 0 }
}

const ballAt = s => s.board.indexOf(BALL)

function jumps(s) {
  const b = ballAt(s), { x, y } = point(b), out = []
  for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
    if (!dx && !dy) continue
    let k = 1
    while (inside(x + dx * k, y + dy * k) && s.board[index(x + dx * k, y + dy * k)] === MAN) k++
    if (k > 1 && inside(x + dx * k, y + dy * k)) out.push({ from: b, to: index(x + dx * k, y + dy * k), dx, dy })
  }
  return out
}

export function moves(s) {
  if (winner(s) !== null) return []
  const out = jumps(s)
  if (s.chain) return [...out, { from: ballAt(s), to: ballAt(s), stop: true }]
  s.board.forEach((v, i) => {
    const { y } = point(i)
    if (v === -1 && y >= 0 && y < ROWS) out.push({ to: i })
  })
  return out
}

export function play(s, m) {
  const board = [...s.board]
  if (m.stop) return { board, turn: 1 - s.turn, chain: false, plies: s.plies + 1 }
  if (m.from === undefined) {
    board[m.to] = MAN
    return { board, turn: 1 - s.turn, chain: false, plies: s.plies + 1 }
  }
  const a = point(m.from)
  for (let k = 1; ; k++) {
    const i = index(a.x + m.dx * k, a.y + m.dy * k)
    if (i === m.to) break
    board[i] = -1
  }
  board[m.from] = -1
  // Off-board landing dots stay off the board for placing.
  const { y } = point(m.from)
  if (y < 0 || y >= ROWS) board[m.from] = null
  board[m.to] = BALL
  const next = { board, turn: s.turn, chain: true, plies: s.plies }
  return jumps(next).length && winner(next) === null ? next : { ...next, turn: 1 - s.turn, chain: false, plies: s.plies + 1 }
}

export function winner(s) {
  const { y } = point(ballAt(s))
  if (y <= 0) return 0
  if (y >= ROWS - 1) return 1
  return s.plies >= LIMIT ? -1 : null
}
