// Bubble Garden: touch a free spot and hold to blow up a bubble; lift your finger and it stays. But bees fly about your
// garden, and one that touches a bubble while it grows pops it, and you need a moment to catch your breath. Bubbles
// that stay also wall the bees in. The same bees for both. Whoever covers more of their garden in 35 seconds wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, circle, disc, label, seg } from '../draw.js'

export const TIME = 35, BEES = 5, BEE = 9, GROW = 62, SMALL = 14, LOW = 44, BREATH = 1.5
const SPEED = 105

/** Bounces bee `b` off the bubble `o` if it is in it and flying towards its middle. */
export function bounce(b, o) {
  const dx = b.x - o.x, dy = b.y - o.y, d = Math.hypot(dx, dy) || 1, vn = (b.vx * dx + b.vy * dy) / d
  if (d >= o.r + BEE || vn >= 0) return false
  b.vx -= (2 * vn * dx) / d
  b.vy -= (2 * vn * dy) / d
  o.wob = 1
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
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      for (const o of me.done) o.wob = (o.wob ?? 1) * Math.exp(-3.5 * dt)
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
        // It bursts into drops all round its rim.
        for (let k = 0; k < 8; k++) { const p = this.sp(g.x + Math.cos(k * 0.785) * g.r, g.y + Math.sin(k * 0.785) * g.r, pl); this.puff(p.x, p.y, '#DDF3FF', 7, 2) }
        sfx('splat')
        buzz(20)
      } else if (g.x - g.r < 0 || g.x + g.r > this.W || g.y - g.r < LOW || g.y + g.r > this.H || me.done.some(o => Math.hypot(o.x - g.x, o.y - g.y) < o.r + g.r)) this.keep(me)
    }
    if (this.time - this.t0 < TIME) return
    const [a, b] = this.p.map(me => me.area)
    this.finish(a === b ? null : a > b ? 0 : 1)
  }

  draw(ctx) {
    for (const pl of this.halves(ctx)) {
      const me = this.p[pl], a = this.angle(pl)
      for (const o of [...me.done, ...(me.grow ? [me.grow] : [])]) {
        // A soap bubble: clear in the middle, coloured at the rim, trembling when a bee knocks it.
        const p = this.sp(o.x, o.y, pl), grow = o === me.grow, wob = (grow ? 0.5 : (o.wob ?? 0)) * Math.sin(this.time * 26 + o.x) * 0.07
        ctx.save()
        ctx.translate(p.x, p.y)
        ctx.scale(1 + wob, 1 - wob)
        const g = ctx.createRadialGradient(-o.r * 0.25, -o.r * 0.3, o.r * 0.1, 0, 0, o.r), rgb = pl ? '255,90,107' : '62,139,255'
        g.addColorStop(0, `rgba(${rgb},0.12)`)
        g.addColorStop(0.7, `rgba(${rgb},0.34)`)
        g.addColorStop(1, `rgba(${rgb},0.8)`)
        circle(ctx, 0, 0, o.r)
        ctx.fillStyle = g
        ctx.fill()
        ctx.lineWidth = 3.5
        ctx.strokeStyle = C.ink
        ctx.stroke()
        ctx.lineCap = 'round'
        for (const [col, r, u] of [['rgba(255,255,255,0.9)', 0.78, 3.5], ['rgba(255,240,150,0.6)', 0.86, 0.3], ['rgba(170,255,220,0.6)', 0.76, 0.5]]) { ctx.beginPath(); ctx.arc(0, 0, o.r * r, u, u + 1); ctx.lineWidth = Math.max(2, o.r * 0.07); ctx.strokeStyle = col; ctx.stroke() }
        ctx.restore()
      }
      if (this.time < me.rest) {
        const p = this.sp(this.W / 2, 72, pl)
        label(ctx, 'Popped! Catch your breath…', p.x, p.y, 20, { angle: a, fill: '#FFB3BB' })
      }
      for (const b of me.bees) {
        // Seen from above, nose first, swaying as it flies.
        this.facing(ctx, b.x, b.y, pl, () => {
          disc(ctx, 6, 10, 8, 'rgba(36,33,59,0.18)', 0, false)
          ctx.rotate(Math.atan2(-b.vy, b.vx) + Math.sin(this.time * 9 + b.x * 0.02) * 0.2)
          for (const s of [-1, 1]) {
            ctx.beginPath()
            ctx.ellipse(-2, s * 10, 5, 9 + Math.sin(this.time * 55) * 2.5, s * -0.5, 0, Math.PI * 2)
            ctx.fillStyle = 'rgba(255,255,255,0.85)'
            ctx.fill()
            ctx.lineWidth = 1.5
            ctx.strokeStyle = 'rgba(36,33,59,0.6)'
            ctx.stroke()
          }
          seg(ctx, -12, 0, -17, 0, C.ink, 3.5)
          ctx.beginPath()
          ctx.ellipse(0, 0, 12, 8.5, 0, 0, Math.PI * 2)
          ctx.fillStyle = C.yellow
          ctx.fill()
          ctx.lineWidth = 3
          ctx.strokeStyle = C.ink
          ctx.stroke()
          for (const x of [-6, 0]) seg(ctx, x, -5.5, x, 5.5, C.ink, 3.5)
          for (const s of [-1, 1]) disc(ctx, 7.5, s * 3.5, 1.8, C.ink, 0, false)
        })
      }
      const t = this.sp(this.W / 2, 22, pl)
      label(ctx, `Covered ${Math.round(this.share(me))}% · them ${Math.round(this.share(this.p[1 - pl]))}% · ${Math.ceil(Math.max(0, TIME - Math.max(0, this.time - this.t0)))} s`, t.x, t.y, 16, { angle: a })
    }
  }
}
