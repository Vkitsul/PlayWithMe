// Kayles, the old skittles puzzle: a row of pins. On your turn knock down one pin, or two standing side by side.
// Whoever knocks down the last pin wins.

export const PINS = 11

export const initial = (turn = 0) => ({ board: Array(PINS).fill(2), turn })

/** A move is { from, to }: from === to knocks one pin, a neighbor knocks both. */
export function moves(s) {
  return s.board.flatMap((v, i) => (v < 0 ? [] : [{ from: i, to: i }, ...[i - 1, i + 1].filter(j => s.board[j] >= 0).map(to => ({ from: i, to }))]))
}

export function play(s, m) {
  const board = [...s.board]
  board[m.from] = board[m.to] = -1
  return { board, turn: 1 - s.turn }
}

export const winner = s => (s.board.every(v => v < 0) ? 1 - s.turn : null)
