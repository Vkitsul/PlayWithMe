// Sail Race: sail up a channel straight into the wind. A boat cannot point into the wind, so zigzag: hold left or
// right to turn, and tack from side to side between the banks. Too close to the wind and the sails flap and you
// slow down. Same channel and wind for both; first to the finish wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, chequers, disc, label, seg } from '../draw.js'

export const FINISH = 2400, VMAX = 140, TURN = 1.6, NOGO = 0.6, BOAT = 120

/** Best speed at angle a (radians) off the wind: nothing in the no-go zone, fastest across it. */
export const polar = a => (Math.abs(a) < NOGO ? 0 : VMAX * Math.min(1, Math.sin(Math.abs(a)) * 1.1))

export class SailRace extends Scene {
  get hint() { return 'Hold left or right to turn · you cannot sail straight into the wind · zigzag between the banks · first to the finish' }

  build() { this.p = PLAYERS.map(() => ({ x: 0, d: 0, a: 0.8, v: 40, held: new Map(), bump: -9 })) }

  drawStatic(ctx) { this.ground(ctx, 'sea') }

  get half() { return this.W / 2 - 40 }

  touchDown(id, x, y, pl) { if (this.live) this.p[pl].held.set(id, this.lp(x, y, pl).x < this.W / 2 ? -1 : 1) }
  touchUp(id, x, y, pl) { this.p[pl].held.delete(id) }

  tick(dt) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], turn = Math.sign([...me.held.values()].reduce((s, v) => s + v, 0))
      // Angle 0 is straight upwind; positive turns to the right.
      me.a = Math.max(-1.5, Math.min(1.5, me.a + turn * TURN * dt))
      me.v += (polar(me.a) - me.v) * Math.min(1, dt * 0.8)
      me.x += Math.sin(me.a) * me.v * dt
      me.d += Math.cos(me.a) * me.v * dt
      if (Math.abs(me.x) > this.half) {
        me.x = Math.sign(me.x) * this.half
        me.v *= 0.5
        if (this.time - me.bump > 0.5) {
          me.bump = this.time
          sfx('thud')
          buzz(20)
        }
      }
      if (me.d >= FINISH && !this.over) {
        sfx('cheer')
        this.finish(pl)
      }
    }
  }

  draw(ctx) {
    const t = this.time
    for (const pl of this.halves(ctx)) {
      const me = this.p[pl], a = this.angle(pl)
      // Wind streaks drifting toward the player, and the banks.
      for (let k = 0; k < 8; k++) {
        const ly = (this.H + 40 - ((t * 90 + k * 61 + me.d * 0.4) % (this.H + 40))), lx = 40 + ((k * 97) % (this.W - 80))
        const p = this.sp(lx, ly, pl)
        box(ctx, p.x - 1.5, p.y - 12, 3, 24, 'rgba(255,255,255,0.5)', { r: 2 })
      }
      for (const side of [-1, 1]) {
        const b0 = this.sp(this.W / 2 + side * (this.half + 30), 0, pl), b1 = this.sp(this.W / 2 + side * (this.half + 26), this.H, pl)
        box(ctx, Math.min(b0.x, b1.x) - 14, Math.min(b0.y, b1.y), 32, Math.abs(b1.y - b0.y), '#E9C79A', { stroke: C.ink, line: 3, r: 8 })
        // Palms, rocks and buoys go by on the banks.
        for (let k = 0; k < 6; k++) {
          const ly = ((((k * 74 - me.d) % 444) + 444) % 444) - 20
          if (ly < 60 || ly > this.H - 26) continue
          this.facing(ctx, this.W / 2 + side * (this.half + 28), ly, pl, () => {
            if ((k + (side > 0)) % 3 === 0) { for (let i = 0; i < 6; i++) seg(ctx, 0, 0, Math.cos(i * 1.05) * 13, Math.sin(i * 1.05) * 13, C.ink, 8), seg(ctx, 0, 0, Math.cos(i * 1.05) * 13, Math.sin(i * 1.05) * 13, '#4CB25C', 4.5); disc(ctx, 0, 0, 4, '#8A5230', 2, false) }
            else if ((k + (side > 0)) % 3 === 1) { disc(ctx, 0, 0, 8, '#A7A3B8', 2.5, false); disc(ctx, 6, 5, 5, '#C3C0D0', 2.5, false) }
            else { disc(ctx, -side * 26, 0, 7, C.white, 2.5, false); disc(ctx, -side * 26, 0, 3.5, C.red, 0, false) }
          })
        }
      }
      const fy = BOAT + FINISH - me.d
      if (fy > 0 && fy < this.H) {
        const f = this.sp(this.W / 2, fy, pl)
        chequers(ctx, f.x, f.y, 2 * this.half)
      }
      const p = this.sp(this.W / 2 + me.x, BOAT, pl), flap = Math.abs(me.a) < NOGO
      ctx.save()
      ctx.translate(p.x, p.y)
      ctx.rotate(a + (pl ? -me.a : me.a))
      // The wake, a pointed hull, the sailor at the back and a sail that fills on the side away from the wind.
      for (const side of [-1, 1]) seg(ctx, side * 10, 26, side * (14 + me.v * 0.07), 34 + me.v * 0.16, 'rgba(255,255,255,0.7)', 4)
      const hull = r => {
        ctx.beginPath()
        ctx.moveTo(0, -37 + r)
        ctx.quadraticCurveTo(19 - r, -8, 13 - r, 28 - r)
        ctx.lineTo(-13 + r, 28 - r)
        ctx.quadraticCurveTo(-19 + r, -8, 0, -37 + r)
        ctx.lineJoin = 'round'
      }
      hull(0)
      ctx.fillStyle = t - me.bump < 0.4 ? '#E0364F' : '#C98A4A'
      ctx.fill()
      ctx.lineWidth = 3.5
      ctx.strokeStyle = C.ink
      ctx.stroke()
      hull(6)
      ctx.fillStyle = '#F2D5A8'
      ctx.fill()
      blob(ctx, 0, 14, 10, PLAYER_COLOR[pl], { mood: flap ? 'wow' : 'happy' })
      const full = flap ? Math.sin(t * 30) * 5 : 17 * Math.sign(-me.a || 1), end = flap ? 0 : full * 0.75
      ctx.beginPath()
      ctx.moveTo(0, -22)
      ctx.quadraticCurveTo(full * 1.5, -6, end, 22)
      ctx.lineTo(0, -22)
      ctx.fillStyle = C.white
      ctx.fill()
      ctx.lineWidth = 3
      ctx.stroke()
      seg(ctx, 0, -22, end, 22, C.ink, 3.5)
      disc(ctx, 0, -22, 4, PLAYER_COLOR[pl], 2, false)
      ctx.restore()
      const q = this.sp(this.W / 2, 30, pl), share = s => Math.min(100, Math.floor((s.d / FINISH) * 100))
      label(ctx, flap ? 'Sails flapping! Turn away' : `${share(me)}% · them ${share(this.p[1 - pl])}%`, q.x, q.y, 16, { angle: a, fill: flap ? '#FFE28A' : C.white })
    }
  }
}
