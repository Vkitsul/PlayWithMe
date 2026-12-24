// Bobsled: race down your own icy run. Hold the left or right side to steer. The bends throw the sled outwards and the
// banks roll it back: ride them, but climb too high and it scrapes the wall. Arrows on the ice give a push. Same run for
// both. First to the bottom wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, chequers, disc, label, seg } from '../draw.js'

export const FINISH = 6000, GRAVITY = 70, DRAG = 0.12, LEAN = 900, DAMP = 3, HALF = 70, SLED = 110, BANK = 9, KICK = 60, PAD = 26

/** The winding of the track: how far its middle sits to the side at distance d. */
export const bend = (w, d) => w.reduce((s, [amp, len, ph]) => s + amp * Math.sin(d / len + ph), 0)

export class Bobsled extends Scene {
  get hint() { return 'Hold left or right to steer · the bends throw you outwards · ride over the arrows · first to the bottom' }

  build() {
    this.wind = [[60, 260 + Math.random() * 60, Math.random() * 6], [35, 120 + Math.random() * 40, Math.random() * 6], [20, 70 + Math.random() * 20, Math.random() * 6]]
    this.pads = Array.from({ length: 11 }, (_, i) => ({ d: 500 + i * 480 + Math.random() * 120, x: (Math.random() - 0.5) * 80 }))
    this.p = PLAYERS.map(() => ({ d: 0, v: 0, x: bend(this.wind, 0), vx: 0, held: new Map(), bump: -9, push: -9, pad: 0, tilt: 0 }))
  }

  drawStatic(ctx) { this.ground(ctx, 'snow') }

  touchDown(id, x, y, pl) { if (this.live) this.p[pl].held.set(id, this.lp(x, y, pl).x < this.W / 2 ? -1 : 1) }
  touchUp(id, x, y, pl) { this.p[pl].held.delete(id) }

