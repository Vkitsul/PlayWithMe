// Axe Throw: flick the axe at the target. It turns over steadily as it flies, so how hard you throw decides how it
// lands: blade first and it sticks, handle first and it bounces off for nothing. Where you aim decides the ring.
// Five throws each; the most points wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label } from '../draw.js'

export const THROWS = 5, SPIN = 2.2, STICK = 0.16, RINGS = [[18, 5], [36, 3], [56, 1]], MINV = 250, MAXV = 1500

/** Turns the axe has made after a flight of t seconds; it sticks when the turn ends near a whole number. */
export const sticks = t => {
  const f = (t * SPIN) % 1
  return Math.min(f, 1 - f) < STICK
}
export const ring = d => RINGS.find(([r]) => d <= r)?.[1] ?? 0

export class AxeThrow extends Scene {
  get hint() { return 'Flick toward the target · the axe spins in flight, so the strength of the throw decides if the blade sticks · five throws' }

  build() { this.p = PLAYERS.map(() => ({ score: [], swipe: null, axe: null })) }

  drawStatic(ctx) { this.ground(ctx, 'forest') }

  get target() { return { x: this.W / 2, y: this.H - 80 } }
  get hand() { return { x: this.W / 2, y: 70 } }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over || me.axe || me.score.length >= THROWS) return
    me.swipe = { id, x, y, t: this.time }
  }

  touchUp(id, x, y, pl) {
    const me = this.p[pl], s = me.swipe
    if (!s || s.id !== id) return
    me.swipe = null
    const a = this.lp(s.x, s.y, pl), b = this.lp(x, y, pl), dt = Math.max(0.04, this.time - s.t)
    const vx = (b.x - a.x) / dt, vy = (b.y - a.y) / dt, v = Math.hypot(vx, vy)
    if (vy < MINV * 0.5 || v < MINV) return
    // Speed sets the flight time over the fixed distance; direction sets where it meets the target line.
    const sp = Math.min(MAXV, v), dist = this.target.y - this.hand.y, t = dist / (sp * (vy / v))
    const x0 = this.hand.x + (vx / vy) * dist
    me.axe = { t0: this.time, t, x: x0, stuck: sticks(t), d: Math.abs(x0 - this.target.x) }
    sfx('shoot')
  }

  tick() {
    for (const pl of PLAYERS) {
      const me = this.p[pl], ax = me.axe
      if (!ax || this.time - ax.t0 < ax.t + 0.6) continue
      const got = ax.stuck ? ring(ax.d) : 0
      me.score.push(got)
      this.pop(!ax.stuck ? 'Bounced off!' : got ? `+${got}` : 'Missed', { players: [pl], size: 30, color: PLAYER_COLOR[pl], hold: 0.3 })
      me.axe = null
    }
    if (!this.over && this.p.every(me => me.score.length >= THROWS && !me.axe)) {
      const [a, b] = this.p.map(me => me.score.reduce((s, v) => s + v, 0))
      this.finish(a === b ? null : a > b ? 0 : 1)
    }
  }

  draw(ctx) {
    const tg = this.target
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), c = this.sp(tg.x, tg.y, pl)
      disc(ctx, c.x, c.y, 62, '#C98A4A', 4)
      for (const [r] of [...RINGS].reverse()) disc(ctx, c.x, c.y, r, r === 18 ? '#E0364F' : r === 36 ? C.white : '#FFE9C2', 2.5, false)
      const ax = me.axe
      if (ax) {
        const k = Math.min(1, (this.time - ax.t0) / ax.t), turn = Math.min(this.time - ax.t0, ax.t) * SPIN * Math.PI * 2
        const done = this.time - ax.t0 >= ax.t, bounce = done && !ax.stuck ? (this.time - ax.t0 - ax.t) * 160 : 0
        const lx = this.hand.x + (ax.x - this.hand.x) * k, ly = this.hand.y + (tg.y - this.hand.y) * k - bounce
        const p = this.sp(lx, ly, pl)
        ctx.save()
        ctx.translate(p.x, p.y)
        ctx.rotate(a + turn)
        box(ctx, -3, -4, 6, 34, '#8A5A2B', { stroke: C.ink, line: 2, r: 3 })
        box(ctx, -12, -14, 24, 14, '#B8C2CC', { stroke: C.ink, line: 2.5, r: 4 })
        ctx.restore()
      } else if (me.score.length < THROWS) {
        const p = this.sp(this.hand.x, this.hand.y, pl)
        box(ctx, p.x - 12, p.y - 20, 24, 14, '#B8C2CC', { stroke: C.ink, line: 2.5, r: 4 })
        box(ctx, p.x - 3, p.y - 8, 6, 30, '#8A5A2B', { stroke: C.ink, line: 2, r: 3 })
      }
      const t = this.sp(this.W / 2, 24, pl), total = me.score.reduce((s, v) => s + v, 0)
      label(ctx, `Throw ${Math.min(THROWS, me.score.length + 1)} of ${THROWS} · ${total} points · them ${this.p[1 - pl].score.reduce((s, v) => s + v, 0)}`, t.x, t.y, 15, { angle: a })
    }
  }
}
