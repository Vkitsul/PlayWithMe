// Bubble Shooter: drag to aim, let go to shoot. Three or more alike pop, and whatever hangs from them falls.
// Every few shots the ceiling brings a new row; the run ends when the bubbles reach the line.

import { buzz, sfx } from '../engine.js'
import { C, box, circle, disc, shine, seg } from '../draw.js'
import { Solo, face } from '../solo.js'

const COLS = 9, COLORS = ['#FF5A6B', '#FFC93D', '#4FB4FF', '#6CCB5F', '#B98CFF'], EVERY = 7, START_ROWS = 6

export class BubbleShooter extends Solo {
  get hint() { return 'Drag to aim, let go to shoot · three alike pop' }

  build() {
    const a = this.area
    // Sized by height too, so a wide screen still fits the starting rows with room to play.
    this.r = Math.floor(Math.min((a.w - 8) / (COLS * 2), a.h / 22))
    this.left = Math.round(this.w / 2 - this.r * COLS)
    this.right = this.left + this.r * COLS * 2
    this.top = a.y + 4
    this.dy = this.r * Math.sqrt(3)
    this.gun = { x: this.w / 2, y: a.y + a.h - this.r * 2.2 }
    this.line = this.gun.y - this.r * 2.6
    this.rows = Math.floor((this.line - this.top) / this.dy) + 2
    this.grid = Array.from({ length: this.rows }, () => Array(COLS).fill(null))
    this.parity = 0
    for (let r = 0; r < START_ROWS; r++) for (let c = 0; c < this.cols(r); c++) this.grid[r][c] = { color: Math.floor(Math.random() * COLORS.length), at: 0 }
    this.score = 0
    this.shots = 0
    this.falling = []
    this.load = [this.pick(), this.pick()]
    this.aim = null
    this.ball = null
  }

  odd(r) { return (r + this.parity) % 2 === 1 }
  cols(r) { return this.odd(r) ? COLS - 1 : COLS }
  pos(r, c) { return { x: this.left + this.r + (c + (this.odd(r) ? 0.5 : 0)) * this.r * 2, y: this.top + this.r + r * this.dy } }

  neighbors(r, c) {
    const out = [[r, c - 1], [r, c + 1]]
    const d = this.odd(r) ? [0, 1] : [-1, 0]
    for (const rr of [r - 1, r + 1]) for (const k of d) out.push([rr, c + k])
    return out.filter(([rr, cc]) => rr >= 0 && rr < this.rows && cc >= 0 && cc < this.cols(rr))
  }

  /** A color still on the board, so no shot is wasted on one that is gone. */
  pick() {
    const left = new Set(this.grid?.flat().filter(Boolean).map(b => b.color))
    const pool = left.size ? [...left] : COLORS.map((_, i) => i)
    return pool[Math.floor(Math.random() * pool.length)]
  }

  touchDown(id, x, y) { if (!this.ball) this.aim = { id, x, y } }
  touchMove(id, x, y) { if (this.aim?.id === id) Object.assign(this.aim, { x, y }) }

  touchUp(id, x, y) {
    if (this.aim?.id !== id) return
    const a = this.angle(x, y)
    this.aim = null
    if (a === null || this.ball) return
    const speed = 1100
    this.ball = { x: this.gun.x, y: this.gun.y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, color: this.load[0] }
    this.load = [this.load[1], this.pick()]
    sfx('shoot')
    buzz(8)
  }

  /** Aiming at the finger, never flatter than a little above sideways. */
  angle(x, y) {
    const a = Math.atan2(y - this.gun.y, x - this.gun.x)
    if (y > this.gun.y - 10) return null
    return Math.max(-Math.PI + 0.12, Math.min(-0.12, a))
  }

  tick(dt) {
    for (const f of this.falling) {
      f.vy += 1800 * dt
      f.x += f.vx * dt
      f.y += f.vy * dt
    }
    this.falling = this.falling.filter(f => f.y < this.h + 40)
    const b = this.ball
    if (!b) return
    for (let k = 0; k < 6; k++) {
      b.x += (b.vx * dt) / 6
      b.y += (b.vy * dt) / 6
      if (b.x < this.left + this.r) {
        b.x = this.left + this.r
        b.vx = Math.abs(b.vx)
        sfx('tick')
      }
      if (b.x > this.right - this.r) {
        b.x = this.right - this.r
        b.vx = -Math.abs(b.vx)
        sfx('tick')
      }
      if (b.y <= this.top + this.r || this.touching(b)) return this.stick(b)
    }
  }

