// Fruit Merge: swipe to slide every fruit on the 4 by 4 crate; two alike that meet grow into the next fruit.
// The run ends when nothing can move.

import { buzz, sfx } from '../engine.js'
import { C, box, circle, label } from '../draw.js'
import { Solo, tile, face } from '../solo.js'

const N = 4
/** Each level: the crate tile color, the fruit color and its little extra. */
const FRUITS = [
  ['#FFE3E3', '#E8303F', 'cherry'], ['#FFE0E8', '#FF4F6B', 'berry'], ['#FFF6C8', '#FFD43D', 'lemon'], ['#FFE6C8', '#FF9A2E', 'orange'],
  ['#E6F7D8', '#7CCB3F', 'apple'], ['#F3EBFF', '#9C6BE8', 'plum'], ['#FFE8D6', '#FFB07A', 'peach'], ['#FFF0BF', '#F2B530', 'pine'],
  ['#E0F5E6', '#3FB06A', 'melon'], ['#FFE0E6', '#F25C7A', 'dragon'], ['#FFF4C0', '#FFC93D', 'star'],
]

export class FruitMerge extends Solo {
  get hint() { return 'Swipe to slide all the fruit · two alike grow into a bigger one' }

  build() {
    const a = this.area
    this.cell = Math.floor(Math.min(a.w - 24, a.h * 0.8) / N)
    this.bx = Math.round(this.w / 2 - (this.cell * N) / 2)
    this.by = Math.round(a.y + (a.h - this.cell * N) / 2 - 20)
    this.tiles = []
    this.score = 0
    this.id = 0
    this.spawn()
    this.spawn()
  }

  spawn() {
    const free = [...Array(N * N).keys()].filter(i => !this.tiles.some(t => t.i === i))
    if (!free.length) return
    const i = free[Math.floor(Math.random() * free.length)]
    this.tiles.push({ id: this.id++, v: Math.random() < 0.9 ? 0 : 1, i, from: i, born: this.time + 0.08 })
  }

  /** Slides everything one way; returns whether anything moved. */
  move(d) {
    const [dx, dy] = { L: [-1, 0], R: [1, 0], U: [0, -1], D: [0, 1] }[d]
    const at = new Map(this.tiles.map(t => [t.i, t]))
    const order = [...Array(N).keys()]
    if (dx > 0 || dy > 0) order.reverse()
    let moved = false, gain = 0, top = -1
    const gone = []
    for (const t of this.tiles) t.from = t.i
    for (let line = 0; line < N; line++) {
      let wall = -1, last = null
      for (const k of order) {
        const x = dx ? k : line, y = dy ? k : line, t = at.get(y * N + x)
        if (!t) continue
        if (last && last.v === t.v && !last.grown) {
          gone.push(t)
          t.i = last.i
          last.v++
          last.grown = true
          last.pop = this.time + 0.1
          gain += 2 ** (last.v + 1)
          top = Math.max(top, last.v)
          moved = true
          continue
        }
        const slot = wall === -1 ? (dx > 0 || dy > 0 ? N - 1 : 0) : wall + (dx > 0 || dy > 0 ? -1 : 1)
        wall = slot
        const i = dx ? y * N + slot : slot * N + x
        if (i !== t.i) moved = true
        t.i = i
        last = t
      }
    }
    if (!moved) return false
    this.ghosts = gone.map(t => ({ ...t }))
    this.tiles = this.tiles.filter(t => !gone.includes(t))
    for (const t of this.tiles) t.grown = false
    this.slid = this.time
    this.score += gain
    if (gain) {
      this.bumpHud()
      sfx(top >= 5 ? 'cheer' : 'pop')
      buzz(top >= 5 ? 25 : 12)
      if (top >= 6) {
        const t = this.tiles.find(t => t.v === top), p = this.spot(t.i)
        this.confetti(p.x, p.y, [FRUITS[top][1], C.white, C.yellow], 26)
        this.say(`${FRUITS[top][2] === 'star' ? 'STAR!' : 'Yum!'}`, p.x, p.y, { size: 34, color: C.yellow, hold: 0.3 })
      }
    } else sfx('tick')
    this.after(0.1, () => {
      this.spawn()
      if (!this.canMove()) this.after(0.6, () => this.finish(this.score))
    })
    return true
  }

  canMove() {
    if (this.tiles.length < N * N) return true
    const v = new Map(this.tiles.map(t => [t.i, t.v]))
    for (let i = 0; i < N * N; i++) if ((i % N < N - 1 && v.get(i) === v.get(i + 1)) || (i < N * (N - 1) && v.get(i) === v.get(i + N))) return true
    return false
  }

  spot(i) { return { x: this.bx + (i % N + 0.5) * this.cell, y: this.by + (Math.floor(i / N) + 0.5) * this.cell } }

  touchDown(id, x, y) { this.swipe = { id, x, y } }

