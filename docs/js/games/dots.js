// Dots and Boxes: tap between two dots to draw a line. Close a box to claim it and go again.

import { Scene, buzz } from '../engine.js'
import { C, PLAYER_COLOR, box, seg, disc } from '../draw.js'
import { View3D, Pieces, puck, block, blob } from '../three-kit.js'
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

  /** Kinds: 'dot', 'h0'/'v0' and 'h1'/'v1' for lines, 'b0'/'b1' for the blobs living in claimed boxes. */
  makePiece(kind) {
    const gap = this.gap
    if (kind === 'dot') return puck(C.ink, 6, 8)
    const pl = +kind[1]
    if (kind[0] === 'b') return blob(PLAYER_COLOR[pl], gap * 0.3, pl === 0 ? 0 : Math.PI)
    return kind[0] === 'h' ? block(PLAYER_COLOR[pl], gap - 8, 7, 7) : block(PLAYER_COLOR[pl], 7, 7, gap - 8)
  }

  draw(ctx) {
    const { state: s, gap } = this
    this.v3 ??= new View3D(this, { floor: false })
    const pool = (this.pool3 ??= new Pieces(this.v3, k => this.makePiece(k)))
    pool.begin()
    const H = D * (D - 1)
    s.boxes.forEach((pl, b) => {
      if (pl === -1) return
      const r = Math.floor(b / (D - 1)), c = b % (D - 1), p = this.dot(r, c)
      const k = this.grow[`b${b}`] ?? 1
      pool.put(`b${pl}`, { x: p.x + gap / 2, y: p.y + gap / 2 }, (1 - k) * 50, Math.max(0.01, k))
    })
    s.edges.forEach((pl, e) => {
      const [a, b] = this.ends(e)
      if (pl === -1) {
        seg(ctx, a.x, a.y, b.x, b.y, 'rgba(36,33,59,0.08)', 4)
        return
      }
      const k = this.grow[`e${e}`] ?? 1
      const m = pool.put(`${e < H ? 'h' : 'v'}${pl}`, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })
      m.scale.set(e < H ? k : 1, 1, e < H ? 1 : k)
    })
    for (let r = 0; r < D; r++) for (let c = 0; c < D; c++) pool.put('dot', this.dot(r, c))
    this.v3.draw(ctx)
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
