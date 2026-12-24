// Balloon Toss: a water balloon flies back and forth. Drag along your side to move your hands under its shadow
// and catch it; then swipe toward the other player to throw it back, aiming away from their hands. Every catch
// makes the next throw faster and the catch harder. Whoever drops it gets soaked and loses.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, circle, disc, label } from '../draw.js'

const HANDS = 74, AUTO = 3

/** How close the hands must be to catch, shrinking with every catch. */
export const reach = catches => Math.max(20, 56 - catches * 3)

export class BalloonToss extends Scene {
  get hint() { return 'Drag to move your hands under the balloon · swipe to throw it back' }

  build() {
    this.hands = [this.W / 2, this.W / 2]
    this.body = [this.W / 2, this.W / 2]
    this.drips = []
    this.caught = -9
    this.catches = 0
    this.ball = null
    this.holder = Math.random() < 0.5 ? 0 : 1
    this.swipe = new Map()
    this.since = 0
  }

  begin() { this.since = this.time }

  drawStatic(ctx) { this.ground(ctx, 'pool') }

  touchDown(id, x, y, pl) {
    this.swipe.set(id, { pl, x, y, t: this.time })
    this.moveHands(pl, x, y)
  }

  touchMove(id, x, y) {
    const s = this.swipe.get(id)
    if (s) this.moveHands(s.pl, x, y)
  }

  moveHands(pl, x, y) {
    if (this.over) return
    this.hands[pl] = Math.max(30, Math.min(this.W - 30, this.lp(x, y, pl).x))
  }

  touchUp(id, x, y) {
    const s = this.swipe.get(id)
    this.swipe.delete(id)
    if (!s || !this.live || this.over || this.ball || s.pl !== this.holder) return
    const a = this.lp(s.x, s.y, s.pl), b = this.lp(x, y, s.pl), dy = b.y - a.y, dx = b.x - a.x
    if (dy < 30) return
    this.throw(s.pl, this.W / 2 + (dx / dy) * this.H * 1.2)
  }

  /** Throw toward a spot in the thrower's own coordinates; the catcher sees it mirrored. */
  throw(pl, x) {
    const land = Math.max(30, Math.min(this.W - 30, x)) + (Math.random() - 0.5) * 30
    this.ball = { from: pl, to: 1 - pl, x: this.W - land, t0: this.time, T: Math.max(0.75, 1.5 - this.catches * 0.06), sx: this.hands[pl] }
    sfx('shoot')
    buzz(8)
  }

  tick(dt) {
    const b = this.ball
    for (const pl of PLAYERS) this.body[pl] += (this.hands[pl] - this.body[pl]) * Math.min(1, dt * 9)
    // Water drips from the balloon all the way.
    if (b && Math.random() < dt * 26) { const p = this.balloon(); this.drips.push({ x: p.x + (Math.random() - 0.5) * 16, y: p.y + (Math.random() - 0.5) * 16, r: 2 + Math.random() * 4, t: this.time }) }
    this.drips = this.drips.filter(d => this.time - d.t < 1.6)
    if (!b) {
      // A holder who waits too long throws anyway, straight at the other player.
      if (this.time - this.since > AUTO) this.throw(this.holder, this.W / 2 + (Math.random() - 0.5) * this.W * 0.6)
      return
    }
    if (this.time - b.t0 < b.T) return
    this.ball = null
    if (Math.abs(this.hands[b.to] - b.x) <= reach(this.catches)) {
      this.catches++
      this.caught = this.time
      const c = this.sp(b.x, HANDS + 18, b.to)
      this.puff(c.x, c.y, '#BFE8FF', 10, 7)
      this.holder = b.to
      this.since = this.time
      sfx('pop')
      buzz(12)
      this.pop(`Caught! ${this.catches}`, { players: [b.to], size: 28, color: C.white, hold: 0.15, at: { x: this.W / 2, y: this.H * 0.45 } })
    } else {
      const p = this.sp(b.x, HANDS, b.to)
      this.puff(p.x, p.y, '#7CC4F0', 16, 10)
      this.confetti(p.x, p.y, ['#7CC4F0', '#B9E4FF', '#3E8BFF'], 50)
      this.shake(9)
      sfx('splash')
      buzz(50)
      this.finish(b.from)
    }
  }

