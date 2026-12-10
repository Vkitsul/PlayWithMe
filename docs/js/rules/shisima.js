// Shisima, from Kenya: an octagon with its center. Three pieces each start on facing sides; step along a line to
// the next empty point. Three in a row through the center wins. 60 moves is a draw.

export const CENTER = 8, QUIET = 60
/** Points 0 to 7 go round the octagon, 0 at the top. */
export const LINKS = Array.from({ length: 9 }, (_, i) => (i === CENTER ? [0, 1, 2, 3, 4, 5, 6, 7] : [(i + 1) % 8, (i + 7) % 8, CENTER]))

export function initial(turn = 0) {
  const board = Array(9).fill(-1)
  for (const i of [3, 4, 5]) board[i] = 0
  for (const i of [7, 0, 1]) board[i] = 1
  return { board, turn, plies: 0 }
}

export const moves = s => s.board.flatMap((v, from) => (v === s.turn ? LINKS[from].filter(to => s.board[to] < 0).map(to => ({ from, to })) : []))

export function play(s, m) {
  const board = [...s.board]
  board[m.to] = board[m.from]
  board[m.from] = -1
  return { board, turn: 1 - s.turn, plies: s.plies + 1 }
}

export function winner(s) {
  const c = s.board[CENTER]
  for (let i = 0; i < 4; i++) if (c >= 0 && s.board[i] === c && s.board[i + 4] === c) return c
  if (!moves(s).length) return 1 - s.turn
  return s.plies >= QUIET ? -1 : null
}
