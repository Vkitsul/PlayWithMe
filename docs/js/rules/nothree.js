// No Three in Line: five by five holes and one heap of sticks for both. In turn put a stick in any hole. Whoever makes three sticks stand in
// one straight line loses, at any slope and with any gaps. One stick or two stand there from the start: the number decides who is better off.

export const N = 5, SIZE = N * N

export function initial(turn = 0, random = Math.random) {
  const board = Array(SIZE).fill(-1), first = Math.floor(random() * SIZE)
  board[first] = 0
  if (random() < 0.5) board[(first + 1 + Math.floor(random() * (SIZE - 1))) % SIZE] = 1
  return { board, turn, line: null }
}

export const moves = s => s.board.flatMap((v, to) => (v < 0 ? [{ to }] : []))

const inLine = (a, b, c) => ((b % N) - (a % N)) * (Math.floor(c / N) - Math.floor(a / N)) === ((c % N) - (a % N)) * (Math.floor(b / N) - Math.floor(a / N))

/** Three sticks in line of which one is in `to`, or null. */
export function lineAt(board, to) {
  const on = board.flatMap((v, i) => (v >= 0 && i !== to ? [i] : []))
  for (const a of on) for (const b of on) if (a < b && inLine(a, b, to)) return [a, b, to]
  return null
}

export function play(s, { to }) {
  const board = [...s.board]
  board[to] = s.turn
  return { board, turn: 1 - s.turn, line: lineAt(board, to) }
}

export const winner = s => (s.line ? s.turn : null)
