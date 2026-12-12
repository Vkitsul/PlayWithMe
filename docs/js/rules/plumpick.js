// Plum Pick, a taking game on a 4 by 4 tray with a few plums already eaten (a full tray is easy to learn by heart: the
// second player copies every move from the other side). In turn, take one or more plums lying next to each other in one
// row or one column, with no gap between them. Whoever has to take the last plum loses.

export const N = 4, SIZE = N * N

export const initial = (turn, eaten) => ({ board: Array.from({ length: SIZE }, (_, i) => !eaten.includes(i)), turn })

/** Whether `picks` are plums still there that form one unbroken line. */
export function fits(s, picks) {
  if (!picks.length || picks.some(i => !s.board[i])) return false
  const p = [...picks].sort((a, b) => a - b), step = p.length > 1 ? p[1] - p[0] : 1
  const oneRow = step === 1 && Math.floor(p[0] / N) === Math.floor(p.at(-1) / N)
  return (oneRow || step === N) && p.every((i, k) => i === p[0] + k * step)
}

export const play = (s, picks) => ({ board: s.board.map((b, i) => b && !picks.includes(i)), turn: 1 - s.turn })

/** The player to move wins once the tray is empty: the other one took the last plum. */
export const winner = s => (s.board.some(Boolean) ? null : s.turn)
