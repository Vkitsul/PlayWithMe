// Odd One Out: both see the same crowd of little stars, and one of them is different. Tap it first; a wrong tap
// freezes you for a moment. First to 7.

import { Scene, PLAYERS, other, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, label, blinking } from '../draw.js'

const WIN = 7, FREEZE = 1.5, HELP = 11
/** The ways to be different, from easy to hard. */
const ODD = ['color', 'mood', 'points', 'asleep', 'tint', 'look', 'cheeks', 'tooth']
const FILLS = ['#FFC93D', '#7FD4F2', '#8FE0A8', '#FF9EB8', '#FFA86B']
const TINTS = { '#FFC93D': '#FFB42E', '#7FD4F2': '#8FC3FA', '#8FE0A8': '#B6E58A', '#FF9EB8': '#FF8AAF', '#FFA86B': '#FF9A73' }

export class OddOneOut extends Scene {
  get hint() { return 'Tap the one that is different' }

  build() {
    this.score = [0, 0]
    this.round = 0
    this.frozen = [-9, -9]
    this.miss = [null, null]
    this.state = 'wait'
    this.last = null
    this.deal()
  }

  deal() {
    this.n = Math.min(6, 3 + Math.floor(this.round / 2.5))
    this.odd = Math.floor(Math.random() * this.n * this.n)
    this.fill = FILLS[Math.floor(Math.random() * FILLS.length)]
    // Harder kinds join in as the rounds go by; never the same twice in a row.
    const pool = ODD.slice(0, 3 + this.round).filter(k => k !== this.last)
    this.kind = this.last = pool[Math.floor(Math.random() * pool.length)]
    this.look = Math.random() < 0.5 ? 1 : -1
    this.t0 = this.time
    this.miss = [null, null]
    this.frozen = [-9, -9]
    this.round++
  }

  begin() {
    this.deal()
    this.state = 'play'
  }

  get size() { return Math.min(this.W - 8, this.H - 92) }

  /** Local center of star `i`. */
  spot(i) {
    const s = this.size / this.n, r = Math.floor(i / this.n), c = i % this.n
    return { x: this.W / 2 + (c - (this.n - 1) / 2) * s, y: 62 + this.size / 2 - (r - (this.n - 1) / 2) * s }
  }

  drawStatic(ctx) {
    this.ground(ctx, 'stage')
    for (const pl of PLAYERS) this.local(ctx, pl, () => {
      const s = this.size
      box(ctx, this.W / 2 - s / 2 - 4, 58, s + 8, s + 8, 'rgba(20,14,60,0.55)', { stroke: PLAYER_COLOR[pl], line: 5, r: 26 })
    })
    box(ctx, -10, this.midY - 4, this.w + 20, 8, C.ink)
  }

  star(ctx, r, o) {
    const path = k => {
      ctx.beginPath()
      for (let i = 0; i < o.points * 2; i++) {
        const a = (i * Math.PI) / o.points - Math.PI / 2, d = r * (i % 2 ? 0.66 : 1) * k
        ctx.lineTo(Math.cos(a) * d, Math.sin(a) * d)
      }
      ctx.closePath()
    }
    ctx.lineJoin = 'round'
    ctx.save()
    ctx.translate(0, r * 0.12)
    path(1)
    ctx.lineWidth = r * 0.42
    ctx.strokeStyle = 'rgba(10,6,40,0.55)'
    ctx.stroke()
    ctx.restore()
    path(1)
    ctx.lineWidth = r * 0.42
    ctx.strokeStyle = C.ink
    ctx.stroke()
    ctx.lineWidth = r * 0.22
    ctx.strokeStyle = o.fill
    ctx.stroke()
    ctx.fillStyle = o.fill
    ctx.fill()
    ctx.fillStyle = 'rgba(255,255,255,0.6)'
    ctx.beginPath()
    ctx.ellipse(-r * 0.22, -r * 0.6, r * 0.2, r * 0.1, -0.9, 0, Math.PI * 2)
    ctx.fill()
    for (const k of [-1, 1]) {
      const ex = k * r * 0.28, ey = -r * 0.08
      if (o.cheeks) {
        ctx.fillStyle = 'rgba(255,90,120,0.75)'
        ctx.beginPath()
        ctx.ellipse(k * r * 0.5, r * 0.18, r * 0.13, r * 0.085, 0, 0, Math.PI * 2)
        ctx.fill()
      }
      if (o.asleep || o.blink) {
        ctx.beginPath()
        ctx.arc(ex, ey - r * 0.04, r * 0.14, 0.2, Math.PI - 0.2)
        ctx.lineWidth = Math.max(1.5, r * 0.08)
        ctx.strokeStyle = C.ink
        ctx.lineCap = 'round'
        ctx.stroke()
        continue
      }
      ctx.beginPath()
      ctx.ellipse(ex, ey, r * 0.19, r * 0.23, 0, 0, Math.PI * 2)
      ctx.fillStyle = C.white
      ctx.fill()
      ctx.lineWidth = Math.max(1.2, r * 0.06)
      ctx.strokeStyle = C.ink
      ctx.stroke()
      circle(ctx, ex + o.look * r * 0.07, ey + r * 0.04, r * 0.11)
      ctx.fillStyle = C.ink
      ctx.fill()
    }
    ctx.beginPath()
    if (o.sad) ctx.arc(0, r * 0.46, r * 0.17, Math.PI * 1.15, Math.PI * 1.85)
    else ctx.arc(0, r * 0.2, r * 0.18, Math.PI * 0.12, Math.PI * 0.88)
    ctx.lineWidth = Math.max(1.5, r * 0.085)
    ctx.strokeStyle = C.ink
    ctx.lineCap = 'round'
    ctx.stroke()
    if (o.tooth) {
      ctx.beginPath()
      ctx.rect(-r * 0.07, r * 0.36, r * 0.14, r * 0.14)
      ctx.fillStyle = C.white
      ctx.fill()
      ctx.lineWidth = Math.max(1, r * 0.05)
      ctx.stroke()
    }
  }

