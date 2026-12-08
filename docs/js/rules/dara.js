// Dara, from Nigeria: a 5 by 6 board, twelve stones each. Take turns placing them one at a time, never making three in
// a row. Then step one square across or down; making exactly three in a row (four does not count) takes any stone of
// the other player. Fewer than three stones, or no move, loses.

export const ROWS = 5, COLS = 6, SIZE = ROWS * COLS, MEN = 12, QUIET = 50
const at = (c, r) => (c < 0 || r < 0 || c >= COLS || r >= ROWS ? null : r * COLS + c)
export const near = i => [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dc, dr]) => at(i % COLS + dc, Math.floor(i / COLS) + dr)).filter(j => j !== null)

export const initial = (turn = 0) => ({ board: Array(SIZE).fill(-1), hand: [MEN, MEN], turn, taking: false, quiet: 0 })

/** The longest line of the stone on `i` (counted as `pl`'s), across and down. */
export function runs(board, i, pl) {
  const c = i % COLS, r = Math.floor(i / COLS), count = (dc, dr) => {
    let n = 0
    for (let k = 1; ; k++) {
      const j = at(c + dc * k, r + dr * k)
      if (j === null || board[j] !== pl) return n
      n++
    }
  }
  return [1 + count(1, 0) + count(-1, 0), 1 + count(0, 1) + count(0, -1)]
}

export const men = (s, pl) => s.board.filter(v => v === pl).length
export const placing = s => s.hand[0] + s.hand[1] > 0

/** Every legal action: { to } places, { from, to } steps, { take } removes. */
export function actions(s) {
  if (s.taking) return s.board.flatMap((p, i) => (p === 1 - s.turn ? [{ take: i }] : []))
  if (placing(s)) {
    const empty = s.board.flatMap((p, i) => (p === -1 ? [i] : []))
    const safe = empty.filter(i => Math.max(...runs(s.board, i, s.turn)) < 3)
    return (safe.length ? safe : empty).map(to => ({ to }))
  }
  return s.board.flatMap((p, from) => (p === s.turn ? near(from).filter(to => s.board[to] === -1).map(to => ({ from, to })) : []))
}

/** Whether stepping makes exactly three in a row through the square stepped to. */
export function lines(s, a) {
  const board = [...s.board]
  board[a.from] = -1
  board[a.to] = s.turn
  return runs(board, a.to, s.turn).includes(3)
}

export function play(s, a) {
  const n = { board: [...s.board], hand: [...s.hand], turn: s.turn, taking: false, quiet: s.quiet + 1 }
  if (a.take !== undefined) {
    n.board[a.take] = -1
    n.quiet = 0
  } else if (a.from === undefined) {
    n.board[a.to] = s.turn
    n.hand[s.turn]--
    n.quiet = 0
  } else {
    n.taking = lines(s, a)
    n.board[a.from] = -1
    n.board[a.to] = s.turn
  }
  if (!n.taking) n.turn = 1 - s.turn
  return n
}

/** The winner, null while play goes on, or 'draw'. */
export function winner(s) {
  if (placing(s)) return null
  if (men(s, s.turn) < 3 || !actions(s).length) return 1 - s.turn
  if (s.quiet >= QUIET) {
    const a = men(s, 0), b = men(s, 1)
    return a === b ? 'draw' : a > b ? 0 : 1
  }
  return null
}
