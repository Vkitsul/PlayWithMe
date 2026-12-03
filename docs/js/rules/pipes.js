// Pipe Rush: a grid of pipes as bit masks (1 up, 2 right, 4 down, 8 left). Water comes in on the left of one row and
// must leave on the right of another.

export const COLS = 5, ROWS = 4, SIZE = COLS * ROWS
const STEP = [[0, -1], [1, 0], [0, 1], [-1, 0]]
const FILL = [5, 5, 3, 3, 3, 7]

/** A quarter turn clockwise. */
export const turn = m => ((m << 1) | (m >> 3)) & 15

const next = (i, d) => {
  const x = (i % COLS) + STEP[d][0], y = Math.floor(i / COLS) + STEP[d][1]
  return x < 0 || y < 0 || x >= COLS || y >= ROWS ? null : y * COLS + x
}

/** Every square the water reaches, as square -> steps from the source, and whether it gets out. */
export function flow(p) {
  const dist = new Map(), src = p.from * COLS, out = p.to * COLS + COLS - 1
  if (p.grid[src] & 8) dist.set(src, 0)
  for (const i of dist.keys()) for (let d = 0; d < 4; d++) {
    if (!(p.grid[i] & (1 << d))) continue
    const j = next(i, d)
    if (j !== null && !dist.has(j) && p.grid[j] & (1 << ((d + 2) % 4))) dist.set(j, dist.get(i) + 1)
  }
  return { dist, solved: dist.has(out) && (p.grid[out] & 2) > 0 }
}

/** A random walk between two squares that never crosses itself. */
function walk(from, to, random) {
  const path = [from], seen = new Set(path)
  const go = () => {
    const at = path[path.length - 1]
    if (at === to) return true
    for (const d of [0, 1, 2, 3].sort(() => random() - 0.5)) {
      const j = next(at, d)
      if (j === null || seen.has(j)) continue
      seen.add(j)
      path.push(j)
      if (go()) return true
      path.pop()
    }
    return false
  }
  go()
  return path
}

/** A puzzle that can be solved and is not solved yet; `answer` is one way to do it. */
export function make(random = Math.random) {
  const pick = n => Math.floor(random() * n)
  for (;;) {
    const from = pick(ROWS), to = pick(ROWS), path = walk(from * COLS, to * COLS + COLS - 1, random)
    if (path.length < 8 || path.length > 14) continue
    const answer = Array.from({ length: SIZE }, () => FILL[pick(FILL.length)])
    path.forEach((i, k) => {
      const dir = j => STEP.findIndex((_, d) => next(i, d) === j)
      const a = k ? dir(path[k - 1]) : 3, b = k < path.length - 1 ? dir(path[k + 1]) : 1
      answer[i] = (1 << a) | (1 << b)
    })
    const grid = answer.map(m => {
      for (let n = pick(4); n > 0; n--) m = turn(m)
      return m
    })
    const p = { from, to, grid }
    if (!flow(p).solved) return { ...p, answer }
  }
}
