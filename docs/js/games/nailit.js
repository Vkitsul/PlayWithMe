// Nail It: the power meter swings up and down. Tap to swing the hammer: the harder the hit, the deeper the nail goes,
// but hit at the very top and the nail bends and you start a new one. First to drive in five nails wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, label, seg } from '../draw.js'

export const NAILS = 5, BEND = 0.92, RATE = 1.4

/** What a hit at meter power p (0 to 1) does: how far it drives the nail (share of its length), or a bend. */
export const strike = p => (p >= BEND ? { bent: true, drive: 0 } : { bent: false, drive: 0.06 + 0.4 * p * p })

/** The meter swings 0 → 1 → 0 at RATE cycles a second, from its own start time. */
export const meter = t => 1 - Math.abs(((t * RATE * 2) % 2) - 1)

export class NailIt extends Scene {
  get hint() { return 'Tap to hit · harder drives deeper · hit at the very top and the nail bends' }

  build() { this.n = PLAYERS.map(() => ({ done: 0, depth: 0, bent: 0, swing: 0, t0: Math.random() })) }

  drawStatic(ctx) {
    this.ground(ctx, 'western')
    for (const pl of PLAYERS) {
      const p = this.sp(this.W / 2, this.H * 0.3, pl)
      box(ctx, p.x - this.W * 0.38, p.y - 50, this.W * 0.76, 100, '#C98B4F', { stroke: C.ink, line: 4, r: 8 })
    }
  }

  touchDown(id, x, y, pl) {
    const me = this.n[pl]
    if (!this.live || this.over || this.time < me.swing + 0.25 || this.time < me.bent) return
    const p = meter(this.time + me.t0), hit = strike(p)
    me.swing = this.time
    if (hit.bent) {
      me.bent = this.time + 0.8
      me.depth = 0
      sfx('splat')
      buzz(30)
      this.pop('Bent!', { players: [pl], size: 28, color: '#FFB3BB', hold: 0.3, at: { x: this.W / 2, y: this.H * 0.6 } })
      return
    }
    me.depth = Math.min(1, me.depth + hit.drive)
    sfx('hit')
    buzz(10)
    if (me.depth < 1) return
    me.done++
    me.depth = 0
    sfx('pop')
    if (me.done >= NAILS && !this.over) {
      sfx('cheer')
      this.finish(pl)
    }
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.n[pl], a = this.angle(pl), wood = this.H * 0.3 + 50, len = 60
      // Nails already in, then the current one standing up out of the plank.
      for (let k = 0; k < me.done; k++) {
        const p = this.sp(this.W / 2 + (k - 2) * 34, wood - 6, pl)
        label(ctx, '●', p.x, p.y, 12, { fill: '#9AA5B1', outline: null })
      }
      const bent = this.time < me.bent, top = wood + len * (1 - me.depth), b = this.sp(this.W / 2, wood, pl), t = this.sp(this.W / 2 + (bent ? 18 : 0), top, pl)
      seg(ctx, b.x, b.y, t.x, t.y, C.ink, 7)
      seg(ctx, b.x, b.y, t.x, t.y, '#C9C4DA', 4)
      const swung = this.time - me.swing < 0.15, hx = this.W / 2 + 40, hy = swung ? top + 14 : top + 70, h = this.sp(hx, hy, pl), hd = this.sp(hx - 34, hy, pl)
      seg(ctx, h.x, h.y, hd.x, hd.y, '#8A5230', 8)
      box(ctx, hd.x - 14, hd.y - 14, 28, 28, '#5C6370', { stroke: C.ink, line: 3, r: 5 })
      // The power meter, with the bend zone in red at the top.
      const m = this.sp(this.W - 30, this.H * 0.5, pl), mh = 140, p = meter(this.time + me.t0)
      ctx.save()
      ctx.translate(m.x, m.y)
      ctx.rotate(a)
      box(ctx, -10, -mh / 2, 20, mh, '#FFFDF7', { stroke: C.ink, line: 3, r: 8 })
      box(ctx, -8, -mh / 2 + 2, 16, mh * (1 - BEND), '#FF5A6B', { r: 6 })
      box(ctx, -16, mh / 2 - p * mh - 3, 32, 6, PLAYER_COLOR[pl], { stroke: C.ink, line: 2, r: 3 })
      ctx.restore()
      const s = this.sp(this.W / 2, 40, pl)
      label(ctx, `${me.done} / ${NAILS}`, s.x, s.y, 24, { angle: a, fill: PLAYER_COLOR[pl] })
    }
  }
}
