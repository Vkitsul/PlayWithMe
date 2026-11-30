// Each player bowls on their own lane at the same time. Touch to place the ball, flick towards the pins.

import { Scene, PLAYERS, Flick, leader, buzz } from '../engine.js'
import { C, PLAYER_COLOR, disc, shine, box, seg, label, circle } from '../draw.js'
import { speed } from '../physics.js'
import { BowlingRules } from '../rules.js'

const WALL = 1, BALL = 2, PIN = 4
const BALL_R = 15, PIN_R = 8.5, GUTTER = 16, SPAWN_Y = 46
const ROWS = [0, 1, 1, 2, 2, 2, 3, 3, 3, 3], COLS = [0, 0, 1, 0, 1, 2, 0, 1, 2, 3]

export class Bowling extends Scene {
  get hint() { return `Touch to aim · flick to bowl · ${BowlingRules.frames} frames` }

  /** Rows of 1, 2, 3, 4 pins with the head pin nearest the bowler (local coordinates). */
  pinHome(i) {
    const spacing = PIN_R * 2.9
    return { x: this.cx + (COLS[i] - ROWS[i] / 2) * spacing, y: this.H - 28 - (3 - ROWS[i]) * spacing * 0.87 }
  }

  build() {
    const { W, H } = this
    this.laneW = Math.min(W * 0.56, 230)
    this.cx = W / 2
    const left = this.cx - this.laneW / 2
    this.lanes = PLAYERS.map(pl => {
      const l = {
        pl, frame: 0, roll: 0, first: 0, total: 0, totalFx: { scale: 1 }, marks: Array(BowlingRules.frames).fill(''),
        standing: new Set([...Array(10).keys()]), flick: new Flick(), rollTime: 0, ballAlpha: 1, ballScale: 1,
        rolling: false, waiting: false, done: false, needsRack: false, inGutter: false, ballGone: false,
        // Tuned with a sweep of rolls: strikes need a straight roll near the head pin.
        ball: this.world.body({ r: BALL_R, m: 4, e: 0.2, damping: 0.12, cat: BALL, mask: WALL | PIN }),
        pins: [...Array(10).keys()].map(i => {
          const h = this.pinHome(i), p = this.sp(h.x, h.y, pl)
          return this.world.body({ ...p, r: PIN_R, m: 1, e: 0.55, damping: 5, cat: PIN, mask: WALL | BALL | PIN, alpha: 1, scale: 1, rot: 0 })
        }),
      }
      // Outer gutter walls keep pins and ball in the lane area.
      this.wall(left - GUTTER, -this.field.y, left - GUTTER, H, pl, WALL)
      this.wall(left + this.laneW + GUTTER, -this.field.y, left + this.laneW + GUTTER, H, pl, WALL)
      this.resetBall(l)
      return l
    })
    this.world.seg(this.field.x, this.midY, this.field.x + W, this.midY, WALL)
  }

  drawStatic(ctx) {
    const { W, H, laneW, field: f } = this
    const left = this.cx - laneW / 2, bottom = -f.y
    ctx.fillStyle = '#2B2D4F'
    ctx.fillRect(0, 0, this.w, this.h)
    for (const pl of PLAYERS) {
      this.local(ctx, pl, () => {
        box(ctx, left - GUTTER, bottom, laneW + GUTTER * 2, H - bottom, '#7C86A2', { stroke: C.ink, line: 3 })
        box(ctx, left, bottom, laneW, H - bottom, C.wood, { stroke: C.ink, line: 3 })
        for (let x = left + 14; x < left + laneW - 4; x += 14) seg(ctx, x, bottom, x, H, 'rgba(217,168,102,0.6)', 1.5)
        box(ctx, left, H - 118, laneW, 118, '#F8DDB0')
        box(ctx, left - GUTTER, H - 12, laneW + GUTTER * 2, 12, C.ink)
        seg(ctx, left, 76, left + laneW, 76, PLAYER_COLOR[pl], 4)
        ctx.fillStyle = PLAYER_COLOR[pl]
        for (let i = 0; i < 5; i++) {
          const ax = left + (laneW * (i + 1)) / 6, ay = 130 + Math.abs(i - 2) * 10
          ctx.beginPath()
          ctx.moveTo(ax, ay + 9)
          ctx.lineTo(ax - 6, ay - 5)
          ctx.lineTo(ax + 6, ay - 5)
          ctx.fill()
        }
        const boxX = left + laneW + GUTTER + (left - GUTTER) / 2
        for (let i = 0; i < BowlingRules.frames; i++) {
          box(ctx, boxX - 20, 24 + i * 40, 40, 32, 'rgba(255,255,255,0.12)', { stroke: 'rgba(255,255,255,0.5)', line: 2, r: 8 })
        }
      })
      const cap = this.sp((left - GUTTER) / 2, 104, pl)
      label(ctx, 'SCORE', cap.x, cap.y, 13, { outline: null, angle: this.angle(pl) })
    }
  }

