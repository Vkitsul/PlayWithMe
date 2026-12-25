// Pinwheel: rub the pinwheel to spin it. It slows down by itself. Keep it spinning inside the green band to fill your
// meter; the band moves every few seconds, the same for both of you. Too fast counts as much as too slow. First to
// fill the meter wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, disc, label, seg } from '../draw.js'

export const FILL = 12, DECAY = 0.7, PUSH = 0.012, TOP = 12, BAND = 2.2, SHIFT = 4

/** The band for each SHIFT seconds of the game: its low end, between 2 and TOP − BAND − 1 turns a second. */
export const bands = (random = Math.random) => Array.from({ length: 60 }, () => 2 + random() * (TOP - BAND - 3))

export class Pinwheel extends Scene {
  get hint() { return 'Rub to spin · keep the speed in the green band to fill your meter' }

  build() {
    this.bands = bands()
    this.t0 = 0
    this.p = PLAYERS.map(() => ({ spin: 0, turn: 0, fill: 0, last: null }))
  }

  begin() { this.t0 = this.time }

  drawStatic(ctx) {
    this.ground(ctx, 'meadow')
    this.vista(ctx, 70)
  }

  band() { return this.bands[Math.floor((this.time - this.t0) / SHIFT) % this.bands.length] }

  touchDown(id, x, y, pl) { this.p[pl].last = this.lp(x, y, pl) }

  touchMove(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl)
    if (!this.live || this.over) return
    if (me.last) me.spin = Math.min(TOP, me.spin + Math.hypot(l.x - me.last.x, l.y - me.last.y) * PUSH)
    me.last = l
  }

  tick(dt) {
    const low = this.band()
    for (const pl of PLAYERS) {
      const me = this.p[pl], was = Math.floor(me.turn * 4)
      me.spin *= 1 - DECAY * dt
      me.turn += me.spin * dt
      if (Math.floor(me.turn * 4) !== was && me.spin > 3) sfx('tick')
      if (me.spin >= low && me.spin <= low + BAND) me.fill += dt
      if (me.fill >= FILL) {
        buzz(20)
        return this.finish(pl)
      }
    }
  }

  draw(ctx) {
    const low = this.band()
    for (const pl of PLAYERS) {
      // The harder it spins the more wind streams past.
      const gust = Math.min(1, this.p[pl].spin / TOP)
      if (gust > 0.05) for (let i = 0; i < 9; i++) {
        const u = ((this.time * (0.5 + gust * 1.4) + i * 0.37) % 1.2) - 0.1, y = 165 + ((i * 53) % 150), q = this.sp(u * this.W, y + Math.sin(u * 7 + i) * 7, pl), e = this.sp(u * this.W + 20 + 40 * gust, y + Math.sin(u * 7 + i + 0.5) * 7, pl)
        seg(ctx, q.x, q.y, e.x, e.y, `rgba(255,255,255,${0.2 + gust * 0.45})`, 3.5)
      }
      const me = this.p[pl], a = this.angle(pl), c = this.sp(this.W / 2, 240, pl)
      // The speedometer: a bar with the green band on it.
      const g = this.sp(40, 110, pl), w = this.W - 80, x0 = Math.min(g.x, this.sp(this.W - 40, 110, pl).x)
      const toX = v => (pl === 0 ? x0 + (v / TOP) * w : x0 + w - (v / TOP) * w)
      box(ctx, x0, g.y - 10, w, 20, '#FFFDF7', { stroke: C.ink, line: 3, r: 10 })
      box(ctx, Math.min(toX(low), toX(low + BAND)), g.y - 10, (BAND / TOP) * w, 20, '#8EE6A5', { r: 4 })
      const on = me.spin >= low && me.spin <= low + BAND
      disc(ctx, toX(Math.min(TOP, me.spin)), g.y, 11, on ? C.green : PLAYER_COLOR[pl], 3, false)
      // The pinwheel itself.
      const stick = this.sp(this.W / 2, 160, pl)
      seg(ctx, stick.x, stick.y, c.x, c.y, C.ink, 13)
      seg(ctx, stick.x, stick.y, c.x, c.y, C.white, 7)
      for (let k = 0; k < 5; k++) { const y = stick.y + ((c.y - stick.y) * (k + 0.2)) / 5; seg(ctx, c.x - 2, y, c.x + 2, y - 5, PLAYER_COLOR[pl], 4) }
      // How far the meter has filled runs round the wheel.
      ctx.beginPath()
      ctx.arc(c.x, c.y, 88, 0, Math.PI * 2)
      ctx.lineWidth = 10
      ctx.strokeStyle = 'rgba(36,33,59,0.22)'
      ctx.stroke()
      if (me.fill) {
        ctx.beginPath()
        ctx.arc(c.x, c.y, 88, a - Math.PI / 2, a - Math.PI / 2 + Math.PI * 2 * Math.min(1, me.fill / FILL))
        ctx.strokeStyle = on ? '#57E07A' : '#FFD75E'
        ctx.stroke()
      }
      if (gust > 0.3) disc(ctx, c.x, c.y, 74, `rgba(255,255,255,${(gust - 0.3) * 0.35})`, 0, false)
      ctx.save()
      ctx.translate(c.x, c.y)
      ctx.rotate(me.turn * Math.PI * 2)
      const colors = [PLAYER_COLOR[pl], C.yellow, C.green, C.purple]
      for (let k = 0; k < 4; k++) {
        ctx.rotate(Math.PI / 2)
        ctx.beginPath()
        ctx.moveTo(0, 0)
        ctx.quadraticCurveTo(38, -22, 74, 0)
        ctx.quadraticCurveTo(74, 34, 52, 50)
        ctx.quadraticCurveTo(44, 20, 0, 0)
        ctx.closePath()
        ctx.fillStyle = colors[k]
        ctx.fill()
        ctx.lineJoin = 'round'
        ctx.lineWidth = 4
        ctx.strokeStyle = C.ink
        ctx.stroke()
        // The paper folded over to the middle: a lighter underside, and a glint along the edge.
        ctx.beginPath()
        ctx.moveTo(0, 0)
        ctx.quadraticCurveTo(44, 20, 52, 50)
        ctx.quadraticCurveTo(24, 34, 0, 0)
        ctx.closePath()
        ctx.fillStyle = 'rgba(255,255,255,0.55)'
        ctx.fill()
        ctx.lineWidth = 3
        ctx.stroke()
        seg(ctx, 30, -7, 58, -3, 'rgba(255,255,255,0.6)', 3.5)
      }
      ctx.restore()
      blob(ctx, c.x, c.y, 15, C.yellow, { angle: a, mood: me.spin > TOP * 0.75 ? 'wow' : 'happy' })
      const t = this.sp(this.W / 2, 50, pl), pct = n => Math.min(100, Math.round((100 * n) / FILL))
      label(ctx, `Meter ${pct(me.fill)}% · them ${pct(this.p[1 - pl].fill)}%`, t.x, t.y, 17, { angle: a })
    }
  }
}
