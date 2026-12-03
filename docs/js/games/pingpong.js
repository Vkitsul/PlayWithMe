// Ping Pong: slide your paddle along your edge and send the ball past the other one. First to 7.
// Where the ball meets the paddle sets its angle, and every hit makes it a little faster.

import { Scene, PLAYERS, other, buzz } from '../engine.js'
import { C, PLAYER_COLOR, box, seg } from '../draw.js'
import { THREE, View3D, ball, block, outline, toon } from '../three-kit.js'

const WIN = 7, PAD_W = 92, PAD_H = 14, PAD_Y = 46, BALL_R = 8, SERVE = 380, MAX = 1100

export class PingPong extends Scene {
  get hint() { return `Slide your paddle · first to ${WIN}` }
  get crowd() { return [[44, this.W]] }

  build() {
    this.paddles = PLAYERS.map(() => ({ x: this.W / 2, id: null, squash: 1 }))
    this.score = [0, 0]
    this.ball = { ...this.sp(this.W / 2, this.H, 0), vx: 0, vy: 0, live: false }
  }

  begin() { this.serve(Math.random() < 0.5 ? 0 : 1) }

  /** The ball starts in the middle and heads for `pl`. */
  serve(pl) {
    const b = this.ball, a = (Math.random() - 0.5) * 0.9
    Object.assign(b, this.sp(this.W / 2, this.H, 0))
    const v = this.sv(Math.sin(a) * SERVE, -Math.cos(a) * SERVE, pl)
    b.vx = v.x
    b.vy = v.y
    b.live = true
  }

  drawStatic(ctx) {
    const f = this.field
    this.ground(ctx, 'dojo')
    box(ctx, f.x - 5, f.y - 2, f.w + 10, f.h + 10, 'rgba(36,33,59,0.3)', { r: 10 })
    box(ctx, f.x - 5, f.y - 5, f.w + 10, f.h + 10, C.ink, { r: 10 })
    box(ctx, f.x, f.y, f.w, f.h, '#2F7FC0', { r: 6 })
    for (const pl of PLAYERS) this.local(ctx, pl, () => {
      const g = ctx.createLinearGradient(0, 0, 0, this.H)
      g.addColorStop(0, 'rgba(255,255,255,0.22)')
      g.addColorStop(1, 'rgba(20,50,120,0.14)')
      ctx.fillStyle = g
      ctx.fillRect(0, 0, this.W, this.H)
      for (const [x, w] of [[this.W * 0.16, 34], [this.W * 0.3, 14]]) {
        ctx.beginPath()
        ctx.moveTo(x, 0)
        ctx.lineTo(x + w, 0)
        ctx.lineTo(x + w + this.H * 0.4, this.H)
        ctx.lineTo(x + this.H * 0.4, this.H)
        ctx.fillStyle = 'rgba(255,255,255,0.07)'
        ctx.fill()
      }
      box(ctx, this.W * 0.2, 5, this.W * 0.6, 5, PLAYER_COLOR[pl], { r: 3 })
    })
    box(ctx, f.x + 1, f.y + 1, f.w - 2, f.h - 2, null, { stroke: C.white, line: 4, r: 6 })
    seg(ctx, f.x + f.w / 2, f.y, f.x + f.w / 2, f.y + f.h, 'rgba(255,255,255,0.6)', 2)
    // The net across the middle.
    box(ctx, f.x - 6, this.midY - 4, f.w + 12, 8, C.white, { stroke: C.ink, line: 2.5, r: 3 })
    for (let x = f.x + 6; x < f.x + f.w; x += 12) seg(ctx, x, this.midY - 3, x, this.midY + 3, 'rgba(36,33,59,0.35)', 1.5)
  }

