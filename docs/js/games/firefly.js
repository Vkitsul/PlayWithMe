// Firefly Catch: fireflies drift over the whole meadow at night, blinking on and off. Tap a lit one on your side to
// catch it; tap one that is dark, or empty air, and your jar is shut for a moment. First to fifteen wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, disc, label } from '../draw.js'

export const GOAL = 15, FLIES = 9, REACH = 34, SHUT = 0.7

/** Lit for a stretch of each blink cycle; every fly has its own speed and phase. */
export const lit = (f, t) => Math.sin(t * f.rate + f.phase) > 0.5

export class FireflyCatch extends Scene {
  get hint() { return 'Tap a glowing firefly on your side to catch it · dark ones and empty taps shut your jar · first to 15' }

  build() {
    this.flies = []
    for (let k = 0; k < FLIES; k++) this.flies.push(this.spawn())
    this.p = PLAYERS.map(() => ({ got: 0, shut: -9 }))
  }

  spawn() {
    const f = this.field
    return { x: f.x + 30 + Math.random() * (f.w - 60), y: f.y + 60 + Math.random() * (f.h - 120), a: Math.random() * 7, rate: 2.2 + Math.random() * 2, phase: Math.random() * 7, sp: 40 + Math.random() * 50 }
  }

  drawStatic(ctx) { this.ground(ctx, 'forest') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over || this.time - me.shut < SHUT) return
    const t = this.time
    const f = this.flies.find(f => Math.hypot(f.x - x, f.y - y) < REACH && (f.y > this.midY) === (pl === 0))
    if (!f || !lit(f, t)) {
      me.shut = t
      sfx('thud')
      return buzz(20)
    }
    this.flies[this.flies.indexOf(f)] = this.spawn()
    me.got++
    this.puff(f.x, f.y, '#FFF27A', 10, 5)
    sfx('pop')
    buzz(8)
    if (me.got >= GOAL && !this.over) {
      sfx('cheer')
      this.finish(pl)
    }
  }

  tick(dt) {
    const f0 = this.field
    for (const f of this.flies) {
      f.a += (Math.random() - 0.5) * 4 * dt
      f.x += Math.cos(f.a) * f.sp * dt
      f.y += Math.sin(f.a) * f.sp * dt
      // Turn back from the edges.
      if (f.x < f0.x + 20 || f.x > f0.x + f0.w - 20) f.a = Math.PI - f.a
      if (f.y < f0.y + 40 || f.y > f0.y + f0.h - 40) f.a = -f.a
      f.x = Math.max(f0.x + 20, Math.min(f0.x + f0.w - 20, f.x))
      f.y = Math.max(f0.y + 40, Math.min(f0.y + f0.h - 40, f.y))
    }
  }

  draw(ctx) {
    const t = this.time
    ctx.fillStyle = 'rgba(16,20,48,0.55)'
    ctx.fillRect(0, 0, this.w, this.h)
    for (const f of this.flies) {
      const on = lit(f, t)
      if (on) disc(ctx, f.x, f.y, 18, 'rgba(255,242,122,0.35)', 0, false)
      disc(ctx, f.x, f.y, 6, on ? '#FFF27A' : '#5A5A40', 2, false)
    }
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), shut = t - me.shut < SHUT, q = this.sp(this.W / 2, 34, pl)
      label(ctx, shut ? 'Jar shut!' : `${me.got} of ${GOAL} · them ${this.p[1 - pl].got}`, q.x, q.y, 18, { angle: a, fill: shut ? '#FFB3BB' : C.white })
      const j = this.sp(this.W - 40, 34, pl)
      disc(ctx, j.x, j.y, 16, shut ? '#8A8FA0' : PLAYER_COLOR[pl], 3, false)
    }
  }
}
