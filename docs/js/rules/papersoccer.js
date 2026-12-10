// Paper Soccer: the ball sits on a grid of dots. On your turn draw a line to one of the eight dots next door, never
// along a line already drawn or along the edge. Land on a dot that already has a line and you go again. Get the ball
// into the far goal to win (Blue attacks the top); a player with no line left to draw loses.

export const COLS = 9, ROWS = 11, ROWS_ALL = ROWS + 2, POSTS = [3, 5]

/** Dots run x 0..COLS-1 and y -1..ROWS; y -1 and y ROWS are the goals, only between the posts. */
export const index = (x, y) => (y + 1) * COLS + x
export const point = i => ({ x: i % COLS, y: Math.floor(i / COLS) - 1 })
export const inGoal = y => y < 0 || y >= ROWS
const valid = (x, y) => x >= 0 && x < COLS && (y >= 0 && y < ROWS ? true : (y === -1 || y === ROWS) && x >= POSTS[0] && x <= POSTS[1])
/** The shared base draws pieces from board; here the scene draws the ball itself. */
const EMPTY = Array(COLS * ROWS_ALL).fill(null)
const key = (a, b) => Math.min(a, b) * 1000 + Math.max(a, b)

export function initial(turn = 0) {
  const used = [], deg = Array(COLS * ROWS_ALL).fill(0)
  const edge = (a, b) => {
    used.push(key(a, b))
    deg[a]++
    deg[b]++
  }
  for (const x of [0, COLS - 1]) for (let y = 0; y < ROWS - 1; y++) edge(index(x, y), index(x, y + 1))
  for (const y of [0, ROWS - 1]) for (let x = 0; x < COLS - 1; x++) if (x < POSTS[0] || x >= POSTS[1]) edge(index(x, y), index(x + 1, y))
  const ball = index((COLS - 1) / 2, (ROWS - 1) / 2)
  return { ball, used, deg, turn, trail: [ball], board: EMPTY }
}

export function moves(s) {
  const { x, y } = point(s.ball), out = []
  if (inGoal(y)) return out
  for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
    const nx = x + dx, ny = y + dy
    if ((!dx && !dy) || !valid(nx, ny)) continue
    // Into a goal only from the goal mouth, straight or slanted between the posts.
    if (inGoal(ny) && (x < POSTS[0] || x > POSTS[1])) continue
    const to = index(nx, ny)
    if (!s.used.includes(key(s.ball, to))) out.push({ to })
  }
  return out
}

export function play(s, m) {
  const deg = [...s.deg], again = deg[m.to] > 0 && !inGoal(point(m.to).y)
  deg[s.ball]++
  deg[m.to]++
  return { ball: m.to, used: [...s.used, key(s.ball, m.to)], deg, turn: again ? s.turn : 1 - s.turn, trail: [...s.trail, m.to], board: EMPTY }
}

export function winner(s) {
  const { y } = point(s.ball)
  if (y < 0) return 0
  if (y >= ROWS) return 1
  return moves(s).length ? null : 1 - s.turn
}
