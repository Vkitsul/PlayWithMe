// Wall Climb: the blob clings to one wall of a shaft and slowly slips down. Tap to leap across and up to the other
// wall. Don't land on thorns, don't hit a bird in mid-air, and don't slip off the bottom. Grab berries for bonus.

import { buzz, sfx } from '../engine.js'
import { C, blob, box, circle, disc, seg } from '../draw.js'
import { Solo } from '../solo.js'

const R = 18, LEAP = 0.42, RISE = 120, ARC = 40, CHUNK = 170

export class WallClimb extends Solo {
  get countdown() { return true }
  get hint() { return 'Tap to leap to the other wall · mind the thorns and birds' }

  build() {
    const a = this.area
    this.xs = [a.x + 30 + R, a.x + a.w - 30 - R]
    this.base = a.y + a.h - 120
    /** Heights grow upward; the camera only ever rises. */
    this.alt = 0
    this.side = 0
    this.cam = 0
    this.peak = 0
    this.leap = null
    this.thorns = []
    this.birds = []
    this.berries = []
    this.made = 120
    this.coins = 0
    this.dead = false
  }

  get points() { return Math.floor(this.peak / 10) + this.coins * 5 }

  screenY(h) { return this.base - (h - this.cam) }

  /** Lays out thorns, berries and birds above `made`; never thorns on both walls at the same height. */
  plan() {
    const lvl = Math.min(1, this.made / 6000), y = this.made
    if (Math.random() < 0.55 + lvl * 0.3) this.thorns.push({ side: Math.random() < 0.5 ? 0 : 1, from: y, to: y + 50 + Math.random() * (40 + lvl * 60) })
    if (Math.random() < 0.45) this.berries.push({ x: (this.xs[0] + this.xs[1]) / 2 + (Math.random() - 0.5) * 80, h: y + 60 + Math.random() * 60 })
    if (this.made > 600 && Math.random() < 0.15 + lvl * 0.3) this.birds.push({ h: y + 80, dir: Math.random() < 0.5 ? 1 : -1, x: null, v: 90 + Math.random() * 60 + lvl * 80 })
    this.made += CHUNK
  }

  touchDown() {
    if (!this.live || this.dead || this.leap) return
    this.leap = { from: this.side, h0: this.alt, t0: this.time }
    sfx('tap')
    buzz(5)
  }

  /** Where the blob is now: on a wall or along the arc of a leap. */
  get pos() {
    if (!this.leap) return { x: this.xs[this.side], h: this.alt }
    const k = Math.min(1, (this.time - this.leap.t0) / LEAP), a = this.xs[this.leap.from], b = this.xs[1 - this.leap.from]
    return { x: a + (b - a) * k, h: this.leap.h0 + RISE * k + Math.sin(k * Math.PI) * ARC }
  }

  tick(dt) {
    if (this.dead) return
    while (this.made < this.cam + 1400) this.plan()
    const slip = Math.min(150, 28 + this.peak * 0.018)
    if (this.leap) {
      if (this.time - this.leap.t0 >= LEAP) {
        this.alt = this.leap.h0 + RISE
        this.side = 1 - this.leap.from
        this.leap = null
        if (this.thorns.some(t => t.side === this.side && this.alt + R * 0.6 > t.from && this.alt - R * 0.6 < t.to)) return this.die('Ouch, thorns!')
      }
    } else this.alt -= slip * dt
    const p = this.pos
    this.peak = Math.max(this.peak, p.h)
    this.cam = Math.max(this.cam, p.h - 260)
    for (const b of this.birds) {
      if (b.x === null && b.h < this.cam + 700) b.x = b.dir > 0 ? this.xs[0] - 60 : this.xs[1] + 60
      if (b.x === null) continue
      b.x += b.dir * b.v * dt
      if (b.x < this.xs[0] - 80 || b.x > this.xs[1] + 80) b.dir *= -1
      if (Math.hypot(b.x - p.x, b.h - p.h) < R + 14) return this.die('Bonk!')
    }
    for (const b of this.berries) if (!b.got && Math.hypot(b.x - p.x, b.h - p.h) < R + 14) {
      b.got = true
      this.coins++
      this.bumpHud()
      sfx('pop')
    }
    if (this.screenY(p.h) > this.area.y + this.area.h + R) this.die('Slipped off!')
    this.thorns = this.thorns.filter(t => t.to > this.cam - 200)
    this.berries = this.berries.filter(b => !b.got && b.h > this.cam - 200)
    this.birds = this.birds.filter(b => b.h > this.cam - 200)
  }

