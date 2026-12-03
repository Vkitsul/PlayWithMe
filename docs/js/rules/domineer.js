// Domineering on 8 by 8: one side lays dominoes upright, the other sideways. Whoever has no room left loses.

export const N = 8, SIZE = N * N

export const initial = (turn = 0) => ({ turn, board: Array(SIZE).fill(-1) })

/** The second square of a domino of `pl` whose first one is `i`, or null off the board. */
export const second = (i, pl) => (pl === 0 ? (i + N < SIZE ? i + N : null) : i % N < N - 1 ? i + 1 : null)

export function fits(s, i, pl = s.turn) {
  const j = second(i, pl)
  return j !== null && s.board[i] === -1 && s.board[j] === -1
}

/** First squares of every domino `pl` could lay. */
export const moves = (s, pl = s.turn) => s.board.flatMap((_, i) => (fits(s, i, pl) ? [i] : []))

/** How many more dominoes `pl` is sure of if nobody else moved: greedy along each line. */
export function room(s, pl) {
  let n = 0
  for (let a = 0; a < N; a++) for (let b = 0; b < N - 1; b++) {
    const i = pl === 0 ? b * N + a : a * N + b
    if (fits(s, i, pl)) {
      n++
      b++
    }
  }
  return n
}

export function play(s, i) {
  const board = [...s.board]
  board[i] = board[second(i, s.turn)] = s.turn
  return { turn: 1 - s.turn, board }
}

export const winner = s => (moves(s).length ? null : 1 - s.turn)
