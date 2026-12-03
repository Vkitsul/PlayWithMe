// Potion Mix: hold the three taps to fill the three flasks up to their lines, all at once: there is no time to do one
// after the other. The closer mix wins the round. First to 4.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, label } from '../draw.js'

const WIN = 4, TIME = 4.2, SHOW = 2.4, COLORS = ['#FFD23F', '#FF6FB0', '#5ED67A'], DARK = ['#E0A21E', '#C93F82', '#2FA05A']

export class PotionMix extends Scene {
  get hint() { return 'Hold all three taps · stop at the lines' }

  build() {
    this.score = [0, 0]
    this.tw = Math.min(74, (this.W - 90) / 3)
    this.gap = this.tw + 34
    this.low = 138
    this.tall = Math.min(220, this.H - this.low - 82)
    this.state = 'wait'
    this.p = PLAYERS.map(() => ({ fill: [0, 0, 0], ids: new Map(), err: null }))
    this.deal()
  }

  deal() {
    this.goal = [0, 1, 2].map(() => 0.42 + Math.random() * 0.5)
    // Every flask fills at its own pace; all together they would not fit in the time.
    this.rate = [0, 1, 2].map(i => this.goal[i] / (1.5 + Math.random() * 1.4))
    this.p.forEach(p => Object.assign(p, { fill: [0, 0, 0], err: null }))
  }

  begin() { this.round() }

  round() {
    this.state = 'pour'
    this.t0 = this.time
    this.pop('Pour!', { size: 42, color: C.yellow, hold: 0.2 })
  }

  x(i) { return this.W / 2 + (i - 1) * this.gap }
  tap(i) { return { x: this.x(i), y: 62 } }
  open(pl, i) { return [...this.p[pl].ids.values()].includes(i) }

  drawStatic(ctx) {
    this.ground(ctx, 'lab')
    for (const pl of PLAYERS) this.local(ctx, pl, () => {
      // A wooden shelf for the flasks.
      box(ctx, 8, this.low - 22, this.W - 16, 24, 'rgba(36,33,59,0.25)', { r: 10 })
      box(ctx, 8, this.low - 16, this.W - 16, 22, '#A9683A', { stroke: C.ink, line: 4, r: 10 })
    })
    box(ctx, -10, this.midY - 4, this.w + 20, 8, C.ink)
  }

  /** The outline of a flask: a tube with a round bottom and a lip. */
  flask(ctx, x) {
    const w = this.tw / 2, b = this.low + 4, t = this.low + this.tall + 10
    ctx.beginPath()
    ctx.moveTo(x - w, t)
    ctx.lineTo(x - w, b + w * 0.7)
    ctx.quadraticCurveTo(x - w, b, x, b)
    ctx.quadraticCurveTo(x + w, b, x + w, b + w * 0.7)
    ctx.lineTo(x + w, t)
  }

