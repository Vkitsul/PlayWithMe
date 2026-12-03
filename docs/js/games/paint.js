// Paint Party: drive your blob over the floor; every step paints it your color. After 40 seconds the
// bigger area wins. A paint can in the middle doubles your brush for a while.

import { Scene, PLAYERS, other, leader, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, label } from '../draw.js'
import { View3D, blob, puck, topSticker } from '../three-kit.js'
import { clampSpeed } from '../physics.js'
import { Sticks } from '../stick.js'

const DURATION = 40, R = 22, SPEED = 250, CELL = 10, BRUSH = 25, BIG = 44, BOOST = 4, CAN_EVERY = 7

export class PaintParty extends Scene {
  get hint() { return 'Drag to run · paint more floor than your rival' }

  build() {
    const f = this.field
    this.sticks = new Sticks()
    this.timeLeft = DURATION
    this.blobs = PLAYERS.map(pl => this.world.body({ ...this.sp(this.W / 2, this.H * 0.3, pl), r: R, m: 1, e: 1.1, damping: 5 }))
    for (const [a, b, c, d] of [[0, 0, 1, 0], [1, 0, 1, 1], [1, 1, 0, 1], [0, 1, 0, 0]]) this.world.seg(f.x + a * f.w, f.y + b * f.h, f.x + c * f.w, f.y + d * f.h)
    this.cols = Math.floor(f.w / CELL)
    this.rows = Math.floor(f.h / CELL)
    this.grid = new Int8Array(this.cols * this.rows).fill(-1)
    this.count = [0, 0]
    this.boost = [0, 0]
    this.can = null
    this.canAt = CAN_EVERY
    // Paint lives on its own canvas so old strokes never have to be drawn again.
    this.paintLayer = document.createElement('canvas')
    this.paintLayer.width = f.w * 2
    this.paintLayer.height = f.h * 2
    this.pctx = this.paintLayer.getContext('2d')
    this.pctx.scale(2, 2)
  }

  drawStatic(ctx) {
    const f = this.field
    ctx.fillStyle = '#5B5F97'
    ctx.fillRect(0, 0, this.w, this.h)
    box(ctx, f.x - 5, f.y - 5, f.w + 10, f.h + 10, '#FBF4E6', { stroke: C.ink, line: 5, r: 16 })
    ctx.fillStyle = 'rgba(36,33,59,0.05)'
    for (let x = 0, i = 0; x < f.w; x += 40, i++) for (let y = (i % 2) * 40; y < f.h; y += 80) ctx.fillRect(f.x + x, f.y + y, Math.min(40, f.w - x), Math.min(40, f.h - y))
  }

  build3D() {
    const v = new View3D(this, { floor: false })
    this.blobs3 = PLAYERS.map(pl => v.add(blob(PLAYER_COLOR[pl], R, this.angle(pl))))
    this.can3 = v.add(puck(C.yellow, 17, 26, topSticker(C.yellow, '★', '#FFFFFF')))
    return v
  }

  draw(ctx) {
    const f = this.field, v = (this.v3 ??= this.build3D())
    ctx.save()
    ctx.beginPath()
    ctx.roundRect(f.x, f.y, f.w, f.h, 12)
    ctx.clip()
    ctx.drawImage(this.paintLayer, f.x, f.y, f.w, f.h)
    ctx.restore()
    this.can3.visible = !!this.can
    if (this.can) {
      v.at(this.can3, this.can, 4 + Math.sin(this.time * 5) * 4)
      this.can3.rotation.y = this.time * 2
    }
    for (const pl of PLAYERS) {
      const b = this.blobs[pl], o = this.blobs[other(pl)], m = this.blobs3[pl]
      // A little hop while running, bigger with the big brush.
      const run = Math.hypot(b.vx, b.vy) / SPEED
      v.at(m, b, Math.abs(Math.sin(this.time * 13)) * 9 * Math.min(1, run))
      m.scale.setScalar(this.boost[pl] > 0 ? 1.25 + Math.sin(this.time * 14) * 0.05 : 1)
      m.look(o.x - b.x, o.y - b.y)
    }
    v.draw(ctx)
    this.sticks.draw(ctx)
    const all = this.grid.length
    for (const pl of PLAYERS) {
      // Both shares on one bar in each player's margin.
      const p = this.sp(this.W / 2 + 22, -this.field.y / 2, pl), w = this.W - 110, share = this.count[pl] / all, theirs = this.count[other(pl)] / all
      ctx.save()
      ctx.translate(p.x, p.y)
      ctx.rotate(this.angle(pl))
      box(ctx, -w / 2, -8, w, 16, '#FFFFFF', { r: 8 })
      box(ctx, -w / 2, -8, Math.max(16, w * share), 16, PLAYER_COLOR[pl], { r: 8 })
      box(ctx, w / 2 - Math.max(16, w * theirs), -8, Math.max(16, w * theirs), 16, PLAYER_COLOR[other(pl)], { r: 8 })
      box(ctx, -w / 2, -8, w, 16, null, { stroke: C.ink, line: 3, r: 8 })
      ctx.restore()
      const t = this.sp(this.W - 24, this.H - 26, pl)
      label(ctx, String(Math.max(0, Math.ceil(this.timeLeft))), t.x, t.y, 30, { angle: this.angle(pl), fill: this.timeLeft < 10 ? C.yellow : C.white })
    }
  }

