// Finger Hold: put your finger on your pad and keep it there. The pads wander, faster and faster. Lift off or slip
// out of your pad and you lose.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, circle, label } from '../draw.js'

const R = 46, SLIP = 0.12, GRACE = 2.5

export class FingerHold extends Scene {
  get hint() { return 'Hold your finger on your pad · it moves · lift or slip and you lose' }

  build() {
    this.touch = [null, null]
    this.out = [0, 0]
    this.seed = PLAYERS.map(() => Math.random() * 100)
    this.go = Infinity
    this.clock = 0
  }

  begin() { this.go = this.time + GRACE }

  /** Local pad center: smooth wandering that speeds up over time. */
  pad(pl) {
    const t = this.clock, s = this.seed[pl]
    return {
      x: this.W / 2 + Math.sin(t * 0.9 + s) * (this.W / 2 - R - 16) * 0.8 + Math.sin(t * 2.1 + s * 2) * 20,
      y: this.H * 0.5 + Math.sin(t * 0.7 + s * 3) * (this.H / 2 - R - 50) * 0.8,
    }
  }

  drawStatic(ctx) { this.ground(ctx, 'sky') }

  touchDown(id, x, y, pl) {
    if (this.over) return
    const l = this.lp(x, y, pl), p = this.pad(pl)
    if (Math.hypot(l.x - p.x, l.y - p.y) < R + 10) this.touch[pl] = { id, x: l.x, y: l.y }
  }

  touchMove(id, x, y) {
    const pl = this.touch.findIndex(t => t?.id === id)
    if (pl >= 0) Object.assign(this.touch[pl], this.lp(x, y, pl))
  }

  touchUp(id) {
    const pl = this.touch.findIndex(t => t?.id === id)
    if (pl >= 0) this.touch[pl] = null
  }

  tick(dt) {
    if (this.time < this.go) return
    // Speed grows the longer the duel lasts.
    this.clock += dt * (1 + (this.time - this.go) * 0.06)
    const lost = PLAYERS.filter(pl => {
      const t = this.touch[pl], p = this.pad(pl)
      const off = !t || Math.hypot(t.x - p.x, t.y - p.y) > R + 6
      this.out[pl] = off ? this.out[pl] + dt : 0
      return this.out[pl] > SLIP
    })
    if (!lost.length || this.over) return
    sfx('splat')
    buzz(40)
    this.finish(lost.length === 2 ? null : 1 - lost[0])
  }

  draw(ctx) {
    const waiting = this.time < this.go
    for (const pl of PLAYERS) {
      const l = this.pad(pl), p = this.sp(l.x, l.y, pl), held = !!this.touch[pl]
      circle(ctx, p.x, p.y + 6, R)
      ctx.fillStyle = 'rgba(36,33,59,0.25)'
      ctx.fill()
      // The pad is a cloud with a face: puffs round it, the mascot's color once it is held.
      for (const ink of [true, false]) for (let k = 0; k < 8; k++) { circle(ctx, p.x + Math.cos(k * 0.785 + 0.4) * R * 0.86, p.y + Math.sin(k * 0.785 + 0.4) * R * 0.86, R * 0.36 + (ink ? 4.5 : 0)); ctx.fillStyle = ink ? C.ink : held ? '#DCEBFF' : C.white; ctx.fill() }
      blob(ctx, p.x, p.y, R, held ? PLAYER_COLOR[pl] : '#FFFFFF', { angle: this.angle(pl), mood: held ? 'happy' : waiting ? 'wow' : 'sad' })
      if (!held) {
        circle(ctx, p.x, p.y, R + 8 + Math.sin(this.time * 6) * 4)
        ctx.lineWidth = 3
        ctx.strokeStyle = 'rgba(255,255,255,0.8)'
        ctx.stroke()
      }
      const t = this.sp(this.W / 2, 34, pl)
      label(ctx, waiting ? (held ? 'Hold it…' : 'Finger on your pad!') : held ? 'Hold on!' : 'Get back on!', t.x, t.y, 20, { angle: this.angle(pl), fill: C.white })
    }
  }
}