  touching(b) {
    for (let r = 0; r < this.rows; r++) for (let c = 0; c < this.cols(r); c++) {
      if (!this.grid[r][c]) continue
      const p = this.pos(r, c)
      if (Math.hypot(p.x - b.x, p.y - b.y) < this.r * 1.7) return true
    }
    return false
  }

  stick(b) {
    this.ball = null
    // The closest free spot that hangs from the ceiling or from another bubble.
    let best = null
    for (let r = 0; r < this.rows; r++) for (let c = 0; c < this.cols(r); c++) {
      if (this.grid[r][c]) continue
      if (r > 0 && !this.neighbors(r, c).some(([rr, cc]) => this.grid[rr][cc])) continue
      const p = this.pos(r, c), d = Math.hypot(p.x - b.x, p.y - b.y)
      if (!best || d < best.d) best = { r, c, d }
    }
    if (!best) return
    this.grid[best.r][best.c] = { color: b.color, at: this.time }
    buzz(10)
    const group = this.flood(best.r, best.c, (rr, cc) => this.grid[rr][cc]?.color === b.color)
    let popped = 0
    if (group.length >= 3) {
      for (const [r, c] of group) {
        const p = this.pos(r, c)
        this.puff(p.x, p.y, COLORS[this.grid[r][c].color], 8, 4)
        this.grid[r][c] = null
      }
      popped = group.length
      // Whatever no longer hangs from the ceiling falls.
      const held = new Set()
      for (let c = 0; c < this.cols(0); c++) if (this.grid[0][c]) for (const [r, cc] of this.flood(0, c, (rr, ccc) => !!this.grid[rr][ccc])) held.add(`${r},${cc}`)
      let dropped = 0
      for (let r = 0; r < this.rows; r++) for (let c = 0; c < this.cols(r); c++) if (this.grid[r][c] && !held.has(`${r},${c}`)) {
        const p = this.pos(r, c)
        this.falling.push({ ...p, vx: (Math.random() - 0.5) * 200, vy: -150 - Math.random() * 150, color: this.grid[r][c].color })
        this.grid[r][c] = null
        dropped++
      }
      const gain = popped * 10 + dropped * 20 * (dropped > 3 ? 2 : 1)
      this.score += gain
      this.bumpHud()
      sfx(dropped ? 'cheer' : 'pop')
      buzz(18)
      const p = this.pos(best.r, best.c)
      if (popped + dropped >= 6) {
        this.say(`+${gain}`, p.x, p.y, { size: 34, color: C.yellow, hold: 0.3 })
        this.shake(4)
      }
      if (!this.grid.flat().some(Boolean)) {
        this.score += 500
        this.say('All clear! +500', this.w / 2, this.h / 2, { size: 36, color: C.yellow })
        this.confetti(this.w / 2, this.h / 2, [C.yellow, C.white, C.blue, C.red], 40)
        for (let r = 0; r < START_ROWS; r++) for (let c = 0; c < this.cols(r); c++) this.grid[r][c] = { color: Math.floor(Math.random() * COLORS.length), at: this.time }
      }
    }
    if (++this.shots % EVERY === 0) this.lower()
    if (this.grid.some((row, r) => row.some((b, c) => b && this.pos(r, c).y + this.r > this.line))) {
      this.say('Too low!', this.w / 2, this.line - 60, { size: 40, hold: 0.6 })
      this.shake(8)
      sfx('boom')
      this.after(0.9, () => this.finish(this.score))
      this.live = false
    }
  }

  /** A new row comes down from the ceiling. */
  lower() {
    this.grid.pop()
    this.parity = 1 - this.parity
    this.grid.unshift(Array(COLS).fill(null))
    for (let c = 0; c < this.cols(0); c++) this.grid[0][c] = { color: this.pick(), at: this.time }
    this.drop = this.time
    this.shake(3)
    sfx('hit')
  }

