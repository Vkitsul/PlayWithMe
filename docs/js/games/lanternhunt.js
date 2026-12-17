// Lantern Hunt: it is dark, and twelve things lie about. Slide your lantern over the ground and let go when the thing you
// are asked for is in its middle. They never move, so remember what you passed. The same for both. First to find eight.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, disc, label } from '../draw.js'

export const GOAL = 8, LIGHT = 50, NEAR = 26, ABOVE = 34
const SHAPES = ['ball', 'box', 'star', 'cone'], COLORS = [['red', '#F0465A'], ['blue', '#4E8DFF'], ['yellow', '#FFD23F']]

/** Twelve places, one for each shape in each colour, none too close together. */
export function places(W, H, random = Math.random) {
  for (;;) {
    const list = []
    for (let k = 0; k < 500 && list.length < 12; k++) {
      const p = { x: 30 + random() * (W - 60), y: 100 + random() * (H - 130) }
      if (list.every(o => Math.hypot(o.x - p.x, o.y - p.y) > 62)) list.push(p)
    }
    if (list.length === 12) return list
  }
}

/** Draws one of the twelve things. */
export function thing(ctx, i, x, y, r, a) {
  const shape = SHAPES[i % 4], n = { box: 4, star: 10, cone: 3 }[shape]
  if (!n) return disc(ctx, x, y, r, COLORS[Math.floor(i / 4)][1], 4, false)
  ctx.beginPath()
  for (let k = 0; k < n; k++) {
    const t = a - Math.PI / 2 + (k / n) * Math.PI * 2 + (shape === 'box' ? Math.PI / 4 : 0), q = shape === 'star' ? (k % 2 ? r * 0.55 : r * 1.25) : r * 1.2
    ctx.lineTo(x + Math.cos(t) * q, y + Math.sin(t) * q)
  }
  ctx.closePath()
  ctx.fillStyle = COLORS[Math.floor(i / 4)][1]
  ctx.fill()
  ctx.lineWidth = 4
  ctx.lineJoin = 'round'
  ctx.strokeStyle = C.ink
  ctx.stroke()
}

export class LanternHunt extends Scene {
  get hint() { return 'Slide the lantern about, let go on the thing you need · first to find eight' }

  build() {
    this.things = places(this.W, this.H)
    this.wanted = [...Array(12).keys()].sort(() => Math.random() - 0.5).slice(0, GOAL)
    this.p = PLAYERS.map(() => ({ n: 0, id: null, x: 0, y: 0 }))
  }

  drawStatic(ctx) {
    this.ground(ctx, 'forest')
    ctx.fillStyle = 'rgba(18,16,40,0.88)'
    ctx.fillRect(0, 0, this.w, this.h)
  }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over || me.id !== null) return
    me.id = id
    this.touchMove(id, x, y, pl)
  }

  touchMove(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl)
    if (me.id === id) Object.assign(me, { x: l.x, y: l.y + ABOVE })
  }

  touchUp(id, x, y, pl) {
    const me = this.p[pl]
    if (me.id !== id) return
    me.id = null
    const i = this.things.findIndex(t => Math.hypot(t.x - me.x, t.y - me.y) < NEAR)
    if (this.over || i < 0) return
    if (i !== this.wanted[me.n]) return sfx('thud')
    const p = this.sp(me.x, me.y, pl)
    this.spark(p.x, p.y, 0.7, C.yellow)
    sfx('cheer')
    buzz(10)
    if (me.n === GOAL - 1) return this.finish(pl)
    me.n++
  }

  draw(ctx) {
    for (const pl of this.halves(ctx)) {
      const me = this.p[pl], a = this.angle(pl), i = this.wanted[me.n]
      if (me.id !== null) {
        const p = this.sp(me.x, me.y, pl)
        ctx.save()
        ctx.beginPath()
        ctx.arc(p.x, p.y, LIGHT, 0, Math.PI * 2)
        ctx.fillStyle = '#C9B36A'
        ctx.fill()
        ctx.clip()
        this.things.forEach((t, j) => { const q = this.sp(t.x, t.y, pl); thing(ctx, j, q.x, q.y, 14, a) })
        ctx.restore()
        disc(ctx, p.x, p.y, 3, C.white, 0, false)
      }
      const t = this.sp(this.W / 2, 26, pl), q = this.sp(this.W / 2 + 92, 62, pl), s = this.sp(this.W / 2 - 20, 62, pl)
      label(ctx, `Found ${me.n} of ${GOAL} · them ${this.p[1 - pl].n}`, t.x, t.y, 16, { angle: a })
      if (!this.live && !this.over) continue
      label(ctx, `Find the ${COLORS[Math.floor(i / 4)][0]} ${SHAPES[i % 4]}`, s.x, s.y, 21, { angle: a, fill: C.yellow })
      thing(ctx, i, q.x, q.y, 12, a)
    }
  }
}
