// Mine Hunt: a minefield shared by both players. Take turns opening squares. Open a mine and you claim it and go
// again; open a safe square and it shows how many mines touch it (empty patches open out), and the turn passes.
// Nineteen mines: the first to claim ten wins.

export const COLS = 8, ROWS = 10, MINES = 19, GOAL = 10
/** Board values: hidden, a mine claimed by Blue or Red, or NUM + the count of touching mines. */
export const HIDDEN = 11, CLAIMED = 9, NUM = 20

export const around = i => {
  const r = Math.floor(i / COLS), c = i % COLS, out = []
  for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
    const y = r + dr, x = c + dc
    if ((dr || dc) && y >= 0 && y < ROWS && x >= 0 && x < COLS) out.push(y * COLS + x)
  }
  return out
}

export function initial(turn = 0, random = Math.random) {
  const mine = Array(COLS * ROWS).fill(false)
  for (let n = 0; n < MINES;) {
    const i = Math.floor(random() * COLS * ROWS)
    if (!mine[i]) (mine[i] = true), n++
  }
  return { board: Array(COLS * ROWS).fill(HIDDEN), mine, turn, score: [0, 0] }
}

export const moves = s => s.board.flatMap((v, to) => (v === HIDDEN ? [{ to }] : []))

export function play(s, m) {
  const board = [...s.board], score = [...s.score]
  if (s.mine[m.to]) {
    board[m.to] = CLAIMED + s.turn
    score[s.turn]++
    return { ...s, board, score }
  }
  // Open the square, and keep opening outwards from squares with no mines around them.
  const todo = [m.to]
  while (todo.length) {
    const i = todo.pop()
    if (board[i] !== HIDDEN || s.mine[i]) continue
    const n = around(i).filter(j => s.mine[j]).length
    board[i] = NUM + n
    if (!n) todo.push(...around(i))
  }
  return { ...s, board, turn: 1 - s.turn, score }
}

export const winner = s => (s.score[0] >= GOAL ? 0 : s.score[1] >= GOAL ? 1 : null)
