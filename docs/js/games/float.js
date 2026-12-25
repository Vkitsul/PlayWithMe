// Balloon Float: hold anywhere to puff the balloons up, let go to sink. Drift through the gaps between the
// branches; every gap passed is a point.

import { buzz, sfx } from '../engine.js'
import { C, blob, box, circle } from '../draw.js'
import { Solo } from '../solo.js'

const LIFT = 1500, SINK = 900, MAX = 420

export class BalloonFloat extends Solo {
  get hint() { return 'Hold to rise, let go to sink · float through the gaps' }
  get countdown() { return true }

  build() {
    const f = this.field
    this.me = { x: f.x + f.w * 0.3, y: f.y + f.h * 0.5, vy: 0 }
    this.walls = []
    this.dist = 0
    this.next = 260
    this.score = 0
    this.held = new Set()
  }

  get speed() { return 150 + Math.min(110, this.score * 4) }

  touchDown(id) { this.held.add(id) }
  touchUp(id) { this.held.delete(id) }

  tick(dt) {
    const me = this.me, f = this.field
    // It hangs in the air until the first touch.
    this.off ||= this.held.size > 0
    if (!this.off) return void (me.y += Math.sin(this.time * 3) * 14 * dt)
    me.vy += (this.held.size ? -LIFT : SINK) * dt
    me.vy = Math.max(-MAX, Math.min(MAX, me.vy))
    me.y += me.vy * dt
    if (this.held.size && Math.random() < dt * 8) this.puff(me.x - 4, me.y + 30, 'rgba(255,255,255,0.8)', 4, 1)
    this.dist += this.speed * dt
    for (const w of this.walls) w.x -= this.speed * dt
    if (this.dist > this.next) {
      const gap = Math.max(150, 230 - this.score * 3), mid = f.y + 70 + gap / 2 + Math.random() * (f.h - 140 - gap)
      this.walls.push({ x: this.w + 40, mid, gap, w: 54, seed: Math.random() * 9 })
      this.next = this.dist + Math.max(190, 260 - this.score * 2)
    }
    for (const w of this.walls) if (!w.passed && w.x + w.w / 2 < me.x) {
      w.passed = true
      this.score++
      this.bumpHud()
      sfx('tick')
      if (this.score % 10 === 0) {
        this.say(`${this.score}!`, this.w / 2, this.h * 0.3, { size: 40, color: C.yellow, hold: 0.25 })
        sfx('cheer')
      }
    }
    this.walls = this.walls.filter(w => w.x > -80)
    // The basket and the balloons above it.
    const hit = me.y > f.y + f.h - 14 || me.y < f.y + 50 || this.walls.some(w => Math.abs(w.x - me.x) < w.w / 2 + 14 && (me.y - 62 < w.mid - w.gap / 2 || me.y + 14 > w.mid + w.gap / 2))
    if (hit) {
      this.popped = this.time
      sfx('boom')
      buzz(40)
      this.shake(8)
      this.puff(me.x, me.y - 40, '#FF9EB8', 16, 7)
      this.finish(this.score)
    }
  }

  drawStatic(ctx) { this.backdrop(ctx, 'forest') }

  branch(ctx, x, y0, y1, seed, down) {
    const w = 46
    box(ctx, x - w / 2, Math.min(y0, y1), w, Math.abs(y1 - y0), '#8A5230', { stroke: C.ink, line: 4, r: 12 })
    box(ctx, x - w / 2 + 8, Math.min(y0, y1) + 6, 7, Math.abs(y1 - y0) - 12, 'rgba(255,255,255,0.2)', { r: 4 })
    // Leafy end at the gap.
    const end = down ? y1 : y0
    ;[[-22, 0, 22], [22, 0, 22], [0, down ? 8 : -8, 26]].forEach(([dx, dy, r], i) => {
      circle(ctx, x + dx, end + dy, r)
      ctx.fillStyle = ['#3FA35A', '#4FB45F', '#5DC46A'][(Math.floor(seed) + i) % 3]
      ctx.fill()
      ctx.lineWidth = 3.5
      ctx.strokeStyle = C.ink
      ctx.stroke()
    })
  }

  draw(ctx) {
    for (const w of this.walls) {
      this.branch(ctx, w.x, -20, w.mid - w.gap / 2, w.seed, true)
      this.branch(ctx, w.x, w.mid + w.gap / 2, this.h + 20, w.seed, false)
    }
    const me = this.me, tilt = me.vy / MAX * 0.15
    this.lag = (this.lag ?? 0) + (Math.max(-1, Math.min(1, me.vy / MAX)) * 13 - (this.lag ?? 0)) * 0.09
    ctx.save()
    ctx.translate(me.x, me.y)
    ctx.rotate(tilt)
    if (!this.popped) {
      const colors = [C.red, C.yellow, '#6CCB5F', '#B98CFF']
      ;[[-18, -66], [16, -70], [-2, -84], [26, -50]].forEach(([dx, dy], i) => {
        // The balloons are light and hang back: they lean the other way when the basket darts.
        const sway = Math.sin(this.time * 3 + i) * 3 - this.lag * (0.9 + i * 0.12)
        ctx.beginPath()
        ctx.moveTo(0, -12)
        ctx.lineTo(dx + sway, dy + 14)
        ctx.lineWidth = 1.5
        ctx.strokeStyle = C.ink
        ctx.stroke()
        ctx.beginPath()
        ctx.ellipse(dx + sway, dy, 15, 18, 0, 0, Math.PI * 2)
        ctx.fillStyle = colors[i]
        ctx.fill()
        ctx.lineWidth = 3
        ctx.stroke()
        ctx.fillStyle = 'rgba(255,255,255,0.5)'
        ctx.beginPath()
        ctx.ellipse(dx + sway - 5, dy - 6, 4, 6, -0.4, 0, Math.PI * 2)
        ctx.fill()
      })
    }
    blob(ctx, 0, 0, 17, C.blue, { look: { x: 60, y: 0 }, mood: this.popped ? 'sad' : 'happy' })
    ctx.restore()
    this.drawHud(ctx, this.score)
  }
}
