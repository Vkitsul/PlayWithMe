// Axe Throw: flick the axe at the target. It turns over steadily as it flies, so how hard you throw decides how it
// lands: blade first and it sticks, handle first and it bounces off for nothing. Where you aim decides the ring.
// Five throws each; the most points wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, runner, seg } from '../draw.js'

export const THROWS = 5, SPIN = 2.2, STICK = 0.16, RINGS = [[18, 5], [36, 3], [56, 1]], MINV = 250, MAXV = 1500

/** Turns the axe has made after a flight of t seconds; it sticks when the turn ends near a whole number. */
export const sticks = t => {
  const f = (t * SPIN) % 1
  return Math.min(f, 1 - f) < STICK
}
export const ring = d => RINGS.find(([r]) => d <= r)?.[1] ?? 0

export class AxeThrow extends Scene {
  get hint() { return 'Flick toward the target · the axe spins in flight, so the strength of the throw decides if the blade sticks · five throws' }

  build() { this.p = PLAYERS.map(() => ({ score: [], swipe: null, axe: null, stuck: [], hit: -9 })) }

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
      // The moment it arrives: the block shudders and splinters fly.
      if (ax && !ax.there && this.time - ax.t0 >= ax.t) {
        ax.there = true
        me.hit = this.time
        const s = this.sp(ax.x, this.target.y, pl)
        if (ax.d < 66) this.puff(s.x, s.y, '#E9B872', 12, ax.stuck ? 8 : 4)
        if (!ax.stuck) this.spark(s.x, s.y, 0.8)
        sfx(ax.stuck ? 'big' : 'hit')
        buzz(ax.stuck ? 25 : 8)
      }
      if (!ax || this.time - ax.t0 < ax.t + 0.6) continue
      const got = ax.stuck ? ring(ax.d) : 0
      me.score.push(got)
      if (got) me.stuck.push({ dx: ax.x - this.target.x, a: ax.t * SPIN * Math.PI * 2 })
      this.pop(!ax.stuck ? 'Bounced off!' : got ? `+${got}` : 'Missed', { players: [pl], size: 30, color: PLAYER_COLOR[pl], hold: 0.3 })
      me.axe = null
    }
    if (!this.over && this.p.every(me => me.score.length >= THROWS && !me.axe)) {
      const [a, b] = this.p.map(me => me.score.reduce((s, v) => s + v, 0))
      this.finish(a === b ? null : a > b ? 0 : 1)
    }
  }

  /** An axe by its balance point, the blade to the right. */
  axe(ctx) {
    box(ctx, -4, -16, 8, 48, '#A8642F', { stroke: C.ink, line: 2.5, r: 4 })
    box(ctx, -4, 20, 8, 12, C.red, { stroke: C.ink, line: 2.5, r: 4 })
    ctx.beginPath()
    ctx.moveTo(-7, -14)
    ctx.lineTo(6, -14)
    ctx.quadraticCurveTo(14, -16, 20, -22)
    ctx.quadraticCurveTo(27, -8, 19, 5)
    ctx.quadraticCurveTo(13, -2, 6, -3)
    ctx.lineTo(-7, -3)
    ctx.closePath()
    ctx.lineJoin = 'round'
    ctx.fillStyle = '#C7D0DA'
    ctx.fill()
    ctx.lineWidth = 3
    ctx.strokeStyle = C.ink
    ctx.stroke()
    seg(ctx, 18, -15, 18, 0, C.white, 2.5)
  }

  draw(ctx) {
    const tg = this.target
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), jolt = Math.max(0, 1 - (this.time - me.hit) / 0.5), c = this.sp(tg.x + Math.sin(jolt * 25) * 5 * jolt, tg.y, pl)
      this.facing(ctx, tg.x, tg.y, pl, () => {
        // A slice of a trunk with bark, on two crossed legs.
        for (const side of [-1, 1]) for (const [w, col] of [[16, C.ink], [10, '#8A5230']]) seg(ctx, side * 30, 40, side * 52, 84, col, w)
        for (let k = 0; k < 20; k++) disc(ctx, Math.cos(k * 0.314) * 63, Math.sin(k * 0.314) * 63, 7, '#7A4A2A', 3, false)
      })
      disc(ctx, c.x, c.y, 63, '#C98A4A', 4, false)
      for (const [r] of [...RINGS].reverse()) disc(ctx, c.x, c.y, r, r === 18 ? '#E0364F' : r === 36 ? C.white : '#FFE9C2', 2.5, false)
      for (const q of me.stuck) this.facing(ctx, tg.x + q.dx, tg.y, pl, () => { ctx.globalAlpha = 0.55; ctx.rotate(q.a); this.axe(ctx); ctx.globalAlpha = 1 })
      const ax = me.axe
      if (ax) {
        const k = Math.min(1, (this.time - ax.t0) / ax.t), turn = Math.min(this.time - ax.t0, ax.t) * SPIN * Math.PI * 2
        const done = this.time - ax.t0 >= ax.t, off = this.time - ax.t0 - ax.t, bounce = done && !ax.stuck ? off * 190 : 0
        const lx = this.hand.x + (ax.x - this.hand.x) * k, ly = this.hand.y + (tg.y - this.hand.y) * k - bounce
        const p = this.sp(lx, ly, pl)
        ctx.save()
        ctx.translate(p.x, p.y)
        // Stuck, it quivers; off the wood, it spins away backwards.
        ctx.rotate(a + turn + (done ? (ax.stuck ? Math.sin(off * 60) * 0.14 * Math.exp(-off * 7) : -off * 11) : 0))
        const big = 1.2 + Math.sin(k * Math.PI) * 0.5
        ctx.scale(big, big)
        this.axe(ctx)
        ctx.restore()
      } else if (me.score.length < THROWS) {
        this.facing(ctx, this.hand.x, this.hand.y, pl, () => {
          runner(ctx, -26, 6, 18, PLAYER_COLOR[pl], { stride: 0.5, look: { x: 0, y: -200 } })
          ctx.rotate(me.swipe ? 0 : Math.sin(this.time * 2) * 0.12)
          this.axe(ctx)
        })
      }
      const t = this.sp(this.W / 2, 24, pl), total = me.score.reduce((s, v) => s + v, 0)
      label(ctx, `Throw ${Math.min(THROWS, me.score.length + 1)} of ${THROWS} · ${total} points · them ${this.p[1 - pl].score.reduce((s, v) => s + v, 0)}`, t.x, t.y, 15, { angle: a })
    }
  }
}
