// Big Fish: one pond for both. Drag to swim, gulp the little fish to grow, keep clear of jellyfish and of the old
// grump who is bigger than you. Bump into the other player while you are clearly bigger and you take a bite.
// First to 60, or the bigger fish when the minute is up.

import { Scene, PLAYERS, other, leader, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, circle } from '../draw.js'
import { Sticks } from '../stick.js'

const DURATION = 60, GOAL = 60, BITE = 6, JELLY = 3, GRUMP = 5, SAFE = 1.2
const KINDS = [
  { size: 1, r: 11, pts: 1, color: '#FFC93D' },
  { size: 2, r: 15, pts: 2, color: '#FF9E5E' },
  { size: 3, r: 20, pts: 3, color: '#FF7AA8' },
  { size: 4, r: 27, pts: 5, color: '#8FD86A' },
]

export const radius = pts => 17 + Math.sqrt(pts) * 3.4

/** A cartoon fish facing `angle`, body `r` across; `gulp` opens the mouth. */
export function fish(ctx, x, y, r, color, angle, { gulp = 0, blink = false, mood = 'happy', teeth = false } = {}) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(angle)
  if (Math.cos(angle) < 0) ctx.scale(1, -1)
  ctx.lineWidth = Math.max(2, r * 0.13)
  ctx.strokeStyle = C.ink
  ctx.lineJoin = 'round'
  // Tail and fins.
  ctx.beginPath()
  ctx.moveTo(-r * 0.85, 0)
  ctx.lineTo(-r * 1.65, -r * 0.7)
  ctx.quadraticCurveTo(-r * 1.4, 0, -r * 1.65, r * 0.7)
  ctx.closePath()
  ctx.fillStyle = color
  ctx.fill()
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(-r * 0.3, -r * 0.75)
  ctx.quadraticCurveTo(-r * 0.1, -r * 1.35, r * 0.35, -r * 0.8)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()
  // Body, with the mouth bitten out of the front.
  const m = gulp * 0.55
  ctx.beginPath()
  ctx.ellipse(0, 0, r * 1.1, r * 0.82, 0, m, Math.PI * 2 - m)
  if (m > 0.02) ctx.lineTo(r * 0.35, 0)
  ctx.closePath()
  ctx.fillStyle = color
  ctx.fill()
  ctx.stroke()
  ctx.beginPath()
  ctx.ellipse(-r * 0.1, r * 0.35, r * 0.65, r * 0.32, 0, 0, Math.PI * 2)
  ctx.fillStyle = 'rgba(255,255,255,0.25)'
  ctx.fill()
  if (teeth && m > 0.05) for (const k of [-1, 1]) {
    ctx.beginPath()
    ctx.moveTo(r * 0.75, k * r * 0.32)
    ctx.lineTo(r * 0.6, k * r * 0.12)
    ctx.lineTo(r * 0.5, k * r * 0.3)
    ctx.fillStyle = C.white
    ctx.fill()
  }
  // Eye and cheek.
  circle(ctx, r * 0.45, -r * 0.25, r * 0.27)
  ctx.fillStyle = C.white
  ctx.fill()
  ctx.lineWidth = Math.max(1.5, r * 0.08)
  ctx.stroke()
  if (blink) {
    ctx.beginPath()
    ctx.moveTo(r * 0.3, -r * 0.25)
    ctx.lineTo(r * 0.6, -r * 0.25)
    ctx.stroke()
  } else {
    circle(ctx, r * 0.52, -r * 0.22, r * 0.13)
    ctx.fillStyle = C.ink
    ctx.fill()
    if (mood === 'grump') {
      ctx.beginPath()
      ctx.moveTo(r * 0.2, -r * 0.6)
      ctx.lineTo(r * 0.72, -r * 0.42)
      ctx.lineWidth = Math.max(2, r * 0.1)
      ctx.stroke()
    }
  }
  circle(ctx, r * 0.35, r * 0.2, r * 0.12)
  ctx.fillStyle = mood === 'sad' ? 'rgba(120,170,255,0.6)' : 'rgba(255,90,120,0.5)'
  ctx.fill()
  ctx.restore()
}

