// Snowman Race: rub back and forth to roll a snowball bigger, and tap Stack once it is the right size. Too small and
// it will not stack; roll past the size and it cracks in half. Base, body, head: first snowman done wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, disc, label } from '../draw.js'

/** Sizes each ball must reach, and how far past them it may go. */
export const SIZES = [1, 0.75, 0.5], SLACK = 0.12, GROW = 0.0009

/** What Stack does to a ball of `size` meant for part `k`: 'stack', 'small' or 'crack'. */
export const stackCheck = (size, k) => (size < SIZES[k] ? 'small' : size > SIZES[k] + SLACK ? 'crack' : 'stack')

export class SnowmanRace extends Scene {
  get hint() { return 'Rub side to side to roll the ball bigger · tap Stack when it fits the ring · too big and it cracks' }

  build() { this.m = PLAYERS.map(() => ({ part: 0, size: 0.15, roll: 0, last: null })) }

  drawStatic(ctx) { this.ground(ctx, 'snow') }

  get unitR() { return Math.min(this.W * 0.16, 64) }
  stackAt() { return { x: this.W / 2, y: 70 } }

  touchDown(id, x, y, pl) {
    const me = this.m[pl], l = this.lp(x, y, pl), b = this.stackAt()
    if (!this.live || this.over) return
    if (Math.abs(l.x - b.x) < 70 && Math.abs(l.y - b.y) < 26) return this.stack(pl)
    me.last = { id, x: l.x }
  }

  touchMove(id, x, y) {
    for (const [pl, me] of this.m.entries()) {
      if (me.last?.id !== id || this.over) continue
      const lx = this.lp(x, y, pl).x, d = Math.abs(lx - me.last.x)
      me.size += d * GROW
      me.roll += (lx - me.last.x) / 30
      me.last.x = lx
    }
  }

  touchUp(id) { for (const me of this.m) if (me.last?.id === id) me.last = null }

  stack(pl) {
    const me = this.m[pl], r = stackCheck(me.size, me.part)
    if (r === 'small') {
      sfx('thud')
      return this.pop('Too small', { players: [pl], size: 22, color: C.white, hold: 0.2, at: { x: this.W / 2, y: 130 } })
    }
    if (r === 'crack') {
      me.size /= 2
      sfx('splat')
      buzz(30)
      return this.pop('Cracked!', { players: [pl], size: 26, color: '#FFB3BB', hold: 0.3, at: { x: this.W / 2, y: 130 } })
    }
    me.part++
    me.size = 0.15
    sfx('pop')
    buzz(10)
    if (me.part >= SIZES.length) {
      sfx('cheer')
      this.finish(pl)
    }
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.m[pl], a = this.angle(pl), u = this.unitR
      // The snowman so far, stacked on the right.
      let y = this.H * 0.45
      for (let k = 0; k < me.part; k++) {
        const r = SIZES[k] * u * 0.6, p = this.sp(this.W * 0.76, y + r, pl)
        disc(ctx, p.x, p.y, r, '#FFFFFF', 3)
        if (k === 2) label(ctx, '•ᴗ•', p.x, p.y, r * 0.7, { angle: a, fill: C.ink, outline: null })
        y += r * 2 - 4
      }
      if (me.part >= SIZES.length) continue
      // The ball being rolled, with a ring showing the size to hit.
      const c = this.sp(this.W * 0.34, this.H * 0.5, pl), want = SIZES[me.part] * u
      circle(ctx, c.x, c.y, want + (SLACK * u) / 2)
      ctx.strokeStyle = 'rgba(255,214,74,0.9)'
      ctx.lineWidth = SLACK * u
      ctx.stroke()
      disc(ctx, c.x, c.y, me.size * u, '#FFFFFF', 3)
      const dot = this.sp(this.W * 0.34 + Math.cos(me.roll) * me.size * u * 0.6, this.H * 0.5 + Math.sin(me.roll) * me.size * u * 0.6, pl)
      disc(ctx, dot.x, dot.y, 3, '#B9C6E0', 0)
      this.button(ctx, 'Stack', this.stackAt(), pl, PLAYER_COLOR[pl], 140)
      const t = this.sp(this.W / 2, 130, pl)
      label(ctx, ['Base', 'Body', 'Head'][me.part], t.x, t.y, 18, { angle: a, alpha: 0.85 })
    }
  }
}
