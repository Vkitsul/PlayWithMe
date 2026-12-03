// Stone Skip: stop the needle to throw, then tap every time the stone touches the water to keep it skipping. Three
// throws each; the longest total wins.

import { Scene, PLAYERS, leader, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, label, seg } from '../draw.js'

const THROWS = 3, SLOWEST = 120, SCALE = 48, WAIT = 4

export class StoneSkip extends Scene {
  get hint() { return 'Tap to throw · tap on every bounce' }

  build() {
    this.score = [0, 0]
    this.shore = this.H * 0.34
    this.lead = this.W * 0.3
    this.running = false
    this.p = PLAYERS.map(() => ({ n: 0, list: [], rings: [] }))
    for (const p of this.p) this.hold(p)
  }

  hold(p) { Object.assign(p, { state: 'aim', t0: this.time, x: 0, y: 0, vx: 0, hop: 0, flight: 0, len: 1, high: 0, cam: 0, used: false, next: 1, spin: 0, said: null, power: null }) }

  begin() {
    this.running = true
    for (const p of this.p) p.t0 = this.time
  }

  /** The needle swings from 0 to 1; the middle is best. */
  needle(p) { return 0.5 - Math.cos((this.time - p.t0) * 3.1) / 2 }

  drawStatic(ctx) {
    this.ground(ctx, 'lake')
    for (const pl of PLAYERS) this.local(ctx, pl, () => {
      const g = ctx.createLinearGradient(0, this.H, 0, this.shore)
      g.addColorStop(0, pl ? '#FFB38A' : '#8FD3FF')
      g.addColorStop(1, pl ? '#FFE9C2' : '#E9F8FF')
      ctx.fillStyle = g
      ctx.fillRect(-14, this.shore, this.W + 28, this.H - this.shore + 2)
      circle(ctx, this.W * 0.78, this.H * 0.82, 26)
      ctx.fillStyle = pl ? '#FF8F6B' : '#FFE27A'
      ctx.fill()
    })
  }

  draw(ctx) {
    const t = this.time
    for (const pl of PLAYERS) this.drawLake(ctx, pl, t)
    box(ctx, -10, this.midY - 6, this.w + 20, 12, '#8A5A33', { stroke: C.ink, line: 4 })
    for (const pl of PLAYERS) this.drawPanel(ctx, pl, t)
    this.drawScore(ctx, this.score, this.H - 28, 22, 46)
  }