export class BigFish extends Scene {
  get hint() { return 'Drag to swim · eat smaller fish · bigger than your rival? Bite!' }
  get crowd() { return null }

  build() {
    this.sticks = new Sticks()
    this.left = DURATION
    this.pts = [0, 0]
    this.fish = PLAYERS.map(pl => ({ ...this.sp(this.W / 2, this.H * 0.45, pl), vx: 0, vy: 0, angle: this.angle(pl) - Math.PI / 2, gulp: 0, safe: 0, stun: 0 }))
    this.school = []
    this.jellies = []
    this.spawnAt = 0.2
    this.grumpAt = 14
    this.bubbles = Array.from({ length: 18 }, (_, i) => ({ x: this.field.x + ((i * 97) % this.W), y: this.field.y + ((i * 211) % this.field.h), r: 2 + (i % 4) }))
  }

  drawStatic(ctx) {
    const f = this.field
    this.ground(ctx, 'sea')
    ctx.save()
    ctx.beginPath()
    ctx.roundRect(f.x, f.y, f.w, f.h, 26)
    ctx.fillStyle = 'rgba(20,110,170,0.28)'
    ctx.fill()
    ctx.lineWidth = 6
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'
    ctx.stroke()
    ctx.restore()
    // Weed tufts along the sides.
    for (let i = 0; i < 10; i++) for (const side of [0, 1]) {
      const x = side ? f.x + f.w - 6 : f.x + 6, y = f.y + 40 + i * (f.h - 80) / 9
      ctx.beginPath()
      for (let k = -1; k <= 1; k++) {
        ctx.moveTo(x, y + k * 8)
        ctx.quadraticCurveTo(x + (side ? -1 : 1) * 16, y + k * 8 - 6, x + (side ? -1 : 1) * (22 + (i % 3) * 6), y + k * 11)
      }
      ctx.lineWidth = 5
      ctx.lineCap = 'round'
      ctx.strokeStyle = i % 2 ? '#3FAE6A' : '#2E8F57'
      ctx.stroke()
    }
  }

  /** New fish come in pairs, one in each half, so nobody's side is richer. */
  spawn(kind) {
    const fromLeft = Math.random() < 0.5, ly = this.H * (0.18 + Math.random() * 0.7)
    const speed = (fromLeft ? 1 : -1) * (40 + Math.random() * 40) / Math.sqrt(kind.size)
    for (const pl of PLAYERS) {
      const p = this.sp(fromLeft ? -30 : this.W + 30, ly, pl), v = this.sv(speed, 0, pl)
      this.school.push({ ...kind, x: p.x, y: p.y, vx: v.x, vy: 0, phase: Math.random() * 6, grump: kind.grump })
    }
    if (this.school.length > 40) this.school.splice(0, 2)
  }

  touchDown(id, x, y, pl) { this.sticks.down(id, x, y, pl) }
  touchMove(id, x, y, pl) { this.sticks.move(id, x, y, pl) }
  touchUp(id, x, y, pl) { this.sticks.up(id, pl) }

