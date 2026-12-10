// Vector Race, the pencil-and-paper racing game: your car keeps its speed from turn to turn, and each turn you may
// change it by one step across and one step along. Stay on the track (around the infield) and do not stop on the
// other car. First car round the track wins. With no safe move you crash: you stop dead where you are.

export const COLS = 11, ROWS = 15, LIMIT = 300
const IN = { x0: 3, x1: 7, y0: 4, y1: 10 }, CX = 5, CY = 7

export const index = (x, y) => y * COLS + x
export const point = i => ({ x: i % COLS, y: Math.floor(i / COLS) })
const off = (x, y) => x < 0 || x > COLS - 1 || y < 0 || y > ROWS - 1 || (x > IN.x0 && x < IN.x1 && y > IN.y0 && y < IN.y1)
export const onTrack = i => !off(point(i).x, point(i).y)

/** Whether the straight line between two dots stays on the track. */
export function clear(a, b) {
  for (let t = 0; t <= 1.0001; t += 0.05) if (off(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t)) return false
  return true
}

const turnOf = (a, b) => {
  let d = Math.atan2(b.y - CY, b.x - CX) - Math.atan2(a.y - CY, a.x - CX)
  while (d > Math.PI) d -= 2 * Math.PI
  while (d < -Math.PI) d += 2 * Math.PI
  return d
}

export function initial(turn = 0) {
  const cars = [{ at: index(1, CY), vx: 0, vy: 0, lap: 0, trail: [index(1, CY)] }, { at: index(2, CY), vx: 0, vy: 0, lap: 0, trail: [index(2, CY)] }]
  return { cars, turn, plies: 0, board: board(cars) }
}

function board(cars) {
  const b = Array(COLS * ROWS).fill(-1)
  cars.forEach((c, pl) => (b[c.at] = pl))
  return b
}

export function moves(s) {
  const me = s.cars[s.turn], other = s.cars[1 - s.turn].at, p = point(me.at), out = []
  for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
    const x = p.x + me.vx + dx, y = p.y + me.vy + dy
    if (off(x, y) || index(x, y) === other || !clear(p, { x, y })) continue
    out.push({ to: index(x, y) })
  }
  return out.length ? out : [{ to: me.at, crash: true }]
}

export function play(s, m) {
  const cars = s.cars.map(c => ({ ...c })), me = cars[s.turn], a = point(me.at), b = point(m.to)
  me.vx = m.crash ? 0 : b.x - a.x
  me.vy = m.crash ? 0 : b.y - a.y
  me.lap += turnOf(a, b)
  me.at = m.to
  me.trail = [...me.trail, m.to]
  return { cars, turn: 1 - s.turn, plies: s.plies + 1, board: board(cars) }
}

/** Laps run up the left side first: the winding angle around the infield must reach a full turn. */
export function winner(s) {
  const done = s.cars.findIndex(c => c.lap >= 2 * Math.PI - 0.01)
  if (done >= 0) return done
  return s.plies >= LIMIT ? -1 : null
}
