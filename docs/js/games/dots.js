// Dots and Boxes: tap between two dots to draw a line. Close a box to claim it and go again.

import { Scene, buzz } from '../engine.js'
import { C, PLAYER_COLOR, box, seg, disc } from '../draw.js'
import { create, drawEdge, finished, score } from '../rules/dots.js'

const D = 6

export class DotsAndBoxes extends Scene {
  get countdown() { return false }
  get hint() { return 'Tap between two dots to draw a line · close a box to go again' }

  build() {
    this.gap = Math.min(this.W - 60, this.field.h * 0.58) / (D - 1)
    this.ox = this.field.x + (this.W - this.gap * (D - 1)) / 2
    this.oy = this.midY - (this.gap * (D - 1)) / 2
    this.state = create(D)
    this.state.turn = Math.random() < 0.5 ? 0 : 1
    /** Growth (0 to 1) of lines and boxes that were just drawn, keyed 'e<edge>' / 'b<box>'. */
    this.grow = {}
  }

  dot(r, c) { return { x: this.ox + c * this.gap, y: this.oy + r * this.gap } }

  /** Both ends of edge e. */
  ends(e) {
    const H = D * (D - 1)
    if (e < H) {
      const r = Math.floor(e / (D - 1)), c = e % (D - 1)
      return [this.dot(r, c), this.dot(r, c + 1)]
    }
    const r = Math.floor((e - H) / D), c = (e - H) % D
    return [this.dot(r, c), this.dot(r + 1, c)]
  }

  drawStatic(ctx) {
    ctx.fillStyle = '#FFF3DE'
    ctx.fillRect(0, 0, this.w, this.h)
    const span = this.gap * (D - 1)
    box(ctx, this.ox - 24, this.oy - 24, span + 48, span + 48, C.white, { stroke: C.ink, line: 4, r: 20 })
  }

  draw(ctx) {
    const { state: s, gap } = this
    s.boxes.forEach((pl, b) => {
      if (pl === -1) return
      const r = Math.floor(b / (D - 1)), c = b % (D - 1), p = this.dot(r, c)
      const k = this.grow[`b${b}`] ?? 1
      const inset = 5 + (1 - k) * gap * 0.4
      box(ctx, p.x + inset, p.y + inset, gap - inset * 2, gap - inset * 2, PLAYER_COLOR[pl], { r: 8 })
      // A tiny face, so claimed boxes look like little blobs.
      for (const side of [-1, 1]) disc(ctx, p.x + gap / 2 + side * gap * 0.12, p.y + gap / 2 - 2, gap * 0.06 * k, C.white, 0, false)
    })
    s.edges.forEach((pl, e) => {
      const [a, b] = this.ends(e)
      if (pl === -1) {
        seg(ctx, a.x, a.y, b.x, b.y, 'rgba(36,33,59,0.08)', 4)
        return
      }
      const k = this.grow[`e${e}`] ?? 1
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2
      const ax = mx + (a.x - mx) * k, ay = my + (a.y - my) * k, bx = mx + (b.x - mx) * k, by = my + (b.y - my) * k
      seg(ctx, ax, ay, bx, by, C.ink, 10)
      seg(ctx, ax, ay, bx, by, PLAYER_COLOR[pl], 6)
    })
    for (let r = 0; r < D; r++) for (let c = 0; c < D; c++) {
      const p = this.dot(r, c)
      disc(ctx, p.x, p.y, 6, C.ink, 0, false)
    }
    this.drawTurnBar(ctx, s.turn)
    const infoY = (this.H - (gap * (D - 1)) / 2 - 24) / 2
    this.drawTurnText(ctx, s.turn, infoY + 18)
    this.drawScore(ctx, [score(s, 0), score(s, 1)], infoY - 22, 28)
  }

  touchDown(id, x, y) {
    if (this.over) return
    const s = this.state
    let best = -1, bestD = this.gap * 0.42
    s.edges.forEach((pl, e) => {
      if (pl !== -1) return
      const [a, b] = this.ends(e)
      const d = Math.hypot(x - (a.x + b.x) / 2, y - (a.y + b.y) / 2)
      if (d < bestD) {
        best = e
        bestD = d
      }
    })
    if (best < 0) return
    const mover = s.turn, before = s.boxes.slice()
    const made = drawEdge(s, best)
    this.animate(`e${best}`)
    s.boxes.forEach((pl, b) => { if (pl !== -1 && before[b] === -1) this.animate(`b${b}`) })
    buzz(made ? 25 : 8)
    if (made) this.pop(made > 1 ? `+${made} boxes!` : 'Box! Go again', { players: [mover], size: 30, color: C.yellow, hold: 0.3 })
    if (finished(s)) {
      const a = score(s, 0), b = score(s, 1)
      this.finish(a === b ? null : a > b ? 0 : 1)
    }
  }

  animate(key) {
    this.grow[key] = 0
    this.tween(this.grow, key, 1, 0.2)
  }
}
