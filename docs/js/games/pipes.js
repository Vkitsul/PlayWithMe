// Pipe Rush (rules in rules/pipes.js): the same broken pipes for both. Tap to turn them until the water reaches the
// other side. First to 3.

import { Scene, PLAYERS, other, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box } from '../draw.js'
import * as rules from '../rules/pipes.js'

const { COLS, ROWS, SIZE } = rules, WIN = 3, COLORS = { 2: '#FFC93D', 3: '#6CCB86', 4: '#FF9E5E' }

export class PipeRush extends Scene {
  get hint() { return 'Tap the pipes to turn them · bring the water across' }

  build() {
    this.score = [0, 0]
    this.cell = Math.min((this.W - 66) / COLS, (this.H - 92) / ROWS)
    this.base = Math.max(30, (this.H - 50 - ROWS * this.cell) / 2)
    this.state = 'wait'
    this.deal()
  }

  deal() {
    this.puzzle = rules.make()
    this.boards = PLAYERS.map(() => ({ grid: [...this.puzzle.grid], spin: Array(SIZE).fill(-9) }))
    this.flows = PLAYERS.map(pl => this.water(pl))
    this.t0 = this.time
  }

  begin() {
    this.state = 'play'
    this.t0 = this.time
  }

  water(pl) { return rules.flow({ ...this.puzzle, grid: this.boards[pl].grid }) }

  /** The middle of a square in the player's own view, row 0 farthest away. */
  at(i) { return { x: this.W / 2 + (i % COLS - (COLS - 1) / 2) * this.cell, y: this.base + (ROWS - 0.5 - Math.floor(i / COLS)) * this.cell } }

  drawStatic(ctx) {
    this.ground(ctx, 'courtyard')
    const k = this.cell, w = COLS * k, h = ROWS * k
    for (const pl of PLAYERS) {
      const p = this.sp(this.W / 2, this.base + h / 2, pl)
      ctx.save()
      ctx.translate(p.x, p.y)
      ctx.rotate(this.angle(pl))
      box(ctx, -w / 2 - 9, -h / 2 - 5, w + 18, h + 22, 'rgba(36,33,59,0.35)', { r: 20 })
      box(ctx, -w / 2 - 9, -h / 2 - 9, w + 18, h + 18, PLAYER_COLOR[pl], { stroke: C.ink, line: 5, r: 20 })
      box(ctx, -w / 2 - 2, -h / 2 - 2, w + 4, h + 4, '#2E4A66', { stroke: C.ink, line: 3, r: 12 })
      for (let i = 0; i < SIZE; i++) box(ctx, -w / 2 + (i % COLS) * k + 2, -h / 2 + Math.floor(i / COLS) * k + 2, k - 4, k - 4, (i + Math.floor(i / COLS)) % 2 ? '#3C5D7E' : '#385777', { r: 8 })
      ctx.restore()
    }
    box(ctx, -10, this.midY - 3, this.w + 20, 6, C.ink)
  }

  /** A pipe with openings `m`, centered on (0, 0). */
  pipe(ctx, m, k, wet) {
    const ends = [[0, -1], [1, 0], [0, 1], [-1, 0]].filter((_, d) => m & (1 << d)), r = k / 2, paths = []
    if (ends.length === 2) paths.push(ends)
    else {
      for (const [x, y] of ends) {
        const back = ends.find(e => e[0] === -x && e[1] === -y)
        paths.push(back ? [[x, y], back] : [[x, y], [0, 0]])
      }
    }
    const trace = () => {
      ctx.beginPath()
      for (const [a, b] of paths) {
        ctx.moveTo(a[0] * r, a[1] * r)
        if (a[0] === -b[0] && a[1] === -b[1]) ctx.lineTo(b[0] * r, b[1] * r)
        else ctx.quadraticCurveTo(0, 0, b[0] * r, b[1] * r)
      }
    }
    ctx.lineCap = 'butt'
    ctx.lineJoin = 'round'
    for (const [w, style] of [[0.5, C.ink], [0.38, COLORS[ends.length]], [0.2, wet ? '#1F8FD6' : '#22324A'], [0.13, wet ? '#5CC8FF' : '#2E4460']]) {
      trace()
      ctx.lineWidth = k * w
      ctx.strokeStyle = style
      ctx.stroke()
    }
    // Collars at the openings.
    for (const [x, y] of ends) {
      ctx.save()
      ctx.rotate(Math.atan2(y, x))
      box(ctx, r - k * 0.13, -k * 0.29, k * 0.13, k * 0.58, COLORS[ends.length], { stroke: C.ink, line: 2.5, r: 3 })
      box(ctx, r - k * 0.11, -k * 0.23, k * 0.035, k * 0.2, 'rgba(255,255,255,0.55)', { r: 2 })
      ctx.restore()
    }
  }

