// Sack Race: tap your left and right buttons in turn to hop toward the middle. Tap the same foot twice and you
// trip for a moment. First to the finish line wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, disc, label, seg } from '../draw.js'

export const HOPS = 26, TRIP = 0.7

/** The next state of a racer after tapping `foot` (0 left, 1 right). */
export function hop(r, foot, now) {
  if (now < r.trip) return r
  if (foot === r.last) return { ...r, trip: now + TRIP, last: -1 }
  return { ...r, n: r.n + 1, last: foot }
}

export class SackRace extends Scene {
  get hint() { return 'Tap left, right, left, right to hop · the same foot twice and you trip' }

  build() { this.r = PLAYERS.map(() => ({ n: 0, last: -1, trip: 0 })) }

  drawStatic(ctx) {
    this.ground(ctx, 'meadow')
    // A mown lane with a mark every few hops, then the finish across the middle.
    for (const pl of PLAYERS) this.facing(ctx, this.W / 2, 0, pl, () => {
      box(ctx, -46, -this.H, 92, this.H - 100, 'rgba(255,255,255,0.22)', { r: 6 })
      for (const side of [-1, 1]) seg(ctx, side * 46, -this.H + 8, side * 46, -104, C.white, 4)
      for (let n = 5; n < HOPS; n += 5) seg(ctx, -40, -this.at(n) + 34, 40, -this.at(n) + 34, 'rgba(255,255,255,0.55)', 3)
    })
    for (let x = 0; x < this.w; x += 20) box(ctx, this.field.x + x, this.midY - 5, 10, 10, (x / 20) % 2 ? C.white : C.ink)
  }

  feet() { return [{ x: this.W * 0.27, y: 64 }, { x: this.W * 0.73, y: 64 }] }

  touchDown(id, x, y, pl) {
    if (!this.live || this.over) return
    const l = this.lp(x, y, pl), foot = l.x < this.W / 2 ? 0 : 1
    if (l.y > 130) return
    const before = this.r[pl], after = hop(before, foot, this.time)
    this.r[pl] = after
    if (after.trip > before.trip) {
      sfx('thud')
      buzz(30)
      this.pop('Trip!', { players: [pl], size: 30, color: '#FFB3BB', hold: 0.2, at: { x: this.W / 2, y: this.H * 0.55 } })
    } else if (after.n > before.n) {
      sfx('tap')
      buzz(5)
    }
    if (after.n >= HOPS) {
      sfx('cheer')
      this.confetti(this.w / 2, this.midY, [PLAYER_COLOR[pl], C.white, C.yellow], 30)
      this.finish(pl)
    }
  }

  /** Local y of a racer: from the start line to the ribbon. */
  at(n) { return 150 + (this.H - 190) * (n / HOPS) }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.r[pl], a = this.angle(pl), tripped = this.time < me.trip
      const bounce = tripped ? 0 : Math.abs(Math.sin(this.time * 10)) * 6
      const p = this.sp(this.W / 2, this.at(me.n) + bounce, pl)
      ctx.save()
      ctx.translate(p.x, p.y)
      ctx.rotate(a + (tripped ? 0.5 : 0))
      // The sack: patches, a string round the top and its shadow on the grass.
      ctx.fillStyle = 'rgba(36,33,59,0.22)'
      ctx.beginPath()
      ctx.ellipse(0, 34 + bounce, 25 - bounce, 6, 0, 0, Math.PI * 2)
      ctx.fill()
      box(ctx, -24, -4, 48, 36, '#C9A06B', { stroke: C.ink, line: 3, r: 10 })
      box(ctx, 5, 13, 13, 12, PLAYER_COLOR[pl], { stroke: C.ink, line: 2, r: 2 })
      seg(ctx, -16, 12, -14, 24, 'rgba(36,33,59,0.35)', 3)
      blob(ctx, 0, -12, 22, PLAYER_COLOR[pl], { mood: tripped ? 'sad' : 'happy' })
      box(ctx, -26, -4, 52, 12, '#B5894F', { stroke: C.ink, line: 3, r: 6 })
      for (const side of [-1, 1]) disc(ctx, side * 19, 0, 7, PLAYER_COLOR[pl], 3, false)
      ctx.restore()
      this.feet().forEach((f, foot) => {
        const next = !tripped && me.last !== foot
        this.button(ctx, foot ? 'Right' : 'Left', f, pl, next ? '#8FD46B' : '#E8DFC8', 120)
      })
      const t = this.sp(this.W / 2, 118, pl)
      label(ctx, `${HOPS - me.n} hops to go`, t.x, t.y, 15, { angle: a, alpha: 0.85 })
    }
  }
}