  drawLake(ctx, pl, t) {
    const p = this.p[pl], cam = p.cam, w = this.shore
    this.local(ctx, pl, () => {
      ctx.beginPath()
      ctx.rect(-14, -this.field.y, this.W + 28, this.H + this.field.y)
      ctx.clip()
      for (const [speed, color, r, gap, y] of [[0.08, pl ? '#C98AA0' : '#8FB8D9', 110, 190, -40], [0.2, pl ? '#8F6A8F' : '#5FA68A', 60, 110, -18]]) for (let i = -1; i < 5; i++) {
        const x = i * gap - ((cam * speed) % gap)
        circle(ctx, x, w + y, r)
        ctx.fillStyle = color
        ctx.fill()
      }
      for (let i = -1; i < 9; i++) {
        const x = i * 62 - ((cam * 0.35) % 62)
        ctx.beginPath()
        ctx.moveTo(x - 13, w)
        ctx.lineTo(x, w + 44 + (i % 2) * 10)
        ctx.lineTo(x + 13, w)
        ctx.closePath()
        ctx.fillStyle = pl ? '#5A4A78' : '#2F7A5A'
        ctx.fill()
      }
      const g = ctx.createLinearGradient(0, w, 0, 0)
      g.addColorStop(0, pl ? '#E88A7A' : '#5CC4F0')
      g.addColorStop(1, pl ? '#5A4A9C' : '#2A7FC9')
      ctx.fillStyle = g
      ctx.fillRect(-14, -this.field.y - 2, this.W + 28, w + this.field.y + 2)
      seg(ctx, -14, w, this.W + 14, w, C.ink, 4)
      for (let i = 0; i < 12; i++) {
        const y = 8 + ((i * 37) % (w - 14)), k = 0.5 + (1 - y / w) * 0.8, x = ((i * 97 - cam * k) % (this.W + 80) + this.W + 80) % (this.W + 80) - 40
        seg(ctx, x, y, x + 26 * k, y, 'rgba(255,255,255,0.35)', 3)
      }
      // The bank with the thrower on it.
      const bx = -cam
      if (bx > -this.W) {
        ctx.beginPath()
        ctx.moveTo(bx - 60, -60)
        ctx.lineTo(bx - 60, w + 8)
        ctx.quadraticCurveTo(bx + this.lead * 0.7, w + 8, bx + this.lead * 0.86, -60)
        ctx.closePath()
        ctx.fillStyle = '#E8C88A'
        ctx.fill()
        ctx.lineWidth = 5
        ctx.strokeStyle = C.ink
        ctx.stroke()
      }
      // A buoy every five metres.
      const line = w * 0.55
      for (let m = 5; m <= 150; m += 5) {
        const x = this.lead + m * SCALE - cam
        if (x < -30 || x > this.W + 30) continue
        const y = line + 24 + Math.sin(t * 2 + m) * 2
        circle(ctx, x, y, 8)
        ctx.fillStyle = m % 25 ? '#FFFDF7' : C.yellow
        ctx.fill()
        ctx.lineWidth = 4
        ctx.strokeStyle = C.ink
        ctx.stroke()
      }
      // The best throw so far, as a flag.
      const best = Math.max(0, ...p.list)
      if (best) {
        const x = this.lead + best * SCALE - cam
        seg(ctx, x, line - 6, x, line + 54, C.ink, 5)
        ctx.beginPath()
        ctx.moveTo(x, line + 54)
        ctx.lineTo(x + 26, line + 44)
        ctx.lineTo(x, line + 33)
        ctx.closePath()
        ctx.fillStyle = PLAYER_COLOR[pl]
        ctx.fill()
        ctx.lineWidth = 4
        ctx.strokeStyle = C.ink
        ctx.stroke()
      }
      p.rings = p.rings.filter(r => t - r.t0 < 1.3)
      for (const r of p.rings) {
        const a = t - r.t0
        for (const k of [0, 0.22]) if (a > k) {
          ctx.beginPath()
          ctx.ellipse(r.x - cam, line, 8 + (a - k) * 60, 3 + (a - k) * 17, 0, 0, Math.PI * 2)
          ctx.lineWidth = 4
          ctx.strokeStyle = `rgba(255,255,255,${Math.max(0, 0.9 - a * 0.7)})`
          ctx.stroke()
        }
      }
      if (p.state === 'fly') {
        const x = this.lead + p.x - cam, k = p.flight / p.len, y = line + p.high * 4 * k * (1 - k)
        ctx.beginPath()
        ctx.ellipse(x, line - 2, 15, 4.5, 0, 0, Math.PI * 2)
        ctx.fillStyle = 'rgba(20,40,90,0.35)'
        ctx.fill()
        // A shrinking ring shows the moment to tap.
        const left = p.len - p.flight
        if (!p.used && left < 0.6) {
          const tx = this.lead + p.x + p.vx * left - cam
          ctx.beginPath()
          ctx.ellipse(tx, line, 18 + left * 110, 7 + left * 38, 0, 0, Math.PI * 2)
          ctx.lineWidth = 6
          ctx.strokeStyle = C.ink
          ctx.stroke()
          ctx.lineWidth = 3
          ctx.strokeStyle = left < 0.09 ? '#7CFF8F' : C.yellow
          ctx.stroke()
        }
        ctx.save()
        ctx.translate(x, y + 7)
        ctx.rotate(Math.sin(p.spin) * 0.3)
        ctx.beginPath()
        ctx.ellipse(0, 0, 17, 10, 0, 0, Math.PI * 2)
        ctx.fillStyle = '#A9B0C9'
        ctx.fill()
        ctx.lineWidth = 4.5
        ctx.strokeStyle = C.ink
        ctx.stroke()
        ctx.beginPath()
        ctx.ellipse(-4, 3, 7, 2.6, 0, 0, Math.PI * 2)
        ctx.fillStyle = 'rgba(255,255,255,0.8)'
        ctx.fill()
        ctx.beginPath()
        ctx.ellipse(Math.cos(p.spin) * 9, -2, 3, 2, 0, 0, Math.PI * 2)
        ctx.fillStyle = '#6A7290'
        ctx.fill()
        ctx.restore()
      }
    })
  }

