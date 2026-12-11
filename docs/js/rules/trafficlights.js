// Traffic Lights on a 3 by 4 board, shared counters: on your turn put a green on an empty square, or turn a green
// yellow, or a yellow red. Make three in a row of one colour (across, down or diagonal) and you win.

export const ROWS = 3, COLS = 4, GREEN = 10, YELLOW = 11, RED = 12

export const initial = (turn = 0) => ({ board: Array(ROWS * COLS).fill(-1), turn })
export const moves = s => s.board.flatMap((v, to) => (v !== RED ? [{ to }] : []))

export function play(s, m) {
  const board = [...s.board]
  board[m.to] = board[m.to] < 0 ? GREEN : board[m.to] + 1
  return { board, turn: 1 - s.turn, by: s.turn }
}

const LINES = (() => {
  const out = [], at = (r, c) => (r >= 0 && r < ROWS && c >= 0 && c < COLS ? r * COLS + c : -1)
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++)
    for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
      const l = [0, 1, 2].map(k => at(r + dr * k, c + dc * k))
      if (l.every(i => i >= 0)) out.push(l)
    }
  return out
})()

/** The line of three that won, if any. */
export const line = b => LINES.find(l => b[l[0]] >= GREEN && l.every(i => b[i] === b[l[0]]))
export const winner = s => (line(s.board) ? s.by : null)
