// Go on a 9 by 9 board. Area scoring: your stones plus the empty points only they touch. The second player gets
// half a point more than 6. A move may not bring back an earlier position, nor leave your own group breathless.

export const N = 9, KOMI = 6.5

export const initial = first => ({ board: Array(N * N).fill(-1), turn: first, first, seen: new Set([key(Array(N * N).fill(-1))]), passes: 0, taken: [0, 0] })
const key = board => board.join('')

export function neighbors(i) {
  const c = i % N, r = Math.floor(i / N), out = []
  if (c > 0) out.push(i - 1)
  if (c < N - 1) out.push(i + 1)
  if (r > 0) out.push(i - N)
  if (r < N - 1) out.push(i + N)
  return out
}

/** The stones joined to the one at `i` (or the empty points, if it is empty) and everything different they touch. */
export function group(board, i) {
  const kind = board[i], stones = new Set([i]), edge = new Set(), queue = [i]
  while (queue.length) for (const n of neighbors(queue.pop())) {
    if (board[n] !== kind) edge.add(n)
    else if (!stones.has(n)) {
      stones.add(n)
      queue.push(n)
    }
  }
  return { stones: [...stones], edge: [...edge] }
}

const breathless = (board, i) => !group(board, i).edge.some(n => board[n] === -1)

/** Puts a stone for the player to move. Returns { state, taken } or { error }. */
export function play(s, i) {
  if (s.board[i] !== -1) return { error: 'Taken' }
  const board = [...s.board], pl = s.turn
  board[i] = pl
  const taken = []
  for (const n of neighbors(i)) if (board[n] === 1 - pl && breathless(board, n)) {
    for (const k of group(board, n).stones) {
      board[k] = -1
      taken.push(k)
    }
  }
  if (breathless(board, i)) return { error: 'No air there!' }
  const k = key(board)
  if (s.seen.has(k)) return { error: 'Not back again!' }
  const count = [...s.taken]
  count[pl] += taken.length
  return { state: { ...s, board, turn: 1 - pl, seen: new Set(s.seen).add(k), passes: 0, taken: count }, taken }
}

export const pass = s => ({ ...s, turn: 1 - s.turn, passes: s.passes + 1 })
export const ended = s => s.passes >= 2

/** Whose area every point is: a player, or -1 for nobody's. */
export function areas(board) {
  const out = [...board]
  const done = new Set()
  board.forEach((v, i) => {
    if (v !== -1 || done.has(i)) return
    const g = group(board, i), sides = new Set(g.edge.map(n => board[n]))
    for (const k of g.stones) {
      done.add(k)
      out[k] = sides.size === 1 ? [...sides][0] : -1
    }
  })
  return out
}

/** Points of both players, with the second player's extra ones. */
export function score(s) {
  const a = areas(s.board)
  return [0, 1].map(pl => a.filter(v => v === pl).length + (pl === s.first ? 0 : KOMI))
}