  tick(dt) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], lean = [...me.held.values()].reduce((s, v) => s + v, 0)
      me.v += (GRAVITY - DRAG * me.v * me.v * 0.01) * dt
      // The banks get steeper towards the edge, like the inside of a pipe.
      const from = me.x - bend(this.wind, me.d), climb = Math.max(0, Math.abs(from) - HALF * 0.45)
      me.vx += (Math.sign(lean) * LEAN - Math.sign(from) * climb * BANK - DAMP * me.vx) * dt
      me.x += me.vx * dt
      me.d += me.v * dt
      me.tilt += ((me.vx / Math.max(120, me.v)) * 0.8 - me.tilt) * Math.min(1, dt * 9)
      const pad = this.pads[me.pad]
      if (pad && me.d >= pad.d) {
        me.pad++
        if (Math.abs(me.x - bend(this.wind, pad.d) - pad.x) < PAD) {
          me.v += KICK
          me.push = this.time
          sfx('shoot')
          buzz(10)
        }
      }
      const off = me.x - bend(this.wind, me.d)
      if (Math.abs(off) > HALF) {
        me.x = bend(this.wind, me.d) + Math.sign(off) * HALF
        me.vx = -me.vx * 0.3
        if (this.time - me.bump > 0.3) {
          me.v *= 0.75
          me.bump = this.time
          const s = this.sp(this.W / 2 + Math.sign(off) * (HALF + 14), SLED, pl)
          this.puff(s.x, s.y, '#FFFFFF', 12, 7)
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
    for (const pl of this.halves(ctx)) this.facing(ctx, this.W / 2, 0, pl, () => {
      const me = this.p[pl], them = this.p[1 - pl], c0 = bend(this.wind, me.d), at = d => bend(this.wind, d) - c0, up = d => -(d - me.d + SLED)
      const from = me.d - SLED, to = me.d + this.H - SLED + 20
      // Firs by the run.
      for (let k = Math.floor(from / 130); k * 130 < to; k++) {
        const side = k % 2 ? 1 : -1, x = at(k * 130) + side * (HALF + 58 + ((k * 37) % 5) * 7), y = up(k * 130)
        for (const [s, c] of [[20, '#2F7D5B'], [14, '#3E9A70'], [8, '#F6FBFF']]) {
          ctx.beginPath()
          ctx.moveTo(x, y - 34 + (20 - s) * 0.2)
          ctx.lineTo(x + s, y - 34 + s * 1.8)
          ctx.lineTo(x - s, y - 34 + s * 1.8)
          ctx.closePath()
          ctx.fillStyle = c
          ctx.fill()
        }
      }
      // The run: snow walls, blue banks and a pale floor, each a smooth ribbon along the winding.
      const ribbon = (w, color, dx = 0) => {
        ctx.beginPath()
        for (let d = from - 12; d < to; d += 12) ctx.lineTo(at(d) + dx, up(d))
        ctx.lineWidth = w
        ctx.strokeStyle = color
        ctx.stroke()
      }
      ctx.lineCap = 'butt'
      ctx.lineJoin = 'round'
      ribbon(2 * HALF + 62, C.ink)
      ribbon(2 * HALF + 55, '#FFFFFF')
      ribbon(2 * HALF + 34, '#5FA3D1')
      ribbon(2 * HALF + 16, '#8CC6E8')
      ribbon(2 * HALF - 14, '#B4DFF5')
      ribbon(HALF * 0.9, '#D6EFFB')
      for (const dx of [-16, 0, 16]) ribbon(1.5, 'rgba(95,163,209,0.35)', dx)
      for (let k = Math.ceil(from / 90); k * 90 < to; k++) for (const s of [-1, 1]) disc(ctx, at(k * 90) + s * (HALF + 23), up(k * 90), 5, k % 2 ? C.red : C.white, 2, false)
      for (const q of this.pads) if (q.d > from && q.d < to) for (let i = 0; i < 3; i++) {
        const x = at(q.d) + q.x, y = up(q.d) + 14 - i * 13, lit = (Math.floor(this.time * 8) + 3 - i) % 3 === 0
        for (const [w, c] of [[11, C.ink], [6, lit ? C.white : C.yellow]]) { seg(ctx, x - 18, y + 9, x, y - 3, c, w); seg(ctx, x + 18, y + 9, x, y - 3, c, w) }
      }
      if (FINISH < to) chequers(ctx, at(FINISH), up(FINISH), 2 * HALF + 30)

      // The other sled, a ghost on your own run.
      const ghost = up(them.d)
      if (ghost < 0 && ghost > -this.H) this.sled(ctx, them.x - c0, ghost, 1 - pl, them, 0.4)
      const x = me.x - c0, wild = Math.abs(me.vx) > 60
      if (me.v > 40) for (const s of [-1, 1]) {
        ctx.globalAlpha = Math.min(0.8, me.v / 400)
        seg(ctx, x + s * 11, -SLED + 26, x + s * 11 - me.vx * 0.12, -SLED + 34 + me.v * 0.12, C.white, wild ? 6 : 3)
        ctx.globalAlpha = 1
      }
      this.sled(ctx, x, -SLED, pl, me, 1)

      const share = q => Math.min(1, q.d / FINISH)
      box(ctx, -110, -31, 220, 10, C.ink, { r: 5 })
      for (const q of [1 - pl, pl]) disc(ctx, -104 + 208 * share(this.p[q]), -26, q === pl ? 9 : 7, PLAYER_COLOR[q], 2.5, false)
      label(ctx, `${Math.round(me.v / 2)} km/h`, 0, -48, 17)
    })
  }

  sled(ctx, x, y, pl, q, alpha) {
    ctx.save()
    ctx.globalAlpha *= alpha
    ctx.translate(x, y)
    ctx.rotate(q.tilt + (this.time - q.bump < 0.3 ? Math.sin(this.time * 60) * 0.12 : 0))
    if (this.time - q.push < 0.5) for (const s of [-1, 0, 1]) seg(ctx, s * 9, 34, s * 9, 44 + Math.random() * 16, C.yellow, 5)
    for (const s of [-1, 1]) { seg(ctx, s * 18, -24, s * 18, 28, C.ink, 7); seg(ctx, s * 18, -24, s * 18, 28, '#C9D2DE', 3) }
    ctx.beginPath()
    ctx.moveTo(0, -46)
    ctx.quadraticCurveTo(17, -36, 17, -8)
    ctx.lineTo(15, 28)
    ctx.quadraticCurveTo(0, 35, -15, 28)
    ctx.lineTo(-17, -8)
    ctx.quadraticCurveTo(-17, -36, 0, -46)
    ctx.fillStyle = PLAYER_COLOR[pl]
    ctx.fill()
    ctx.lineWidth = 3.5
    ctx.strokeStyle = C.ink
    ctx.stroke()
    seg(ctx, -5, -30, -7, -18, 'rgba(255,255,255,0.7)', 4)
    disc(ctx, 0, 6, 15, C.ink, 0, false)
    blob(ctx, 0, 4, 13, PLAYER_COLOR[pl], { mood: this.time - q.bump < 0.5 ? 'wow' : 'happy' })
    ctx.restore()
  }
}
