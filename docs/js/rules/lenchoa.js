// Len Choa, the tiger game of Siam: a tiger against six leopards on the ten points of a triangle. The tiger starts on the peak. One leopard
// is put down each turn, and only when all six are there may they step along the lines. The tiger steps, or jumps a leopard in a straight
// line to take it. A hunt is over after TAKE leopards or HUNT moves of the tiger, or when it is shut in. Both players are the tiger once:
// more leopards taken wins, then the same number in fewer moves, then the one who was shut in later.

export const POINTS = 10, LEOPARDS = 6, TAKE = 3, HUNT = 20

/** The peak, then three rows of three. x -1..1, y 0..3 from the peak. */
export const SPOTS = [{ x: 0, y: 0 }, ...[1, 2, 3].flatMap(y => [-1, 0, 1].map(x => ({ x: (x * y) / 3, y })))]
export const LINES = [[0, 1, 4, 7], [0, 2, 5, 8], [0, 3, 6, 9], [1, 2, 3], [4, 5, 6], [7, 8, 9]]

const around = (i, f) => LINES.flatMap(l => { const k = l.indexOf(i); return k < 0 ? [] : f(l, k) })
export const NEAR = SPOTS.map((_, i) => around(i, (l, k) => [l[k - 1], l[k + 1]].filter(j => j !== undefined)))
const HOPS = SPOTS.map((_, i) => around(i, (l, k) => [[l[k - 1], l[k - 2]], [l[k + 1], l[k + 2]]].filter(h => h[1] !== undefined)))

/** `turn` is the tiger, but a leopard is put down first. */
export function initial(turn = 0, best = null) {
  const board = Array(POINTS).fill(-1)
  board[0] = turn
  return { board, turn: 1 - turn, tiger: turn, hand: LEOPARDS, taken: 0, at: 0, used: 0, best }
}

export function moves(s) {
  const { board, tiger } = s, free = board.flatMap((v, i) => (v < 0 ? [i] : []))
  if (s.turn !== tiger) return s.hand ? free.map(to => ({ to })) : board.flatMap((v, from) => (v === s.turn ? NEAR[from].filter(to => board[to] < 0).map(to => ({ from, to })) : []))
  const from = board.indexOf(tiger)
  return [...HOPS[from].filter(([a, b]) => board[a] === 1 - tiger && board[b] < 0).map(([over, to]) => ({ from, to, over })), ...NEAR[from].filter(to => board[to] < 0).map(to => ({ from, to }))]
}

const over = s => s.taken >= TAKE || !moves(s).length || (s.used >= HUNT && s.turn !== s.tiger)
const result = s => ({ taken: s.taken, at: s.at, used: s.used })

export function play(s, m) {
  const board = [...s.board], cat = s.turn === s.tiger, used = s.used + cat
  if (m.from !== undefined) board[m.from] = -1
  board[m.to] = s.turn
  let n = { ...s, board, used, turn: 1 - s.turn, hand: s.hand - (m.from === undefined) }
  if (m.over !== undefined) { board[m.over] = -1; n = { ...n, taken: s.taken + 1, at: used } }
  return n.best === null && over(n) ? initial(1 - s.tiger, result(n)) : n
}

export function winner(s) {
  if (s.best === null || (!over(s) && s.taken <= s.best.taken)) return null
  const d = s.taken - s.best.taken || s.best.at - s.at || s.used - s.best.used
  return d > 0 ? s.tiger : d < 0 ? 1 - s.tiger : -1
}
