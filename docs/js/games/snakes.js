// Snakes & Ladders (rules in rules/snakes.js): tap your side to roll, then climb ladders and slide down snakes.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, label, seg } from '../draw.js'
import { pips } from '../dice3.js'
import { LADDERS, SNAKES, walk } from '../rules/snakes.js'

const STEP = 0.2, JUMP = 0.6, ROLL = 0.55

export class SnakesAndLadders extends Scene {
  get countdown() { return false }
  get hint() { return 'Tap your side to roll · ladders up, snakes down · land on 100 exactly' }

  build() {
    this.turn = Math.random() < 0.5 ? 0 : 1
    this.pos = [0, 0]
    this.cell = Math.min(this.W - 16, this.field.h - 250) / 10
    this.busy = false
    this.die = { n: 1, t0: -9, pl: this.turn }
    this.hop = null
  }

  /** Screen center of square n (1 to 100), rows going back and forth from the bottom; 0 is just below square 1. */
  at(n) {
    const k = Math.max(0, n - 1), row = Math.floor(k / 10), col = row % 2 ? 9 - (k % 10) : k % 10, c = this.cell
    return { x: this.w / 2 + (col - 4.5) * c, y: this.midY + (4.5 - row) * c + (n ? 0 : c * 0.95) }
  }

  drawStatic(ctx) {
    this.tabletop(ctx, 'room')
    const c = this.cell, a = this.at(100)
    box(ctx, a.x - c / 2 - 8, a.y - c / 2 - 8, c * 10 + 16, c * 10 + 16, '#7A4A2A', { stroke: C.ink, line: 5, r: 12 })
    const tint = ['#FFF3D6', '#FFE0A8', '#DDF3C8', '#D8ECFF', '#FFD9E6']
    for (let n = 1; n <= 100; n++) {
      const p = this.at(n)
      ctx.fillStyle = n % 2 ? tint[Math.floor((n - 1) / 20)] : '#FFFFFF'
      ctx.fillRect(p.x - c / 2, p.y - c / 2, c, c)
      label(ctx, String(n), p.x - c * 0.22, p.y - c * 0.26, c * 0.24, { fill: 'rgba(36,33,59,0.45)', outline: null })
    }
    for (const [from, to] of Object.entries(LADDERS)) this.ladder(ctx, this.at(+from), this.at(to))
    for (const [from, to] of Object.entries(SNAKES)) this.snake(ctx, this.at(+from), this.at(to), +from)
    label(ctx, '★', this.at(100).x, this.at(100).y, c * 0.8, { fill: C.yellow })
  }

  ladder(ctx, a, b) {
    const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy), nx = (-dy / len) * this.cell * 0.17, ny = (dx / len) * this.cell * 0.17
    for (const s of [-1, 1]) seg(ctx, a.x + nx * s, a.y + ny * s, b.x + nx * s, b.y + ny * s, '#8A5A30', 5)
    for (let k = 0.08; k < 1; k += 0.16) seg(ctx, a.x + dx * k - nx, a.y + dy * k - ny, a.x + dx * k + nx, a.y + dy * k + ny, '#B5794A', 3)
  }

  snake(ctx, head, tail, seed) {
    const dx = tail.x - head.x, dy = tail.y - head.y, len = Math.hypot(dx, dy), nx = -dy / len, ny = dx / len
    const pts = []
    for (let k = 0; k <= 24; k++) {
      const t = k / 24, w = Math.sin(t * Math.PI * 3 + seed) * this.cell * 0.3 * (1 - t * 0.5)
      pts.push([head.x + dx * t + nx * w, head.y + dy * t + ny * w])
    }
    for (const [width, color] of [[this.cell * 0.32, C.ink], [this.cell * 0.22, seed % 2 ? '#6CCB5F' : '#B98CFF']]) {
      ctx.beginPath()
      pts.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
      ctx.lineWidth = width
      ctx.lineCap = 'round'
      ctx.strokeStyle = color
      ctx.stroke()
    }
    blob(ctx, head.x, head.y, this.cell * 0.24, seed % 2 ? '#6CCB5F' : '#B98CFF', { look: 0 })
  }

  touchDown(id, x, y, pl) {
    if (!this.live || this.over || this.busy || pl !== this.turn) return
    this.busy = true
    const n = 1 + Math.floor(Math.random() * 6)
    this.die = { n, t0: this.time, pl }
    sfx('roll')
    buzz(8)
    this.after(ROLL, () => this.move(pl, n))
  }

  move(pl, n) {
    const { path, jump } = walk(this.pos[pl], n)
    path.forEach((p, k) => this.after(k * STEP, () => {
      this.pos[pl] = p
      sfx('tick')
    }))
    let t = path.length * STEP
    if (jump !== null) {
      const up = jump > this.pos[pl] || jump > path[path.length - 1]
      this.after(t, () => {
        this.hop = { pl, from: path[path.length - 1], to: jump, t0: this.time }
        sfx(up ? 'cheer' : 'splat')
        buzz(up ? 12 : 30)
        this.pop(up ? 'Up the ladder!' : 'Snake!', { players: [pl], size: 30, color: up ? C.yellow : '#FFB3BB', hold: 0.3, at: { x: this.W / 2, y: 60 } })
      })
      t += JUMP
      this.after(t, () => {
        this.pos[pl] = jump
        this.hop = null
      })
    }
    this.after(t + 0.1, () => {
      if (this.pos[pl] === 100) {
        const p = this.at(100)
        this.confetti(p.x, p.y, [PLAYER_COLOR[pl], C.white, C.yellow], 34)
        return this.finish(pl)
      }
      this.turn = 1 - pl
      this.busy = false
    })
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      let p = this.at(this.pos[pl])
      const h = this.hop?.pl === pl ? this.hop : null
      if (h) {
        const a = this.at(h.from), b = this.at(h.to), k = Math.min(1, (this.time - h.t0) / JUMP)
        p = { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k - Math.sin(k * Math.PI) * 30 }
      }
      const same = this.pos[0] === this.pos[1] && !h
      blob(ctx, p.x + (same ? (pl ? 6 : -6) : 0), p.y - this.cell * 0.12, this.cell * 0.34, PLAYER_COLOR[pl], { angle: this.angle(pl) })
    }
    // The die, rolling on the roller's side.
    const d = this.die, rolling = this.time - d.t0 < ROLL, q = this.sp(this.W - 44, 56, d.pl), s = 44
    ctx.save()
    ctx.translate(q.x, q.y)
    ctx.rotate(this.angle(d.pl) + (rolling ? Math.sin(this.time * 30) * 0.4 : 0))
    box(ctx, -s / 2, -s / 2, s, s, '#FFFDF7', { stroke: C.ink, line: 3, r: 9 })
    pips(ctx, rolling ? 1 + (Math.floor(this.time * 20) % 6) : d.n, 0, 0, s)
    ctx.restore()
    const turn = this.over ? -1 : this.turn
    this.drawTurnBar(ctx, turn)
    this.drawTurnText(ctx, turn, 46, this.busy ? 'Moving…' : 'Tap to roll')
  }
}
