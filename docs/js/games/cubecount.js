// Cube Count: a little stack of cubes, every column standing on the table and nothing hidden behind a taller one.
// How many cubes are there? First right answer scores; first to seven. (Scene from Clock Time.)

import { C } from '../draw.js'
import { ClockTime } from './clocktime.js'

export const N = 3

/** Heights on a 3 by 3 grid that never grow towards the front, so every column can be seen. */
export function stack(random = Math.random) {
  const h = []
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    const cap = Math.min(r ? h[(r - 1) * N + c] : 3, c ? h[r * N + c - 1] : 3)
    h.push(Math.floor(random() * (cap + 1)))
  }
  return h
}

export function question(random = Math.random) {
  let h
  do h = stack(random)
  while (h.reduce((s, v) => s + v, 0) < 5)
  const n = h.reduce((s, v) => s + v, 0)
  const pool = [n - 1, n + 1, n - 2, n + 2, n - 3, n + 3].filter(v => v > 0).sort(() => random() - 0.5).slice(0, 3)
  const answer = Math.floor(random() * 4), choices = [...pool]
  choices.splice(answer, 0, n)
  return { h, choices: choices.map(String), answer }
}

const FACES = ['#FFD86B', '#E0A040', '#B87830']

export class CubeCount extends ClockTime {
  get tints() { return FACES }
  get hint() { return 'Count every cube, the hidden ones underneath too · first to seven' }
  ask() { return question() }
  drawStatic(ctx) { this.tabletop(ctx, 'room') }

  prompt(ctx, pl, a) {
    const c = this.sp(this.W / 2, 258, pl), s = 40, dx = s * 0.87, dy = s * 0.5
    ctx.save()
    ctx.translate(c.x, c.y)
    ctx.rotate(a)
    // The mat they stand on.
    ctx.beginPath()
    for (const [x, y] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) ctx.lineTo(x * dx * N * 1.08, s + y * dy * N * 1.08)
    ctx.closePath()
    ctx.lineJoin = 'round'
    ctx.lineWidth = 4
    ctx.strokeStyle = C.ink
    ctx.stroke()
    ctx.fillStyle = '#8FB4F0'
    ctx.fill()
    // Back corner is (0, 0); draw from the back so nearer cubes cover farther ones.
    const order = []
    for (let r = 0; r < N; r++) for (let k = 0; k < N; k++) order.push([r, k])
    order.sort((p, q) => p[0] + p[1] - (q[0] + q[1]))
    for (const [r, k] of order) for (let z = 0; z < this.q.h[r * N + k]; z++) {
      const x = (k - r) * dx, y = (k + r - 2) * dy - z * s
      const face = (pts, fill) => {
        ctx.beginPath()
        pts.forEach(([px, py], i) => (i ? ctx.lineTo(x + px, y + py) : ctx.moveTo(x + px, y + py)))
        ctx.closePath()
        ctx.fillStyle = fill
        ctx.fill()
        ctx.lineJoin = 'round'
        ctx.lineWidth = 3
        ctx.strokeStyle = C.ink
        ctx.stroke()
      }
      face([[0, -dy], [dx, 0], [0, dy], [-dx, 0]], this.tints[0])
      face([[-dx, 0], [0, dy], [0, dy + s], [-dx, s]], this.tints[1])
      face([[dx, 0], [0, dy], [0, dy + s], [dx, s]], this.tints[2])
    }
    ctx.restore()
  }
}
