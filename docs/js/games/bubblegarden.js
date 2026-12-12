// Bubble Garden: touch a free spot and hold to blow up a bubble; lift your finger and it stays. But bees fly about your
// garden, and one that touches a bubble while it grows pops it, and you need a moment to catch your breath. Bubbles
// that stay also wall the bees in. The same bees for both. Whoever covers more of their garden in 35 seconds wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, circle, disc, label, seg } from '../draw.js'

export const TIME = 35, BEES = 5, BEE = 9, GROW = 62, SMALL = 14, LOW = 44, BREATH = 1.5
const SPEED = 105

/** Bounces bee `b` off the bubble `o` if it is in it and flying towards its middle. */
export function bounce(b, o) {
  const dx = b.x - o.x, dy = b.y - o.y, d = Math.hypot(dx, dy) || 1, vn = (b.vx * dx + b.vy * dy) / d
  if (d >= o.r + BEE || vn >= 0) return false
  b.vx -= (2 * vn * dx) / d
  b.vy -= (2 * vn * dy) / d
  return true
}

export class BubbleGarden extends Scene {
  get hint() { return 'Hold to blow up a bubble, lift before a bee touches it · cover the most garden in 35 seconds' }

  build() {
    this.t0 = 0
    const bees = Array.from({ length: BEES }, (_, i) => { const a = 0.5 + Math.random() * 0.6 + (i * Math.PI) / 2; return { x: 60 + Math.random() * (this.W - 120), y: 100 + Math.random() * (this.H - 160), vx: Math.cos(a) * SPEED, vy: Math.sin(a) * SPEED } })
    this.p = PLAYERS.map(() => ({ bees: bees.map(b => ({ ...b })), done: [], grow: null, area: 0, rest: 0 }))
  }

  begin() { this.t0 = this.time }

  drawStatic(ctx) { this.ground(ctx, 'garden') }

  /** Percent of the garden the bubbles cover. */
  share(me) { return (100 * me.area) / (this.W * (this.H - LOW)) }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl)
    if (!this.live || this.over || me.grow || this.time < me.rest) return
    if (l.x < SMALL || l.x > this.W - SMALL || l.y < LOW + SMALL || l.y > this.H - SMALL || me.done.some(o => Math.hypot(o.x - l.x, o.y - l.y) < o.r + SMALL)) return sfx('tick')
    me.grow = { id, x: l.x, y: l.y, r: SMALL / 2 }
  }

  touchUp(id, x, y, pl) { if (this.p[pl].grow?.id === id) this.keep(this.p[pl]) }

  keep(me) {
    const g = me.grow
    me.grow = null
    if (this.over || g.r < SMALL) return
    me.done.push(g)
    me.area += Math.PI * g.r * g.r
    sfx('pop')
  }

  tick(dt) {
    for (const me of this.p) {
      for (const b of me.bees) {
        b.x += b.vx * dt
        b.y += b.vy * dt
        if ((b.x < BEE && b.vx < 0) || (b.x > this.W - BEE && b.vx > 0)) b.vx *= -1
        if ((b.y < LOW + BEE && b.vy < 0) || (b.y > this.H - BEE && b.vy > 0)) b.vy *= -1
        for (const o of me.done) bounce(b, o)
      }
      const g = me.grow
      if (!g) continue
      g.r += GROW * dt
      if (me.bees.some(b => Math.hypot(b.x - g.x, b.y - g.y) < g.r + BEE)) {
        Object.assign(me, { grow: null, rest: this.time + BREATH })
        sfx('splat')
        buzz(20)
      } else if (g.x - g.r < 0 || g.x + g.r > this.W || g.y - g.r < LOW || g.y + g.r > this.H || me.done.some(o => Math.hypot(o.x - g.x, o.y - g.y) < o.r + g.r)) this.keep(me)
    }
    if (this.time - this.t0 < TIME) return
    const [a, b] = this.p.map(me => me.area)
    this.finish(a === b ? null : a > b ? 0 : 1)
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl)
      for (const o of [...me.done, ...(me.grow ? [me.grow] : [])]) {
        const p = this.sp(o.x, o.y, pl)
        ctx.globalAlpha = o === me.grow ? 0.6 : 0.85
        disc(ctx, p.x, p.y, o.r, PLAYER_COLOR[pl], 4, false)
        ctx.globalAlpha = 1
        disc(ctx, p.x - o.r * 0.35, p.y - o.r * 0.35, o.r * 0.16, 'rgba(255,255,255,0.7)', 0, false)
      }
      if (this.time < me.rest) {
        const p = this.sp(this.W / 2, 72, pl)
        label(ctx, 'Popped! Catch your breath…', p.x, p.y, 20, { angle: a, fill: '#FFB3BB' })
      }
      for (const b of me.bees) {
        const p = this.sp(b.x, b.y, pl), flap = Math.sin(this.time * 40) * 3
        for (const s of [-1, 1]) {
          circle(ctx, p.x + s * 5, p.y - 8 - flap, 6)
          ctx.fillStyle = 'rgba(255,255,255,0.85)'
          ctx.fill()
        }
        disc(ctx, p.x, p.y, BEE, C.yellow, 3, false)
        seg(ctx, p.x, p.y - 6, p.x, p.y + 6, C.ink, 4)
      }
      const t = this.sp(this.W / 2, 22, pl)
      label(ctx, `Covered ${Math.round(this.share(me))}% · them ${Math.round(this.share(this.p[1 - pl]))}% · ${Math.ceil(Math.max(0, TIME - Math.max(0, this.time - this.t0)))} s`, t.x, t.y, 16, { angle: a })
    }
  }
}
