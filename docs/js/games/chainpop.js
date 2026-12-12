// Chain Pop: bubbles drift about and you get one tap. It bursts into a ring; every bubble that touches a ring bursts into one
// too. Wait for a good moment and set off the longest chain. The same bubbles for both. First to win three rounds.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, circle, disc, label } from '../draw.js'

export const GOAL = 3, MANY = 24, RING = 38, LIFE = 1.5, TIME = 9
const LOW = 60, COLORS = ['#FF8FB1', '#8FC7FF', '#FFD84A', '#9BD37E', '#C6A6FF']

/** How big a ring is after t seconds: it opens, stays a while and closes. */
export const ring = t => RING * Math.max(0, Math.min(1, t / 0.35, (LIFE - t) / 0.3))

/** Bubbles in a field, all at the same speed, each its own way. */
export const bubbles = (W, H, random = Math.random) => Array.from({ length: MANY }, (_, i) => {
  const a = random() * 6.28
  return { x: 14 + random() * (W - 28), y: LOW + random() * (H - LOW - 14), vx: Math.cos(a) * 52, vy: Math.sin(a) * 52, color: i % 5 }
})

export class ChainPop extends Scene {
  get hint() { return 'One tap a round · set off the longest chain · first to win three rounds' }

  build() {
    this.score = [0, 0]
    this.next()
  }

  begin() { this.t0 = this.time }

  next() {
    const all = bubbles(this.W, this.H)
    this.t0 = this.time
    this.hold = false
    this.p = PLAYERS.map(() => ({ dots: all.map(b => ({ ...b })), rings: [], tapped: false, n: 0 }))
  }

  drawStatic(ctx) { this.ground(ctx, 'pool') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl)
    if (!this.live || this.over || this.hold || me.tapped) return
    me.tapped = true
    me.rings.push({ x: l.x, y: l.y, at: this.time, color: -1 })
    sfx('tap')
    buzz(8)
  }

  tick(dt) {
    if (this.hold) return
    for (const me of this.p) {
      for (const b of me.dots) {
        b.x += b.vx * dt
        b.y += b.vy * dt
        if (b.x < 10 || b.x > this.W - 10) (b.vx = Math.abs(b.vx) * (b.x < 10 ? 1 : -1))
        if (b.y < LOW || b.y > this.H - 10) (b.vy = Math.abs(b.vy) * (b.y < LOW ? 1 : -1))
      }
      me.rings = me.rings.filter(r => this.time - r.at < LIFE)
      const hit = me.dots.filter(b => me.rings.some(r => Math.hypot(r.x - b.x, r.y - b.y) < ring(this.time - r.at) + 7))
      for (const b of hit) me.rings.push({ x: b.x, y: b.y, at: this.time, color: b.color })
      me.dots = me.dots.filter(b => !hit.includes(b))
      me.n += hit.length
      if (hit.length) sfx(`note${me.n % 4}`)
    }
    if (this.time - this.t0 > TIME) for (const me of this.p) me.tapped = true
    if (!this.p.every(me => me.tapped && !me.rings.length)) return
    this.hold = true
    const [a, b] = this.p.map(me => me.n), won = a === b ? null : a > b ? 0 : 1
    if (won === null) this.pop('Equal!', { size: 34, hold: 0.4 })
    else {
      this.score[won]++
      sfx('cheer')
      this.pop('Longer chain!', { players: [won], size: 34, color: PLAYER_COLOR[won], hold: 0.4 })
      if (this.score[won] >= GOAL) return this.after(1, () => this.finish(won))
    }
    this.after(1.8, () => this.next())
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl)
      for (const r of me.rings) {
        const p = this.sp(r.x, r.y, pl)
        circle(ctx, p.x, p.y, ring(this.time - r.at))
        ctx.globalAlpha = 0.6
        ctx.fillStyle = r.color < 0 ? C.white : COLORS[r.color]
        ctx.fill()
        ctx.globalAlpha = 1
        ctx.lineWidth = 4
        ctx.strokeStyle = C.ink
        ctx.stroke()
      }
      for (const b of me.dots) { const p = this.sp(b.x, b.y, pl); disc(ctx, p.x, p.y, 8, COLORS[b.color], 3, false) }
      const t = this.sp(this.W / 2, 24, pl), left = Math.ceil(TIME - this.time + this.t0)
      label(ctx, `Rounds ${this.score[pl]}–${this.score[1 - pl]} · ${me.tapped ? `chain of ${me.n}` : `tap! ${this.live ? Math.max(0, left) : ''}`}`, t.x, t.y, 17, { angle: a })
    }
  }
}
