// Jungle Swing: both swing along the same vines. Tap to let go and fly to the next one; miss it and you fall into the
// river. First across.

import { Scene, PLAYERS, other, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, label } from '../draw.js'
import { View3D, blob } from '../three-kit.js'

const VINES = 16, G = 950, R = 21, SWING = 1.02, CATCH = 25, WATER = 46, WET = 0.9

export class JungleSwing extends Scene {
  get hint() { return 'Tap to let go · grab the next vine' }

  build() {
    this.top = this.H - 8
    this.vines = []
    let x = 90
    for (let i = 0; i < VINES; i++) {
      this.vines.push({ x, l: this.H * (0.5 + Math.random() * 0.1), phase: Math.random() * 6 })
      x += 178 + Math.random() * 34
    }
    this.end = x - 20
    this.p = PLAYERS.map(() => ({ ...this.hang(0), cam: 0, best: 0, wet: -9, done: null }))
    this.running = false
    this.score = [0, 0]
  }

  hang(i) { return { vine: i, a: -SWING, w: 0, l: this.vines[i].l, x: 0, y: 0, vx: 0, vy: 0, fly: false, from: -1, freeAt: -9 } }

  begin() { this.running = true }

  drawStatic(ctx) {
    this.ground(ctx, 'jungle')
    for (const pl of PLAYERS) this.local(ctx, pl, () => {
      const g = ctx.createLinearGradient(0, this.H, 0, WATER)
      g.addColorStop(0, '#2E8F6B')
      g.addColorStop(1, '#A9E8B8')
      ctx.fillStyle = g
      ctx.fillRect(-14, WATER, this.W + 28, this.H - WATER + 4)
    })
  }

  /** The vine as it hangs now for a player, as the angle of its line. */
  lean(pl, i) {
    const p = this.p[pl]
    if (!p.fly && p.vine === i && this.time - p.wet > WET) return p.a
    return Math.sin(this.time * 1.5 + this.vines[i].phase) * 0.1 + (p.from === i ? p.back ?? 0 : 0)
  }

