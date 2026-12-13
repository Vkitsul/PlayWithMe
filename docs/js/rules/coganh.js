// Cờ Gánh, the Vietnamese game of carrying, on five by five points with the lines of alquerque. Eight men each, nobody is ever taken
// off. Step along a line to an empty point. Step in between two enemies on one line and you carry them like two baskets on a pole:
// both change sides. Enemies that are left without a free point beside them change sides too. Whoever owns all sixteen wins;
// after LIMIT moves the bigger side does.

export const N = 5, SIZE = N * N, LIMIT = 120

const on = (c, r) => c >= 0 && r >= 0 && c < N && r < N
/** The lines through each point, as steps one way: across, down, and on every other point both diagonals. */
export const AXES = Array.from({ length: SIZE }, (_, i) => ((i % N) + Math.floor(i / N)) % 2 ? [[1, 0], [0, 1]] : [[1, 0], [0, 1], [1, 1], [1, -1]])
const step = (i, [dc, dr], k) => { const c = (i % N) + dc * k, r = Math.floor(i / N) + dr * k; return on(c, r) ? r * N + c : -1 }
export const NEAR = AXES.map((axes, i) => axes.flatMap(d => [step(i, d, 1), step(i, d, -1)]).filter(j => j >= 0))

export function initial(turn = 0) {
  const board = Array(SIZE).fill(-1)
  // Red's eight at the top, Blue's the same half a turn round.
  for (const i of [0, 1, 2, 3, 4, 5, 9, 10]) { board[i] = 1; board[SIZE - 1 - i] = 0 }
  return { board, turn, plies: 0 }
}

export const moves = s => s.board.flatMap((v, from) => (v === s.turn ? NEAR[from].filter(to => s.board[to] < 0).map(to => ({ from, to })) : []))

export function play(s, m) {
  const pl = s.turn, board = [...s.board], foe = 1 - pl
  board[m.to] = pl
  board[m.from] = -1
  // Carried: both neighbours on a line.
  const carried = AXES[m.to].map(d => [step(m.to, d, 1), step(m.to, d, -1)]).filter(([a, b]) => a >= 0 && b >= 0 && board[a] === foe && board[b] === foe).flat()
  for (const i of carried) board[i] = pl
  // Shut in: whole groups without a free point.
  const done = new Set()
  board.forEach((v, i) => {
    if (v !== foe || done.has(i)) return
    const group = [i]
    for (const j of group) { done.add(j); for (const k of NEAR[j]) if (board[k] === foe && !group.includes(k)) group.push(k) }
    if (!group.some(j => NEAR[j].some(k => board[k] < 0))) for (const j of group) board[j] = pl
  })
  return { board, turn: foe, plies: s.plies + 1 }
}

export const men = (s, pl) => s.board.filter(v => v === pl).length

export function winner(s) {
  for (const pl of [0, 1]) if (!men(s, pl)) return 1 - pl
  if (s.plies < LIMIT) return null
  const d = men(s, 0) - men(s, 1)
  return d ? (d > 0 ? 0 : 1) : -1
}
