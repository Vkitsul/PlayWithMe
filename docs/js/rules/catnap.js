// Cat Nap: cats like to sleep alone. In turn, put a cat on a free cushion that touches no other cat, not even at a corner,
// whoever it belongs to. No cushion left on your turn and you lose. A few flower pots keep the board from being
// symmetrical, or the second player could just copy.

export const N = 6, SIZE = N * N, POTS = 4

export function initial(turn, random = Math.random) {
  const board = Array(SIZE).fill(null)
  for (let left = POTS; left;) {
    const i = Math.floor(random() * SIZE)
    if (board[i] === null) (board[i] = 'pot'), left--
  }
  return { board, turn }
}

const touching = (i, j) => Math.abs((i % N) - (j % N)) <= 1 && Math.abs(Math.floor(i / N) - Math.floor(j / N)) <= 1

export function moves({ board }) {
  const cats = board.flatMap((v, i) => (v === 0 || v === 1 ? [i] : []))
  return board.flatMap((v, i) => (v === null && !cats.some(c => touching(i, c)) ? [i] : []))
}

export const play = (s, i) => ({ board: s.board.map((v, j) => (j === i ? s.turn : v)), turn: 1 - s.turn })

export const winner = s => (moves(s).length ? null : 1 - s.turn)
