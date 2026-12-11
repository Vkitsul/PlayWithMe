// Sandcastle: hold to drip wet sand onto your tower and it grows. The wetter it gets, the darker it looks; too wet and
// it slumps. Let it dry a moment between drips. Tallest tower after 30 seconds wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, label } from '../draw.js'

export const TIME = 30, GROW = 22, SOAK = 0.55, DRY = 0.3, SLUMP = 0.6, BASE = 60

/** Height and wetness after dt seconds, dripping or not. */
export function drip(h, wet, dripping, dt) {
  if (!dripping) return [h, Math.max(0, wet - DRY * dt), false]
  h += GROW * dt
  wet += SOAK * dt
  return wet > 1 ? [h * SLUMP, 0.35, true] : [h, wet, false]
}

export class Sandcastle extends Scene {
  get hint() { return 'Hold to drip sand · the darker the sand, the wetter · too wet and it slumps · tallest in 30 s' }

  build() {
    this.end = Infinity
    this.p = PLAYERS.map(() => ({ h: 0, wet: 0, id: null }))
  }

  begin() { this.end = this.time + TIME }

  drawStatic(ctx) { this.ground(ctx, 'desert') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (this.live && !this.over && me.id === null) me.id = id
  }

  touchUp(id, x, y, pl) {
    if (this.p[pl].id === id) this.p[pl].id = null
  }

  tick(dt) {
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      let slumped
      ;[me.h, me.wet, slumped] = drip(me.h, me.wet, me.id !== null, dt)
      if (slumped) {
        sfx('splat')
        buzz(30)
        this.pop('Slump!', { players: [pl], size: 30, color: '#FFB3BB', hold: 0.3 })
      }
    }
    if (this.time >= this.end && !this.over) {
      const [a, b] = this.p.map(p => Math.round(p.h))
      this.finish(a === b ? null : a > b ? 0 : 1)
    }
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl)
      // Dry sand is pale, wet sand dark.
      const shade = Math.round(225 - me.wet * 120), col = `rgb(${shade},${Math.round(shade * 0.8)},${Math.round(shade * 0.5)})`
      ctx.fillStyle = col
      ctx.strokeStyle = C.ink
      ctx.lineWidth = 4
      ctx.beginPath()
      // A lumpy drip tower: a wide foot narrowing to the top.
      const steps = 12
      for (let k = 0; k <= steps; k++) {
        const f = k / steps, y = BASE + me.h * f, w = 70 - 45 * f + Math.sin(f * 20) * 5, p = this.sp(this.W / 2 - w, y, pl)
        k ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)
      }
      for (let k = steps; k >= 0; k--) {
        const f = k / steps, y = BASE + me.h * f, w = 70 - 45 * f + Math.cos(f * 20) * 5, p = this.sp(this.W / 2 + w, y, pl)
        ctx.lineTo(p.x, p.y)
      }
      ctx.closePath()
      ctx.fill()
      ctx.stroke()
      if (me.id !== null) {
        const d = this.sp(this.W / 2, BASE + me.h + 20 + ((this.time * 120) % 40), pl)
        ctx.fillStyle = col
        ctx.beginPath()
        ctx.arc(d.x, d.y, 6, 0, Math.PI * 2)
        ctx.fill()
      }
      const t = this.sp(this.W / 2, 22, pl), left = Math.max(0, Math.min(TIME, this.end - this.time))
      label(ctx, `${Math.round(me.h)} cm · them ${Math.round(this.p[1 - pl].h)} cm · ${Math.ceil(left)} s`, t.x, t.y, 17, { angle: a })
    }
  }
}
