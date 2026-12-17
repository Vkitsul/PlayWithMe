// Hula Hoop: circle your finger around your blob to keep the hoop spinning. The right speed drifts; stay inside
// the green band and the hoop rides up, drift out and it slips down. Whoever's hoop hits the ground first loses.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, label, seg } from '../draw.js'

const BAND = 0.32, RISE = 0.25, FALL = 0.32

/** Whether a spin speed is close enough to the target: within the band either side. */
export const inBand = (spin, target) => Math.abs(spin - target) <= target * BAND

export class HulaHoop extends Scene {
  get hint() { return 'Circle your finger around your blob · keep the spin in the green' }

  build() {
    this.center = { x: this.W / 2, y: this.H * 0.48 }
    this.p = PLAYERS.map(() => ({ spin: 0, h: 1, angle: 0, rate: 0 }))
    this.warm = Infinity
    this.target = 8
    this.fingers = new Map()
  }

  /** A moment to get the hoops going before they can slip. */
  begin() { this.warm = this.time + 2.5 }

  drawStatic(ctx) { this.ground(ctx, 'stage') }

  touchDown(id, x, y, pl) { this.fingers.set(id, { pl, a: this.ang(x, y, pl), t: this.time }) }
  touchUp(id) { this.fingers.delete(id) }

  ang(x, y, pl) {
    const l = this.lp(x, y, pl)
    return Math.atan2(l.y - this.center.y, l.x - this.center.x)
  }

  touchMove(id, x, y) {
    const f = this.fingers.get(id)
    if (!f) return
    const a = this.ang(x, y, f.pl), dt = Math.max(1 / 120, this.time - f.t)
    let d = a - f.a
    if (d > Math.PI) d -= Math.PI * 2
    if (d < -Math.PI) d += Math.PI * 2
    // Either direction counts; the rate is smoothed so one jerky move can't swing it.
    const me = this.p[f.pl]
    me.rate += (Math.abs(d) / dt - me.rate) * Math.min(1, dt * 8)
    Object.assign(f, { a, t: this.time })
  }

  tick(dt) {
    // The target speed wanders between slow and fast circles.
    this.target = 8 + Math.sin(this.time * 0.35) * 3 + Math.sin(this.time * 0.9) * 1.2
    for (const pl of PLAYERS) {
      const me = this.p[pl], held = [...this.fingers.values()].some(f => f.pl === pl)
      if (!held) me.rate *= Math.exp(-dt * 3)
      me.spin += (me.rate - me.spin) * Math.min(1, dt * 4)
      me.angle += me.spin * dt
      if (this.time > this.warm || inBand(me.spin, this.target)) me.h = Math.min(1, me.h + (inBand(me.spin, this.target) ? RISE : -FALL) * dt)
      if (me.h <= 0 && !this.over) {
        sfx('thud')
        buzz(40)
        this.confetti(this.w / 2, this.midY, [PLAYER_COLOR[1 - pl], C.white, C.yellow], 30)
        this.finish(1 - pl)
      }
    }
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), c = this.center, b = this.sp(c.x, c.y, pl)
      // A blob from above with the hoop round its middle; the lower the hoop, the bigger and wobblier it looks.
      const r = 52 + (1 - me.h) * 30, squash = 0.42
      this.facing(ctx, c.x, c.y, pl, () => {
        // A round mat, legs that sway and arms held up out of the hoop's way.
        const s = Math.sin(me.angle) * 4
        ctx.beginPath()
        ctx.ellipse(0, 58, 84, 20, 0, 0, Math.PI * 2)
        ctx.fillStyle = 'rgba(255,255,255,0.22)'
        ctx.fill()
        for (const [w, col] of [[13, C.ink], [7.5, PLAYER_COLOR[pl]]]) for (const e of [-1, 1]) seg(ctx, e * 12 + s, 28, e * 15, 54, col, w), seg(ctx, e * 30, -10, e * 44 + s, -38, col, w)
        for (const e of [-1, 1]) box(ctx, e * 18 - 11, 50, 22, 11, C.white, { stroke: C.ink, line: 3.5, r: 5.5 })
        if (me.h > 0.66) for (const [x, y, n] of [[-66, -30, 0], [68, -44, 2], [0, -62, 4]]) label(ctx, '★', x, y + Math.sin(this.time * 5 + n) * 5, 22, { fill: C.yellow })
      })
      ctx.save()
      ctx.translate(b.x, b.y)
      ctx.beginPath()
      ctx.ellipse(0, (1 - me.h) * 26 * (pl ? -1 : 1), r, r * squash, Math.sin(me.angle) * 0.15, Math.PI, 0)
      ctx.lineWidth = 10
      ctx.strokeStyle = C.ink
      ctx.stroke()
      ctx.lineWidth = 6
      ctx.strokeStyle = ['#FF7FA8', '#FFC93D'][pl]
      ctx.stroke()
      ctx.restore()
      blob(ctx, b.x, b.y, 34, PLAYER_COLOR[pl], { angle: a, mood: me.h < 0.3 ? 'wow' : 'happy' })
      ctx.save()
      ctx.translate(b.x, b.y)
      ctx.beginPath()
      ctx.ellipse(0, (1 - me.h) * 26 * (pl ? -1 : 1), r, r * squash, Math.sin(me.angle) * 0.15, 0, Math.PI)
      ctx.lineWidth = 10
      ctx.strokeStyle = C.ink
      ctx.stroke()
      ctx.lineWidth = 6
      ctx.strokeStyle = ['#FF7FA8', '#FFC93D'][pl]
      ctx.stroke()
      ctx.restore()
      // Speed gauge: the green band moves, the needle is your spin.
      const g = this.sp(this.W / 2, 64, pl), gw = this.W - 80, max = 18, at = v => (Math.min(max, v) / max - 0.5) * gw
      ctx.save()
      ctx.translate(g.x, g.y)
      ctx.rotate(a)
      box(ctx, -gw / 2, -9, gw, 18, 'rgba(255,255,255,0.25)', { stroke: C.ink, line: 3, r: 9 })
      const lo = at(this.target * (1 - BAND)), hi = at(this.target * (1 + BAND))
      box(ctx, lo, -9, hi - lo, 18, '#6CCB5F', { r: 8 })
      box(ctx, at(me.spin) - 3, -15, 6, 30, inBand(me.spin, this.target) ? C.yellow : '#FF5A6B', { stroke: C.ink, line: 2, r: 3 })
      ctx.restore()
      const hb = this.sp(this.W / 2, 34, pl)
      label(ctx, me.h > 0.66 ? 'Spinning high!' : me.h > 0.33 ? 'Keep it up' : 'Slipping!', hb.x, hb.y, 17, { angle: a, fill: me.h > 0.33 ? C.white : '#FFB3BB' })
    }
  }
}
