// Snail Race: tap to make your snail creep toward the middle. Keep a steady beat: tap again too soon and the snail
// hides in its shell for a moment. First to the lettuce wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, circle, disc, label } from '../draw.js'

export const STEPS = 34, CALM = 0.28, HIDE = 1.1

/** The next state of a snail tapped at `now`. */
export function creep(s, now) {
  if (now < s.hide) return s
  if (now - s.last < CALM) return { ...s, hide: now + HIDE, last: now }
  return { ...s, n: s.n + 1, last: now }
}

export class SnailRace extends Scene {
  get hint() { return 'Tap to creep · tap too fast and your snail hides · steady wins the race' }

  build() { this.snails = PLAYERS.map(() => ({ n: 0, last: -9, hide: 0 })) }

  drawStatic(ctx) {
    this.ground(ctx, 'garden')
    disc(ctx, this.w / 2, this.midY, 30, '#8FD46B', 4)
    disc(ctx, this.w / 2, this.midY, 18, '#B5E59A', 0)
  }

  touchDown(id, x, y, pl) {
    if (!this.live || this.over) return
    const before = this.snails[pl], after = creep(before, this.time)
    this.snails[pl] = after
    if (after.hide > before.hide) {
      sfx('thud')
      buzz(25)
    } else if (after.n > before.n) {
      sfx('tick')
      buzz(3)
    }
    if (after.n >= STEPS) {
      sfx('cheer')
      this.confetti(this.w / 2, this.midY, [PLAYER_COLOR[pl], C.white, '#8FD46B'], 30)
      this.finish(pl)
    }
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.snails[pl], a = this.angle(pl), hidden = this.time < me.hide
      const ly = 90 + (this.H - 130) * (me.n / STEPS), p = this.sp(this.W / 2, ly, pl)
      // A slime trail back to the start.
      const s0 = this.sp(this.W / 2, 90, pl)
      ctx.beginPath()
      ctx.moveTo(s0.x, s0.y)
      ctx.lineTo(p.x, p.y)
      ctx.lineWidth = 14
      ctx.strokeStyle = 'rgba(255,255,255,0.3)'
      ctx.stroke()
      ctx.save()
      ctx.translate(p.x, p.y)
      ctx.rotate(a)
      if (!hidden) {
        disc(ctx, 0, 14, 12, '#F2C79A', 3)
        disc(ctx, 0, 26, 9, '#F2C79A', 3)
        for (const dx of [-5, 5]) disc(ctx, dx, 38, 3.5, C.ink, 0)
      }
      disc(ctx, 0, 0, 22, PLAYER_COLOR[pl], 4)
      circle(ctx, 0, 0, 12)
      ctx.lineWidth = 3
      ctx.strokeStyle = 'rgba(36,33,59,0.5)'
      ctx.stroke()
      ctx.restore()
      const t = this.sp(this.W / 2, 40, pl)
      label(ctx, hidden ? 'Hiding… wait' : 'Tap, tap, tap…', t.x, t.y, 18, { angle: a, fill: C.white })
    }
  }
}
