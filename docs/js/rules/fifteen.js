// Pick Fifteen (Number Scrabble): the numbers 1 to 9 lie on the table. Take turns picking one. The first player
// holding three numbers that add up to exactly 15 wins; if all nine are taken without it, it is a draw.

export const initial = (turn = 0) => ({ board: Array(9).fill(-1), turn })
export const moves = s => s.board.flatMap((v, to) => (v < 0 ? [{ to }] : []))

export function play(s, m) {
  const board = [...s.board]
  board[m.to] = s.turn
  return { board, turn: 1 - s.turn }
}

/** Three numbers of `pl` adding up to 15, as board indexes (number = index + 1). */
export function trio(s, pl) {
  const mine = s.board.flatMap((v, i) => (v === pl ? [i] : []))
  for (let a = 0; a < mine.length; a++) for (let b = a + 1; b < mine.length; b++) for (let c = b + 1; c < mine.length; c++)
    if (mine[a] + mine[b] + mine[c] + 3 === 15) return [mine[a], mine[b], mine[c]]
  return null
}

export const winner = s => (trio(s, 0) ? 0 : trio(s, 1) ? 1 : s.board.includes(-1) ? null : -1)
