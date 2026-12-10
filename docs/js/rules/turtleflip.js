// Turtle Flip, after Conway's Turning Turtles: a row of turtles, some shell up. On your turn turn one shell-up turtle
// onto its back, and if you like also turn over any one turtle nearer the pond (either way). Whoever makes the last
// move wins: once every turtle is on its back, the next player is stuck.

export const TURTLES = 12, UP = 2, BACK = 3

export function initial(turn = 0, random = Math.random) {
  const board = Array.from({ length: TURTLES }, () => (random() < 0.45 ? UP : BACK))
  if (!board.includes(UP)) board[TURTLES - 1] = UP
  return { board, turn }
}

/** {from, to}: from turns onto its back; to (nearer the pond, index 0) turns over too, or to === from for none. */
export const moves = s => s.board.flatMap((v, from) => (v === UP ? Array.from({ length: from + 1 }, (_, to) => ({ from, to })) : []))

export function play(s, m) {
  const board = [...s.board]
  board[m.from] = BACK
  if (m.to !== m.from) board[m.to] = board[m.to] === UP ? BACK : UP
  return { board, turn: 1 - s.turn }
}

export const winner = s => (moves(s).length ? null : 1 - s.turn)