  die(text) {
    this.dead = true
    this.stopped = this.time
    this.shake(6)
    sfx('boom')
    buzz(40)
    this.say(text, this.w / 2, this.h / 2, { size: 36, hold: 0.6 })
    this.after(1.4, () => this.finish(this.points))
  }

  drawStatic(ctx) { this.backdrop(ctx, 'jungle') }

  draw(ctx) {
    const t = this.time, a = this.area
    // The two walls, with bark rings scrolling past.
    for (const [k, x] of [[0, a.x + 6], [1, a.x + a.w - 30]]) {
      box(ctx, x, a.y - 20, 24, a.h + 40, '#8A5A3A', { stroke: C.ink, line: 3, r: 6 })
      // Tufts of leaves hang from the bark.
      for (let h = Math.floor(this.cam / 180) * 180 - 180; h < this.cam + a.h + 180; h += 180) for (const [d, r] of [[-12, 10], [4, 12], [18, 8]]) disc(ctx, x + (k ? 24 : 0), this.screenY(h + k * 90 + d), r, d === 4 ? '#6CCB5F' : '#4E9E45', 3, false)
      box(ctx, x + 4, a.y - 14, 5, a.h + 28, 'rgba(255,255,255,0.16)', { r: 2 })
      for (let h = Math.floor(this.cam / 60) * 60 - 60; h < this.cam + a.h + 60; h += 60) seg(ctx, x + 4, this.screenY(h + k * 30), x + 20, this.screenY(h + k * 30), 'rgba(36,33,59,0.35)', 3)
    }
    for (const th of this.thorns) {
      const x = th.side ? this.xs[1] + R - 2 : this.xs[0] - R + 2, dir = th.side ? -1 : 1
      for (let h = th.from; h < th.to; h += 14) {
        const y = this.screenY(h)
        ctx.beginPath()
        ctx.moveTo(x, y)
        ctx.lineTo(x + dir * 16, y - 7)
        ctx.lineTo(x, y - 14)
        ctx.fillStyle = '#6E4BA8'
        ctx.fill()
        ctx.lineWidth = 2.5
        ctx.strokeStyle = C.ink
        ctx.stroke()
      }
    }
    for (const b of this.berries) {
      const y = this.screenY(b.h)
      seg(ctx, b.x, y - 7, b.x + 4, y - 16, '#4E9E45', 4)
      disc(ctx, b.x, y, 10, '#FF5A6B', 3, false)
      disc(ctx, b.x - 3, y - 3, 2.5, 'rgba(255,255,255,0.8)', 0, false)
    }
    for (const b of this.birds) {
      if (b.x === null) continue
      const y = this.screenY(b.h), flap = Math.sin(t * 18) * 6
      for (const [w, col] of [[10, C.ink], [5, '#7FB2FF']]) seg(ctx, b.x - b.dir * 8, y + 2, b.x - b.dir * 22, y + 6, col, w)
      disc(ctx, b.x, y, 13, '#A9CCFF', 3, false)
      disc(ctx, b.x + b.dir * 3, y + 5, 6, C.white, 0, false)
      circle(ctx, b.x + b.dir * 7, y - 3, 2.5)
      ctx.fillStyle = C.ink
      ctx.fill()
      ctx.beginPath()
      ctx.moveTo(b.x + b.dir * 12, y)
      ctx.lineTo(b.x + b.dir * 20, y + 2)
      ctx.lineTo(b.x + b.dir * 12, y + 5)
      ctx.fillStyle = '#FFB830'
      ctx.fill()
      for (const [w, col] of [[11, C.ink], [6, '#5B8DEF']]) seg(ctx, b.x - b.dir * 2, y, b.x - b.dir * 10, y - 10 - flap * 1.6, col, w)
    }
    const p = this.pos
    blob(ctx, p.x, this.screenY(p.h), R, C.blue, { mood: this.dead ? 'sad' : 'happy', blink: t % 3 > 2.9 })
    this.drawHud(ctx, this.points, { extra: ['HEIGHT', `${Math.floor(this.peak / 10)} m`] })
  }
}