  touchMove(id, x, y) {
    const s = this.swipe
    if (s?.id !== id) return
    const dx = x - s.x, dy = y - s.y
    if (Math.hypot(dx, dy) < 26) return
    this.swipe = null
    if (!this.move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'R' : 'L') : dy > 0 ? 'D' : 'U')) buzz(4)
  }

  touchUp() { this.swipe = null }

  drawStatic(ctx) {
    this.backdrop(ctx, 'kitchen')
    const s = this.cell * N
    box(ctx, this.bx - 14, this.by - 6, s + 28, s + 28, 'rgba(36,33,59,0.3)', { r: 22 })
    box(ctx, this.bx - 14, this.by - 14, s + 28, s + 28, '#D9934B', { stroke: C.ink, line: 4, r: 22 })
    for (let i = 0; i < N * N; i++) {
      const p = this.spot(i)
      box(ctx, p.x - this.cell / 2 + 5, p.y - this.cell / 2 + 5, this.cell - 10, this.cell - 10, '#B4773F', { r: 14 })
    }
    // A ladder of the fruits, so the next one is never a mystery.
    const y = this.by + s + 38, step = Math.min(30, (this.field.w - 20) / FRUITS.length)
    FRUITS.forEach((f, k) => this.fruit(ctx, k, this.w / 2 + (k - (FRUITS.length - 1) / 2) * step, y, step * 0.36, false))
  }

  fruit(ctx, v, x, y, r, faces = true) {
    const [, color, kind] = FRUITS[v]
    ctx.save()
    ctx.translate(x, y)
    ctx.lineJoin = 'round'
    ctx.lineWidth = Math.max(2, r * 0.12)
    ctx.strokeStyle = C.ink
    ctx.beginPath()
    if (kind === 'star') {
      for (let i = 0; i < 10; i++) ctx.lineTo(Math.cos((i * Math.PI) / 5 - Math.PI / 2) * r * (i % 2 ? 0.55 : 1.15), Math.sin((i * Math.PI) / 5 - Math.PI / 2) * r * (i % 2 ? 0.55 : 1.15))
      ctx.closePath()
    } else if (kind === 'berry') {
      ctx.moveTo(0, r)
      ctx.bezierCurveTo(-r * 1.3, r * 0.1, -r * 0.9, -r * 0.9, 0, -r * 0.7)
      ctx.bezierCurveTo(r * 0.9, -r * 0.9, r * 1.3, r * 0.1, 0, r)
    } else if (kind === 'pine' || kind === 'lemon') ctx.ellipse(0, 0, r * (kind === 'pine' ? 0.8 : 1.05), r * (kind === 'pine' ? 1 : 0.82), 0, 0, Math.PI * 2)
    else circle(ctx, 0, 0, r)
    ctx.fillStyle = color
    ctx.fill()
    ctx.stroke()
    if (kind === 'melon' || kind === 'pine') {
      ctx.save()
      ctx.clip()
      ctx.strokeStyle = 'rgba(36,33,59,0.35)'
      ctx.lineWidth = r * 0.1
      for (let k = -2; k <= 2; k++) {
        ctx.beginPath()
        if (kind === 'melon') ctx.ellipse(k * r * 0.4, 0, r * 0.12, r, 0, 0, Math.PI * 2)
        else {
          ctx.moveTo(k * r * 0.5 - r, -r)
          ctx.lineTo(k * r * 0.5 + r, r)
          ctx.moveTo(k * r * 0.5 + r, -r)
          ctx.lineTo(k * r * 0.5 - r, r)
        }
        ctx.stroke()
      }
      ctx.restore()
    }
    if (kind === 'berry') for (const [sx, sy] of [[-0.4, 0], [0.35, -0.1], [0, 0.45], [-0.1, -0.35], [0.45, 0.35]]) {
      ctx.fillStyle = '#FFE08A'
      ctx.beginPath()
      ctx.ellipse(sx * r, sy * r, r * 0.06, r * 0.1, 0, 0, Math.PI * 2)
      ctx.fill()
    }
    if (kind !== 'star') {
      // A stem and a leaf.
      ctx.lineWidth = Math.max(2, r * 0.12)
      ctx.beginPath()
      ctx.moveTo(0, -r * 0.8)
      ctx.quadraticCurveTo(r * 0.1, -r * 1.2, r * 0.25, -r * 1.25)
      ctx.stroke()
      ctx.beginPath()
      ctx.ellipse(r * 0.38, -r * 0.95, r * 0.32, r * 0.15, -0.5, 0, Math.PI * 2)
      ctx.fillStyle = '#5DBB63'
      ctx.fill()
      ctx.lineWidth = Math.max(1.5, r * 0.08)
      ctx.stroke()
    }
    ctx.fillStyle = 'rgba(255,255,255,0.55)'
    ctx.beginPath()
    ctx.ellipse(-r * 0.38, -r * 0.35, r * 0.22, r * 0.13, -0.6, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
    if (faces) face(ctx, x, y + r * 0.12, r * 0.9, { blink: (this.time + v) % 4 > 3.85, mood: v >= 9 ? 'wow' : 'happy' })
  }

  draw(ctx) {
    const k = Math.min(1, (this.time - (this.slid ?? -9)) / 0.1), c = this.cell
    const place = t => {
      const a = this.spot(t.from), b = this.spot(t.i)
      return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k }
    }
    for (const t of [...(k < 1 ? this.ghosts ?? [] : []), ...this.tiles]) {
      const p = place(t), born = Math.min(1, Math.max(0, (this.time - t.born) / 0.15))
      const pop = t.pop && this.time > t.pop ? 1 + 0.25 * Math.max(0, 1 - (this.time - t.pop) / 0.15) : 1
      const s = (t.born > this.time ? 0 : born) * pop
      if (s <= 0) continue
      ctx.save()
      ctx.translate(p.x, p.y)
      ctx.scale(s, s)
      tile(ctx, -c / 2 + 5, -c / 2 + 4, c - 10, c - 12, FRUITS[t.v][0], { r: 14, depth: 5 })
      this.fruit(ctx, t.v, 0, -4, c * 0.27)
      label(ctx, String(2 ** (t.v + 1)), c / 2 - 18, c / 2 - 19, 13, { fill: C.ink, outline: null })
      ctx.restore()
    }
    this.drawHud(ctx, this.score)
  }
}
