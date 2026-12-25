// Windsurf: the wind keeps turning. Slide your finger left and right to turn your sail; the closer it matches the
// wind, the faster you go. The board takes a moment to pick up speed and to lose it, and now and then a gust gives
// half as much again to a sail that is set right. Both of you get the same wind. First to the finish wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, label, seg } from '../draw.js'

export const LENGTH = 4400, GUST = 1.5, TOP = 230, SPAN = 1.5, BOARD_Y = 120

/** The wind's direction at time t, in radians either side of straight ahead. */
export const wind = (t, seed) => 1.0 * Math.sin(t * 0.5 + seed) + 0.4 * Math.sin(t * 1.3 + seed * 2)

/** Speed with the sail at `sail` and the wind at `w`: full speed when they match, nothing at right angles. */
export const speed = (sail, w) => TOP * Math.max(0, Math.cos(sail - w)) ** 3

/** Whether a gust blows at time t: about two seconds out of every six. */
export const gust = (t, seed) => Math.sin(t * 1.05 + seed * 3) > 0.55

export class Windsurf extends Scene {
  get hint() { return 'Slide left and right to turn your sail into the wind · be ready for the gusts' }

  build() {
    this.seed = Math.random() * 10
    this.t0 = 0
    this.p = PLAYERS.map(() => ({ sail: 0, d: 0, v: 0, x: 0 }))
  }

  begin() { this.t0 = this.time }

  drawStatic(ctx) { this.ground(ctx, 'lake') }

  wind() { return wind(this.time - this.t0, this.seed) }

  get gusty() { return this.live && gust(this.time - this.t0, this.seed) }

  touchDown(id, x, y, pl) { this.touchMove(id, x, y, pl) }

  touchMove(id, x, y, pl) {
    if (!this.live || this.over) return
    const l = this.lp(x, y, pl)
    this.p[pl].sail = Math.max(-SPAN, Math.min(SPAN, ((l.x - this.W / 2) / (this.W / 2 - 30)) * SPAN))
  }

  tick(dt) {
    const w = this.wind(), blow = this.gusty
    if (blow && !this.blew) sfx('roll')
    this.blew = blow
    for (const pl of PLAYERS) {
      const me = this.p[pl], before = Math.floor(me.d / 1000)
      me.v += (speed(me.sail, w) * (blow ? GUST : 1) - me.v) * (1 - Math.exp(-2.5 * dt))
      me.x += (Math.sin(me.sail) * me.v * 0.25 - me.x) * (1 - Math.exp(-3 * dt))
      me.d += me.v * dt
      if (me.v > TOP && Math.random() < dt * 14) { const p = this.sp(this.W / 2 + me.x + (Math.random() - 0.5) * 30, BOARD_Y - 44, pl); this.puff(p.x, p.y, '#FFFFFF', 6, 1) }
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
        if (this.gusty) ctx.scale(1.12, 1.12)
        for (const x of [-46, 46]) { const u = (this.time * (this.gusty ? 3 : 1.5) + (x > 0 ? 0.5 : 0)) % 1; seg(ctx, x, 30 - u * 60, x, 8 - u * 60, `rgba(255,255,255,${0.9 - u * 0.7})`, 5) }
        ctx.beginPath()
        for (const [x, y] of [[-9, 56], [9, 56], [9, -18], [30, -18], [0, -60], [-30, -18], [-9, -18]]) ctx.lineTo(x, y)
        ctx.closePath()
        ctx.lineJoin = 'round'
        ctx.fillStyle = this.gusty ? C.yellow : C.white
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
      this.facing(ctx, this.W / 2 + me.x, BOARD_Y, pl, () => {
        // The board with its wake, the rider behind the mast and a striped sail.
        const go = me.v / TOP
        ctx.rotate(me.x * 0.004)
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
      const v = Math.round((100 * me.v) / TOP), t = this.sp(this.W / 2, 22, pl)
      label(ctx, `Speed ${v}% · you ${Math.min(100, Math.round((100 * me.d) / LENGTH))}% · them ${Math.min(100, Math.round((100 * this.p[1 - pl].d) / LENGTH))}%`, t.x, t.y, 15, { angle: a })
    }
  }
}
