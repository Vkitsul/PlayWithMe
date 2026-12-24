// Peg Drop: slide along the top to aim, let go to drop a ball through the pegs. It lands in a cup worth points;
// golden pegs it bumps on the way add a bonus. Ten balls; the slow mover at the bottom doubles a cup.

import { buzz, sfx } from '../engine.js'
import { C, box, disc, label, seg, shine } from '../draw.js'
import { Solo } from '../solo.js'

const BALLS = 10, R = 10, PEG = 6, G = 900, CUPS = [10, 30, 50, 100, 50, 30, 10], PEG_CAT = 2, BALL_CAT = 1

export class PegDrop extends Solo {
  get hint() { return 'Slide to aim · let go to drop' }

  build() {
    const a = this.area, w = this.world
    this.top = a.y + 40
    this.cupY = a.y + a.h - 70
    this.left = BALLS
    this.score = 0
    this.balls = []
    this.aim = this.w / 2
    const x0 = a.x + 8, x1 = a.x + a.w - 8
    w.seg(x0, a.y, x0, this.cupY + 60)
    w.seg(x1, a.y, x1, this.cupY + 60)
    w.seg(x0, this.cupY + 60, x1, this.cupY + 60)
    // Staggered rows of pegs, a few of them golden.
    this.pegs = []
    const rows = 9, gap = (x1 - x0) / 7
    for (let r = 0; r < rows; r++) {
      const y = this.top + 50 + r * ((this.cupY - this.top - 90) / (rows - 1)), off = r % 2 ? gap / 2 : 0
      for (let x = x0 + gap / 2 + off; x < x1 - 8; x += gap) {
        const b = w.body({ x, y, r: PEG, m: Infinity, e: 0.5, cat: PEG_CAT, mask: BALL_CAT })
        b.gold = Math.random() < 0.12
        this.pegs.push(b)
      }
    }
    this.cupW = (x1 - x0) / CUPS.length
    this.x0 = x0
    for (let k = 1; k < CUPS.length; k++) w.seg(x0 + k * this.cupW, this.cupY, x0 + k * this.cupW, this.cupY + 60)
  }

  drawStatic(ctx) {
    this.backdrop(ctx, 'carnival')
    const a = this.area
    box(ctx, a.x + 4, a.y - 4, a.w - 8, this.cupY + 68 - a.y, 'rgba(36,33,59,0.55)', { stroke: C.ink, line: 4, r: 18 })
  }

  touchDown(id, x) {
    if (!this.left || this.stopped !== undefined) return
    this.drag = id
    this.aim = Math.max(this.x0 + R + 2, Math.min(this.x0 + this.cupW * CUPS.length - R - 2, x))
  }

  touchMove(id, x) { if (this.drag === id) this.touchDown(id, x) }

  touchUp(id) {
    if (this.drag !== id || !this.left) return
    this.drag = null
    this.left--
    const b = this.world.body({ x: this.aim + (Math.random() - 0.5) * 2, y: this.top, r: R, m: 1, e: 0.45, cat: BALL_CAT, mask: PEG_CAT | BALL_CAT })
    b.bonus = 0
    this.balls.push(b)
    sfx('tap')
  }

  impact(x, y, speed, a, b) {
    super.impact(x, y, speed, a, b)
    const peg = a?.m === Infinity ? a : b?.m === Infinity ? b : null, ball = peg === a ? b : a
    if (!peg || !ball || speed < 60) return
    peg.flash = this.time
    if (peg.gold && ball.bonus !== undefined && this.time - (peg.paid ?? -9) > 0.3) {
      peg.paid = this.time
      ball.bonus += 5
      this.score += 5
      this.bumpHud()
      sfx('pop')
    } else sfx('tick')
  }

  /** Which cup is doubled: it slides along the bottom. */
  get doubled() { return Math.floor(((Math.sin(this.time * 0.6) + 1) / 2) * CUPS.length * 0.999) }

