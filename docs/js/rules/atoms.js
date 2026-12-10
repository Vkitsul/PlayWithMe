// Atom Burst (a chain-reaction game): add an atom to an empty cell or one of yours. A cell holding as many atoms
// as it has neighbors bursts, sending one into each neighbor and making it yours, which can set off more bursts.
// Wipe out the other color to win.

export const COLS = 5, ROWS = 8, SIZE = COLS * ROWS

export const near = i => {
  const r = Math.floor(i / COLS), c = i % COLS
  return [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].filter(([y, x]) => y >= 0 && y < ROWS && x >= 0 && x < COLS).map(([y, x]) => y * COLS + x)
}
export const cap = i => near(i).length

export const initial = (turn = 0) => ({ board: Array(SIZE).fill(-1), turn, plies: 0 })

export const moves = s => s.board.flatMap((v, i) => (v === -1 || v.pl === s.turn ? [{ to: i }] : []))

export const count = (s, pl) => s.board.filter(v => v !== -1 && v.pl === pl).length

export function play(s, m) {
  const pl = s.turn, board = s.board.map(v => (v === -1 ? -1 : { ...v }))
  board[m.to] = { pl, n: (board[m.to] === -1 ? 0 : board[m.to].n) + 1 }
  // Bursts spread until nothing is full, or the other color is gone (a full board could go on forever).
  for (let k = 0; k < 2000; k++) {
    const full = board.findIndex((v, i) => v !== -1 && v.n >= cap(i))
    if (full < 0 || (s.plies >= 1 && !board.some(v => v !== -1 && v.pl !== pl))) break
    const n = board[full].n - cap(full)
    board[full] = n ? { pl, n } : -1
    for (const j of near(full)) board[j] = { pl, n: (board[j] === -1 ? 0 : board[j].n) + 1 }
  }
  return { board, turn: 1 - pl, plies: s.plies + 1 }
}

/** Both players have had a turn, and one has no atoms left. */
export function winner(s) {
  if (s.plies < 2) return null
  for (const pl of [0, 1]) if (!count(s, pl)) return 1 - pl
  return null
}