  drawPanel(ctx, pl, t) {
    const p = this.p[pl], q = this.sp(this.W / 2, 34, pl)
    ctx.save()
    ctx.translate(q.x, q.y)
    ctx.rotate(this.angle(pl))
    for (let i = 0; i < THROWS; i++) {
      const x = this.W / 2 - 24 - (THROWS - 1 - i) * 24
      ctx.beginPath()
      ctx.ellipse(x, 6, 10, 7, 0, 0, Math.PI * 2)
      ctx.fillStyle = i < p.n ? 'rgba(36,33,59,0.35)' : '#C9D0E4'
      ctx.fill()
      ctx.lineWidth = 3.5
      ctx.strokeStyle = C.ink
      ctx.stroke()
    }
    if (p.state === 'fly') label(ctx, `${Math.round(p.x / SCALE)} m · ${p.hop} skips`, -this.W / 2 + 16, 6, 22, { align: 'left' })
    if (p.state === 'aim') {
      // The power gauge over the player's head.
      const gy = -this.H * 0.4, r = 64
      ctx.translate(0, gy)
      for (const [a, b, c] of [[0, 1, '#FF6B7A'], [0.2, 0.8, '#FFC93D'], [0.38, 0.62, '#5ED67A']]) {
        if (c === '#FF6B7A') {
          ctx.beginPath()
          ctx.arc(0, 0, r, Math.PI, 0)
          ctx.lineWidth = 32
          ctx.lineCap = 'round'
          ctx.strokeStyle = C.ink
          ctx.stroke()
        }
        ctx.beginPath()
        ctx.arc(0, 0, r, Math.PI * (1 + a), Math.PI * (1 + b))
        ctx.lineWidth = 22
        ctx.lineCap = c === '#FF6B7A' ? 'round' : 'butt'
        ctx.strokeStyle = c
        ctx.stroke()
      }
      const a = Math.PI * (1 + this.needle(p))
      seg(ctx, 0, 0, Math.cos(a) * (r + 4), Math.sin(a) * (r + 4), C.ink, 11)
      seg(ctx, 0, 0, Math.cos(a) * r, Math.sin(a) * r, '#FFFDF7', 5)
      circle(ctx, 0, 0, 13)
      ctx.fillStyle = PLAYER_COLOR[pl]
      ctx.fill()
      ctx.lineWidth = 5
      ctx.strokeStyle = C.ink
      ctx.stroke()
      const left = WAIT - (t - p.t0)
      if (this.running && left < 2.4) label(ctx, `${Math.max(1, Math.ceil(left))}`, 0, -100, 30, { fill: C.yellow })
    }
    ctx.restore()
    if (p.said && t - p.said.t < 0.6) {
      const s = this.sp(this.W / 2, this.H * 0.62 + (t - p.said.t) * 26, pl)
      label(ctx, p.said.text, s.x, s.y, 32, { angle: this.angle(pl), fill: p.said.color, alpha: Math.min(1, 2.4 - (t - p.said.t) * 4) })
    }
  }

  say(p, text, color) { p.said = { text, color, t: this.time } }

  touchDown(id, x, y, pl) {
    const p = this.p[pl]
    if (!this.running || this.over) return
    if (p.state === 'aim') return this.launch(pl, this.needle(p))
    if (p.state !== 'fly' || p.used) return
    const left = p.len - p.flight
    // A tap far too early is wasted, but only when it is close enough to have been meant for this bounce.
    if (left > 0.45) return
    p.used = true
    p.off = left
    if (left < 0.02) this.bounce(pl, p)
  }

  launch(pl, k) {
    const p = this.p[pl], good = 1 - Math.min(1, Math.abs(k - 0.5) * 2)
    Object.assign(p, { state: 'fly', vx: 290 + good * 150, x: 0, hop: 0, flight: 0, len: 0.95, high: 70, used: false, off: null, n: p.n + 1 })
    this.say(p, good > 0.76 ? 'Perfect throw!' : good > 0.4 ? 'Good throw' : 'Weak…', good > 0.76 ? C.yellow : C.white)
    sfx('shoot')
    buzz(18)
  }

  bounce(pl, p) {
    const line = this.shore * 0.55, q = this.sp(this.lead + p.x - p.cam, line, pl)
    p.rings.push({ x: this.lead + p.x, t0: this.time })
    this.puff(q.x, q.y, '#FFFFFF', 7, 5)
    const off = p.used ? Math.max(0, p.off) : 9, keep = off < 0.08 ? 0.97 : off < 0.16 ? 0.89 : off < 0.3 ? 0.78 : 0.6
    p.vx *= keep - p.hop * 0.004
    if (off < 0.08) {
      this.say(p, 'Perfect!', C.yellow)
      sfx('note' + Math.min(3, p.hop))
    } else {
      if (off < 0.16) this.say(p, 'Good', C.white)
      else this.say(p, p.used ? 'Early' : 'Missed', C.red)
      sfx('splat')
    }
    buzz(off < 0.08 ? 16 : 8)
    if (p.vx < SLOWEST) {
      p.state = 'sunk'
      const m = Math.round(p.x / SCALE)
      p.list.push(m)
      this.score[pl] += m
      this.puff(q.x, q.y, '#DFF6FF', 13, 10)
      sfx('splash')
      this.pop(`${m} m`, { players: [pl], size: 44, color: C.yellow })
      return this.after(1.5, () => {
        if (p.n < THROWS) return this.hold(p)
        p.state = 'done'
        if (this.p.every(q => q.state === 'done')) this.finish(leader(this.score))
      })
    }
    p.hop++
    p.len = Math.max(0.42, 0.95 - p.hop * 0.045)
    p.high = Math.max(16, 70 * (p.vx / 440) - p.hop * 1.5)
    p.flight = 0
    p.used = false
    p.off = null
  }

  tick(dt) {
    for (const pl of PLAYERS) {
      const p = this.p[pl]
      if (p.state === 'aim' && this.running && this.time - p.t0 > WAIT) this.launch(pl, this.needle(p))
      if (p.state === 'fly') {
        p.x += p.vx * dt
        p.flight += dt
        p.spin += dt * 16
        if (p.flight >= p.len) this.bounce(pl, p)
      }
      p.cam += (Math.max(0, p.x - this.W * 0.12) - p.cam) * Math.min(1, dt * 6)
    }
  }
}
