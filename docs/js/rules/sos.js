// SOS, the pencil-and-paper game: in turn write an S or an O in an empty square of five by five. Every S-O-S in a row,
// straight or slanting, that your letter finishes is a point, and you write again. Most points when the board is full.

export const N = 5
const WAYS = [[1, 0], [0, 1], [1, 1], [1, -1]]

export const initial = (turn = 0) => ({ board: Array(N * N).fill(null), turn, score: [0, 0], lines: [] })
export const moves = s => s.board.flatMap((v, to) => (v ? [] : [{ to }]))

/** The rows of three through square i that read S-O-S. */
export function made(board, i) {
  const x = i % N, y = Math.floor(i / N), out = []
  for (const [dx, dy] of WAYS) for (const k of [-2, -1, 0]) {
    const row = [0, 1, 2].map(j => [x + (k + j) * dx, y + (k + j) * dy])
    if (row.some(([a, b]) => a < 0 || b < 0 || a >= N || b >= N)) continue
    const at = row.map(([a, b]) => b * N + a)
    if (at.map(j => board[j]?.letter ?? '.').join('') === 'SOS') out.push(at)
  }
  return out
}

export function play(s, { to, letter }) {
  const board = [...s.board], score = [...s.score]
  board[to] = { pl: s.turn, letter }
  const rows = made(board, to)
  score[s.turn] += rows.length
  return { board, score, turn: rows.length ? s.turn : 1 - s.turn, lines: [...s.lines, ...rows.map(at => ({ at, pl: s.turn }))] }
}

export const winner = s => (s.board.includes(null) ? null : s.score[0] === s.score[1] ? -1 : s.score[0] > s.score[1] ? 0 : 1)
