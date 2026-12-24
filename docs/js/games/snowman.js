// Snowman Race: rub back and forth to roll a snowball bigger, and tap Stack once it is the right size. Too small and
// it will not stack; roll past the size and it cracks in half. Base, body, head: first snowman done wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, disc, label, runner, seg } from '../draw.js'

/** Sizes each ball must reach, and how far past them it may go. */
export const SIZES = [1, 0.75, 0.5], SLACK = 0.12, GROW = 0.0009

/** What Stack does to a ball of `size` meant for part `k`: 'stack', 'small' or 'crack'. */
export const stackCheck = (size, k) => (size < SIZES[k] ? 'small' : size > SIZES[k] + SLACK ? 'crack' : 'stack')

export class SnowmanRace extends Scene {
  get hint() { return 'Rub side to side to roll the ball bigger · tap Stack when it fits the ring · too big and it cracks' }

  build() { this.m = PLAYERS.map(() => ({ part: 0, size: 0.15, roll: 0, last: null, x: this.W * 0.34, to: this.W * 0.34, tracks: [], hop: -9 })) }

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
      me.last.x = lx
      me.to = lx
    }
  }

  touchUp(id) { for (const me of this.m) if (me.last?.id === id) me.last = null }

  /** The ball rolls after the finger, over a lane of snow, and leaves a track. */
  tick(dt) {
    for (const me of this.m) {
      const lo = this.W * 0.2, hi = this.W * 0.52, was = me.x
      me.x += (Math.max(lo, Math.min(hi, me.to)) - me.x) * Math.min(1, dt * 10)
      me.roll += (me.x - was) / Math.max(12, me.size * this.unitR)
      if (Math.abs(me.x - (me.tracks.at(-1)?.x ?? -99)) > 7) me.tracks.push({ x: me.x, r: me.size * this.unitR })
      if (me.tracks.length > 40) me.tracks.shift()
    }
  }

  stack(pl) {
    const me = this.m[pl], r = stackCheck(me.size, me.part)
    if (r === 'small') {
      sfx('thud')
      return this.pop('Too small', { players: [pl], size: 22, color: C.white, hold: 0.2, at: { x: this.W / 2, y: 130 } })
    }
    if (r === 'crack') {
      me.size /= 2
      const p = this.sp(me.x, this.H * 0.5, pl)
      this.puff(p.x, p.y, '#FFFFFF', 22, 12)
      this.confetti(p.x, p.y, ['#FFFFFF', '#DCE8F7', '#C4D6EF'], 26)
      sfx('splat')
      buzz(30)
      return this.pop('Cracked!', { players: [pl], size: 26, color: '#FFB3BB', hold: 0.3, at: { x: this.W / 2, y: 130 } })
    }
    me.hop = this.time
    me.from = me.x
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
    for (const pl of this.halves(ctx)) {
      const me = this.m[pl], a = this.angle(pl), u = this.unitR
      // The snowman so far, stacked on the right.
      let y = this.H * 0.45
      for (let k = 0; k < me.part; k++) {
        const r = SIZES[k] * u * 0.6, f = k === me.part - 1 ? Math.min(1, (this.time - me.hop) / 0.45) : 1
        // The new ball flies over in an arc, and squashes as it lands.
        const land = k === me.part - 1 ? 0.22 * Math.exp(-(this.time - me.hop - 0.45) * 8) * Math.cos((this.time - me.hop - 0.45) * 26) : 0
        const bx = f < 1 ? me.from + (this.W * 0.76 - me.from) * f : this.W * 0.76, by = f < 1 ? this.H * 0.5 + (y + r - this.H * 0.5) * f + Math.sin(f * Math.PI) * 70 : y + r
        this.facing(ctx, bx, by, pl, () => {
          if (f === 1 && land) (ctx.translate(0, land * r), ctx.scale(1 + land, 1 - land))
          disc(ctx, 0, 0, r, '#FFFFFF', 3.5)
          ctx.beginPath()
          ctx.arc(0, 0, r * 0.75, 0.4, 1.7)
          ctx.lineWidth = r * 0.2
          ctx.lineCap = 'round'
          ctx.strokeStyle = '#DCE8F7'
          ctx.stroke()
          if (k === 1) {
            // Buttons and twig arms on the body.
            for (const v of [-0.35, 0.1, 0.5]) disc(ctx, 0, v * r, r * 0.1, C.ink, 0, false)
            for (const side of [-1, 1]) for (const [w, col] of [[7, C.ink], [3.5, '#8A5230']]) seg(ctx, side * r * 0.9, -r * 0.1, side * r * 1.6, -r * 0.7, col, w), seg(ctx, side * r * 1.35, -r * 0.48, side * r * 1.7, -r * 0.3, col, w)
          }
          if (k === 2) {
            // Coal eyes, a carrot, a scarf in the player's color and a hat.
            for (const side of [-1, 1]) disc(ctx, side * r * 0.32, -r * 0.2, r * 0.13, C.ink, 0, false)
            for (const [w, col] of [[r * 0.42, C.ink], [r * 0.22, C.orange]]) seg(ctx, 0, r * 0.12, r * 0.5, r * 0.2, col, w)
            box(ctx, -r * 0.95, r * 0.68, r * 1.9, r * 0.45, PLAYER_COLOR[pl], { stroke: C.ink, line: 3, r: 5 })
            box(ctx, -r * 0.55, -r * 1.75, r * 1.1, r * 0.9, '#3B3654', { stroke: C.ink, line: 3, r: 4 })
            box(ctx, -r, -r * 0.95, r * 2, r * 0.26, '#3B3654', { stroke: C.ink, line: 3, r: 4 })
          }
        })
        y += r * 2 - 4
      }
      if (me.part >= SIZES.length) continue
      // The ball being rolled, with a ring showing the size to hit.
      for (const q of me.tracks) { const g = this.sp(q.x, this.H * 0.5 - q.r * 0.8, pl); ctx.beginPath(); ctx.ellipse(g.x, g.y, 9, 3 + q.r * 0.14, 0, 0, Math.PI * 2); ctx.fillStyle = 'rgba(150,180,225,0.35)'; ctx.fill() }
      const c = this.sp(me.x, this.H * 0.5, pl), want = SIZES[me.part] * u
      circle(ctx, c.x, c.y, want + (SLACK * u) / 2)
      ctx.strokeStyle = 'rgba(255,214,74,0.9)'
      ctx.lineWidth = SLACK * u
      ctx.stroke()
      disc(ctx, c.x, c.y, me.size * u, '#FFFFFF', 3)
      // Marks in the snow turn with the ball, and the mascot pushes it.
      for (const [t, d, s] of [[0, 0.6, 0.13], [2.1, 0.45, 0.1], [4, 0.68, 0.11], [5.2, 0.25, 0.08]]) { const q = this.sp(me.x + Math.cos(me.roll + t) * me.size * u * d, this.H * 0.5 - Math.sin(me.roll + t) * me.size * u * d, pl); disc(ctx, q.x, q.y, Math.max(2, me.size * u * s), '#CFDDF2', 0, false) }
      this.facing(ctx, me.x - me.size * u - 17, this.H * 0.5 - 4, pl, () => runner(ctx, 0, 0, 16, PLAYER_COLOR[pl], { stride: me.roll * 2, look: { x: 60, y: 0 }, mood: me.size > want / u + SLACK * 0.6 ? 'wow' : 'happy' }))
      this.button(ctx, 'Stack', this.stackAt(), pl, PLAYER_COLOR[pl], 140)
      const t = this.sp(this.W / 2, 130, pl)
      label(ctx, ['Base', 'Body', 'Head'][me.part], t.x, t.y, 18, { angle: a, alpha: 0.85 })
    }
  }
}