  /** A bat lying on its edge: wide rubber, a wooden rim and a handle towards its player. */
  racket(pl) {
    const g = new THREE.Group(), part = (geo, color, y, z, grow) => {
      const m = outline(new THREE.Mesh(geo, toon(color)), grow)
      m.position.set(0, y, z)
      m.castShadow = true
      g.add(m)
      return m
    }
    const oval = (w, d, h) => {
      const geo = new THREE.CylinderGeometry(1, 1, h, 40)
      geo.scale(w / 2, 1, d / 2)
      return geo
    }
    part(new THREE.BoxGeometry(15, 10, 30), '#C98A55', 8, 24, [1.22, 1.2, 1.08])
    part(oval(PAD_W, PAD_H + 22, 8), '#E8B878', 8, 8, [1.05, 1.2, 1.12])
    part(oval(PAD_W - 8, PAD_H + 14, 4), PLAYER_COLOR[pl], 13, 8, [1, 1, 1])
    const gleam = new THREE.Mesh(oval(PAD_W * 0.4, 5, 1), new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.5 }))
    gleam.position.set(-PAD_W * 0.16, 16, 2)
    g.add(gleam)
    g.rotation.y = this.angle(pl)
    return g
  }

  build3D() {
    const v = new View3D(this)
    v.add(v.at(block('#FFFFFF', this.W + 12, 16, 6), { x: this.field.x + this.W / 2, y: this.midY }))
    for (const k of [-1, 1]) v.add(v.at(block('#3B3F5C', 10, 26, 14), { x: this.field.x + this.W / 2 + k * (this.W / 2 + 4), y: this.midY }))
    this.paddles3 = PLAYERS.map(pl => v.add(this.racket(pl)))
    this.ball3 = v.add(ball('#FFF6E0', BALL_R))
    this.trail3 = v.trail('#FFE27A', BALL_R)
    return v
  }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), b = this.ball
    PLAYERS.forEach(pl => {
      const p = this.paddles[pl], m = this.paddles3[pl]
      v.at(m, this.sp(p.x, PAD_Y, pl))
      m.scale.set(2 - p.squash, 1, p.squash)
    })
    // The ball hops a little as it crosses the table.
    v.at(this.ball3, b, Math.abs(Math.sin((b.y - this.midY) / 70)) * 14)
    this.trail3(b, Math.abs(Math.sin((b.y - this.midY) / 70)) * 14)
    v.draw(ctx)
    this.drawScore(ctx, this.score, this.H - 44, 22, this.W - 44)
  }

  touchDown(id, x, y, pl) {
    this.paddles[pl].id = id
    this.touchMove(id, x, y, pl)
  }

  touchMove(id, x, y, pl) {
    const p = this.paddles[pl]
    if (p.id !== id) return
    p.x = Math.max(PAD_W / 2, Math.min(this.W - PAD_W / 2, this.lp(x, y, pl).x))
  }

  touchUp(id, x, y, pl) {
    if (this.paddles[pl].id === id) this.paddles[pl].id = null
  }

  tick(dt) {
    const b = this.ball
    if (!b.live) return
    b.x += b.vx * dt
    b.y += b.vy * dt
    const left = this.field.x + BALL_R, right = this.field.x + this.W - BALL_R
    if (b.x < left || b.x > right) {
      b.x = Math.max(left, Math.min(right, b.x))
      b.vx = -b.vx
    }
    for (const pl of PLAYERS) {
      const l = this.lp(b.x, b.y, pl), v = this.sv(b.vx, b.vy, pl), p = this.paddles[pl]
      const face = PAD_Y + PAD_H / 2
      if (v.y < 0 && l.y - BALL_R <= face && l.y >= PAD_Y - PAD_H && Math.abs(l.x - p.x) <= PAD_W / 2 + BALL_R) {
        // The farther from the paddle's middle, the sharper the angle.
        const off = Math.max(-1, Math.min(1, (l.x - p.x) / (PAD_W / 2)))
        const speed = Math.min(Math.hypot(b.vx, b.vy) * 1.06, MAX), a = off * 1.0
        const nv = this.sv(Math.sin(a) * speed, Math.cos(a) * speed, pl)
        b.vx = nv.x
        b.vy = nv.y
        Object.assign(b, this.sp(l.x, face + BALL_R, pl), { vx: b.vx, vy: b.vy })
        p.squash = 0.6
        this.tween(p, 'squash', 1, 0.2)
        this.spark(b.x, b.y, 0.4 + 0.6 * (speed / MAX))
        buzz(12)
      }
      if (l.y < -BALL_R * 2) this.point(other(pl))
    }
  }

  point(pl) {
    const b = this.ball
    b.live = false
    this.score[pl]++
    this.pop('Point!', { players: [pl], size: 40, color: C.yellow, hold: 0.4 })
    buzz(30)
    if (this.score[pl] >= WIN) return this.finish(pl)
    this.after(1, () => this.serve(other(pl)))
  }
}