  tick(dt) {
    for (const b of this.balls) {
      ;(b.path ??= []).push({ x: b.x, y: b.y })
      if (b.path.length > 9) b.path.shift()
      b.vy += G * dt
      const s = Math.hypot(b.vx, b.vy)
      if (s > 900) {
        b.vx *= 900 / s
        b.vy *= 900 / s
      }
    }
    for (const b of this.balls) {
      if (b.y < this.cupY + 30 || b.done) continue
      b.done = true
      b.on = false
      const k = Math.max(0, Math.min(CUPS.length - 1, Math.floor((b.x - this.x0) / this.cupW))), x2 = k === this.doubled ? 2 : 1, gain = CUPS[k] * x2
      this.score += gain
      this.bumpHud()
      this.confetti(b.x, this.cupY + 20, [C.yellow, C.white, '#FF7FA8'], gain >= 100 ? 24 : 10)
      this.say(x2 > 1 ? `×2! +${gain}` : `+${gain}`, b.x, this.cupY - 20, { size: gain >= 100 ? 30 : 22, color: C.yellow, hold: 0.2 })
      sfx(gain >= 100 ? 'cheer' : 'pop')
      buzz(10)
    }
    this.balls = this.balls.filter(b => !b.done)
    if (!this.left && !this.balls.length && this.stopped === undefined) {
      this.stopped = this.time
      this.after(1, () => this.finish(this.score))
    }
  }

  /** A striped rubber ball that turns as it goes. */
  ball(ctx, x, y, a) {
    disc(ctx, x, y, R, '#FF5A8A', 3, false)
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(a)
    box(ctx, -R + 1.5, -2.5, R * 2 - 3, 5, C.white, { r: 2.5 })
    ctx.restore()
    shine(ctx, x, y, R)
  }

  draw(ctx) {
    const t = this.time, x0 = this.x0
    for (const p of this.pegs) {
      const lit = t - (p.flash ?? -9) < 0.15
      const glow = Math.max(0, 1 - (t - (p.flash ?? -9)) / 0.4)
      if (glow) disc(ctx, p.x, p.y, PEG + 12 * glow, `rgba(255,236,150,${glow * 0.45})`, 0, false)
      disc(ctx, p.x + 1.5, p.y + 4, PEG, 'rgba(10,8,40,0.4)', 0, false)
      disc(ctx, p.x, p.y, PEG + (lit ? 2 : 0.5), p.gold ? '#FFC93D' : lit ? C.white : '#C9C2E8', 2.5, false)
      disc(ctx, p.x - 2, p.y - 2, 1.8, C.white, 0, false)
    }
    CUPS.forEach((v, k) => {
      const x = x0 + k * this.cupW, dbl = k === this.doubled
      box(ctx, x + 3, this.cupY + 5, this.cupW - 6, 58, C.ink, { r: 8 })
      box(ctx, x + 3, this.cupY, this.cupW - 6, 58, dbl ? '#FF7FA8' : v >= 100 ? '#FFC93D' : '#7A6FB8', { stroke: C.ink, line: 3, r: 8 })
      // Each cup is dark inside, with a bright rim.
      box(ctx, x + 8, this.cupY + 5, this.cupW - 16, 7, 'rgba(20,14,50,0.45)', { r: 3.5 })
      label(ctx, `${v}`, x + this.cupW / 2, this.cupY + 22, v >= 100 ? 15 : 17, { fill: C.white })
      if (dbl) label(ctx, '×2', x + this.cupW / 2, this.cupY + 44, 13, { fill: C.yellow })
    })
    for (const b of this.balls) {
      b.path?.forEach((p, k) => disc(ctx, p.x, p.y, R * (0.3 + k * 0.06), `rgba(255,150,190,${k * 0.05})`, 0, false))
      this.ball(ctx, b.x, b.y, b.x * 0.09)
    }
    if (this.left && this.stopped === undefined) {
      // A little cart on a rail holds the next ball.
      const held = this.drag !== null && this.drag !== undefined
      seg(ctx, x0 + 6, this.top - 21, x0 + this.cupW * CUPS.length - 6, this.top - 21, C.ink, 8)
      seg(ctx, x0 + 6, this.top - 21, x0 + this.cupW * CUPS.length - 6, this.top - 21, '#C9C2E8', 3.5)
      for (const s of [-1, 1]) { seg(ctx, this.aim + s * 9, this.top - 18, this.aim + s * 13, this.top + 3, C.ink, 8); seg(ctx, this.aim + s * 9, this.top - 18, this.aim + s * 13, this.top + 3, held ? C.yellow : '#FF9A5C', 4) }
      box(ctx, this.aim - 16, this.top - 29, 32, 15, held ? C.yellow : '#FF9A5C', { stroke: C.ink, line: 3, r: 6 })
      this.ball(ctx, this.aim, this.top, 0)
      label(ctx, '▼', this.aim, this.top + 24, 14, { alpha: 0.6 + 0.4 * Math.sin(t * 6) })
    }
    this.drawHud(ctx, this.score, { extra: ['BALLS', `${this.left}`] })
  }
}