  draw(ctx) {
    const left = this.cx - this.laneW / 2
    const sideW = left - GUTTER
    for (const l of this.lanes) {
      const angle = this.angle(l.pl)
      for (const pin of l.pins) {
        if (pin.alpha <= 0.01) continue
        ctx.save()
        ctx.globalAlpha = pin.alpha
        ctx.translate(pin.x, pin.y)
        ctx.rotate(pin.rot)
        ctx.scale(pin.scale, pin.scale)
        disc(ctx, 0, 0, PIN_R, C.white, 2.5)
        circle(ctx, 0, 0, PIN_R * 0.45)
        ctx.strokeStyle = C.red
        ctx.lineWidth = 2.5
        ctx.stroke()
        ctx.restore()
      }
      const b = l.ball
      ctx.save()
      ctx.globalAlpha = l.ballAlpha
      ctx.translate(b.x, b.y)
      ctx.scale(l.ballScale, l.ballScale)
      disc(ctx, 0, 0, BALL_R, PLAYER_COLOR[l.pl], 3)
      shine(ctx, 0, 0, BALL_R)
      ctx.fillStyle = C.ink
      for (const [hx, hy] of [[-4.5, -4], [4.5, -4], [0, 3.5]]) {
        circle(ctx, hx, hy, 2.4)
        ctx.fill()
      }
      ctx.restore()
      const t = this.sp(sideW / 2, 70, l.pl)
      label(ctx, String(l.total), t.x, t.y, 40, { fill: PLAYER_COLOR[l.pl], angle, scale: l.totalFx.scale })
      const boxX = left + this.laneW + GUTTER + sideW / 2
      l.marks.forEach((m, i) => {
        if (!m) return
        const p = this.sp(boxX, 40 + i * 40, l.pl)
        label(ctx, m, p.x, p.y, 20, { angle })
      })
    }
  }

  busy(l) { return l.rolling || l.waiting || l.done }

  touchDown(id, x, y, pl, t) {
    const l = this.lanes[pl]
    if (this.busy(l)) return
    const local = this.lp(x, y, pl)
    const half = this.laneW / 2 - BALL_R
    Object.assign(l.ball, this.sp(Math.max(this.cx - half, Math.min(this.cx + half, local.x)), SPAWN_Y, pl))
    l.flick.reset()
    l.flick.add(local, t)
  }

  touchMove(id, x, y, pl, t) { this.lanes[pl].flick.add(this.lp(x, y, pl), t) }

  touchUp(id, x, y, pl, t) {
    const l = this.lanes[pl]
    if (this.busy(l)) return
    l.flick.add(this.lp(x, y, pl), t)
    const v = l.flick.velocity
    if (v.y < 150) return
    let sx = Math.max(-v.y * 0.45, Math.min(v.y * 0.45, v.x)) * 0.75, sy = v.y * 0.75
    const s = Math.hypot(sx, sy), k = Math.min(1100, Math.max(450, s)) / s
    const vel = this.sv(sx * k, sy * k, pl)
    Object.assign(l.ball, { vx: vel.x, vy: vel.y })
    l.rolling = true
    l.rollTime = 0
    buzz(15)
  }

  knocked(l, i) {
    const p = this.lp(l.pins[i].x, l.pins[i].y, l.pl), h = this.pinHome(i)
    return Math.hypot(p.x - h.x, p.y - h.y) > PIN_R * 1.5
  }

