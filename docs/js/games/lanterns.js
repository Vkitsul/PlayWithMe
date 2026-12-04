// Lantern Flip: tapping a lantern switches it and its four neighbors, on to off and off to on. Light every lantern
// in as few taps as you can. The puzzle is built by switching from all lit, so it can always be solved.

import { buzz, sfx } from '../engine.js'
import { C, box, label } from '../draw.js'
import { Solo, face } from '../solo.js'

const N = 5

export const press = (lit, i) => {
  const x = i % N, y = Math.floor(i / N)
  for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const nx = x + dx, ny = y + dy
    if (nx >= 0 && ny >= 0 && nx < N && ny < N) lit[ny * N + nx] = !lit[ny * N + nx]
  }
}

export class LanternFlip extends Solo {
  get hint() { return 'Tap a lantern to switch it and its neighbors · light them all' }
  get unit() { return 'moves' }

  build() {
    const a = this.area
    const taps = new Set()
    do {
      this.lit = Array(N * N).fill(true)
      taps.clear()
      while (taps.size < 9) taps.add(Math.floor(Math.random() * N * N))
      for (const i of taps) press(this.lit, i)
    } while (this.lit.every(Boolean))
    this.par = taps.size
    this.cell = Math.floor(Math.min((a.w - 20) / N, (a.h - 100) / N))
    this.gx = Math.round(this.w / 2 - (N * this.cell) / 2)
    this.gy = Math.round(a.y + 30)
    this.moves = 0
    this.flips = Array(N * N).fill(-9)
    this.reset = { x: this.w / 2, y: this.gy + N * this.cell + 50 }
    this.initial = [...this.lit]
  }

  touchDown(id, x, y) {
    if (Math.abs(x - this.reset.x) < 60 && Math.abs(y - this.reset.y) < 22) {
      this.lit = [...this.initial]
      this.moves += 1
      sfx('pop')
      return
    }
    const cx = Math.floor((x - this.gx) / this.cell), cy = Math.floor((y - this.gy) / this.cell)
    if (cx < 0 || cy < 0 || cx >= N || cy >= N) return
    const i = cy * N + cx
    press(this.lit, i)
    for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cx + dx, ny = cy + dy
      if (nx >= 0 && ny >= 0 && nx < N && ny < N) this.flips[ny * N + nx] = this.time + (dx || dy ? 0.05 : 0)
    }
    this.moves++
    this.bumpHud()
    sfx(this.lit[i] ? 'pop' : 'tick')
    buzz(10)
    if (this.lit.every(Boolean)) {
      this.live = false
      this.allLit = this.time
      this.confetti(this.w / 2, this.gy + (N * this.cell) / 2, [C.yellow, '#FFE08A', C.white], 50)
      this.say(this.moves <= this.par ? 'Perfect glow!' : 'All lit!', this.w / 2, this.h / 2, { size: 40, color: C.yellow, hold: 0.6 })
      sfx('cheer')
      this.after(1.4, () => this.finish(this.moves))
    }
  }

  drawStatic(ctx) { this.backdrop(ctx, 'festival') }

  draw(ctx) {
    const c = this.cell
    // Strings the lanterns hang from.
    ctx.strokeStyle = 'rgba(255,240,200,0.5)'
    ctx.lineWidth = 2
    for (let r = 0; r < N; r++) {
      const y = this.gy + r * c + 6
      ctx.beginPath()
      ctx.moveTo(this.gx - 10, y)
      ctx.quadraticCurveTo(this.w / 2, y + 16, this.gx + N * c + 10, y)
      ctx.stroke()
    }
    for (let i = 0; i < N * N; i++) {
      const x = this.gx + (i % N + 0.5) * c, y = this.gy + (Math.floor(i / N) + 0.55) * c, on = this.lit[i]
      const f = Math.min(1, Math.max(0, (this.time - this.flips[i]) / 0.2)), squash = 1 - Math.sin(f * Math.PI) * 0.2
      const sway = Math.sin(this.time * 1.5 + i) * 0.06, r = c * 0.34
      if (on) {
        const g = ctx.createRadialGradient(x, y, r * 0.3, x, y, r * 2)
        g.addColorStop(0, 'rgba(255,214,90,0.55)')
        g.addColorStop(1, 'rgba(255,214,90,0)')
        ctx.fillStyle = g
        ctx.fillRect(x - r * 2, y - r * 2, r * 4, r * 4)
      }
      ctx.save()
      ctx.translate(x, y - r)
      ctx.rotate(sway)
      ctx.scale(squash, 1)
      box(ctx, -1, -r * 0.5, 2, r * 0.4, C.ink)
      box(ctx, -r * 0.45, -r * 0.15, r * 0.9, r * 0.22, '#3B3F7A', { stroke: C.ink, line: 2.5, r: 3 })
      ctx.beginPath()
      ctx.ellipse(0, r, r * 0.85, r * 0.95, 0, 0, Math.PI * 2)
      ctx.fillStyle = on ? '#FFC93D' : '#5B4F86'
      ctx.fill()
      ctx.lineWidth = 3
      ctx.strokeStyle = C.ink
      ctx.stroke()
      ctx.strokeStyle = on ? 'rgba(230,120,40,0.5)' : 'rgba(36,33,59,0.35)'
      ctx.lineWidth = 2
      for (const k of [-0.45, 0, 0.45]) {
        ctx.beginPath()
        ctx.ellipse(0, r, Math.abs(k) * r * 0.85 + 1, r * 0.95, 0, 0, Math.PI * 2)
        ctx.stroke()
      }
      box(ctx, -r * 0.45, r * 1.85, r * 0.9, r * 0.2, '#3B3F7A', { stroke: C.ink, line: 2.5, r: 3 })
      ctx.restore()
      if (on) face(ctx, x, y - r + r * 1.05, r * 0.9, { blink: (this.time + i * 0.7) % 5 > 4.85 })
      else {
        // Asleep: closed eyes.
        ctx.strokeStyle = C.ink
        ctx.lineWidth = 2
        for (const k of [-1, 1]) {
          ctx.beginPath()
          ctx.arc(x + k * r * 0.28, y - r + r * 0.98, r * 0.12, 0.2, Math.PI - 0.2)
          ctx.stroke()
        }
      }
    }
    const b = this.reset
    box(ctx, b.x - 58, b.y - 18, 116, 40, C.ink, { r: 20 })
    box(ctx, b.x - 58, b.y - 21, 116, 40, C.white, { stroke: C.ink, line: 3, r: 20 })
    label(ctx, 'Restart', b.x, b.y - 1, 17, { fill: C.ink, outline: null })
    const left = this.lit.filter(v => !v).length
    this.drawHud(ctx, String(this.moves), { title: 'TAPS', extra: ['DARK', String(left)] })
  }
}