  flood(r, c, same) {
    const seen = new Set([`${r},${c}`]), out = [[r, c]]
    for (let k = 0; k < out.length; k++) for (const [rr, cc] of this.neighbors(...out[k])) {
      if (seen.has(`${rr},${cc}`) || !same(rr, cc)) continue
      seen.add(`${rr},${cc}`)
      out.push([rr, cc])
    }
    return out
  }

  drawStatic(ctx) {
    this.backdrop(ctx, 'sky')
    box(ctx, this.left - 6, this.top - 10, this.right - this.left + 12, this.line - this.top + 10, 'rgba(255,255,255,0.22)', { r: 18 })
    box(ctx, this.left - 10, this.top - 14, this.right - this.left + 20, 14, '#8A5CC9', { stroke: C.ink, line: 3, r: 7 })
    ctx.setLineDash([10, 9])
    seg(ctx, this.left, this.line, this.right, this.line, 'rgba(255,90,107,0.7)', 4)
    ctx.setLineDash([])
  }

  bubble(ctx, x, y, color, s = 1, look = null) {
    const r = this.r * s
    disc(ctx, x, y, r - 1, COLORS[color], Math.max(2, r * 0.13), false)
    shine(ctx, x, y, r)
    if (r > 8) face(ctx, x, y + r * 0.12, r * 0.95, { blink: (this.time + x * 0.03) % 4.2 > 4.05, mood: look ? 'wow' : 'happy' })
  }

  draw(ctx) {
    const settle = this.drop ? Math.max(0, 1 - (this.time - this.drop) / 0.25) : 0
    ctx.save()
    ctx.translate(0, -settle * this.dy)
    for (let r = 0; r < this.rows; r++) for (let c = 0; c < this.cols(r); c++) {
      const b = this.grid[r][c]
      if (!b) continue
      const p = this.pos(r, c), wob = b.at && this.time - b.at < 0.3 ? 1 + 0.15 * Math.sin((this.time - b.at) * 30) * (1 - (this.time - b.at) / 0.3) : 1
      this.bubble(ctx, p.x, p.y, b.color, wob)
    }
    ctx.restore()
    for (const f of this.falling) this.bubble(ctx, f.x, f.y, f.color, 1, true)
    // The aiming line, with its bounce off the side.
    const a = this.aim && this.angle(this.aim.x, this.aim.y)
    if (a !== null && a !== undefined) {
      let x = this.gun.x, y = this.gun.y, vx = Math.cos(a), vy = Math.sin(a)
      ctx.fillStyle = 'rgba(255,255,255,0.9)'
      for (let i = 0; i < 46 && y > this.top; i++) {
        x += vx * 14
        y += vy * 14
        if (x < this.left + this.r || x > this.right - this.r) vx = -vx
        if (i % 2) continue
        circle(ctx, x, y, 3.2 - i * 0.04)
        ctx.fill()
      }
    }
    if (this.ball) this.bubble(ctx, this.ball.x, this.ball.y, this.ball.color)
    // The cannon and the bubble after next.
    const g = this.gun, turn = a ?? -Math.PI / 2
    ctx.save()
    ctx.translate(g.x, g.y)
    ctx.rotate(turn + Math.PI / 2)
    box(ctx, -this.r * 0.75, -this.r * 2, this.r * 1.5, this.r * 2, '#3B3F7A', { stroke: C.ink, line: 3, r: 6 })
    ctx.restore()
    disc(ctx, g.x, g.y + this.r * 0.6, this.r * 1.45, '#5B4FA8', 4)
    if (!this.ball) this.bubble(ctx, g.x, g.y, this.load[0])
    this.bubble(ctx, g.x + this.r * 3.2, g.y + this.r * 0.7, this.load[1], 0.7)
    for (let k = 0; k < EVERY; k++) {
      circle(ctx, g.x - this.r * 4 + k * 9 - EVERY * 4.5, g.y + this.r * 1.2, 3.5)
      ctx.fillStyle = k < EVERY - (this.shots % EVERY) ? C.white : 'rgba(36,33,59,0.35)'
      ctx.fill()
    }
    this.drawHud(ctx, this.score)
  }
}
