// Flying Disc: swipe forward to throw the disc over to the other side; tap it to catch it in your half, then throw it
// back. Let it fly past your edge and they score; throw it out at the sides and you give them the point. Hold it more
// than three seconds and the point goes over too. First to seven.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, circle, disc, label, runner, seg } from '../draw.js'

export const GOAL = 7, CATCH = 44, HOLD = 3, MIN = 380, MAX = 950, CURVE = 1.4

export class FlyingDisc extends Scene {
  get hint() { return 'Swipe forward to throw · tap the disc to catch it in your half · first to seven' }

  build() {
    this.score = [0, 0]
    this.run = PLAYERS.map(() => ({ x: this.W / 2, y: 48 }))
    this.serve(Math.random() < 0.5 ? 0 : 1)
  }

  serve(pl) {
    this.holder = pl
    this.since = this.time
    const p = this.sp(this.W / 2, 70, pl)
    this.d = { x: p.x, y: p.y, vx: 0, vy: 0, ax: 0, from: pl }
    this.swipe = null
  }

  drawStatic(ctx) {
    this.ground(ctx, 'meadow')
    for (const pl of PLAYERS) this.facing(ctx, this.W / 2, 0, pl, () => {
      ctx.fillStyle = 'rgba(255,255,255,0.1)'
      ctx.fillRect(-this.W / 2 + 8, -110, this.W - 16, 100)
      seg(ctx, -this.W / 2 + 8, -110, this.W / 2 - 8, -110, 'rgba(255,255,255,0.7)', 4)
    })
    seg(ctx, 20, this.midY, this.w - 20, this.midY, 'rgba(255,255,255,0.85)', 5)
    circle(ctx, this.w / 2, this.midY, 46)
    ctx.stroke()
  }

  point(pl, why) {
    this.score[pl]++
    sfx('cheer')
    buzz(20)
    this.pop(why, { players: PLAYERS, size: 28, color: PLAYER_COLOR[pl], hold: 0.5 })
    this.holder = -1
    if (this.score[pl] >= GOAL) return this.finish(pl)
    this.after(1, () => this.serve(1 - pl))
  }

  touchDown(id, x, y, pl) {
    if (!this.live || this.over) return
    if (this.holder === pl) return void (this.swipe = { id, x, y, t: this.time })
    const d = this.d
    // Catch: the disc must be on the way to you and in your half.
    if (this.holder === null && d.from !== pl && Math.hypot(d.x - x, d.y - y) < CATCH && (pl === 0 ? d.y > this.midY : d.y < this.midY)) {
      this.holder = pl
      this.since = this.time
      d.vx = d.vy = d.ax = 0
      d.from = pl
      sfx('pop')
      buzz(10)
    }
  }

  touchUp(id, x, y, pl) {
    const s = this.swipe
    if (s?.id !== id || this.holder !== pl || this.over) return
    this.swipe = null
    const a = this.lp(s.x, s.y, pl), b = this.lp(x, y, pl), dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy)
    if (dy < 30) return
    const speed = Math.max(MIN, Math.min(MAX, len / Math.max(0.05, this.time - s.t)))
    const o = this.sp(0, 0, pl), f = this.sp((dx / len) * speed, (dy / len) * speed, pl)
    const d = this.d
    d.vx = f.x - o.x
    d.vy = f.y - o.y
    // The disc bends back the way it came across: thrown sideways, it curls in.
    d.ax = -d.vx * CURVE
    d.from = pl
    this.holder = null
    sfx('shoot')
    buzz(6)
  }

  tick(dt) {
    const d = this.d
    if (this.holder === null) {
      d.x += d.vx * dt
      d.y += d.vy * dt
      d.vx += d.ax * dt
      const to = 1 - d.from
      if (d.x < 10 || d.x > this.w - 10) return this.point(to, 'Out!')
      if (to === 0 ? d.y > this.h + 20 : d.y < -20) return this.point(d.from, 'Point!')
    } else if (this.holder >= 0) {
      if (this.time - this.since > HOLD) return this.point(1 - this.holder, 'Too slow!')
    }
  }

  draw(ctx) {
    this.stands(ctx)
    const d = this.d, flying = this.holder === null
    for (const pl of PLAYERS) {
      const me = this.run[pl], l = this.lp(d.x, d.y, pl), mine = this.holder === pl, coming = flying && d.from !== pl
      const dx = (mine ? l.x - 30 : coming ? l.x : this.W / 2) - me.x, dy = (mine ? l.y - 14 : coming ? Math.max(40, Math.min(170, l.y - 60)) : 48) - me.y
      me.x += dx * 0.1
      me.y += dy * 0.1
      const p = this.sp(me.x, me.y, pl)
      runner(ctx, p.x, p.y, 23, PLAYER_COLOR[pl], { angle: this.angle(pl), stride: Math.hypot(dx, dy) > 8 ? this.time * 15 : 0 })
      const t = this.sp(this.W / 2, 14, pl)
      label(ctx, `You ${this.score[pl]} · them ${this.score[1 - pl]}`, t.x, t.y, 16, { angle: this.angle(pl) })
      if (mine) {
        // The seconds left to throw run out as a ring round the disc.
        const left = Math.max(0, 1 - (this.time - this.since) / HOLD), q = this.sp(this.W / 2, 190, pl)
        ctx.beginPath()
        ctx.arc(d.x, d.y, 29, -Math.PI / 2, -Math.PI / 2 + left * Math.PI * 2)
        ctx.lineWidth = 7
        ctx.strokeStyle = left < 0.35 ? '#FF5A6B' : C.white
        ctx.stroke()
        label(ctx, 'Swipe to throw!', q.x, q.y, 25, { angle: this.angle(pl), fill: C.yellow })
      } else if (coming && (pl ? d.y < this.midY : d.y > this.midY)) {
        circle(ctx, d.x, d.y, CATCH * 0.8 + Math.sin(this.time * 14) * 3)
        ctx.lineWidth = 4
        ctx.strokeStyle = C.yellow
        ctx.stroke()
      }
    }
    if (this.holder === -1) return
    if (flying) for (let k = 4; k; k--) {
      circle(ctx, d.x - d.vx * k * 0.02, d.y - d.vy * k * 0.02, 17 - k * 3)
      ctx.fillStyle = `rgba(255,255,255,${0.42 - k * 0.08})`
      ctx.fill()
    }
    disc(ctx, d.x, d.y, 18, '#FF8F3A', 3.5)
    disc(ctx, d.x, d.y, 10, '#FFC93D', 2.5, false)
    const spin = flying ? this.time * 22 : 0
    seg(ctx, d.x - Math.cos(spin) * 14, d.y - Math.sin(spin) * 14, d.x - Math.cos(spin) * 8, d.y - Math.sin(spin) * 8, C.white, 4)
  }
}