  tick(dt) {
    const f = this.field
    this.left -= dt
    this.spawnAt -= dt
    this.grumpAt -= dt
    if (this.spawnAt <= 0) {
      this.spawnAt = 0.9
      const roll = Math.random(), mine = Math.max(...this.pts)
      this.spawn(KINDS[roll < 0.4 ? 0 : roll < 0.7 ? 1 : roll < 0.9 || mine < 10 ? 2 : 3])
    }
    if (this.grumpAt <= 0) {
      this.grumpAt = 12
      this.spawn({ size: 9, r: 40, pts: 0, color: '#8A6FD8', grump: true })
      this.pop('Watch out, big grump!', { size: 26, hold: 0.5 })
    }
    if (this.jellies.length < 2 && Math.random() < dt * 0.25) for (const pl of PLAYERS) {
      const p = this.sp(this.W * (0.2 + Math.random() * 0.6), -20, pl)
      this.jellies.push({ x: p.x, y: p.y, vy: pl ? 26 : -26, phase: Math.random() * 6 })
    }
    for (const s of this.school) {
      s.phase += dt
      s.x += s.vx * dt
      s.y += Math.sin(s.phase * 2) * 12 * dt
    }
    this.school = this.school.filter(s => s.x > f.x - 60 && s.x < f.x + f.w + 60)
    for (const j of this.jellies) {
      j.phase += dt
      j.y += j.vy * dt * (0.6 + Math.max(0, Math.sin(j.phase * 3)))
    }
    this.jellies = this.jellies.filter(j => j.y > f.y - 40 && j.y < f.y + f.h + 40)
    for (const pl of PLAYERS) {
      const p = this.fish[pl], r = radius(this.pts[pl]), v = p.stun > 0 ? { x: 0, y: 0 } : this.sticks.vec(pl)
      const top = 260 - r * 1.6
      p.vx += (v.x * top - p.vx) * Math.min(1, dt * 4)
      p.vy += (v.y * top - p.vy) * Math.min(1, dt * 4)
      p.x = Math.max(f.x + r, Math.min(f.x + f.w - r, p.x + p.vx * dt))
      p.y = Math.max(f.y + r, Math.min(f.y + f.h - r, p.y + p.vy * dt))
      if (Math.hypot(p.vx, p.vy) > 20) {
        const want = Math.atan2(p.vy, p.vx), d = Math.atan2(Math.sin(want - p.angle), Math.cos(want - p.angle))
        p.angle += d * Math.min(1, dt * 10)
      }
      p.gulp = Math.max(0, p.gulp - dt * 4)
      p.safe = Math.max(0, p.safe - dt)
      p.stun = Math.max(0, p.stun - dt)
      // The mouth is at the front, so fish are eaten head first.
      const mouth = { x: p.x + Math.cos(p.angle) * r * 0.7, y: p.y + Math.sin(p.angle) * r * 0.7 }
      for (const s of [...this.school]) {
        const d = Math.hypot(s.x - p.x, s.y - p.y)
        if (d > r + s.r * 0.8) continue
        if (!s.grump && r > s.r * 1.05 && Math.hypot(s.x - mouth.x, s.y - mouth.y) < r * 0.9 + s.r * 0.5) {
          this.school.splice(this.school.indexOf(s), 1)
          this.gain(pl, s.pts, s)
          p.gulp = 1
        } else if (s.grump && p.safe <= 0) {
          this.hurt(pl, GRUMP, 'Chomped!', s)
          s.gulp = 1
        }
      }
      for (const j of this.jellies) if (p.safe <= 0 && Math.hypot(j.x - p.x, j.y - p.y) < r + 14) {
        this.hurt(pl, JELLY, 'Zap!', j)
        p.stun = 0.6
      }
    }
    // Two players: the clearly bigger one bites.
    const [a, b] = this.fish, ra = radius(this.pts[0]), rb = radius(this.pts[1]), d = Math.hypot(a.x - b.x, a.y - b.y)
    if (d < ra + rb - 6) {
      const big = ra > rb * 1.12 ? 0 : rb > ra * 1.12 ? 1 : null
      if (big !== null && this.fish[other(big)].safe <= 0 && this.pts[other(big)] > 0) {
        const n = Math.min(BITE, this.pts[other(big)])
        this.pts[other(big)] -= n
        this.gain(big, n, this.fish[other(big)], 'Bite!')
        this.fish[big].gulp = 1
        this.hurt(other(big), 0, null, this.fish[big])
      } else {
        // Same size: they bounce apart.
        const nx = (b.x - a.x) / (d || 1), ny = (b.y - a.y) / (d || 1)
        a.vx -= nx * 160
        a.vy -= ny * 160
        b.vx += nx * 160
        b.vy += ny * 160
        if (!this.boing || this.time - this.boing > 0.3) {
          sfx('tap')
          this.boing = this.time
        }
      }
    }
    const top = this.pts.findIndex(n => n >= GOAL)
    if (top >= 0) {
      this.pop('Biggest fish!', { players: [top], size: 40, color: C.yellow, hold: 1 })
      return this.finish(top)
    }
    if (this.left <= 0) {
      const w = leader(this.pts)
      if (w !== null) this.pop('Biggest fish!', { players: [w], size: 40, color: C.yellow, hold: 1 })
      this.finish(w)
    }
  }

