// Nail It: the power meter swings up and down. Tap to swing the hammer: the harder the hit, the deeper the nail goes,
// but hit at the very top and the nail bends and you start a new one. First to drive in five nails wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, disc, label, seg } from '../draw.js'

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
      this.facing(ctx, this.W / 2, this.H * 0.3, pl, () => {
        // A beam with its grain and knots, on two trestles.
        const w = this.W * 0.76
        for (const e of [-1, 1]) box(ctx, e * w * 0.34 - 10, 40, 20, 46, '#8A5230', { stroke: C.ink, line: 3.5, r: 5 })
        box(ctx, -w / 2, -50, w, 100, '#D99A5B', { stroke: C.ink, line: 4, r: 8 })
        for (const y of [-28, -6, 16, 36]) seg(ctx, -w / 2 + 14, y, w / 2 - 14 - ((y + 40) % 50), y + 2, 'rgba(138,82,48,0.4)', 2.5)
        for (const x of [-0.32, 0.3]) disc(ctx, x * w, 6, 9, '#B9763F', 2.5, false), disc(ctx, x * w, 6, 4, '#8A5230', 0, false)
      })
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
        box(ctx, p.x - 10, p.y - 4, 20, 8, '#C9C4DA', { stroke: C.ink, line: 3, r: 4 })
      }
      const bent = this.time < me.bent, top = wood + len * (1 - me.depth), b = this.sp(this.W / 2, wood, pl), t = this.sp(this.W / 2 + (bent ? 18 : 0), top, pl)
      seg(ctx, b.x, b.y, t.x, t.y, C.ink, 10)
      seg(ctx, b.x, b.y, t.x, t.y, '#C9C4DA', 5)
      box(ctx, t.x - 11, t.y - 4, 22, 8, '#E6E2F2', { stroke: C.ink, line: 3, r: 4 })
      const swung = this.time - me.swing < 0.15, hx = this.W / 2 + 40, hy = swung ? top + 14 : top + 70
      // The mascot on the beam swings a claw hammer; stars fly from a good hit.
      this.facing(ctx, hx + 46, wood + 18, pl, () => blob(ctx, 0, 0, 20, PLAYER_COLOR[pl], { look: { x: -80, y: -30 }, mood: bent ? 'sad' : swung ? 'wow' : 'happy' }))
      this.facing(ctx, hx - 34, hy, pl, () => {
        ctx.rotate(swung ? 0 : 0.35)
        for (const [w, col] of [[11, C.ink], [6, '#E5B073']]) seg(ctx, 8, 0, 66, 0, col, w)
        box(ctx, 40, -6, 28, 12, PLAYER_COLOR[pl], { stroke: C.ink, line: 3, r: 5 })
        box(ctx, -13, -20, 24, 36, '#7C86A0', { stroke: C.ink, line: 3.5, r: 6 })
        box(ctx, -16, 8, 30, 12, '#9AA3B8', { stroke: C.ink, line: 3.5, r: 4 })
        if (swung) for (const [x, y] of [[-34, 10], [-24, 30], [26, 32]]) label(ctx, '★', x, y, 18, { fill: C.yellow })
      })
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
