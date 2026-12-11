// Windsurf: the wind keeps turning. Slide your finger left and right to turn your sail; the closer it matches the
// wind, the faster you go. Both of you get the same wind. First to the finish wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, label, seg } from '../draw.js'

export const LENGTH = 4000, TOP = 230, SPAN = 1.5, BOARD_Y = 120

/** The wind's direction at time t, in radians either side of straight ahead. */
export const wind = (t, seed) => 1.0 * Math.sin(t * 0.5 + seed) + 0.4 * Math.sin(t * 1.3 + seed * 2)

/** Speed with the sail at `sail` and the wind at `w`: full speed when they match, nothing at right angles. */
export const speed = (sail, w) => TOP * Math.max(0, Math.cos(sail - w)) ** 3

export class Windsurf extends Scene {
  get hint() { return 'Slide left and right to turn your sail into the wind · first to the finish' }

  build() {
    this.seed = Math.random() * 10
    this.t0 = 0
    this.p = PLAYERS.map(() => ({ sail: 0, d: 0 }))
  }

  begin() { this.t0 = this.time }

  drawStatic(ctx) { this.ground(ctx, 'lake') }

  wind() { return wind(this.time - this.t0, this.seed) }

  touchDown(id, x, y, pl) { this.touchMove(id, x, y, pl) }

  touchMove(id, x, y, pl) {
    if (!this.live || this.over) return
    const l = this.lp(x, y, pl)
    this.p[pl].sail = Math.max(-SPAN, Math.min(SPAN, ((l.x - this.W / 2) / (this.W / 2 - 30)) * SPAN))
  }

  tick(dt) {
    const w = this.wind()
    for (const pl of PLAYERS) {
      const me = this.p[pl], before = Math.floor(me.d / 1000)
      me.d += speed(me.sail, w) * dt
      if (Math.floor(me.d / 1000) !== before) sfx('splash')
      if (me.d >= LENGTH) {
        buzz(20)
        return this.finish(pl)
      }
    }
  }

  draw(ctx) {
    const w = this.wind()
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl)
      // The wind sock: a big arrow across your half showing where the wind blows.
      const tip = this.sp(this.W / 2 + Math.sin(w) * 60, 300 + Math.cos(w) * 60, pl), tail = this.sp(this.W / 2 - Math.sin(w) * 60, 300 - Math.cos(w) * 60, pl)
      seg(ctx, tail.x, tail.y, tip.x, tip.y, C.ink, 12)
      seg(ctx, tail.x, tail.y, tip.x, tip.y, C.white, 6)
      ctx.fillStyle = C.white
      ctx.beginPath()
      ctx.arc(tip.x, tip.y, 10, 0, Math.PI * 2)
      ctx.fill()
      // Waves slide by as you go.
      for (let k = 0; k < 6; k++) {
        const y = (((k * 71 - me.d * 0.5) % 300) + 300) % 300 + 20, p = this.sp(40 + ((k * 113) % (this.W - 80)), y, pl), q = this.sp(70 + ((k * 113) % (this.W - 80)), y, pl)
        seg(ctx, p.x, p.y, q.x, q.y, 'rgba(255,255,255,0.7)', 4)
      }
      const b = this.sp(this.W / 2, BOARD_Y, pl), m = this.sp(this.W / 2 + Math.sin(me.sail) * 55, BOARD_Y + Math.cos(me.sail) * 55, pl)
      seg(ctx, this.sp(this.W / 2, BOARD_Y - 30, pl).x, this.sp(this.W / 2, BOARD_Y - 30, pl).y, this.sp(this.W / 2, BOARD_Y + 30, pl).x, this.sp(this.W / 2, BOARD_Y + 30, pl).y, C.ink, 16)
      seg(ctx, b.x, b.y, m.x, m.y, C.ink, 6)
      ctx.fillStyle = PLAYER_COLOR[pl]
      ctx.strokeStyle = C.ink
      ctx.lineWidth = 3
      const side = this.sp(this.W / 2 + Math.sin(me.sail + 0.6) * 40, BOARD_Y + Math.cos(me.sail + 0.6) * 40, pl)
      ctx.beginPath()
      ctx.moveTo(b.x, b.y)
      ctx.lineTo(m.x, m.y)
      ctx.lineTo(side.x, side.y)
      ctx.closePath()
      ctx.fill()
      ctx.stroke()
      blob(ctx, b.x, b.y, 13, PLAYER_COLOR[pl], { angle: a })
      const v = Math.round((100 * speed(me.sail, w)) / TOP), t = this.sp(this.W / 2, 22, pl)
      label(ctx, `Speed ${v}% · you ${Math.min(100, Math.round(me.d / 40))}% · them ${Math.min(100, Math.round(this.p[1 - pl].d / 40))}%`, t.x, t.y, 15, { angle: a })
    }
  }
}
