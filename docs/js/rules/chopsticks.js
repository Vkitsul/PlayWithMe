// Chopsticks, the finger game: each player starts with one finger up on each hand. Tap one of your hands on one of
// theirs to add your fingers to it; five or more and that hand is out. Or pass one finger from one of your hands to
// the other. Knock out both hands to win; 60 moves is a draw.

export const OUT = 5, QUIET = 60

/** Hands 0 and 1 are Blue's, 2 and 3 Red's; each holds { pl, n }. */
export const initial = (turn = 0) => ({ board: [0, 0, 1, 1].map(pl => ({ pl, n: 1 })), turn, plies: 0 })

const mine = (s, pl) => (pl ? [2, 3] : [0, 1])

export function moves(s) {
  const own = mine(s, s.turn), them = mine(s, 1 - s.turn), out = []
  for (const from of own) {
    if (!s.board[from].n) continue
    for (const to of them) if (s.board[to].n) out.push({ from, to })
    // Passing one finger across, as long as the other hand stays under five and something changes.
    const other = own.find(i => i !== from)
    if (s.board[other].n + 1 < OUT && !(s.board[from].n - 1 === s.board[other].n && s.board[other].n + 1 === s.board[from].n)) out.push({ from, to: other })
  }
  return out
}

export function play(s, m) {
  const board = s.board.map(h => ({ ...h }))
  if (board[m.to].pl === s.turn) {
    board[m.from].n--
    board[m.to].n++
  } else {
    const n = board[m.to].n + board[m.from].n
    board[m.to].n = n >= OUT ? 0 : n
  }
  return { board, turn: 1 - s.turn, plies: s.plies + 1 }
}

export function winner(s) {
  for (const pl of [0, 1]) if (mine(s, pl).every(i => !s.board[i].n)) return 1 - pl
  if (!moves(s).length) return 1 - s.turn
  return s.plies >= QUIET ? -1 : null
}
