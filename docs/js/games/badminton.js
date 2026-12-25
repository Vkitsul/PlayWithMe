// Badminton: the shuttle flies across the net in an arc. Tap it on your side before it lands to hit it back: tap it
// while it is still high and you smash it back fast, tap it low and it floats. Let it land and the point is theirs.
// First to seven.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, circle, disc, label, racket, runner, seg } from '../draw.js'

export const GOAL = 7, REACH = 60, LATE = 0.55

/** Flight time of a return hit at progress t of the incoming arc: early (high) hits fly fast. */
export const flight = t => 0.7 + (t - LATE) * 1.6

export class Badminton extends Scene {
  get hint() { return 'Tap the shuttle on your side before it lands · hit it high for a smash · first to seven' }

  build() {
    this.points = [0, 0]
    this.run = PLAYERS.map(() => ({ x: this.W / 2, y: 80, hit: -9 }))
    this.shot = null
    this.serve(Math.random() < 0.5 ? 0 : 1)
  }

  serve(pl) {
    this.server = pl
    this.shot = null
  }

  drawStatic(ctx) {
    this.ground(ctx, 'gym')
    for (const pl of PLAYERS) this.facing(ctx, this.W / 2, 0, pl, () => {
      const x = this.W / 2 - 24, end = -this.H, white = 'rgba(255,255,255,0.9)'
      ctx.fillStyle = 'rgba(46,158,108,0.85)'
      ctx.fillRect(-x, end, 2 * x, this.H - 46)
      for (const side of [-1, 1]) for (const d of [x, x - 22]) seg(ctx, side * d, -46, side * d, end, white, 3.5)
      for (const y of [-46, -66, end + 74]) seg(ctx, -x, y, x, y, white, 3.5)
      seg(ctx, 0, -46, 0, end + 74, white, 3.5)
    })
    ctx.fillStyle = 'rgba(36,33,59,0.5)'
    ctx.fillRect(14, this.midY - 8, this.w - 28, 16)
    for (let x = 22; x < this.w - 16; x += 10) seg(ctx, x, this.midY - 7, x, this.midY + 7, 'rgba(255,255,255,0.45)', 1.5)
    seg(ctx, 14, this.midY, this.w - 14, this.midY, C.white, 4)
    for (const x of [14, this.w - 14]) disc(ctx, x, this.midY, 7, '#FFC93D', 3)
  }

  /** A random landing spot in a player's half, in screen terms. */
  target(pl) { return this.sp(40 + Math.random() * (this.W - 80), 90 + Math.random() * (this.H - 170), pl) }

  hit(pl, from, time) {
    this.shot = { from, to: this.target(1 - pl), t0: this.time, T: time, by: pl }
    this.run[pl].hit = this.time
    sfx('hit')
    buzz(10)
  }

  where() {
    const s = this.shot, t = Math.min(1, (this.time - s.t0) / s.T)
    return { t, x: s.from.x + (s.to.x - s.from.x) * t, y: s.from.y + (s.to.y - s.from.y) * t, z: Math.sin(t * Math.PI) * 70 }
  }

  touchDown(id, x, y, pl) {
    if (!this.live || this.over) return
    if (!this.shot) {
      if (pl === this.server) this.hit(pl, this.sp(this.W / 2, 70, pl), 1.3)
      return
    }
    const w = this.where()
    if (this.shot.by === pl || w.t < LATE || Math.hypot(w.x - x, w.y - w.z - y) > REACH) return
    this.hit(pl, { x: w.x, y: w.y }, flight(w.t))
  }

  tick() {
    if (!this.shot || this.over) return
    if (this.where().t < 1) return
    const by = this.shot.by
    this.points[by]++
    sfx('thud')
    this.pop(`${this.points[0]} – ${this.points[1]}`, { players: PLAYERS, size: 34, color: PLAYER_COLOR[by], hold: 0.4, at: { x: this.W / 2, y: this.H * 0.66 } })
    if (this.points[by] >= GOAL) return this.finish(by)
    this.serve(1 - by)
  }

  /** Each player runs under the shuttle that is coming, racket up. */
  player(ctx, pl) {
    const s = this.shot, me = this.run[pl], l = s && s.by !== pl ? this.lp(s.to.x, s.to.y, pl) : null
    const dx = (l ? l.x - 26 : this.W / 2) - me.x, dy = (l ? Math.max(62, l.y - 18) : 80) - me.y
    me.x += dx * 0.07
    me.y += dy * 0.07
    this.facing(ctx, me.x, me.y, pl, () => {
      const age = this.time - me.hit
      ctx.save()
      ctx.translate(20, -4)
      ctx.rotate(0.6 - (age < 0.3 ? Math.sin((age / 0.3) * Math.PI) * 1.7 : 0))
      racket(ctx, 22)
      ctx.restore()
      runner(ctx, 0, 0, 20, PLAYER_COLOR[pl], { stride: Math.hypot(dx, dy) > 8 ? this.time * 16 : 0 })
    })
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      this.player(ctx, pl)
      const t = this.sp(this.W / 2, 22, pl)
      label(ctx, `You ${this.points[pl]} · them ${this.points[1 - pl]}`, t.x, t.y, 16, { angle: this.angle(pl) })
      if (this.shot || pl !== this.server || this.over) continue
      const q = this.sp(this.W / 2, 150, pl)
      label(ctx, 'Tap to serve!', q.x, q.y, 26 + Math.sin(this.time * 8) * 1.5, { angle: this.angle(pl), fill: C.yellow })
    }
    if (!this.shot) return
    const w = this.where(), s = this.shot, y = w.y - w.z, ready = w.t >= LATE
    // Where it will land, closing in as it falls, then the shuttle with its feathers trailing.
    circle(ctx, s.to.x, s.to.y, 14 + (1 - w.t) * 26)
    ctx.lineWidth = 4
    ctx.strokeStyle = ready ? C.yellow : 'rgba(255,255,255,0.7)'
    ctx.stroke()
    disc(ctx, w.x, w.y, 8, 'rgba(36,33,59,0.3)', 0, false)
    ctx.save()
    ctx.translate(w.x, y)
    ctx.rotate(Math.atan2(s.to.y - s.from.y - Math.cos(w.t * Math.PI) * 70 * Math.PI, s.to.x - s.from.x) + Math.PI / 2)
    const big = 1 + w.z / 200
    ctx.scale(big, big)
    ctx.beginPath()
    ctx.moveTo(-6, 0)
    for (const [x, y] of [[-12, 21], [-6, 18], [0, 22], [6, 18], [12, 21], [6, 0]]) ctx.lineTo(x, y)
    ctx.closePath()
    ctx.lineJoin = 'round'
    ctx.fillStyle = C.white
    ctx.fill()
    ctx.lineWidth = 3
    ctx.strokeStyle = C.ink
    ctx.stroke()
    for (const x of [-3, 3]) seg(ctx, x, 2, x * 2, 17, 'rgba(36,33,59,0.45)', 1.5)
    disc(ctx, 0, -2, 7, '#FF8F3A', 3, false)
    ctx.restore()
  }
}
