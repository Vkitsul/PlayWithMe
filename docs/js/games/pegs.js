// Peg Solitaire on the English cross: a marble jumps over a neighbor into an empty hole, and the one jumped over
// is taken. Keep jumping until no jump is left; the fewer marbles stay, the better. One in the middle is perfect.

import { buzz, sfx } from '../engine.js'
import { C, box, circle, disc, label, shine } from '../draw.js'
import { Solo, face } from '../solo.js'

const N = 7, MID = 24
export const HOLES = [...Array(N * N).keys()].filter(i => {
  const x = i % N, y = Math.floor(i / N)
  return (x >= 2 && x <= 4) || (y >= 2 && y <= 4)
})
const COLORS = ['#4FB4FF', '#FF5A6B', '#FFC93D', '#6CCB5F', '#B98CFF']

/** Every jump as [from, over, to]. */
export function jumps(pegs) {
  const out = []
  for (const i of pegs) {
    const x = i % N, y = Math.floor(i / N)
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const ox = x + dx, oy = y + dy, tx = x + 2 * dx, ty = y + 2 * dy, to = ty * N + tx
      if (tx < 0 || ty < 0 || tx >= N || ty >= N || !HOLES.includes(to)) continue
      if (pegs.has(oy * N + ox) && !pegs.has(to)) out.push([i, oy * N + ox, to])
    }
  }
  return out
}

export class PegSolitaire extends Solo {
  get hint() { return 'Tap a marble, then the hole it jumps to · leave as few as you can' }
  get unit() { return 'left' }

  build() {
    const a = this.area
    this.cell = Math.floor(Math.min(a.w - 30, a.h - 90) / N)
    this.ox = Math.round(this.w / 2 - (N * this.cell) / 2)
    this.oy = Math.round(a.y + 10)
    this.pegs = new Set(HOLES.filter(i => i !== MID))
    this.color = new Map([...this.pegs].map(i => [i, COLORS[(i * 7) % COLORS.length]]))
    this.sel = -1
    this.history = []
    this.undo = { x: this.w / 2, y: this.oy + N * this.cell + 44 }
  }

  spot(i) { return { x: this.ox + (i % N + 0.5) * this.cell, y: this.oy + (Math.floor(i / N) + 0.5) * this.cell } }

  touchDown(id, x, y) {
    if (Math.abs(x - this.undo.x) < 60 && Math.abs(y - this.undo.y) < 22 && this.history.length) {
      const h = this.history.pop()
      this.pegs = h.pegs
      this.color = h.color
      this.sel = -1
      return sfx('pop')
    }
    const cx = Math.floor((x - this.ox) / this.cell), cy = Math.floor((y - this.oy) / this.cell), i = cy * N + cx
    if (cx < 0 || cy < 0 || cx >= N || cy >= N || !HOLES.includes(i)) return
    if (this.pegs.has(i)) {
      this.sel = this.sel === i ? -1 : i
      return sfx('tick')
    }
    const j = jumps(this.pegs).find(([from, , to]) => from === this.sel && to === i)
    if (!j) return buzz(4)
    this.history.push({ pegs: new Set(this.pegs), color: new Map(this.color) })
    const [from, over, to] = j
    this.pegs.delete(from)
    this.pegs.delete(over)
    this.pegs.add(to)
    this.color.set(to, this.color.get(from))
    this.hop = { from, to, t: this.time }
    const p = this.spot(over)
    this.puff(p.x, p.y, this.color.get(over), 10, 5)
    this.sel = -1
    sfx('pop')
    buzz(14)
    this.bumpHud()
    if (!jumps(this.pegs).length) {
      const n = this.pegs.size, perfect = n === 1 && this.pegs.has(MID)
      this.live = false
      this.say(perfect ? 'Perfect!' : n === 1 ? 'Just one!' : `${n} left`, this.w / 2, this.h / 2, { size: 44, color: n <= 2 ? C.yellow : C.white, hold: 0.6 })
      if (n <= 2) this.confetti(this.w / 2, this.h / 2, [C.yellow, C.white, C.blue], 44)
      sfx(n <= 2 ? 'cheer' : 'go')
      this.after(1.4, () => this.finish(n))
    }
  }

  drawStatic(ctx) {
    this.backdrop(ctx, 'forest')
    const s = N * this.cell, cx = this.w / 2, cy = this.oy + s / 2
    circle(ctx, cx + 2, cy + 8, s * 0.56)
    ctx.fillStyle = 'rgba(36,33,59,0.3)'
    ctx.fill()
    circle(ctx, cx, cy, s * 0.56)
    ctx.fillStyle = '#C98A4B'
    ctx.fill()
    ctx.lineWidth = 5
    ctx.strokeStyle = C.ink
    ctx.stroke()
    circle(ctx, cx, cy, s * 0.5)
    ctx.lineWidth = 3
    ctx.strokeStyle = 'rgba(80,40,10,0.35)'
    ctx.stroke()
    for (const i of HOLES) {
      const p = this.spot(i)
      circle(ctx, p.x, p.y, this.cell * 0.22)
      ctx.fillStyle = '#6E4529'
      ctx.fill()
      ctx.lineWidth = 2
      ctx.strokeStyle = C.ink
      ctx.stroke()
    }
  }

  draw(ctx) {
    const c = this.cell, moves = this.sel >= 0 ? jumps(this.pegs).filter(([f]) => f === this.sel) : []
    for (const [, , to] of moves) {
      const p = this.spot(to)
      circle(ctx, p.x, p.y, c * 0.3 + Math.sin(this.time * 8) * 2)
      ctx.lineWidth = 3
      ctx.strokeStyle = C.yellow
      ctx.stroke()
    }
    const movable = new Set(jumps(this.pegs).map(([f]) => f))
    for (const i of this.pegs) {
      let p = this.spot(i), lift = i === this.sel ? 10 : 0
      const h = this.hop
      if (h?.to === i && this.time - h.t < 0.2) {
        const k = (this.time - h.t) / 0.2, a = this.spot(h.from)
        p = { x: a.x + (p.x - a.x) * k, y: a.y + (p.y - a.y) * k }
        lift = Math.sin(k * Math.PI) * 26
      }
      const r = c * 0.36
      if (lift) {
        circle(ctx, p.x, p.y + 3, r * 0.8)
        ctx.fillStyle = 'rgba(36,33,59,0.3)'
        ctx.fill()
      }
      disc(ctx, p.x, p.y - lift, r, this.color.get(i), 3, !lift)
      shine(ctx, p.x, p.y - lift, r)
      if (movable.has(i) || i === this.sel) face(ctx, p.x, p.y - lift + r * 0.1, r * 0.95, { blink: (this.time + i * 0.3) % 4.5 > 4.37, mood: i === this.sel ? 'wow' : 'happy' })
    }
    const u = this.undo, off = !this.history.length
    box(ctx, u.x - 58, u.y - 18, 116, 40, C.ink, { r: 20 })
    box(ctx, u.x - 58, u.y - 21, 116, 40, off ? '#CFC8D8' : C.yellow, { stroke: C.ink, line: 3, r: 20 })
    label(ctx, 'Undo', u.x, u.y - 1, 17, { fill: C.ink, outline: null })
    this.drawHud(ctx, String(this.pegs.size), { title: 'MARBLES' })
  }
}