  touchDown(id, x, y, pl) { this.sticks.down(id, x, y, pl) }
  touchMove(id, x, y, pl) { this.sticks.move(id, x, y, pl) }
  touchUp(id, x, y, pl) { this.sticks.up(id, pl) }

  tick(dt) {
    this.timeLeft -= dt
    for (const pl of PLAYERS) {
      const b = this.blobs[pl], v = this.sticks.vec(pl)
      b.vx += v.x * SPEED * 6 * dt
      b.vy += v.y * SPEED * 6 * dt
      clampSpeed(b, SPEED)
      this.boost[pl] = Math.max(0, this.boost[pl] - dt)
      this.splash(pl, b, this.boost[pl] > 0 ? BIG : BRUSH)
    }
    this.canAt -= dt
    if (!this.can && this.canAt <= 0) this.can = { x: this.field.x + this.W * (0.15 + Math.random() * 0.7), y: this.midY }
    if (this.can) {
      const near = PLAYERS.filter(pl => Math.hypot(this.blobs[pl].x - this.can.x, this.blobs[pl].y - this.can.y) < R + 18)
      if (near.length) {
        for (const pl of near) {
          this.boost[pl] = BOOST
          this.pop('Big brush!', { players: [pl], size: 32, color: C.yellow, hold: 0.4 })
        }
        this.confetti(this.can.x, this.can.y, near.map(pl => PLAYER_COLOR[pl]), 16)
        buzz(25)
        this.can = null
        this.canAt = CAN_EVERY
      }
    }
    if (this.timeLeft <= 0) {
      for (const pl of PLAYERS) this.pop(`${Math.round((this.count[pl] / this.grid.length) * 100)}%`, { players: [pl], size: 64, color: PLAYER_COLOR[pl], hold: 1 })
      this.finish(leader(this.count))
    }
  }

  /** Paints a disc under player `pl`, on the picture and on the score grid. */
  splash(pl, at, r) {
    const f = this.field, x = at.x - f.x, y = at.y - f.y, c = this.pctx
    c.fillStyle = PLAYER_COLOR[pl]
    c.beginPath()
    c.arc(x, y, r, 0, Math.PI * 2)
    // Loose drops around the brush make the edges look hand painted.
    if (Math.random() < 0.3) {
      const a = Math.random() * Math.PI * 2, d = r + 3 + Math.random() * 6, dr = 2 + Math.random() * 3
      c.moveTo(x + Math.cos(a) * d + dr, y + Math.sin(a) * d)
      c.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, dr, 0, Math.PI * 2)
    }
    c.fill()
    let fresh = 0
    for (let row = Math.max(0, Math.floor((y - r) / CELL)); row <= Math.min(this.rows - 1, (y + r) / CELL); row++) {
      for (let col = Math.max(0, Math.floor((x - r) / CELL)); col <= Math.min(this.cols - 1, (x + r) / CELL); col++) {
        if (Math.hypot((col + 0.5) * CELL - x, (row + 0.5) * CELL - y) > r) continue
        const i = row * this.cols + col, was = this.grid[i]
        if (was === pl) continue
        if (was >= 0) this.count[was]--
        this.count[pl]++
        this.grid[i] = pl
        fresh++
      }
    }
    if (fresh > 6) sfx('splat')
  }
}