  /** The balloon on its arc: from the thrower's hands to the landing spot, bigger at the top of the arc. */
  balloon() {
    const b = this.ball
    if (!b) return { ...this.sp(this.hands[this.holder], HANDS + 18, this.holder), s: 1 }
    const k = Math.min(1, (this.time - b.t0) / b.T), p = this.sp(b.sx, HANDS, b.from), q = this.sp(b.x, HANDS, b.to)
    return { x: p.x + (q.x - p.x) * k, y: p.y + (q.y - p.y) * k, s: 1 + Math.sin(k * Math.PI) * 0.9, k }
  }

  draw(ctx) {
    const b = this.ball
    for (const d of this.drips) { const u = (this.time - d.t) / 1.6; circle(ctx, d.x, d.y, d.r * (1 + u)); ctx.fillStyle = `rgba(62,139,255,${0.45 * (1 - u)})`; ctx.fill() }
    for (const pl of PLAYERS) {
      const me = this.sp(this.body[pl], 34, pl), a = this.angle(pl)
      blob(ctx, me.x, me.y + (pl ? 14 : -14), 26, PLAYER_COLOR[pl], { angle: a, mood: b?.to === pl ? 'wow' : 'happy' })
      const h = this.sp(this.hands[pl], HANDS, pl)
      for (const e of [-1, 1]) { disc(ctx, h.x + e * 17, h.y, 13, PLAYER_COLOR[pl], 3.5); disc(ctx, h.x + e * 8, h.y + (pl ? 8 : -8), 5.5, PLAYER_COLOR[pl], 3, false) }
      if (b?.to === pl) {
        // The shadow shows where it will land, and the catch zone around the hands.
        const s = this.sp(b.x, HANDS, pl), k = Math.min(1, (this.time - b.t0) / b.T)
        circle(ctx, s.x, s.y, 8 + k * 10)
        ctx.fillStyle = 'rgba(36,33,59,0.3)'
        ctx.fill()
        circle(ctx, h.x, h.y, reach(this.catches))
        ctx.lineWidth = 2
        ctx.strokeStyle = 'rgba(255,255,255,0.5)'
        ctx.stroke()
      }
      const t = this.sp(this.W / 2, 136, pl)
      label(ctx, !b && this.holder === pl ? 'Swipe to throw!' : b?.to === pl ? 'Catch it!' : '', t.x, t.y, 18, { angle: a, fill: C.white })
    }
    const at = !b && this.over ? null : this.balloon()
    if (at) {
      // The balloon wobbles with the water in it; its knot trails behind.
      ctx.save()
      ctx.translate(at.x, at.y)
      // The water sloshes: a big wobble right after a catch, a slow roll in the air.
      const slosh = Math.sin(this.time * 24) * (0.05 + 0.3 * Math.exp(-(this.time - (b ? b.t0 : this.caught)) * 4))
      if (b) { circle(ctx, at.s * 9, at.s * 13, 17 * at.s); ctx.fillStyle = 'rgba(36,33,59,0.18)'; ctx.fill() }
      ctx.rotate(b ? at.k * Math.PI * 2 * (b.from ? -1 : 1) : 0)
      ctx.scale(at.s * (1 + slosh), at.s * (1 - slosh))
      disc(ctx, 0, 19, 4.5, '#3E8BFF', 3, false)
      blob(ctx, 0, 0, 17, '#6FC4FF', { mood: b ? 'wow' : 'happy' })
      ctx.restore()
    }
    label(ctx, `${this.catches}`, this.w - 30, this.midY, 24, { fill: C.white })
  }
}