  draw(ctx) {
    const t = this.time, k = this.cell
    for (const pl of PLAYERS) {
      const b = this.boards[pl], f = this.flows[pl], won = this.state === 'show' && this.by === pl
      const reach = won ? (t - this.doneAt) * 14 : Infinity
      for (let i = 0; i < SIZE; i++) {
        const q = this.sp(this.at(i).x, this.at(i).y, pl), grow = Math.min(1, Math.max(0.01, (t - this.t0 - (i % COLS + Math.floor(i / COLS)) * 0.04) / 0.2)), age = (t - b.spin[i]) / 0.16
        ctx.save()
        ctx.translate(q.x, q.y)
        ctx.rotate(this.angle(pl) + (age < 1 ? -((1 - age) ** 2) * Math.PI / 2 : 0))
        const pulse = won && f.dist.has(i) ? 1 + 0.06 * Math.sin(t * 12 - f.dist.get(i)) : 1
        ctx.scale(grow * pulse * (age < 1 ? 0.92 + age * 0.08 : 1), grow * pulse)
        this.pipe(ctx, b.grid[i], k, f.dist.has(i) && f.dist.get(i) <= reach)
        ctx.restore()
      }
      // The tap on the left and the bucket on the right.
      for (const [side, row] of [[-1, this.puzzle.from], [1, this.puzzle.to]]) {
        const y = this.base + (ROWS - 0.5 - row) * k, q = this.sp(this.W / 2 + side * (COLS * k / 2 + 15), y, pl)
        ctx.save()
        ctx.translate(q.x, q.y)
        ctx.rotate(this.angle(pl))
        if (side < 0) {
          box(ctx, -13, -k * 0.2, 30, k * 0.4, '#C9D2E4', { stroke: C.ink, line: 4, r: 5 })
          box(ctx, -5, -k * 0.2 - 12, 8, 13, '#C9D2E4', { stroke: C.ink, line: 3 })
          ctx.save()
          ctx.translate(-1, -k * 0.2 - 13)
          ctx.rotate(this.state === 'play' ? Math.sin(t * 3) * 0.2 : 0)
          box(ctx, -14, -5, 28, 10, '#FF5A6B', { stroke: C.ink, line: 3.5, r: 5 })
          ctx.restore()
        } else {
          const full = won && reach > (f.dist.get(this.puzzle.to * COLS + COLS - 1) ?? 99)
          box(ctx, -15, -k * 0.22, 30, k * 0.44, full ? '#5CC8FF' : '#22324A', { stroke: C.ink, line: 4, r: 6 })
          ctx.beginPath()
          ctx.arc(0, 0, 11 + (full ? Math.sin(t * 12) * 2 : 0), 0, Math.PI * 2)
          ctx.fillStyle = full ? '#FFFDF7' : '#3C5D7E'
          ctx.fill()
          ctx.beginPath()
          ctx.moveTo(0, -6)
          ctx.bezierCurveTo(7, 2, 4, 6, 0, 6)
          ctx.bezierCurveTo(-4, 6, -7, 2, 0, -6)
          ctx.fillStyle = full ? '#1F8FD6' : '#8FB4D6'
          ctx.fill()
        }
        ctx.restore()
      }
      if (this.state === 'play' && Math.random() < 0.06) {
        const e = this.sp(this.W / 2 - COLS * k / 2 - 15, this.base + (ROWS - 0.5 - this.puzzle.from) * k, pl)
        this.puff(e.x, e.y, '#8FD8FF', 5, 2)
      }
    }
    this.drawScore(ctx, this.score, this.base + ROWS * k + 30, 24)
  }

  touchDown(id, x, y, pl) {
    if (this.state !== 'play') return
    const l = this.lp(x, y, pl)
    for (let i = 0; i < SIZE; i++) {
      const c = this.at(i)
      if (Math.abs(l.x - c.x) > this.cell / 2 || Math.abs(l.y - c.y) > this.cell / 2) continue
      const b = this.boards[pl], before = this.flows[pl].dist.size
      b.grid[i] = rules.turn(b.grid[i])
      b.spin[i] = this.time
      this.flows[pl] = this.water(pl)
      sfx(this.flows[pl].dist.size > before ? 'pop' : 'tick')
      buzz(this.flows[pl].dist.size > before ? 12 : 6)
      if (this.flows[pl].solved) this.award(pl)
      return
    }
  }

  award(pl) {
    const last = this.puzzle.to * COLS + COLS - 1, p = this.sp(this.W / 2 + COLS * this.cell / 2, this.at(last).y, pl)
    this.state = 'show'
    this.by = pl
    this.doneAt = this.time
    this.score[pl]++
    this.after(0.7, () => {
      this.confetti(p.x, p.y, [PLAYER_COLOR[pl], C.white, '#5CC8FF'], 34)
      this.pop('Splash!', { players: [pl], size: 50, color: C.yellow })
      this.pop('So close!', { players: [other(pl)], size: 34 })
      sfx('splash')
      buzz(30)
    })
    this.after(2.4, () => {
      if (this.score[pl] >= WIN) return this.finish(pl)
      this.deal()
      this.state = 'play'
    })
  }
}
