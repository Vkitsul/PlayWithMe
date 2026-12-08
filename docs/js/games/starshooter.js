// Star Shooter: slide to steer the little ship; it fires on its own. Big meteors break into smaller ones, a star
// gives a triple shot for a while. Three hearts.

import { buzz, sfx } from '../engine.js'
import { C, blob, circle, seg } from '../draw.js'
import { Solo } from '../solo.js'

const FIRE = 0.17, SHOT = 760, SIZES = [0, 13, 21, 32], HEARTS = 3

export class StarShooter extends Solo {
  get countdown() { return true }
  get hint() { return 'Slide to steer · the ship fires on its own' }

  build() {
    const a = this.area
    this.ship = { x: this.w / 2, y: a.y + a.h - 70 }
    this.aim = null
    this.shots = []
    this.rocks = []
    this.stars = []
    this.score = 0
    this.hearts = HEARTS
    this.safe = 0
    this.triple = 0
    this.reload = 0
    this.spawnIn = 0.6
    this.dead = false
  }

  drawStatic(ctx) { this.backdrop(ctx, 'space') }

  rock(x, y, size, vx = (Math.random() - 0.5) * 80) {
    const lvl = Math.min(1, this.elapsed / 90)
    this.rocks.push({ x, y, size, r: SIZES[size], hp: size * 2, vx, vy: 60 + Math.random() * 50 + lvl * 90, spin: (Math.random() - 0.5) * 3, a: 0, hit: -9 })
  }

  touchDown(id, x) { this.aim = { id, dx: this.ship.x - x } }
  touchMove(id, x) {
    if (this.aim?.id === id) this.ship.x = Math.max(this.area.x + 20, Math.min(this.area.x + this.area.w - 20, x + this.aim.dx))
  }
  touchUp(id) { if (this.aim?.id === id) this.aim = null }

  tick(dt) {
    if (this.dead) return
    const a = this.area, s = this.ship
    this.safe -= dt
    this.triple -= dt
    this.reload -= dt
    if (this.reload <= 0) {
      this.reload = FIRE
      for (const vx of this.triple > 0 ? [-160, 0, 160] : [0]) this.shots.push({ x: s.x, y: s.y - 22, vx })
    }
    this.spawnIn -= dt
    if (this.spawnIn <= 0) {
      const lvl = Math.min(1, this.elapsed / 90)
      this.spawnIn = 1.3 - lvl * 0.7 + Math.random() * 0.4
      this.rock(a.x + 30 + Math.random() * (a.w - 60), a.y - 40, Math.random() < 0.45 ? 3 : Math.random() < 0.6 ? 2 : 1)
    }
    for (const sh of this.shots) {
      sh.x += sh.vx * dt
      sh.y -= SHOT * dt
    }
    for (const r of this.rocks) {
      r.x += r.vx * dt
      r.y += r.vy * dt
      r.a += r.spin * dt
      if (r.x < a.x + r.r || r.x > a.x + a.w - r.r) r.vx = -r.vx
    }
    for (const st of this.stars) st.y += 110 * dt
    // Shots against meteors.
    for (const sh of this.shots) for (const r of this.rocks) {
      if (sh.gone || r.hp <= 0 || Math.hypot(sh.x - r.x, sh.y - r.y) > r.r + 4) continue
      sh.gone = true
      r.hp--
      r.hit = this.time
      if (r.hp <= 0) this.smash(r)
    }
    this.shots = this.shots.filter(sh => !sh.gone && sh.y > a.y - 20)
    this.rocks = this.rocks.filter(r => r.hp > 0 && r.y < a.y + a.h + 60)
    this.stars = this.stars.filter(st => {
      if (Math.hypot(st.x - s.x, st.y - s.y) < 34) {
        this.triple = 6
        this.say('Triple shot!', s.x, s.y - 60, { size: 24, color: C.yellow, hold: 0.2 })
        sfx('cheer')
        return false
      }
      return st.y < a.y + a.h + 30
    })
    // Meteors against the ship.
    if (this.safe <= 0) for (const r of this.rocks) if (Math.hypot(r.x - s.x, r.y - s.y) < r.r + 16) {
      r.hp = 0
      this.hurt()
      break
    }
  }

