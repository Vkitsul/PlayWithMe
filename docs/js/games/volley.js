// Beach Volley: run to where the ball comes down and it is hit back by itself, towards where you are pushing. Close
// to the net, pushing forward smashes it. First to 7.

import { Scene, PLAYERS, other, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, seg, circle } from '../draw.js'
import { View3D, ball, blob, puck, canvasTexture } from '../three-kit.js'
import { Sticks } from '../stick.js'

const WIN = 7, R = 27, BALL_R = 16, SPEED = 300, REACH = 46, HIT_Z = 64
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))

export class BeachVolley extends Scene {
  get hint() { return 'Drag to run under the ball · push where you want it to go' }
  get crowd() { return [[44, this.W]] }

  build() {
    this.sticks = new Sticks()
    this.score = [0, 0]
    this.p = PLAYERS.map(pl => ({ ...this.sp(this.W / 2, this.H * 0.45, pl), vx: 0, vy: 0, jump: -9 }))
    this.rally = 0
    this.ball = null
    this.server = Math.random() < 0.5 ? 0 : 1
  }

  begin() { this.serve() }

  serve() {
    const to = this.sp(this.W / 2, this.H * 0.5, this.server)
    this.rally = 0
    this.ball = { from: to, to, z0: 250, peak: 0, t0: this.time, dur: 1.1, last: null, pl: this.server, ...to, z: 250 }
  }

  drawStatic(ctx) {
    const f = this.field
    ctx.fillStyle = '#F7D994'
    ctx.fillRect(0, 0, this.w, this.h)
    for (let i = 0; i < 60; i++) {
      ctx.beginPath()
      ctx.ellipse((i * 97) % this.w, (i * 173) % this.h, 16 + (i % 5) * 5, 3.5, 0.2, 0, Math.PI * 2)
      ctx.fillStyle = i % 2 ? 'rgba(200,150,70,0.16)' : 'rgba(255,255,255,0.28)'
      ctx.fill()
    }
    // The sea laps at both long sides.
    for (const s of [0, 1]) {
      ctx.save()
      if (s) {
        ctx.translate(this.w, this.h)
        ctx.rotate(Math.PI)
      }
      for (const [wide, fill] of [[17, '#FFF6DF'], [12, '#8FE0E6'], [6, '#4FC3D9']]) {
        ctx.beginPath()
        ctx.moveTo(0, 0)
        for (let y = 0; y <= this.h + 10; y += 10) ctx.lineTo(wide + Math.sin(y * 0.06) * 4, y)
        ctx.lineTo(0, this.h)
        ctx.fillStyle = fill
        ctx.fill()
      }
      ctx.restore()
    }
    box(ctx, f.x + 10, f.y + 2, f.w - 20, f.h - 4, 'rgba(255,255,255,0.14)', { stroke: '#FFFFFF', line: 5, r: 6 })
    for (const pl of PLAYERS) this.local(ctx, pl, () => {
      seg(ctx, 10, this.H * 0.62, this.W - 10, this.H * 0.62, PLAYER_COLOR[pl], 3)
      box(ctx, 12, 4, this.W - 24, this.H - 6, ['rgba(62,139,255,0.10)', 'rgba(255,90,107,0.10)'][pl], { r: 4 })
    })
  }

