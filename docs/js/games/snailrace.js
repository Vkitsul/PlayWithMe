// Snail Race: tap to make your snail creep toward the middle. Keep a steady beat: tap again too soon and the snail
// hides in its shell for a moment. First to the lettuce wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, disc, label, snail } from '../draw.js'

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
    // The lettuce: ruffled leaves round a heart.
    for (const [n, d, r, col] of [[9, 26, 12, '#5FB84E'], [7, 15, 11, '#8FD46B'], [5, 6, 9, '#C6EFA8']]) for (let k = 0; k < n; k++) { const u = (k / n) * Math.PI * 2; disc(ctx, this.w / 2 + Math.cos(u) * d, this.midY + Math.sin(u) * d, r, col, 3, false) }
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
      // The body creeps after its head: it stretches with each step, then draws itself in.
      const want = 90 + (this.H - 130) * (me.n / STEPS), show = this.show ??= [90, 90], pull = want - show[pl]
      show[pl] += pull * 0.16
      const ly = show[pl], long = Math.min(0.22, pull * 0.025), p = this.sp(this.W / 2, ly, pl)
      // Pebbles along the path, one for every few steps.
      for (let k = 0; k < 9; k++) for (const side of [-1, 1]) { const q = this.sp(this.W / 2 + side * (44 + (k % 3) * 5), 90 + ((this.H - 150) * k) / 8, pl); disc(ctx, q.x, q.y, 5 + (k % 2) * 2, k % 2 ? '#C7D0DA' : '#E3D6C4', 2.5, false) }
      // A slime trail back to the start.
      const s0 = this.sp(this.W / 2, 90, pl)
      ctx.beginPath()
      ctx.moveTo(s0.x, s0.y)
      ctx.lineTo(p.x, p.y)
      ctx.lineCap = 'round'
      for (const [w, col] of [[24, 'rgba(255,255,255,0.22)'], [14, 'rgba(225,255,240,0.4)']]) { ctx.lineWidth = w; ctx.strokeStyle = col; ctx.stroke() }
      for (let y = 100; y < ly - 24; y += 17) { const q = this.sp(this.W / 2 + Math.sin(y) * 7, y, pl); disc(ctx, q.x, q.y, 1.6 + 1.2 * Math.sin(this.time * 3 + y), 'rgba(255,255,255,0.85)', 0, false) }
      ctx.save()
      ctx.translate(p.x, p.y)
      ctx.rotate(a)
      ctx.rotate(-Math.PI / 2)
      ctx.scale(1.8 * (1 + long), 1.8 * (1 - long * 0.6))
      snail(ctx, PLAYER_COLOR[pl], { hidden, sway: Math.sin(this.time * 6 + pl) * 1.5 })
      ctx.restore()
      const t = this.sp(this.W / 2, 40, pl)
      label(ctx, hidden ? 'Hiding… wait' : 'Tap, tap, tap…', t.x, t.y, 18, { angle: a, fill: C.white })
    }
  }
}
