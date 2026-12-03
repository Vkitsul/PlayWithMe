// Halma on a small board: step to any of the eight squares around, or jump over pieces of either side, as many times
// as you like in one move. First to fill the camp on the far side wins.

export const COLS = 7, ROWS = 9, SIZE = COLS * ROWS
const idx = (c, r) => r * COLS + c
/** Player 0 starts at the bottom (the last rows), player 1 at the top. */
export const CAMP = [0, 1].map(pl => {
  const row = k => (pl ? k : ROWS - 1 - k)
  return [...Array.from({ length: COLS }, (_, c) => idx(c, row(0))), ...[2, 3, 4].map(c => idx(c, row(1)))]
})

export function initial(turn = 0) {
  const board = Array(SIZE).fill(-1)
  CAMP.forEach((camp, pl) => camp.forEach(i => { board[i] = pl }))
  return { board, turn }
}

const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]
const at = (c, r) => (c < 0 || r < 0 || c >= COLS || r >= ROWS ? null : idx(c, r))

/** Where the piece on `from` can go: square -> the path there (squares after `from`, shortest first). */
export function moves(s, from) {
  const out = new Map(), { board } = s, c = from % COLS, r = Math.floor(from / COLS)
  // Jumps, breadth first, over any piece onto the empty square right behind it.
  const queue = [[from, []]], seen = new Set([from])
  while (queue.length) {
    const [i, path] = queue.shift(), x = i % COLS, y = Math.floor(i / COLS)
    for (const [dx, dy] of DIRS) {
      const over = at(x + dx, y + dy), to = at(x + 2 * dx, y + 2 * dy)
      if (over === null || to === null || over === from || board[over] === -1 || board[to] !== -1 || seen.has(to)) continue
      seen.add(to)
      out.set(to, [...path, to])
      queue.push([to, [...path, to]])
    }
  }
  for (const [dx, dy] of DIRS) {
    const to = at(c + dx, r + dy)
    if (to !== null && board[to] === -1) out.set(to, [to])
  }
  return out
}

export function play(s, from, to) {
  const board = [...s.board]
  board[to] = board[from]
  board[from] = -1
  return { board, turn: 1 - s.turn }
}

/** A camp counts as reached when it is full and at least one piece in it is the visitor's, so staying at home cannot block. */
export function winner(s) {
  for (const pl of [s.turn, 1 - s.turn]) {
    const camp = CAMP[1 - pl]
    if (camp.every(i => s.board[i] !== -1) && camp.some(i => s.board[i] === pl)) return pl
  }
  return null
}

export const canMove = s => s.board.some((p, i) => p === s.turn && moves(s, i).size > 0)
