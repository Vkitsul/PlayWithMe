// Three Musketeers, a classic 5 by 5 hunt. The starting player has three musketeers, the other twenty-two guards.
// A musketeer must step onto a guard next to it (up, down or sideways), taking it. A guard steps onto an empty
// square next to it. The guards win when all three musketeers stand in one row or column; the musketeers win when
// none of them has a guard to take.

export const N = 5, STARTS = [4, 12, 20]

export function initial(turn = 0) {
  const board = Array(N * N).fill(1 - turn)
  for (const i of STARTS) board[i] = turn
  return { board, turn, musk: turn }
}

const near = i => {
  const r = Math.floor(i / N), c = i % N
  return [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].filter(([y, x]) => y >= 0 && y < N && x >= 0 && x < N).map(([y, x]) => y * N + x)
}

export function moves(s) {
  const want = s.turn === s.musk ? 1 - s.musk : -1
  return s.board.flatMap((v, from) => (v === s.turn ? near(from).filter(j => s.board[j] === want).map(to => ({ from, to })) : []))
}

export function play(s, m) {
  const board = [...s.board]
  board[m.to] = s.turn
  board[m.from] = -1
  return { ...s, board, turn: 1 - s.turn }
}

export function winner(s) {
  const m = s.board.flatMap((v, i) => (v === s.musk ? [i] : []))
  if (m.every(i => Math.floor(i / N) === Math.floor(m[0] / N)) || m.every(i => i % N === m[0] % N)) return 1 - s.musk
  return moves(s).length ? null : s.musk
}