  build3D() {
    const v = new View3D(this, { floor: false })
    this.blobs3 = PLAYERS.map(pl => v.add(blob(PLAYER_COLOR[pl], R, this.angle(pl))))
    return v
  }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), t = this.time
    for (const pl of PLAYERS) this.scene2(ctx, pl, t)
    PLAYERS.forEach(pl => {
      const p = this.p[pl], m = this.blobs3[pl], s = this.sp(p.x - p.cam, p.y, pl)
      m.visible = p.x - p.cam > -R && p.x - p.cam < this.W + R && t - p.wet > 0.15
      m.look(p.fly ? this.sv(p.vx, p.vy, pl).x : pl ? -1 : 1, p.fly ? this.sv(p.vx, p.vy, pl).y : 0)
      m.face.rotation.z = 0
      m.scale.setScalar(this.over && this.won === pl ? 1 + Math.abs(Math.sin(t * 9)) * 0.15 : 1)
      v.at(m, s, 6)
    })
    v.draw(ctx)
    box(ctx, -10, this.midY - 9, this.w + 20, 18, '#4A7A35', { stroke: C.ink, line: 4 })
    for (const pl of PLAYERS) {
      const p = this.p[pl], w = this.W - 96, a = this.sp(48, 20, pl), b = this.sp(48 + w, 20, pl)
      const bar = (k, width, c) => {
        ctx.beginPath()
        ctx.moveTo(a.x, a.y)
        ctx.lineTo(a.x + (b.x - a.x) * k, a.y)
        ctx.lineCap = 'round'
        ctx.lineWidth = width
        ctx.strokeStyle = c
        ctx.stroke()
      }
      bar(1, 14, C.ink)
      bar(1, 8, '#FFFDF7')
      for (const who of [other(pl), pl]) {
        const k = Math.max(0, Math.min(1, (this.p[who].x - this.vines[0].x) / (this.end - this.vines[0].x))), x = a.x + (b.x - a.x) * k
        circle(ctx, x, a.y, who === pl ? 11 : 8)
        ctx.fillStyle = PLAYER_COLOR[who]
        ctx.fill()
        ctx.lineWidth = 3.5
        ctx.strokeStyle = C.ink
        ctx.stroke()
      }
      label(ctx, '🏁', b.x + (b.x > a.x ? 24 : -24), b.y, 18, { angle: this.angle(pl), outline: null })
    }
  }

  scene2(ctx, pl, t) {
    const p = this.p[pl], cam = p.cam
    this.local(ctx, pl, () => {
      ctx.beginPath()
      ctx.rect(-14, -this.field.y, this.W + 28, this.H + this.field.y)
      ctx.clip()
      // Far trees slide by slowly, near ones faster.
      for (const [speed, color, w, gap] of [[0.2, 'rgba(46,120,90,0.5)', 46, 150], [0.45, 'rgba(34,96,70,0.6)', 30, 210]]) for (let i = -1; i < 5; i++) {
        const x = i * gap - ((cam * speed) % gap)
        box(ctx, x, WATER, w, this.H, color)
        circle(ctx, x + w / 2, this.H - 30, w * 1.5)
        ctx.fillStyle = color
        ctx.fill()
      }
      // The river.
      ctx.beginPath()
      ctx.moveTo(-42, -this.field.y - 40)
      for (let x = -42; x <= this.W + 42; x += 12) ctx.lineTo(x, WATER + Math.sin((x + cam) * 0.03 + t * 2.2) * 5)
      ctx.lineTo(this.W + 42, -this.field.y - 40)
      ctx.closePath()
      ctx.fillStyle = '#3FB4E0'
      ctx.fill()
      ctx.lineWidth = 4
      ctx.strokeStyle = C.ink
      ctx.stroke()
      for (let i = 0; i < 5; i++) {
        const x = ((i * 113 - cam * 0.9) % (this.W + 60) + this.W + 60) % (this.W + 60) - 30
        ctx.beginPath()
        ctx.moveTo(x, WATER - 18 - (i % 3) * 14)
        ctx.lineTo(x + 26, WATER - 18 - (i % 3) * 14)
        ctx.lineWidth = 4
        ctx.lineCap = 'round'
        ctx.strokeStyle = 'rgba(255,255,255,0.5)'
        ctx.stroke()
      }
      // The platform at the end.
      const ex = this.end - cam
      box(ctx, ex - 36, -this.field.y, 600, this.H * 0.36 + this.field.y, '#8A5A33', { stroke: C.ink, line: 5, r: 14 })
      box(ctx, ex - 42, this.H * 0.36 - 14, 620, 20, '#6CBF52', { stroke: C.ink, line: 5, r: 10 })
      for (let i = 0; i < 12; i++) for (let j = 0; j < 2; j++) box(ctx, ex - 20 + j * 12, this.H * 0.36 + 10 + i * 12, 12, 12, (i + j) % 2 ? C.ink : '#FFFDF7')
      // The branch and its vines.
      box(ctx, -20, this.top - 10, this.W + 40, 30, '#6B4423', { stroke: C.ink, line: 4 })
      this.vines.forEach((vine, i) => {
        const x = vine.x - cam
        if (x < -260 || x > this.W + 260) return
        const a = this.lean(pl, i), own = !p.fly && p.vine === i
        ctx.beginPath()
        ctx.moveTo(x, this.top)
        for (let k = 1; k <= 12; k++) {
          const u = k / 12, bend = own ? 0 : Math.sin(u * 3 + t * 2 + i) * 5 * u
          ctx.lineTo(x + Math.sin(a) * vine.l * u + bend, this.top - Math.cos(a) * vine.l * u)
        }
        ctx.lineCap = ctx.lineJoin = 'round'
        for (const [w, c] of [[11, C.ink], [6, '#5DA83F']]) {
          ctx.lineWidth = w
          ctx.strokeStyle = c
          ctx.stroke()
        }
        for (let k = 2; k < 12; k += 3) {
          const u = k / 12, lx = x + Math.sin(a) * vine.l * u, ly = this.top - Math.cos(a) * vine.l * u
          ctx.save()
          ctx.translate(lx, ly)
          ctx.rotate((k % 2 ? 1 : -1) * 0.8 - a)
          ctx.beginPath()
          ctx.ellipse(k % 2 ? 12 : -12, 0, 11, 5.5, 0, 0, Math.PI * 2)
          ctx.fillStyle = '#8FD65A'
          ctx.fill()
          ctx.lineWidth = 3
          ctx.strokeStyle = C.ink
          ctx.stroke()
          ctx.restore()
        }
      })
      for (let i = -1; i < 8; i++) {
        const x = i * 64 - (cam % 64)
        ctx.beginPath()
        ctx.ellipse(x, this.top + 6, 44, 20, 0, 0, Math.PI * 2)
        ctx.fillStyle = i % 2 ? '#3F9C4A' : '#4FB457'
        ctx.fill()
        ctx.lineWidth = 3.5
        ctx.strokeStyle = C.ink
        ctx.stroke()
      }
    })
  }

  touchDown(id, x, y, pl) {
    const p = this.p[pl]
    if (!this.running || this.over || p.fly || p.done || this.time - p.wet < WET) return
    const v = p.w * p.l
    Object.assign(p, { fly: true, from: p.vine, vx: Math.cos(p.a) * v, vy: Math.sin(p.a) * v, back: p.a, freeAt: this.time })
    sfx('shoot')
    buzz(9)
  }

  tick(dt) {
    const t = this.time
    for (const pl of PLAYERS) {
      const p = this.p[pl]
      if (p.back) p.back *= Math.exp(-3 * dt)
      if (p.done) {
        p.x += Math.max(0, this.end + 40 - p.x) * Math.min(1, dt * 4)
        p.y = this.H * 0.36 + R + 4 + Math.abs(Math.sin(t * 8)) * 14
      } else if (t - p.wet < WET) {
        // Waiting to climb out on the last vine.
      } else if (p.fly) this.flying(pl, p, dt)
      else this.swing(p, dt)
      const want = Math.max(0, p.x - this.W * 0.36)
      p.cam += (want - p.cam) * Math.min(1, dt * 5)
    }
  }

  swing(p, dt) {
    const vine = this.vines[p.vine]
    if (this.running) {
      p.l += (vine.l - p.l) * Math.min(1, dt * 1.6)
      p.w += (-(G / p.l) * Math.sin(p.a)) * dt
      // A little push at every swing keeps it going at the same height.
      const energy = 0.5 * p.w * p.w + (G / p.l) * (1 - Math.cos(p.a)), want = (G / p.l) * (1 - Math.cos(SWING))
      p.w += Math.sign(p.w || 1) * Math.max(-1.6, Math.min(1.6, (want - energy) * 0.4)) * dt
      p.a += p.w * dt
    }
    p.x = vine.x + Math.sin(p.a) * p.l
    p.y = this.top - Math.cos(p.a) * p.l
  }

  flying(pl, p, dt) {
    const t = this.time
    p.vy -= G * dt
    p.x += p.vx * dt
    p.y += p.vy * dt
    if (p.x > this.end - 34 && p.y < this.H * 0.36 + R && p.y > this.H * 0.2) {
      p.done = t
      p.fly = false
      this.score[pl]++
      const q = this.sp(p.x - p.cam, p.y, pl)
      this.confetti(q.x, q.y, [PLAYER_COLOR[pl], C.yellow, C.white], 40)
      buzz(35)
      return this.finish(pl)
    }
    this.vines.forEach((vine, i) => {
      if (!p.fly || (i === p.from && t - p.freeAt < 0.45)) return
      const a = this.lean(pl, i), dx = p.x - vine.x, dy = this.top - p.y, along = dx * Math.sin(a) + dy * Math.cos(a), off = Math.abs(dx * Math.cos(a) - dy * Math.sin(a))
      if (off > CATCH || along > vine.l + 14 || along < 60) return
      const l = Math.max(70, Math.hypot(dx, dy)), angle = Math.atan2(dx, dy)
      Object.assign(p, { fly: false, vine: i, l, a: angle, w: Math.max(-4, Math.min(4, (p.vx * Math.cos(angle) + p.vy * Math.sin(angle)) / l)) })
      if (i > p.best) {
        p.best = i
        sfx('note' + (i % 4))
      } else sfx('tap')
      const q = this.sp(p.x - p.cam, p.y, pl)
      this.spark(q.x, q.y, 0.5, '#8FD65A')
      buzz(12)
    })
    if (!p.fly || p.y > WATER - 6) return
    const q = this.sp(p.x - p.cam, WATER, pl)
    this.puff(q.x, q.y, '#CFF2FF', 14, 12)
    sfx('splash')
    buzz(26)
    this.pop('Splash!', { players: [pl], at: { x: this.W / 2, y: this.H * 0.5 }, size: 36, color: C.red, hold: 0.2 })
    Object.assign(p, this.hang(p.from), { wet: t, fly: false })
    p.a = -0.8
    p.x = this.vines[p.vine].x + Math.sin(p.a) * p.l
    p.y = this.top - Math.cos(p.a) * p.l
  }
}