  draw(ctx) {
    const t = this.time, r = (this.size / this.n) * 0.35, k = this.kind
    for (const pl of PLAYERS) {
      const cold = t - this.frozen[pl] < FREEZE
      for (let i = 0; i < this.n * this.n; i++) {
        const odd = i === this.odd, l = this.spot(i), p = this.sp(l.x, l.y, pl)
        const inn = Math.min(1, Math.max(0, (t - this.t0 - i * 0.012) / 0.25)), found = this.state === 'show' && odd
        const hint = odd && this.state === 'play' && t - this.t0 > HELP ? Math.sin(t * 9) * 0.25 : 0
        ctx.save()
        ctx.translate(p.x, p.y + Math.sin(t * 2.4 + i * 1.7) * 2)
        ctx.rotate(this.angle(pl) + Math.sin(t * 1.6 + i * 2.1) * 0.1 + hint)
        const s = (inn < 1 ? inn * (1.25 - 0.25 * inn) : 1) * (found ? 1.25 + Math.abs(Math.sin(t * 8)) * 0.2 : this.state === 'show' ? 0.82 : 1)
        ctx.scale(s, s)
        ctx.globalAlpha = this.state === 'show' && !odd ? 0.45 : cold ? 0.4 : 1
        this.star(ctx, r, {
          fill: odd && k === 'color' ? (this.fill === '#FFC93D' ? '#B98CFF' : '#FFC93D') : odd && k === 'tint' ? TINTS[this.fill] : this.fill,
          points: odd && k === 'points' ? 6 : 5,
          sad: odd && k === 'mood', asleep: odd && k === 'asleep', cheeks: !(odd && k === 'cheeks'), tooth: odd && k === 'tooth',
          look: odd && k === 'look' ? -this.look : this.look,
          blink: k !== 'asleep' && blinking(t, i * 1.3),
        })
        ctx.restore()
      }
      const m = this.miss[pl]
      if (cold && m !== null) {
        const p = this.sp(this.spot(m).x, this.spot(m).y, pl)
        label(ctx, '✕', p.x, p.y, r * 2, { fill: C.red, angle: this.angle(pl) })
      }
      if (this.state === 'show' && this.by === pl) {
        const p = this.sp(this.spot(this.odd).x, this.spot(this.odd).y, pl)
        circle(ctx, p.x, p.y, r * 1.7 + Math.sin(t * 8) * 3)
        ctx.lineWidth = 6
        ctx.strokeStyle = C.yellow
        ctx.stroke()
      }
    }
    this.drawScore(ctx, this.score, 26, 26)
  }

  touchDown(id, x, y, pl) {
    if (this.state !== 'play' || this.time - this.t0 < 0.35 || this.time - this.frozen[pl] < FREEZE) return
    const l = this.lp(x, y, pl), s = this.size / this.n
    for (let i = 0; i < this.n * this.n; i++) {
      const p = this.spot(i)
      if (Math.abs(p.x - l.x) > s / 2 || Math.abs(p.y - l.y) > s / 2) continue
      return i === this.odd ? this.award(pl) : this.wrong(pl, i)
    }
  }

  wrong(pl, i) {
    this.miss[pl] = i
    this.frozen[pl] = this.time
    this.pop('Frozen!', { players: [pl], size: 38, color: '#BFE8FF', hold: 0.4 })
    sfx('splat')
    buzz(30)
  }

  award(pl) {
    const l = this.spot(this.odd), p = this.sp(l.x, l.y, pl)
    this.state = 'show'
    this.by = pl
    this.score[pl]++
    this.confetti(p.x, p.y, [PLAYER_COLOR[pl], C.white, C.yellow], 26)
    this.pop('Found it!', { players: [pl], at: { x: this.W / 2, y: this.H - 34 }, size: 32, color: C.yellow })
    this.pop('Too slow!', { players: [other(pl)], at: { x: this.W / 2, y: this.H - 34 }, size: 28 })
    buzz(20)
    this.after(1.3, () => {
      if (this.score[pl] >= WIN) return this.finish(pl)
      this.deal()
      this.state = 'play'
    })
  }
}
