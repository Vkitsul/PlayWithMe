// Flower Field: bees sleep under some of the grass. Tap to open a patch; its number says how many bees sleep in
// the eight patches around it. Hold a patch (or switch to the flag) to mark a bee. Open every safe patch to win;
// opening a bee wakes the hive.

import { buzz, sfx } from '../engine.js'
import { C, box, label } from '../draw.js'
import { Solo, tile, face } from '../solo.js'

const COLS = 9, ROWS = 12, BEES = 18, HOLD = 0.35
const NUM = ['', '#2F7FE0', '#2FA05A', '#E8404F', '#5B3FB0', '#B0402F', '#1FA39A', C.ink, '#777']

export class FlowerField extends Solo {
  get hint() { return 'Tap to open · hold to mark a bee · open every safe patch' }
  get unit() { return 'time' }

  build() {
    const a = this.area
    this.cell = Math.floor(Math.min((a.w - 16) / COLS, (a.h - 80) / ROWS))
    this.gx = Math.round(this.w / 2 - (COLS * this.cell) / 2)
    this.gy = Math.round(a.y + 6)
    this.bee = null
    this.open = new Set()
    this.flags = new Set()
    this.flagMode = false
    this.toggle = { x: this.w / 2, y: this.gy + ROWS * this.cell + 44 }
  }