  gain(pl, n, at, word = null) {
    this.pts[pl] = Math.min(GOAL, this.pts[pl] + n)
    this.puff(at.x, at.y, '#DFF6FF', 8, 5)
    sfx(word ? 'cheer' : 'pop')
    buzz(word ? 30 : 8)
    if (word) {
      this.joy = { pl, t: this.time, x: at.x, y: at.y }
      this.pop(word, { players: [pl], size: 36, color: C.yellow, hold: 0.3 })
    }
  }

  hurt(pl, n, word, from) {
    const p = this.fish[pl], d = Math.hypot(p.x - from.x, p.y - from.y) || 1
    this.pts[pl] = Math.max(0, this.pts[pl] - n)
    p.safe = SAFE
    p.vx = ((p.x - from.x) / d) * 420
    p.vy = ((p.y - from.y) / d) * 420
    this.shake(4)
    buzz(40)
    sfx('hit')
    if (word) this.pop(n ? `${word} −${n}` : word, { players: [pl], size: 32, color: C.red, hold: 0.3 })
  }

  draw(ctx) {
    const t = this.time
    for (const b of this.bubbles) {
      const y = b.y - ((t * (14 + b.r * 6)) % this.field.h)
      circle(ctx, b.x + Math.sin(t + b.r) * 4, y < this.field.y ? y + this.field.h : y, b.r)
      ctx.strokeStyle = 'rgba(255,255,255,0.55)'
      ctx.lineWidth = 1.5
      ctx.stroke()
    }
    for (const j of this.jellies) {
      const pulse = 1 + Math.sin(j.phase * 6) * 0.08
      ctx.save()
      ctx.translate(j.x, j.y)
      if (j.vy > 0) ctx.rotate(Math.PI)
      ctx.lineWidth = 3
      ctx.lineCap = 'round'
      ctx.strokeStyle = '#E58BD8'
      for (let k = -2; k <= 2; k++) {
        ctx.beginPath()
        ctx.moveTo(k * 5, 2)
        ctx.quadraticCurveTo(k * 5 + Math.sin(j.phase * 5 + k) * 6, 14, k * 5, 26)
        ctx.stroke()
      }
      ctx.beginPath()
      ctx.ellipse(0, 0, 16 * pulse, 13 / pulse, 0, Math.PI, 0)
      ctx.closePath()
      ctx.fillStyle = '#FFB3EC'
      ctx.fill()
      ctx.strokeStyle = C.ink
      ctx.stroke()
      ctx.restore()
    }
    for (const s of this.school) {
      s.gulp = Math.max(0, (s.gulp ?? 0) - 0.05)
      fish(ctx, s.x, s.y, s.r, s.color, s.vx > 0 ? 0 : Math.PI, { blink: (t + s.phase) % 3.5 > 3.38, mood: s.grump ? 'grump' : 'happy', teeth: s.grump, gulp: s.grump ? 0.3 + s.gulp * 0.7 : 0 })
    }
    for (const pl of PLAYERS) {
      const p = this.fish[pl], r = radius(this.pts[pl])
      if (p.safe > 0 && Math.floor(t * 12) % 2) continue
      const big = this.pts[pl] > this.pts[other(pl)] && radius(this.pts[pl]) > radius(this.pts[other(pl)]) * 1.12
      if (big) {
        circle(ctx, p.x, p.y, r * 1.45 + Math.sin(t * 6) * 2)
        ctx.strokeStyle = 'rgba(255,225,77,0.7)'
        ctx.lineWidth = 4
        ctx.stroke()
      }
      fish(ctx, p.x, p.y, r, PLAYER_COLOR[pl], p.angle, { gulp: Math.max(p.gulp, 0.15 + Math.sin(t * 5) * 0.1), blink: (t + pl) % 3.9 > 3.78, mood: p.stun > 0 || (this.over && this.won === other(pl)) ? 'sad' : 'happy', teeth: big })
    }
    this.sticks.draw(ctx)
    this.drawScore(ctx, this.pts, 30, 26)
    this.drawClock(ctx, this.left, DURATION, this.W - 24, 30)
  }
}