  smash(r) {
    const points = [0, 30, 20, 10][r.size]
    this.score += points
    this.bumpHud()
    this.puff(r.x, r.y, '#B8A6C9', 6 + r.size * 3, 4 + r.size * 2)
    sfx(r.size > 1 ? 'hit' : 'pop')
    if (r.size > 1) for (const k of [-1, 1]) this.rock(r.x + k * r.r * 0.5, r.y, r.size - 1, k * (70 + Math.random() * 60))
    if (r.size === 3 && Math.random() < 0.18) this.stars.push({ x: r.x, y: r.y })
  }

  hurt() {
    this.hearts--
    this.safe = 1.5
    this.shake(6)
    sfx('boom')
    buzz(40)
    if (this.hearts > 0) return
    this.dead = true
    this.stopped = this.time
    this.say('Game over', this.w / 2, this.h / 2, { size: 40, hold: 0.6 })
    this.after(1.4, () => this.finish(this.score))
  }

  draw(ctx) {
    const t = this.time, s = this.ship
    for (const st of this.stars) {
      ctx.save()
      ctx.translate(st.x, st.y)
      ctx.rotate(t * 2)
      ctx.beginPath()
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5 - Math.PI / 2, d = i % 2 ? 7 : 16
        ctx.lineTo(Math.cos(a) * d, Math.sin(a) * d)
      }
      ctx.closePath()
      ctx.fillStyle = C.yellow
      ctx.fill()
      ctx.lineWidth = 3
      ctx.strokeStyle = C.ink
      ctx.stroke()
      ctx.restore()
    }
    for (const r of this.rocks) {
      ctx.save()
      ctx.translate(r.x, r.y)
      ctx.rotate(r.a)
      ctx.beginPath()
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2, d = r.r * (0.85 + 0.15 * Math.sin(i * 2.7 + r.size))
        ctx.lineTo(Math.cos(a) * d, Math.sin(a) * d)
      }
      ctx.closePath()
      ctx.fillStyle = this.time - r.hit < 0.06 ? '#FFFFFF' : '#B8A6C9'
      ctx.fill()
      ctx.lineWidth = 3.5
      ctx.strokeStyle = C.ink
      ctx.stroke()
      circle(ctx, r.r * 0.3, -r.r * 0.2, r.r * 0.22)
      ctx.fillStyle = '#8E7BA6'
      ctx.fill()
      ctx.restore()
    }
    for (const sh of this.shots) seg(ctx, sh.x, sh.y, sh.x - sh.vx * 0.02, sh.y + 14, this.triple > 0 ? C.yellow : '#7FF0FF', 5)
    // The ship: a saucer with the blob in its dome; it blinks while it cannot be hurt.
    if (!(this.safe > 0 && Math.floor(t * 12) % 2) && !this.dead) {
      ctx.beginPath()
      ctx.ellipse(s.x, s.y + 6, 30, 11, 0, 0, Math.PI * 2)
      ctx.fillStyle = '#FF8F3A'
      ctx.fill()
      ctx.lineWidth = 3.5
      ctx.strokeStyle = C.ink
      ctx.stroke()
      blob(ctx, s.x, s.y - 6, 15, C.blue, { blink: t % 3.4 > 3.28 })
      seg(ctx, s.x - 18, s.y + 14, s.x - 24, s.y + 24 + Math.sin(t * 30) * 3, '#FFC93D', 5)
      seg(ctx, s.x + 18, s.y + 14, s.x + 24, s.y + 24 + Math.cos(t * 30) * 3, '#FFC93D', 5)
    }
    for (let k = 0; k < HEARTS; k++) {
      const x = this.area.x + this.area.w - 24 - k * 30, y = this.area.y + this.area.h - 24, z = 11
      ctx.beginPath()
      ctx.moveTo(x, y + z * 0.9)
      ctx.bezierCurveTo(x - z * 1.4, y - z * 0.1, x - z * 0.6, y - z * 1.2, x, y - z * 0.45)
      ctx.bezierCurveTo(x + z * 0.6, y - z * 1.2, x + z * 1.4, y - z * 0.1, x, y + z * 0.9)
      ctx.fillStyle = k < this.hearts ? '#FF5A6B' : 'rgba(255,255,255,0.25)'
      ctx.fill()
      ctx.lineWidth = 3
      ctx.strokeStyle = C.ink
      ctx.stroke()
    }
    this.drawHud(ctx, this.score, { extra: this.triple > 0 ? ['TRIPLE', `${Math.ceil(this.triple)}`] : null })
  }
}
