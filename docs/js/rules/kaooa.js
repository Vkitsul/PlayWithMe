// Kaooa, the Indian game of vulture and crows, on a five-pointed star: ten points where its lines meet. The starting
// player drops seven crows one at a time, and once all are down moves them along the lines. The other player drops
// the vulture and then moves it one step, or jumps a crow in a straight line to take it. The vulture wins on its
// fourth crow; the crows win by leaving the vulture no move. 200 moves is a draw.

export const POINTS = 10, CROWS = 7, MEALS = 4, LIMIT = 200

/** Outer tips 0..4 on a unit circle, then the five inner corners where the star's lines cross. */
export const SPOTS = (() => {
  const out = [...Array(5).keys()].map(k => ({ x: Math.cos(-Math.PI / 2 + (k * 2 * Math.PI) / 5), y: Math.sin(-Math.PI / 2 + (k * 2 * Math.PI) / 5) }))
  const cross = (a, b, c, d) => {
    const den = (a.x - b.x) * (c.y - d.y) - (a.y - b.y) * (c.x - d.x)
    const t = ((a.x - c.x) * (c.y - d.y) - (a.y - c.y) * (c.x - d.x)) / den
    return { x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) }
  }
  for (let k = 0; k < 5; k++) out.push(cross(out[k], out[(k + 2) % 5], out[(k + 1) % 5], out[(k + 4) % 5]))
  return out
})()

/** The five lines of the star, each as its four points in order. */
export const LINES = [...Array(5).keys()].map(k => {
  const a = SPOTS[k], b = SPOTS[(k + 2) % 5], on = [k, (k + 2) % 5]
  for (let i = 5; i < 10; i++) {
    const p = SPOTS[i], d = Math.abs((b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x))
    if (d < 1e-6) on.push(i)
  }
  return on.sort((i, j) => Math.hypot(SPOTS[i].x - a.x, SPOTS[i].y - a.y) - Math.hypot(SPOTS[j].x - a.x, SPOTS[j].y - a.y))
})

export const initial = (turn = 0) => ({ board: Array(POINTS).fill(-1), turn, crows: turn, dropped: 0, eaten: 0, plies: 0 })

const steps = i => LINES.flatMap(l => { const k = l.indexOf(i); return k < 0 ? [] : [l[k - 1], l[k + 1]].filter(j => j !== undefined) })
const leaps = i => LINES.flatMap(l => { const k = l.indexOf(i); return k < 0 ? [] : [[l[k + 1], l[k + 2]], [l[k - 1], l[k - 2]]].filter(([a, b]) => b !== undefined) })

export function moves(s) {
  const empty = s.board.flatMap((v, i) => (v < 0 ? [i] : []))
  if (s.turn === s.crows) {
    if (s.dropped < CROWS) return empty.map(to => ({ to }))
    return s.board.flatMap((v, from) => (v === s.crows ? steps(from).filter(j => s.board[j] < 0).map(to => ({ from, to })) : []))
  }
  const from = s.board.indexOf(1 - s.crows)
  if (from < 0) return empty.map(to => ({ to }))
  return [
    ...steps(from).filter(j => s.board[j] < 0).map(to => ({ from, to })),
    ...leaps(from).filter(([o, t]) => s.board[o] === s.crows && s.board[t] < 0).map(([over, to]) => ({ from, to, over })),
  ]
}

export function play(s, m) {
  const board = [...s.board]
  board[m.to] = s.turn
  if (m.from !== undefined) board[m.from] = -1
  if (m.over !== undefined) board[m.over] = -1
  const dropped = s.dropped + (s.turn === s.crows && m.from === undefined ? 1 : 0)
  return { ...s, board, turn: 1 - s.turn, dropped, eaten: s.eaten + (m.over !== undefined ? 1 : 0), plies: s.plies + 1 }
}

export function winner(s) {
  if (s.eaten >= MEALS) return 1 - s.crows
  if (s.plies >= LIMIT) return -1
  if (!moves(s).length) return s.turn === s.crows ? 1 - s.crows : s.crows
  return null
}
