// Blob Run: the blob runs on its own and keeps getting faster. Tap to jump, tap again in the air for a second jump.
// Clear the spikes and the gaps, grab the coins. One bump ends the run.

import { buzz, sfx } from '../engine.js'
import { C, blob, box, circle } from '../draw.js'
import { Solo } from '../solo.js'

const G = 2600, JUMP = 900, R = 20

export class BlobRun extends Solo {
  get countdown() { return true }
  get hint() { return 'Tap to jump · tap again in the air to jump higher' }

  build() {
    const a = this.area
    this.floor = a.y + a.h * 0.72
    this.x = this.w * 0.24
    this.y = this.floor - R
    this.vy = 0
    this.jumps = 0
    this.speed = 260
    this.dist = 0
    this.coins = 0
    /** Things ahead, in world x: { kind: 'spike' | 'gap' | 'coin', x, w, y }. */
    this.things = []
    this.nextAt = this.w * 1.2
    this.dead = false
  }

  get points() { return Math.floor(this.dist / 40) + this.coins * 5 }

  drawStatic(ctx) { this.backdrop(ctx, 'meadow') }

  /** Lays out the next stretch: a spike or two, a gap, or a coin arc, further apart at higher speed. */
  plan() {
    const x = this.nextAt, roll = Math.random(), lvl = Math.min(1, this.dist / 20000)
    if (roll < 0.4) {
      const n = Math.random() < 0.3 + lvl * 0.4 ? 2 : 1
      this.things.push({ kind: 'spike', x, w: 34 * n })
      this.nextAt = x + 34 * n
    } else if (roll < 0.7) {
      const w = 70 + Math.random() * (50 + lvl * 70)
      this.things.push({ kind: 'gap', x, w })
      this.nextAt = x + w
    } else {
      for (let k = 0; k < 5; k++) this.things.push({ kind: 'coin', x: x + k * 34, y: this.floor - R - 30 - Math.sin((k / 4) * Math.PI) * 90, w: 0 })
      this.nextAt = x + 5 * 34
    }
    this.nextAt += this.speed * (0.55 + Math.random() * 0.6)
  }

  touchDown() {
    if (!this.live || this.dead || this.jumps >= 2) return
    this.vy = -JUMP * (this.jumps ? 0.85 : 1)
    this.jumps++
    sfx('tap')
    buzz(5)
  }

  overGap() { return this.things.some(t => t.kind === 'gap' && this.dist + this.x > t.x + 6 && this.dist + this.x < t.x + t.w - 6) }

  tick(dt) {
    if (this.dead) {
      this.vy += G * dt
      this.y += this.vy * dt
      return
    }
    this.speed = Math.min(620, this.speed + dt * 7)
    this.dist += this.speed * dt
    while (this.nextAt < this.dist + this.w * 1.3) this.plan()
    this.things = this.things.filter(t => t.x + t.w > this.dist - 60 && !t.taken)
    this.vy += G * dt
    this.y += this.vy * dt
    const ground = this.overGap() ? Infinity : this.floor - R
    if (this.y >= ground && this.vy >= 0 && this.y - this.vy * dt <= ground + 2) {
      this.y = ground
      this.vy = 0
      this.jumps = 0
    }
    const wx = this.dist + this.x
    for (const t of this.things) {
      if (t.kind === 'coin' && Math.hypot(t.x - wx, t.y - this.y) < R + 12) {
        t.taken = true
        this.coins++
        this.bumpHud()
        sfx('tick')
      }
      if (t.kind === 'spike' && wx + R * 0.7 > t.x && wx - R * 0.7 < t.x + t.w && this.y > this.floor - R - 26) return this.crash()
    }
    if (this.y > this.floor + 60) this.crash()
  }

  crash() {
    if (this.dead) return
    this.dead = true
    this.vy = -500
    this.stopped = this.time
    this.shake(6)
    sfx('boom')
    buzz(40)
    this.say('Ouch!', this.w / 2, this.h / 2, { size: 40, hold: 0.6 })
    this.after(1.4, () => this.finish(this.points))
  }

  draw(ctx) {
    const t = this.time, a = this.area
    // The ground runs in stretches between the gaps, with grass on top and stripes that scroll by.
    const bottom = a.y + a.h + 40
    let from = -20
    const stretch = to => {
      if (to <= from) return
      box(ctx, from, this.floor + 12, to - from, bottom - this.floor, '#B98A5E', { stroke: C.ink, line: 3 })
      box(ctx, from, this.floor, to - from, 16, '#7FBF4A', { stroke: C.ink, line: 3, r: 4 })
    }
    for (const g of this.things.filter(g => g.kind === 'gap').sort((p, q) => p.x - q.x)) {
      stretch(Math.min(this.w + 20, g.x - this.dist))
      from = Math.max(from, g.x + g.w - this.dist)
    }
    stretch(this.w + 20)
    for (let x = -(this.dist % 60); x < this.w; x += 60) {
      if (this.things.some(g => g.kind === 'gap' && this.dist + x + 20 > g.x && this.dist + x < g.x + g.w)) continue
      box(ctx, x, this.floor + 30, 20, 6, 'rgba(36,33,59,0.18)', { r: 3 })
    }
    for (const th of this.things) {
      const x = th.x - this.dist
      if (th.kind === 'spike') for (let k = 0; k < th.w / 34; k++) {
        ctx.beginPath()
        ctx.moveTo(x + k * 34, this.floor)
        ctx.lineTo(x + k * 34 + 17, this.floor - 30)
        ctx.lineTo(x + k * 34 + 34, this.floor)
        ctx.closePath()
        ctx.fillStyle = '#9C93AE'
        ctx.fill()
        ctx.lineWidth = 3
        ctx.strokeStyle = C.ink
        ctx.stroke()
      } else if (th.kind === 'coin') {
        circle(ctx, x, th.y, 11)
        ctx.fillStyle = C.yellow
        ctx.fill()
        ctx.lineWidth = 3
        ctx.strokeStyle = C.ink
        ctx.stroke()
        circle(ctx, x - 3, th.y - 3, 3)
        ctx.fillStyle = 'rgba(255,255,255,0.8)'
        ctx.fill()
      }
    }
    const squash = this.jumps ? 0 : Math.abs(Math.sin(t * 14)) * 0.08
    ctx.save()
    ctx.translate(this.x, this.y + R)
    ctx.scale(1 + squash, 1 - squash)
    blob(ctx, 0, -R, R, C.blue, { mood: this.dead ? 'sad' : this.jumps ? 'wow' : 'happy', blink: t % 3.4 > 3.28, angle: this.dead ? t * 6 : 0 })
    ctx.restore()
    this.drawHud(ctx, this.points, { extra: ['COINS', `${this.coins}`] })
  }
}
