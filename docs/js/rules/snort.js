// Snort, a placing game from combinatorial game theory: fields on a 6×6 farm, a few of them rocks. Players take turns
// putting one of their animals in an empty field, but never next to (left, right, above or below) one of the
// other's. Whoever has no field left to use on their turn loses. The rocks are scattered at random so that copying
// the other's moves across the middle doesn't win by itself.

export const N = 6, SIZE = N * N, ROCKS = 4

const near = i => [i % N ? i - 1 : -1, i % N < N - 1 ? i + 1 : -1, i - N, i + N].filter(j => j >= 0 && j < SIZE)

export function initial(first, random = Math.random) {
  const board = Array(SIZE).fill(null)
  while (board.filter(v => v === 'rock').length < ROCKS) board[Math.floor(random() * SIZE)] = 'rock'
  return { board, turn: first }
}

/** Fields the player to move may use. */
export const moves = s => [...Array(SIZE).keys()].filter(i => s.board[i] === null && near(i).every(j => s.board[j] !== 1 - s.turn))

export function play(s, i) {
  if (!moves(s).includes(i)) throw new Error('cannot place there')
  const board = [...s.board]
  board[i] = s.turn
  return { board, turn: 1 - s.turn }
}

/** The winner once the player to move is stuck. */
export const winner = s => (moves(s).length ? null : 1 - s.turn)
