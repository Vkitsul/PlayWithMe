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
      this.facing(ctx, this.W / 2, 300, pl, () => {
        ctx.rotate(w)
        for (const x of [-46, 46]) { const u = (this.time * 1.5 + (x > 0 ? 0.5 : 0)) % 1; seg(ctx, x, 30 - u * 60, x, 8 - u * 60, `rgba(255,255,255,${0.9 - u * 0.7})`, 5) }
        ctx.beginPath()
        for (const [x, y] of [[-9, 56], [9, 56], [9, -18], [30, -18], [0, -60], [-30, -18], [-9, -18]]) ctx.lineTo(x, y)
        ctx.closePath()
        ctx.lineJoin = 'round'
        ctx.fillStyle = C.white
        ctx.fill()
        ctx.lineWidth = 5
        ctx.strokeStyle = C.ink
        ctx.stroke()
      })
      // Waves slide by as you go.
      for (let k = 0; k < 6; k++) {
        const y = (((k * 71 - me.d * 0.5) % 300) + 300) % 300 + 20, p = this.sp(40 + ((k * 113) % (this.W - 80)), y, pl), q = this.sp(70 + ((k * 113) % (this.W - 80)), y, pl)
        seg(ctx, p.x, p.y, q.x, q.y, 'rgba(255,255,255,0.7)', 4)
      }
      this.facing(ctx, this.W / 2, BOARD_Y, pl, () => {
        // The board with its wake, the rider behind the mast and a striped sail.
        const go = speed(me.sail, w) / TOP
        for (const e of [-1, 1]) if (go > 0.15) seg(ctx, e * 14, 34, e * (20 + go * 12), 44 + go * 26, 'rgba(255,255,255,0.85)', 5)
        ctx.beginPath()
        ctx.moveTo(0, -48)
        ctx.quadraticCurveTo(22, -20, 15, 38)
        ctx.lineTo(-15, 38)
        ctx.quadraticCurveTo(-22, -20, 0, -48)
        ctx.lineJoin = 'round'
        ctx.fillStyle = '#FFD34D'
        ctx.fill()
        ctx.lineWidth = 4
        ctx.strokeStyle = C.ink
        ctx.stroke()
        seg(ctx, 0, -34, 0, 30, C.white, 4)
        blob(ctx, 0, 16, 16, PLAYER_COLOR[pl], { mood: go > 0.85 ? 'wow' : go < 0.2 ? 'sad' : 'happy' })
        ctx.rotate(me.sail)
        ctx.beginPath()
        ctx.moveTo(0, 0)
        ctx.quadraticCurveTo(34, -30, 0, -66)
        ctx.closePath()
        ctx.fillStyle = PLAYER_COLOR[pl]
        ctx.fill()
        ctx.stroke()
        seg(ctx, 5, -24, 14, -32, C.white, 5)
        seg(ctx, 0, 6, 0, -68, C.ink, 6)
      })
      const v = Math.round((100 * speed(me.sail, w)) / TOP), t = this.sp(this.W / 2, 22, pl)
      label(ctx, `Speed ${v}% · you ${Math.min(100, Math.round(me.d / 40))}% · them ${Math.min(100, Math.round(this.p[1 - pl].d / 40))}%`, t.x, t.y, 15, { angle: a })
    }
  }
}
