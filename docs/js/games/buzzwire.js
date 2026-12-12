// Buzz Wire, the old fairground test of nerves: guide the ring along the bent wire without touching it. Drag anywhere, the
// ring copies your finger. Touch the wire and it buzzes you back to the last knot. The same wires for both. First past three.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, circle, disc, label } from '../draw.js'

export const WIRES = 3, POINTS = 240, SLACK = 15, KNOT = 60

/** A wire from the bottom to the top of the field, with more bends every time. */
export function wire(n, W, random = Math.random) {
  const turns = 1.5 + n, side = random() < 0.5 ? 1 : -1, off = random() * 6.28
  return Array.from({ length: POINTS + 1 }, (_, i) => {
    const t = i / POINTS
    return { x: W / 2 + side * Math.sin(t * turns * 2 * Math.PI) * (W / 2 - 52) * (0.75 + 0.25 * Math.sin(t * 9 + off)), y: 92 + t * 270 }
  })
}

/** The point of the wire nearest to the ring, looked for only close to where it was, so that bends cannot be skipped. */
export function nearest(points, p, from) {
  let best = from, far = Infinity
  for (let i = Math.max(0, from - 6); i <= Math.min(points.length - 1, from + 6); i++) {
    const d = Math.hypot(points[i].x - p.x, points[i].y - p.y)
    if (d < far) (far = d), (best = i)
  }
  return { i: best, far }
}

export class BuzzWire extends Scene {
  get hint() { return 'Drag anywhere to move the ring along the wire · do not touch it · first past three wires' }

  build() {
    this.wires = Array.from({ length: WIRES }, (_, n) => wire(n, this.W))
    this.p = PLAYERS.map(() => ({ n: 0, i: 0, id: null, buzzed: -9, ...this.wires[0][0] }))
  }

  drawStatic(ctx) { this.ground(ctx, 'carnival') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (this.live && !this.over && me.id === null) Object.assign(me, { id, last: this.lp(x, y, pl) })
  }

  touchMove(id, x, y, pl) {
    const me = this.p[pl]
    if (me.id !== id || this.over) return
    const l = this.lp(x, y, pl), dx = l.x - me.last.x, dy = l.y - me.last.y, steps = Math.ceil(Math.hypot(dx, dy) / 3)
    me.last = l
    // In small steps, so that a quick flick cannot jump over the wire.
    for (let k = 0; k < steps; k++) {
      me.x += dx / steps
      me.y += dy / steps
      const points = this.wires[me.n], { i, far } = nearest(points, me, me.i)
      me.i = i
      if (far > SLACK) {
        const p = this.sp(me.x, me.y, pl)
        Object.assign(me, { id: null, buzzed: this.time, i: Math.floor(i / KNOT) * KNOT })
        Object.assign(me, points[me.i])
        this.spark(p.x, p.y, 0.8, C.yellow)
        sfx('splat')
        return buzz(40)
      }
      if (i < POINTS) continue
      sfx('cheer')
      if (me.n === WIRES - 1) return this.finish(pl)
      me.n++
      Object.assign(me, { id: null, i: 0 }, this.wires[me.n][0])
      return this.pop('Steady!', { players: [pl], size: 34, color: PLAYER_COLOR[pl], hold: 0.2 })
    }
  }

  touchUp(id, x, y, pl) { if (this.p[pl].id === id) this.p[pl].id = null }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), pts = this.wires[me.n].map(q => this.sp(q.x, q.y, pl)), hot = this.time - me.buzzed < 0.5
      if (this.live || this.over) {
        ctx.beginPath()
        for (const q of pts) ctx.lineTo(q.x, q.y)
        ctx.lineCap = ctx.lineJoin = 'round'
        for (const [col, w] of [[C.ink, 10], [hot ? '#FF7A6B' : '#F2C14E', 4]]) (ctx.strokeStyle = col), (ctx.lineWidth = w), ctx.stroke()
        for (let i = 0; i <= POINTS; i += KNOT) disc(ctx, pts[i].x, pts[i].y, i && i < POINTS ? 6 : 10, i === POINTS ? '#7BD88F' : C.cream, 3, false)
      }
      const p = this.sp(me.x, me.y, pl)
      circle(ctx, p.x, p.y, SLACK + 6)
      for (const [col, w] of [[C.ink, 11], [PLAYER_COLOR[pl], 5]]) (ctx.strokeStyle = col), (ctx.lineWidth = w), ctx.stroke()
      const t = this.sp(this.W / 2, 28, pl), them = this.p[1 - pl]
      label(ctx, `Wire ${me.n + 1} of ${WIRES} · them ${them.n + 1}, ${Math.round((them.i / POINTS) * 100)} %`, t.x, t.y, 17, { angle: a })
    }
  }
}