  draw(ctx) {
    const t = this.time
    for (const pl of PLAYERS) {
      const p = this.p[pl]
      this.local(ctx, pl, () => {
        for (let i = 0; i < 3; i++) {
          const x = this.x(i), w = this.tw / 2, b = this.low + 4, level = b + this.tall * Math.min(1.02, p.fill[i]), on = this.state === 'pour' && this.open(pl, i)
          this.flask(ctx, x)
          ctx.fillStyle = 'rgba(255,255,255,0.45)'
          ctx.fill()
          ctx.save()
          this.flask(ctx, x)
          ctx.clip()
          if (p.fill[i] > 0.002) {
            ctx.beginPath()
            ctx.moveTo(x - w, b - 4)
            for (let k = 0; k <= 10; k++) ctx.lineTo(x - w + (k / 10) * w * 2, level + Math.sin(k * 1.1 + t * (on ? 12 : 4)) * (on ? 3.5 : 1.5))
            ctx.lineTo(x + w, b - 4)
            ctx.closePath()
            ctx.fillStyle = COLORS[i]
            ctx.fill()
            ctx.fillStyle = DARK[i]
            ctx.globalAlpha = 0.35
            ctx.fillRect(x + w * 0.35, b - 4, w, level - b)
            ctx.globalAlpha = 1
            for (let k = 0; k < 7; k++) {
              const u = (t * (0.35 + (k % 3) * 0.12) + k * 0.37) % 1, y = b + 6 + u * Math.max(0, level - b - 14)
              circle(ctx, x + Math.sin(k * 7 + t * 2) * w * 0.6, y, 2.5 + (k % 3) * 1.4)
              ctx.fillStyle = 'rgba(255,255,255,0.6)'
              ctx.fill()
            }
          }
          if (on) {
            box(ctx, x - 6, level - 4, 12, this.H - level, COLORS[i], { r: 5 })
            for (let k = 0; k < 4; k++) {
              circle(ctx, x + Math.sin(t * 30 + k * 2) * 15, level + 4 + Math.abs(Math.sin(t * 21 + k)) * 10, 3.2)
              ctx.fillStyle = COLORS[i]
              ctx.fill()
            }
          }
          ctx.restore()
          this.flask(ctx, x)
          ctx.lineWidth = 5
          ctx.lineCap = 'round'
          ctx.strokeStyle = C.ink
          ctx.stroke()
          box(ctx, x - w - 6, this.low + this.tall + 8, this.tw + 12, 10, '#E6ECF6', { stroke: C.ink, line: 4, r: 5 })
          box(ctx, x - w + 9, b + w * 0.8, 7, this.tall - w, 'rgba(255,255,255,0.65)', { r: 4 })
          // The line to stop at.
          const gy = b + this.tall * this.goal[i], diff = p.fill[i] - this.goal[i], good = Math.abs(diff) < 0.03
          ctx.setLineDash([9, 6])
          ctx.beginPath()
          ctx.moveTo(x - w - 12, gy)
          ctx.lineTo(x + w + 12, gy)
          for (const [lw, c] of [[7, C.ink], [3.5, good && p.fill[i] ? '#6CFF9E' : '#FFFDF7']]) {
            ctx.lineWidth = lw
            ctx.strokeStyle = c
            ctx.stroke()
          }
          ctx.setLineDash([])
          for (const k of [-1, 1]) {
            ctx.beginPath()
            ctx.moveTo(x + k * (w + 5), gy)
            ctx.lineTo(x + k * (w + 17), gy + 8)
            ctx.lineTo(x + k * (w + 17), gy - 8)
            ctx.closePath()
            ctx.fillStyle = C.yellow
            ctx.fill()
            ctx.lineWidth = 3.5
            ctx.strokeStyle = C.ink
            ctx.stroke()
          }
          // The button under it.
          const q = this.tap(i), r = 36, y = q.y - (on ? -2 : 0)
          circle(ctx, q.x, q.y - 6, r)
          ctx.fillStyle = C.ink
          ctx.fill()
          circle(ctx, q.x, on ? q.y - 4 : q.y, r)
          ctx.fillStyle = on ? DARK[i] : COLORS[i]
          ctx.fill()
          ctx.lineWidth = 5
          ctx.strokeStyle = C.ink
          ctx.stroke()
          circle(ctx, q.x, on ? q.y - 4 : q.y, r * 0.62)
          ctx.lineWidth = 3
          ctx.strokeStyle = 'rgba(255,255,255,0.55)'
          ctx.stroke()
          // A drop.
          ctx.beginPath()
          ctx.moveTo(q.x, y + 14)
          ctx.bezierCurveTo(q.x + 14, y - 4, q.x + 9, y - 13, q.x, y - 13)
          ctx.bezierCurveTo(q.x - 9, y - 13, q.x - 14, y - 4, q.x, y + 14)
          ctx.fillStyle = '#FFFDF7'
          ctx.fill()
          ctx.lineWidth = 3
          ctx.strokeStyle = C.ink
          ctx.stroke()
        }
      })
      if (this.state === 'show') for (let i = 0; i < 3; i++) {
        const diff = Math.round((p.fill[i] - this.goal[i]) * 100), q = this.sp(this.x(i), this.low + this.tall * 0.5, pl)
        label(ctx, diff === 0 ? 'Perfect' : `${diff > 0 ? '+' : ''}${diff}`, q.x, q.y, diff === 0 ? 20 : 28, { angle: this.angle(pl), fill: Math.abs(diff) < 4 ? '#8CFFB4' : Math.abs(diff) < 12 ? C.yellow : '#FF9AA5' })
      }
    }
    this.drawScore(ctx, this.score, this.H - 26, 24)
    if (this.state === 'pour') this.drawClock(ctx, Math.max(0, TIME - (t - this.t0)), TIME, this.W - 30, this.H - 28)
  }

  touchDown(id, x, y, pl) {
    if (this.state !== 'pour') return
    const l = this.lp(x, y, pl), i = [0, 1, 2].find(i => Math.hypot(l.x - this.tap(i).x, l.y - this.tap(i).y) < 50)
    if (i === undefined) return
    this.p[pl].ids.set(id, i)
    sfx('tick')
    buzz(8)
  }

  touchUp(id, x, y, pl) { this.p[pl].ids.delete(id) }

  tick(dt) {
    if (this.state !== 'pour' || this.over) return
    for (const pl of PLAYERS) for (let i = 0; i < 3; i++) {
      const p = this.p[pl]
      if (this.open(pl, i)) p.fill[i] = Math.min(1.02, p.fill[i] + this.rate[i] * dt)
    }
    if (this.time - this.t0 > TIME) this.judge()
  }

  judge() {
    this.state = 'show'
    for (const p of this.p) {
      p.ids.clear()
      p.err = p.fill.reduce((n, f, i) => n + Math.abs(f - this.goal[i]), 0)
    }
    const [a, b] = this.p.map(p => p.err), w = Math.abs(a - b) < 0.005 ? null : a < b ? 0 : 1
    this.after(0.9, () => {
      if (w === null) this.pop('Same mix!', { size: 36 })
      else {
        const q = this.sp(this.W / 2, this.low + this.tall * 0.6, w)
        this.score[w]++
        this.confetti(q.x, q.y, [...COLORS, PLAYER_COLOR[w]], 40)
        this.pop(this.p[w].err < 0.09 ? 'Perfect potion!' : 'Better mix!', { players: [w], size: 36, color: C.yellow })
        buzz(26)
        if (this.score[w] >= WIN) return this.after(0.8, () => this.finish(w))
      }
      this.after(SHOW - 0.9, () => {
        this.deal()
        this.round()
      })
    })
  }
}
