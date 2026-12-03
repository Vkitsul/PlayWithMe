// The Turbo Loop track: a figure of eight, so both lanes are equally long and have the same bends, sampled
// into equal steps.

const TAU = Math.PI * 2

/** Center line points { x, y, a (heading), k (curvature), s (distance) } around (0, 0), plus total length. */
export function track(ax, ay, n = 480) {
  const at = t => ({ x: ax * Math.sin(2 * t), y: ay * Math.cos(t) })
  const fine = Array.from({ length: n * 8 + 1 }, (_, i) => at((i / (n * 8)) * TAU))
  const run = [0]
  for (let i = 1; i < fine.length; i++) run.push(run[i - 1] + Math.hypot(fine[i].x - fine[i - 1].x, fine[i].y - fine[i - 1].y))
  const length = run[run.length - 1], pts = []
  for (let i = 0, j = 0; i < n; i++) {
    const s = (i / n) * length
    while (run[j + 1] < s) j++
    const u = (s - run[j]) / (run[j + 1] - run[j] || 1)
    const t = ((j + u) / (n * 8)) * TAU
    const dx = 2 * ax * Math.cos(2 * t), dy = -ay * Math.sin(t), ddx = -4 * ax * Math.sin(2 * t), ddy = -ay * Math.cos(t)
    pts.push({ ...at(t), a: Math.atan2(dy, dx), k: (dx * ddy - dy * ddx) / Math.hypot(dx, dy) ** 3, s, t })
  }
  return { pts, length }
}

/** Interpolated point at distance `s` (wraps around), moved `off` pixels to the side. */
export function at({ pts, length }, s, off = 0) {
  const n = pts.length, f = ((((s / length) % 1) + 1) % 1) * n, i = Math.floor(f) % n, u = f - Math.floor(f)
  const p = pts[i], q = pts[(i + 1) % n]
  const turn = Math.atan2(Math.sin(q.a - p.a), Math.cos(q.a - p.a))
  const a = p.a + turn * u
  return { x: p.x + (q.x - p.x) * u - Math.sin(a) * off, y: p.y + (q.y - p.y) * u + Math.cos(a) * off, a, k: p.k + (q.k - p.k) * u, t: p.t }
}

/** Length of the lane `off` pixels to the side. */
export function laneLength(tr, off) {
  let sum = 0
  for (let i = 0; i < tr.pts.length; i++) {
    const a = at(tr, (i / tr.pts.length) * tr.length, off), b = at(tr, ((i + 1) / tr.pts.length) * tr.length, off)
    sum += Math.hypot(b.x - a.x, b.y - a.y)
  }
  return sum
}