  tick(dt) {
    for (const l of this.lanes) {
      if (!l.rolling) continue
      l.rollTime += dt
      const b = l.ball
      const p = this.lp(b.x, b.y, l.pl)
      if (!l.inGutter && Math.abs(p.x - this.cx) > this.laneW / 2) {
        l.inGutter = true
        b.mask = 0
        this.tween(l, 'ballScale', 0.85, 0.1)
      }
      if (l.inGutter) {
        const side = p.x < this.cx ? -1 : 1
        const forward = Math.max(Math.abs(b.vy), 300)
        Object.assign(b, this.sp(this.cx + side * (this.laneW / 2 + GUTTER / 2), p.y, l.pl))
        const v = this.sv(0, forward, l.pl)
        b.vx = v.x
        b.vy = v.y
      }
      if (!l.ballGone && p.y > this.H - 14 - BALL_R) {
        l.ballGone = true
        b.vx = b.vy = 0
        b.mask = 0
        this.tween(l, 'ballAlpha', 0, 0.15)
      }
      for (const i of l.standing) if (this.knocked(l, i)) l.pins[i].alpha = 0.75
      const ballStopped = l.ballGone || speed(b) < 20
      const pinsStill = [...l.standing].every(i => speed(l.pins[i]) < 8)
      if ((ballStopped && pinsStill && l.rollTime > 0.6) || l.rollTime > 5) this.settle(l)
    }
  }

  settle(l) {
    l.rolling = false
    l.waiting = true
    const down = [...l.standing].filter(i => this.knocked(l, i))
    for (const i of down) {
      const pin = l.pins[i]
      pin.on = false
      pin.vx = pin.vy = 0
      this.tween(pin, 'scale', 0.2, 0.3)
      this.tween(pin, 'alpha', 0, 0.3)
      this.tween(pin, 'rot', 2, 0.3)
      l.standing.delete(i)
    }
    for (const i of l.standing) {
      const h = this.pinHome(i)
      Object.assign(l.pins[i], this.sp(h.x, h.y, l.pl), { vx: 0, vy: 0, alpha: 1 })
    }
    const count = down.length
    if (l.roll === 0) {
      l.first = count
      if (count === 10) this.endFrame(l, 0)
      else {
        l.roll = 1
        this.pop(count === 0 ? 'Gutter!' : String(count), { players: [l.pl], size: 42 })
      }
    } else this.endFrame(l, count)
    this.after(l.needsRack ? 0.8 : 0.4, () => {
      if (l.needsRack) this.resetPins(l)
      this.resetBall(l)
    })
  }

  endFrame(l, second) {
    const pl = l.pl
    const points = BowlingRules.frameScore(l.first, second)
    const mark = BowlingRules.mark(l.first, second)
    l.total += points
    this.bump(l.totalFx)
    l.marks[l.frame] = mark
    const deck = this.sp(this.cx, this.H - 70, pl)
    if (mark === 'X') {
      this.pop('STRIKE!', { players: [pl], size: 50, color: C.yellow })
      this.confetti(deck.x, deck.y, [PLAYER_COLOR[pl], C.white, C.yellow], 44)
      buzz(50)
    } else if (mark === '/') {
      this.pop('SPARE!', { players: [pl], size: 46, color: C.yellow })
      this.confetti(deck.x, deck.y, [PLAYER_COLOR[pl], C.white])
      buzz(40)
    } else this.pop(`+${points}`, { players: [pl], size: 42 })
    l.frame++
    l.roll = 0
    if (l.frame === BowlingRules.frames) {
      l.done = true
      if (this.lanes.every(x => x.done)) this.finish(leader(this.lanes.map(x => x.total)))
      else this.pop('Done! Waiting…', { players: [pl], at: { x: this.W / 2, y: this.H * 0.3 }, size: 26, hold: 1.5 })
      return
    }
    l.needsRack = true
  }

  resetPins(l) {
    l.needsRack = false
    l.standing = new Set([...Array(10).keys()])
    l.pins.forEach((pin, i) => {
      const h = this.pinHome(i)
      Object.assign(pin, this.sp(h.x, h.y, l.pl), { vx: 0, vy: 0, on: true, scale: 1, rot: 0, alpha: 0 })
      this.tween(pin, 'alpha', 1, 0.2)
    })
  }

  resetBall(l) {
    if (l.done) return
    l.waiting = false
    l.inGutter = false
    l.ballGone = false
    Object.assign(l.ball, this.sp(this.cx, SPAWN_Y, l.pl), { vx: 0, vy: 0, mask: WALL | PIN })
    l.ballAlpha = 1
    l.ballScale = 1
  }
}