  build3D() {
    const v = new View3D(this)
    const map = canvasTexture(256, 128, (c, w, h) => ['#FF5A6B', '#FFFDF7', '#FFC93D', '#FFFDF7', '#3E8BFF', '#FFFDF7'].forEach((fill, i) => {
      c.fillStyle = fill
      c.fillRect((i * w) / 6, 0, w / 6 + 1, h)
    }))
    this.ball3 = v.add(ball('#FFFFFF', BALL_R, map))
    this.trail3 = v.trail('#FFFFFF', BALL_R)
    this.blobs3 = PLAYERS.map(pl => v.add(blob(PLAYER_COLOR[pl], R, this.angle(pl))))
    const y = this.midY, a = this.field.x - 2, b = this.field.x + this.W + 2
    for (const x of [a, b]) v.add(v.at(puck('#C98A4B', 8, 62), { x, y }))
    v.wall('#FFFDF7', { x: a, y }, { x: b, y }, 5, 50)
    v.wall('#FFC93D', { x: a, y }, { x: b, y }, 8, 7).position.y = 46
    return v
  }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), b = this.ball, t = this.time
    for (const pl of PLAYERS) {
      const p = this.p[pl], m = this.blobs3[pl], k = (t - p.jump) / 0.35
      v.at(m, p, k < 1 ? Math.sin(k * Math.PI) * 34 : 0)
      if (b) m.look(b.x - p.x, b.y - p.y)
    }
    this.ball3.visible = !!b
    if (b) {
      v.at(this.ball3, b, b.z)
      this.ball3.body.rotation.set(t * 5, t * 3, 0)
      this.trail3(b, b.z, b.last !== null)
    }
    v.draw(ctx)
    if (b && !b.down) {
      // Where it will come down, closing in.
      const k = clamp((t - b.t0) / b.dur, 0, 1)
      ctx.globalAlpha = 0.85
      circle(ctx, b.to.x, b.to.y, 12 + 34 * (1 - k))
      ctx.lineWidth = 4
      ctx.strokeStyle = PLAYER_COLOR[b.pl]
      ctx.setLineDash([8, 6])
      ctx.stroke()
      ctx.setLineDash([])
      circle(ctx, b.to.x, b.to.y, 5)
      ctx.fillStyle = PLAYER_COLOR[b.pl]
      ctx.fill()
      ctx.globalAlpha = 1
    }
    this.drawScore(ctx, this.score, 24, 26)
    this.sticks.draw(ctx)
  }

  touchDown(id, x, y, pl) { this.sticks.down(id, x, y, pl) }
  touchMove(id, x, y, pl) { this.sticks.move(id, x, y, pl) }
  touchUp(id, x, y, pl) { this.sticks.up(id, pl) }

  /** A player's stick as seen by them: x to their right, y towards the net. */
  push(pl) {
    const s = this.sticks.vec(pl)
    return pl ? { x: -s.x, y: s.y } : { x: s.x, y: -s.y }
  }

  tick(dt) {
    for (const pl of PLAYERS) {
      const p = this.p[pl], s = this.sticks.vec(pl), l = Math.max(1, Math.hypot(s.x, s.y)), k = Math.min(1, dt * 14)
      p.vx += ((s.x / l) * SPEED - p.vx) * k
      p.vy += ((s.y / l) * SPEED - p.vy) * k
      const q = this.lp(p.x + p.vx * dt, p.y + p.vy * dt, pl)
      Object.assign(p, this.sp(clamp(q.x, R, this.W - R), clamp(q.y, R * 0.7, this.H - R * 0.8), pl))
    }
    const b = this.ball
    if (!b || b.down) return
    const k = Math.min(1, (this.time - b.t0) / b.dur)
    b.x = b.from.x + (b.to.x - b.from.x) * k
    b.y = b.from.y + (b.to.y - b.from.y) * k
    b.z = b.z0 * (1 - k) + b.peak * 4 * k * (1 - k)
    const p = this.p[b.pl]
    if (k > 0.5 && b.z < HIT_Z && Math.hypot(p.x - b.x, p.y - b.y) < REACH) return this.hit(b.pl)
    if (k >= 1) this.land()
  }

  hit(pl) {
    const b = this.ball, s = this.push(pl), me = this.lp(this.p[pl].x, this.p[pl].y, pl), near = me.y > this.H * 0.62
    const smash = near && s.y > 0.45
    const x = clamp(me.x + s.x * this.W * 0.8 + (Math.random() - 0.5) * 46, 34, this.W - 34)
    const deep = clamp(0.52 + s.y * 0.36 + (Math.random() - 0.5) * 0.14, 0.16, 0.9)
    this.rally++
    this.p[pl].jump = this.time
    const dur = Math.max(0.5, 1.25 - this.rally * 0.055) * (smash ? 0.68 : 1)
    this.ball = { from: { x: b.x, y: b.y }, to: this.sp(x, this.H * (1 + deep), pl), z0: b.z, peak: smash ? 42 : 130, t0: this.time, dur, last: pl, pl: other(pl), x: b.x, y: b.y, z: b.z }
    this.spark(b.x, b.y, smash ? 1 : 0.5, smash ? C.yellow : undefined)
    sfx(smash ? 'big' : 'hit')
    if (smash) {
      this.pop('Smash!', { players: [pl], at: { x: this.W / 2, y: this.H * 0.8 }, size: 32, color: C.yellow, hold: 0.2 })
      this.shake(4)
    }
    buzz(smash ? 28 : 14)
  }

  land() {
    const b = this.ball, winner = other(b.pl)
    b.down = true
    b.z = 0
    this.score[winner]++
    this.puff(b.x, b.y, '#FFE9B8', 13, 8)
    sfx('splat')
    this.confetti(b.x, b.y, [PLAYER_COLOR[winner], C.white, C.yellow], 24)
    this.pop(this.rally > 7 ? 'What a rally!' : 'Point!', { players: [winner], size: this.rally > 7 ? 34 : 46, color: C.yellow })
    buzz(35)
    if (this.score[winner] >= WIN) return this.finish(winner)
    this.server = winner
    this.after(1.2, () => this.serve())
  }
}
