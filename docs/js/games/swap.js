// Candy Swap: swap two neighboring candies to line up three or more alike. Lines of four leave a striped candy
// that clears its whole row. Thirty swaps per run.

import { buzz, sfx } from '../engine.js'
import { C, box, circle } from '../draw.js'
import { Solo, face } from '../solo.js'

const N = 8, KINDS = 6, MOVES = 30
const COLORS = ['#FF5A6B', '#FFC93D', '#4FB4FF', '#6CCB5F', '#B98CFF', '#FF8F3A']

export class CandySwap extends Solo {
  get hint() { return 'Swipe a candy onto its neighbor · three alike pop' }

  build() {
    const a = this.area
    this.cell = Math.floor(Math.min((a.w - 20) / N, (a.h - 40) / N))
    this.bx = Math.round(this.w / 2 - (this.cell * N) / 2)
    this.by = Math.round(a.y + (a.h - this.cell * N) / 2 - 10)
    this.score = 0
    this.moves = MOVES
    this.grid = Array(N * N)
    for (let i = 0; i < N * N; i++) {
      do this.grid[i] = this.candy()
      while (this.lineAt(i))
    }
    this.busy = false
  }

  candy(kind = Math.floor(Math.random() * KINDS)) { return { kind, y: 0, striped: false, at: this.time } }

  /** Whether the candy at `i` closes a line of three with the ones before it (for a fresh board). */
  lineAt(i) {
    const k = this.grid[i].kind, x = i % N
    return (x >= 2 && this.grid[i - 1]?.kind === k && this.grid[i - 2]?.kind === k) || (i >= 2 * N && this.grid[i - N]?.kind === k && this.grid[i - 2 * N]?.kind === k)
  }

  spot(i) { return { x: this.bx + (i % N + 0.5) * this.cell, y: this.by + (Math.floor(i / N) + 0.5) * this.cell } }

  index(x, y) {
    const cx = Math.floor((x - this.bx) / this.cell), cy = Math.floor((y - this.by) / this.cell)
    return cx >= 0 && cy >= 0 && cx < N && cy < N ? cy * N + cx : -1
  }

  /** Every run of three or more, as lists of cells. */
  runs() {
    const out = []
    for (const [step, len] of [[1, N], [N, N]]) for (let line = 0; line < N; line++) {
      let run = []
      for (let k = 0; k <= len; k++) {
        const i = step === 1 ? line * N + k : k * N + line
        const same = k < len && run.length && this.grid[i]?.kind === this.grid[run[0]]?.kind
        if (same) run.push(i)
        else {
          if (run.length >= 3) out.push(run)
          run = k < len ? [i] : []
        }
      }
    }
    return out
  }

  touchDown(id, x, y) {
    if (this.busy || this.moves <= 0) return
    const i = this.index(x, y)
    if (i >= 0) this.held = { id, i, x, y }
  }

