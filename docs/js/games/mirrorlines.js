// Mirror Lines: along how many lines could you fold the shape so that both halves match? (Scene from Clock Time.)

import { C, PLAYER_COLOR, box, disc, label, seg } from '../draw.js'
import { ClockTime } from './clocktime.js'

const turn = (n, f) => Array.from({ length: n }, (_, k) => f((k * Math.PI * 2) / n, k))
const regular = n => turn(n, a => [Math.sin(a), Math.cos(a)]), star = (n, r) => turn(2 * n, (a, k) => [Math.sin(a) * (k % 2 ? r : 1), Math.cos(a) * (k % 2 ? r : 1)])
/** Arms that all lean the same way, so nothing can be folded. */
const wheel = n => turn(3 * n, (a, k) => { const r = [0.32, 1, 0.78][k % 3], b = a - [0, 0.1, 0.45][k % 3]; return [Math.sin(b) * r, Math.cos(b) * r] })

/** Shapes as corners round the middle, with the number of mirror lines. */
export const SHAPES = [
  ...[3, 4, 5, 6, 8].map(n => [regular(n), n]), ...[4, 5, 6, 8].map(n => [star(n, 0.5), n]), ...[3, 4, 5].map(n => [wheel(n), 0]),
  [[[-1, 0.5], [1, 0.5], [1, -0.5], [-1, -0.5]], 2], // a rectangle
  [[[0, 1], [0.6, 0], [0, -1], [-0.6, 0]], 2], // a rhombus
  [[[-1, -0.5], [0.4, -0.5], [1, 0.5], [-0.4, 0.5]], 0], // a slanted one
  [[[0, 0.9], [0.65, 0.3], [0, -1], [-0.65, 0.3]], 1], // a kite
  [[[0, 1], [0.6, -0.7], [-0.6, -0.7]], 1], // a tall triangle
  [[[-0.5, 0.5], [0.5, 0.5], [1, -0.5], [-1, -0.5]], 1], // a roof
  [[[0, 1], [0.8, 0.1], [0.35, 0.1], [0.35, -0.9], [-0.35, -0.9], [-0.35, 0.1], [-0.8, 0.1]], 1], // an arrow
  [[[-0.33, 1], [0.33, 1], [0.33, 0.33], [1, 0.33], [1, -0.33], [0.33, -0.33], [0.33, -1], [-0.33, -1], [-0.33, -0.33], [-1, -0.33], [-1, 0.33], [-0.33, 0.33]], 4], // a plus
  [[[-0.7, 0.9], [0.3, 0.9], [0.3, -0.3], [0.7, -0.3], [0.7, -0.9], [-0.3, -0.9], [-0.3, 0.3], [-0.7, 0.3]], 0], // a zigzag
  [[[-0.75, 1], [-0.15, 1], [-0.15, -0.4], [0.75, -0.4], [0.75, -1], [-0.75, -1]], 0], // an uneven corner
]

export function figure(random = Math.random) {
  const [shape, lines] = SHAPES[Math.floor(random() * SHAPES.length)], pool = [0, 1, 2, 3, 4, 5, 6, 8].filter(n => n !== lines && Math.abs(n - lines) < 5).sort(() => random() - 0.5), answer = Math.floor(random() * 4)
  const choices = pool.slice(0, 3).map(String)
  choices.splice(answer, 0, `${lines}`)
  return { shape, lines, tilt: random() * Math.PI * 2, hue: Math.floor(random() * 5), choices, answer }
}

export class MirrorLines extends ClockTime {
  get hint() { return 'How many lines could you fold it along, so that both halves match? · first to seven' }
  ask() { return figure() }
  drawStatic(ctx) { this.ground(ctx, 'stage') }

  prompt(ctx, pl, a) {
    const m = this.sp(this.W / 2, 264, pl), t = this.sp(this.W / 2, 372, pl)
    // A dressing-room mirror: gilt frame, bulbs all round, glass with two streaks of light.
    box(ctx, m.x - 96, m.y - 80, 192, 178, 'rgba(20,10,50,0.45)', { r: 26 })
    box(ctx, m.x - 96, m.y - 88, 192, 178, '#D9A441', { stroke: C.ink, line: 5, r: 26 })
    box(ctx, m.x - 82, m.y - 74, 164, 150, '#EAF6FF', { stroke: C.ink, line: 4, r: 14 })
    ctx.save()
    ctx.beginPath()
    ctx.rect(m.x - 80, m.y - 72, 160, 146)
    ctx.clip()
    for (const [d, w] of [[-30, 22], [14, 9]]) seg(ctx, m.x + d - 80, m.y + 100, m.x + d + 80, m.y - 100, 'rgba(255,255,255,0.75)', w)
    ctx.restore()
    for (let k = 0; k < 16; k++) {
      const s = k % 4, side = k >> 2, u = -76 + s * 50.6, [bx, by] = side === 0 ? [u, -81] : side === 1 ? [u, 83] : side === 2 ? [-89, u * 0.82] : [89, u * 0.82], lit = Math.sin(this.time * 4 + k * 0.8) > -0.3
      disc(ctx, m.x + bx, m.y + by, 4, lit ? '#FFF6C2' : '#E9B65C', 2, false)
    }
    if (!this.live && !this.over) return
    const { shape, tilt, hue } = this.q, b = a + tilt
    ctx.beginPath()
    for (const [x, y] of shape) ctx.lineTo(m.x + (x * Math.cos(b) + y * Math.sin(b)) * 64, m.y + (x * Math.sin(b) - y * Math.cos(b)) * 64)
    ctx.closePath()
    ctx.fillStyle = [PLAYER_COLOR[pl], '#FFC93D', '#5CC46A', '#B884DC', '#FF9F45'][hue]
    ctx.fill()
    ctx.lineJoin = 'round'
    ctx.lineWidth = 5
    ctx.strokeStyle = C.ink
    ctx.stroke()
    label(ctx, 'How many mirror lines?', t.x, t.y, 21, { angle: a, fill: C.yellow })
  }
}