  near(i) {
    const x = i % COLS, y = Math.floor(i / COLS), out = []
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const nx = x + dx, ny = y + dy
      if ((dx || dy) && nx >= 0 && ny >= 0 && nx < COLS && ny < ROWS) out.push(ny * COLS + nx)
    }
    return out
  }

  /** The bees are hidden after the first tap, never on it or next to it. */
  plant(first) {
    const safe = new Set([first, ...this.near(first)]), cells = [...Array(COLS * ROWS).keys()].filter(i => !safe.has(i))
    this.bee = new Set()
    while (this.bee.size < BEES) this.bee.add(cells.splice(Math.floor(Math.random() * cells.length), 1)[0])
    this.count = [...Array(COLS * ROWS).keys()].map(i => this.near(i).filter(n => this.bee.has(n)).length)
  }

  index(x, y) {
    const cx = Math.floor((x - this.gx) / this.cell), cy = Math.floor((y - this.gy) / this.cell)
    return cx >= 0 && cy >= 0 && cx < COLS && cy < ROWS ? cy * COLS + cx : -1
  }

  touchDown(id, x, y) {
    if (Math.abs(x - this.toggle.x) < 80 && Math.abs(y - this.toggle.y) < 24) {
      this.flagMode = !this.flagMode
      return sfx('pop')
    }
    const i = this.index(x, y)
    if (i < 0) return
    this.press = { id, i, t: this.time }
  }

  touchUp(id, x, y) {
    const p = this.press
    if (p?.id !== id) return
    this.press = null
    if (p.flagged || this.index(x, y) !== p.i) return
    if (this.flagMode) this.mark(p.i)
    else this.dig(p.i)
  }

  tick() {
    const p = this.press
    if (p && !p.flagged && this.time - p.t > HOLD) {
      p.flagged = true
      this.mark(p.i)
    }
  }

  mark(i) {
    if (this.open.has(i)) return
    if (this.flags.has(i)) this.flags.delete(i)
    else this.flags.add(i)
    this.flagged = { i, t: this.time }
    sfx('tick')
    buzz(12)
  }

  dig(i) {
    if (this.flags.has(i) || this.open.has(i)) return
    if (!this.bee) this.plant(i)
    if (this.bee.has(i)) return this.wake(i)
    const q = [i]
    let n = 0
    while (q.length) {
      const k = q.pop()
      if (this.open.has(k) || this.flags.has(k)) continue
      this.open.add(k)
      this.opened ??= new Map()
      this.opened.set(k, this.time + n++ * 0.01)
      if (this.count[k] === 0) q.push(...this.near(k))
    }
    sfx(n > 5 ? 'splash' : 'tap')
    buzz(8)
    if (this.open.size === COLS * ROWS - BEES) {
      this.stopped = this.time
      this.live = false
      this.confetti(this.w / 2, this.h / 2, [C.yellow, C.white, '#FF9EB8', '#8FE0A8'], 44)
      this.say('Field cleared!', this.w / 2, this.h / 2, { size: 38, color: C.yellow, hold: 0.6 })
      this.after(1.2, () => this.finish(Math.round(this.elapsed)))
    }
  }

  wake(i) {
    this.stopped = this.time
    this.live = false
    this.woke = { i, t: this.time }
    for (const b of this.bee) this.open.add(b)
    sfx('boom')
    buzz(50)
    this.shake(8)
    this.say('Bzzz!', this.w / 2, this.h / 2, { size: 46, hold: 0.6 })
    this.after(1.6, () => this.finish(null))
  }

  drawStatic(ctx) {
    this.backdrop(ctx, 'meadow')
    const W = COLS * this.cell, H = ROWS * this.cell
    box(ctx, this.gx - 10, this.gy - 4, W + 20, H + 20, 'rgba(36,33,59,0.3)', { r: 16 })
    box(ctx, this.gx - 10, this.gy - 10, W + 20, H + 20, '#B4773F', { stroke: C.ink, line: 4, r: 16 })
    box(ctx, this.gx, this.gy, W, H, '#E7C98F', { r: 6 })
  }

  bug(ctx, x, y, r, awake) {
    const fly = awake ? Math.sin(this.time * 30) * 2 : 0
    ctx.save()
    ctx.translate(x, y + fly)
    for (const k of [-1, 1]) {
      ctx.beginPath()
      ctx.ellipse(k * r * 0.5, -r * 0.7, r * 0.45, r * 0.3, k * 0.5, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(230,245,255,0.9)'
      ctx.fill()
      ctx.lineWidth = 2
      ctx.strokeStyle = C.ink
      ctx.stroke()
    }
    ctx.beginPath()
    ctx.ellipse(0, 0, r, r * 0.8, 0, 0, Math.PI * 2)
    ctx.fillStyle = C.yellow
    ctx.fill()
    ctx.save()
    ctx.clip()
    ctx.fillStyle = C.ink
    ctx.fillRect(-r * 0.35, -r, r * 0.22, r * 2)
    ctx.fillRect(r * 0.15, -r, r * 0.22, r * 2)
    ctx.restore()
    ctx.lineWidth = 2.5
    ctx.stroke()
    ctx.restore()
    face(ctx, x - r * 0.55, y + fly, r * 0.8, { blink: !awake, mood: awake ? 'wow' : 'happy' })
  }

  draw(ctx) {
    const c = this.cell
    for (let i = 0; i < COLS * ROWS; i++) {
      const x = this.gx + (i % COLS) * c, y = this.gy + Math.floor(i / COLS) * c
      if (this.open.has(i)) {
        const at = this.opened?.get(i) ?? 0, k = Math.min(1, Math.max(0, (this.time - at) / 0.12))
        box(ctx, x + 1, y + 1, c - 2, c - 2, (i + Math.floor(i / COLS)) % 2 ? '#F3DDB0' : '#EBD2A0', { r: 5 })
        if (this.bee?.has(i)) this.bug(ctx, x + c / 2, y + c / 2, c * 0.3, !!this.woke)
        else if (this.count[i]) label(ctx, String(this.count[i]), x + c / 2, y + c / 2 + 1, c * 0.55 * (0.5 + 0.5 * k), { fill: NUM[this.count[i]], outline: C.white })
        if (k < 1) {
          ctx.globalAlpha = 1 - k
          tile(ctx, x + 1, y + 1 - k * 8, c - 2, c - 3, '#7CC65C', { r: 6, depth: 3, line: 2 })
          ctx.globalAlpha = 1
        }
        continue
      }
      const pressed = this.press?.i === i
      tile(ctx, x + 1, y + 1 + (pressed ? 2 : 0), c - 2, c - 4, (i + Math.floor(i / COLS)) % 2 ? '#7CC65C' : '#8BD36A', { r: 6, depth: pressed ? 1 : 3, line: 2 })
      if (this.flags.has(i)) {
        const pop = this.flagged?.i === i ? Math.max(0, 1 - (this.time - this.flagged.t) / 0.2) * 0.4 : 0
        ctx.save()
        ctx.translate(x + c / 2, y + c / 2)
        ctx.scale(1 + pop, 1 + pop)
        box(ctx, -1.5, -c * 0.32, 3, c * 0.6, C.ink)
        ctx.beginPath()
        ctx.moveTo(1, -c * 0.32)
        ctx.lineTo(c * 0.3, -c * 0.2)
        ctx.lineTo(1, -c * 0.06)
        ctx.closePath()
        ctx.fillStyle = C.red
        ctx.fill()
        ctx.lineWidth = 2
        ctx.strokeStyle = C.ink
        ctx.stroke()
        ctx.restore()
      }
    }
    // Dig or flag.
    const t = this.toggle
    box(ctx, t.x - 80, t.y - 20, 160, 44, C.ink, { r: 22 })
    box(ctx, t.x - 80, t.y - 23, 160, 44, C.cream, { stroke: C.ink, line: 3, r: 22 })
    box(ctx, t.x - 78 + (this.flagMode ? 78 : 0), t.y - 21, 78, 40, this.flagMode ? C.red : '#7CC65C', { stroke: C.ink, line: 2, r: 20 })
    label(ctx, 'Dig', t.x - 39, t.y - 1, 17, { fill: this.flagMode ? C.ink : C.white, outline: this.flagMode ? null : C.ink })
    label(ctx, 'Flag', t.x + 39, t.y - 1, 17, { fill: this.flagMode ? C.white : C.ink, outline: this.flagMode ? C.ink : null })
    this.drawHud(ctx, this.clock, { title: 'TIME', extra: ['BEES', String(BEES - this.flags.size)] })
  }
}
