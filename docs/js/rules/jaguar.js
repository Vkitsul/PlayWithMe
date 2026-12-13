// Adugo, the jaguar game of the Bororo of Brazil: one jaguar against fourteen dogs, on five by five points with the lines of alquerque
// and a hill of six more points below. All go one step along a line to a free point. The jaguar may also jump a dog in a straight
// line to take it, and goes on as long as it can. A hunt is over after TAKE dogs or HUNT moves of the jaguar, or when it is shut in.
// Careful dogs lose few, so both players are the jaguar once: more dogs taken wins, the same number in fewer moves decides a tie.

export const N = 5, POINTS = 31, TAKE = 5, HUNT = 25, DEN = 12

/** Where the points are: x 0..4, y 0..6, the hill below the middle of row four. */
export const SPOTS = [...Array(25).keys()].map(i => ({ x: i % N, y: Math.floor(i / N) })).concat([1, 2, 3].map(x => ({ x, y: 5 })), [0, 2, 4].map(x => ({ x, y: 6 })))

/** Every straight line, its points in order. */
export const LINES = (() => {
  const at = (c, r) => r * N + c, out = []
  for (let k = 0; k < N; k++) out.push([0, 1, 2, 3, 4].map(c => at(c, k)), [0, 1, 2, 3, 4].map(r => at(k, r)))
  out.push([0, 1, 2, 3, 4].map(k => at(k, k)), [0, 1, 2, 3, 4].map(k => at(4 - k, k)))
  out.push([at(2, 0), at(1, 1), at(0, 2)], [at(2, 0), at(3, 1), at(4, 2)], [at(0, 2), at(1, 3), at(2, 4)], [at(4, 2), at(3, 3), at(2, 4)])
  // The hill hangs on the middle of the last row: two slopes, the line down, and two across. Slopes go on into the diagonals.
  const M = at(2, 4)
  const on = (line, more) => { const k = out.findIndex(l => l.at(-1) === M && l.includes(line)); out[k] = [...out[k], ...more] }
  on(at(3, 3), [25, 28])
  on(at(1, 3), [27, 30])
  out[out.findIndex(l => l[0] === at(2, 0) && l[1] === at(2, 1))].push(26, 29)
  out.push([25, 26, 27], [28, 29, 30])
  return out
})()

export const NEAR = SPOTS.map((_, i) => LINES.flatMap(l => { const k = l.indexOf(i); return k < 0 ? [] : [l[k - 1], l[k + 1]].filter(j => j !== undefined) }))
const HOPS = SPOTS.map((_, i) => LINES.flatMap(l => { const k = l.indexOf(i); return k < 0 ? [] : [[l[k - 1], l[k - 2]], [l[k + 1], l[k + 2]]].filter(h => h[1] !== undefined) }))

/** The jaguar sits in the middle and begins. `best`: what the first hunt brought, { taken, at }. */
export function initial(turn = 0, best = null) {
  const board = Array(POINTS).fill(-1)
  for (let i = 0; i < 15; i++) board[i] = 1 - turn
  board[DEN] = turn
  // `used`: moves of the jaguar; `at`: the move it took its last dog with.
  return { board, turn, jaguar: turn, taken: 0, at: 0, used: 0, chain: false, best }
}

const hops = (board, from, dogs) => HOPS[from].filter(([a, b]) => board[a] === dogs && board[b] < 0).map(([over, to]) => ({ from, to, over }))

export function moves(s) {
  const { board, jaguar } = s
  if (s.turn !== jaguar) return board.flatMap((v, from) => (v === s.turn ? NEAR[from].filter(to => board[to] < 0).map(to => ({ from, to })) : []))
  const from = board.indexOf(jaguar), jumps = hops(board, from, 1 - jaguar)
  return s.chain ? jumps : [...jumps, ...NEAR[from].filter(to => board[to] < 0).map(to => ({ from, to }))]
}

const over = s => s.taken >= TAKE || !moves(s).length || (s.used >= HUNT && s.turn === s.jaguar && !s.chain)

export function play(s, m) {
  const board = [...s.board], cat = s.turn === s.jaguar, used = s.used + (cat && !s.chain ? 1 : 0)
  board[m.to] = board[m.from]
  board[m.from] = -1
  let n = { ...s, board, used, turn: 1 - s.turn }
  if (m.over !== undefined) {
    board[m.over] = -1
    const more = hops(board, m.to, 1 - s.jaguar).length > 0
    n = { ...n, taken: s.taken + 1, at: used, chain: more, turn: more ? s.turn : 1 - s.turn }
  }
  // The first hunt is over: now the other one is the jaguar.
  return n.best === null && over(n) ? initial(1 - s.jaguar, { taken: n.taken, at: n.at }) : n
}

export function winner(s) {
  if (s.best === null) return null
  const d = s.taken - s.best.taken || s.best.at - s.at
  if (s.taken > s.best.taken) return s.jaguar
  return over(s) ? (d > 0 ? s.jaguar : d < 0 ? 1 - s.jaguar : -1) : null
}
