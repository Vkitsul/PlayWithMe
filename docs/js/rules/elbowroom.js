// Elbow Room: a lawn of six by six with some bushes. In turn spread a blanket on a free square, but never right beside another blanket, whoever's
// it is. Whoever finds no more room loses. The bushes lie differently every time, so nobody can just copy the other.

export const N = 6, SIZE = N * N
const next = i => [i % N ? i - 1 : -1, i % N < N - 1 ? i + 1 : -1, i - N, i + N].filter(j => j >= 0 && j < SIZE)

export function initial(turn = 0, random = Math.random) {
  const bush = new Set(), many = 5 + Math.floor(random() * 4)
  while (bush.size < many) bush.add(Math.floor(random() * SIZE))
  return { board: Array(SIZE).fill(-1), bush, turn }
}

export const moves = s => s.board.flatMap((v, to) => (v < 0 && !s.bush.has(to) && next(to).every(j => s.board[j] < 0) ? [{ to }] : []))

export function play(s, { to }) {
  const board = [...s.board]
  board[to] = s.turn
  return { ...s, board, turn: 1 - s.turn }
}

export const winner = s => (moves(s).length ? null : 1 - s.turn)