  touchMove(id, x, y) {
    const h = this.held
    if (h?.id !== id) return
    const dx = x - h.x, dy = y - h.y
    if (Math.hypot(dx, dy) < this.cell * 0.35) return
    this.held = null
    const cx = h.i % N, cy = Math.floor(h.i / N)
    const j = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? (cx < N - 1 ? h.i + 1 : -1) : cx > 0 ? h.i - 1 : -1) : dy > 0 ? (cy < N - 1 ? h.i + N : -1) : cy > 0 ? h.i - N : -1
    if (j >= 0) this.trySwap(h.i, j)
  }

  touchUp() { this.held = null }

  swap(a, b) {
    ;[this.grid[a], this.grid[b]] = [this.grid[b], this.grid[a]]
    this.swapAnim = { a, b, t: this.time }
  }

  trySwap(a, b) {
    this.busy = true
    this.swap(a, b)
    sfx('tick')
    this.after(0.16, () => {
      if (!this.runs().length) {
        this.swap(a, b)
        buzz(6)
        this.after(0.16, () => (this.busy = false))
        return
      }
      this.moves--
      this.chain = 0
      this.made = b
      this.clear()
    })
  }

  /** Pops every line, drops what is above, refills, and goes again while new lines form. */
  clear() {
    const runs = this.runs()
    if (!runs.length) {
      this.busy = false
      if (this.moves <= 0) this.after(0.4, () => this.finish(this.score))
      else if (!this.anyMove()) this.reshuffle()
      return
    }
    this.chain++
    const gone = new Set(runs.flat())
    // A striped candy takes its whole row with it.
    for (const i of [...gone]) if (this.grid[i].striped) for (let x = 0; x < N; x++) gone.add(Math.floor(i / N) * N + x)
    // A line of four or more leaves a striped candy where the swap was made.
    const long = runs.find(r => r.length >= 4)
    let keep = -1
    if (long) {
      keep = long.includes(this.made) ? this.made : long[1]
      gone.delete(keep)
      this.grid[keep] = { ...this.grid[keep], striped: true, at: this.time }
    }
    const gain = gone.size * 10 * this.chain
    this.score += gain
    this.bumpHud()
    for (const i of gone) {
      const p = this.spot(i)
      this.puff(p.x, p.y, COLORS[this.grid[i].kind], 8, 3)
      this.grid[i] = null
    }
    if (this.chain > 1) this.say(`Chain ×${this.chain}`, this.w / 2, this.by + this.cell * N / 2, { size: 36, color: C.yellow, hold: 0.25 })
    if (gone.size >= 8) this.shake(4)
    sfx(this.chain > 1 || gone.size > 4 ? 'cheer' : 'pop')
    buzz(14)
    this.after(0.18, () => {
      // Fall: each column drops what it has and fills from above.
      for (let x = 0; x < N; x++) {
        const col = []
        for (let y = N - 1; y >= 0; y--) if (this.grid[y * N + x]) col.push({ c: this.grid[y * N + x], from: y })
        const m = N - col.length
        for (let y = N - 1; y >= 0; y--) {
          const k = N - 1 - y, have = col[k], c = have ? have.c : this.candy()
          // Drawn where it was (or above the board when new), then falls into place.
          c.y = have ? (have.from - y) * this.cell : -m * this.cell
          this.grid[y * N + x] = c
        }
      }
      this.after(0.3, () => this.clear())
    })
  }

  anyMove() {
    for (let i = 0; i < N * N; i++) for (const j of [i % N < N - 1 ? i + 1 : -1, i + N < N * N ? i + N : -1]) {
      if (j < 0) continue
      ;[this.grid[i], this.grid[j]] = [this.grid[j], this.grid[i]]
      const ok = this.runs().length > 0
      ;[this.grid[i], this.grid[j]] = [this.grid[j], this.grid[i]]
      if (ok) return true
    }
    return false
  }

  reshuffle() {
    this.say('Shuffle!', this.w / 2, this.h / 2, { size: 40 })
    for (let i = 0; i < N * N; i++) {
      do this.grid[i] = this.candy()
      while (this.lineAt(i))
    }
  }

  tick(dt) {
    for (const c of this.grid) if (c && c.y < 0) c.y = Math.min(0, c.y + 900 * dt)
  }

  drawStatic(ctx) {
    this.backdrop(ctx, 'candy')
    const s = this.cell * N
    box(ctx, this.bx - 12, this.by - 4, s + 24, s + 24, 'rgba(36,33,59,0.3)', { r: 22 })
    box(ctx, this.bx - 12, this.by - 12, s + 24, s + 24, '#FFF3F7', { stroke: C.ink, line: 4, r: 22 })
    for (let i = 0; i < N * N; i++) if ((i + Math.floor(i / N)) % 2) {
      const p = this.spot(i)
      box(ctx, p.x - this.cell / 2, p.y - this.cell / 2, this.cell, this.cell, 'rgba(255,158,184,0.25)', { r: 6 })
    }
  }

  drawCandy(ctx, c, x, y, s) {
    const r = this.cell * 0.4 * s, color = COLORS[c.kind]
    ctx.save()
    ctx.translate(x, y)
    ctx.lineJoin = 'round'
    ctx.lineWidth = 3
    ctx.strokeStyle = C.ink
    ctx.beginPath()
    // Each kind has its own shape, not just its own color.
    if (c.kind === 0) ctx.roundRect(-r, -r * 0.85, r * 2, r * 1.7, r * 0.5)
    else if (c.kind === 1) for (let i = 0; i < 10; i++) ctx.lineTo(Math.cos((i * Math.PI) / 5 - Math.PI / 2) * r * (i % 2 ? 0.62 : 1.12), Math.sin((i * Math.PI) / 5 - Math.PI / 2) * r * (i % 2 ? 0.62 : 1.12))
    else if (c.kind === 2) circle(ctx, 0, 0, r)
    else if (c.kind === 3) for (let i = 0; i < 6; i++) ctx.lineTo(Math.cos((i * Math.PI) / 3) * r * 1.05, Math.sin((i * Math.PI) / 3) * r * 1.05)
    else if (c.kind === 4) {
      ctx.moveTo(0, r * 0.95)
      ctx.bezierCurveTo(-r * 1.4, -r * 0.1, -r * 0.6, -r * 1.25, 0, -r * 0.45)
      ctx.bezierCurveTo(r * 0.6, -r * 1.25, r * 1.4, -r * 0.1, 0, r * 0.95)
    } else ctx.ellipse(0, 0, r * 1.1, r * 0.8, 0, 0, Math.PI * 2)
    ctx.closePath()
    ctx.fillStyle = color
    ctx.fill()
    if (c.striped) {
      ctx.save()
      ctx.clip()
      ctx.fillStyle = 'rgba(255,255,255,0.75)'
      for (let k = -3; k <= 3; k++) ctx.fillRect(-r * 1.5, k * r * 0.45 - r * 0.1, r * 3, r * 0.2)
      ctx.restore()
    }
    ctx.stroke()
    ctx.fillStyle = 'rgba(255,255,255,0.5)'
    ctx.beginPath()
    ctx.ellipse(-r * 0.35, -r * 0.4, r * 0.25, r * 0.12, -0.6, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
    face(ctx, x, y + r * 0.1, r * 0.9, { blink: (this.time * 0.9 + x * 0.013 + y * 0.007) % 4 > 3.88 })
  }

  draw(ctx) {
    const sw = this.swapAnim, k = sw ? Math.min(1, (this.time - sw.t) / 0.15) : 1
    for (let i = 0; i < N * N; i++) {
      const c = this.grid[i]
      if (!c) continue
      let p = this.spot(i)
      if (k < 1 && (i === sw.a || i === sw.b)) {
        const from = this.spot(i === sw.a ? sw.b : sw.a)
        p = { x: from.x + (p.x - from.x) * k, y: from.y + (p.y - from.y) * k }
      }
      const born = c.striped && this.time - c.at < 0.3 ? 1 + 0.3 * Math.sin(((this.time - c.at) / 0.3) * Math.PI) : 1
      const held = this.held?.i === i ? 1.12 : 1
      if (p.y + c.y < this.by - this.cell * 0.4) continue
      this.drawCandy(ctx, c, p.x, p.y + c.y, born * held)
    }
    this.drawHud(ctx, this.score, { extra: ['MOVES', String(this.moves)] })
  }
}
