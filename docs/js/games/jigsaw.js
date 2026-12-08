// Jigsaw: twenty pieces of a picture lie scattered under the board. Drag each one to its place; close enough and it
// clicks in. As fast as you can.

import { buzz, sfx } from '../engine.js'
import { C, box, label } from '../draw.js'
import { Solo, shuffle } from '../solo.js'

const COLS = 4, ROWS = 5, PICTURES = 4, SNAP = 18

/** Tab directions of every piece side: [top, right, bottom, left], 1 sticks out, -1 goes in, 0 is the frame. */
export function cuts(random = Math.random) {
  const side = () => (random() < 0.5 ? 1 : -1)
  const h = Array.from({ length: ROWS }, () => Array.from({ length: COLS - 1 }, side))
  const v = Array.from({ length: ROWS - 1 }, () => Array.from({ length: COLS }, side))
  return Array.from({ length: ROWS * COLS }, (_, i) => {
    const r = Math.floor(i / COLS), c = i % COLS
    return [r ? -v[r - 1][c] : 0, c < COLS - 1 ? h[r][c] : 0, r < ROWS - 1 ? v[r][c] : 0, c ? -h[r][c - 1] : 0]
  })
}

/** Outline of a piece of size s with its top-left corner at (0, 0). */
function outline(ctx, s, tabs) {
  const corners = [[0, 0], [s, 0], [s, s], [0, s], [0, 0]]
  ctx.beginPath()
  ctx.moveTo(0, 0)
  for (let k = 0; k < 4; k++) {
    const [ax, ay] = corners[k], [bx, by] = corners[k + 1], dx = bx - ax, dy = by - ay, t = tabs[k]
    if (t) {
      const nx = (dy / s) * t * s * 0.32, ny = (-dx / s) * t * s * 0.32
      const p1 = [ax + dx * 0.36, ay + dy * 0.36], p2 = [ax + dx * 0.64, ay + dy * 0.64]
      ctx.lineTo(...p1)
      ctx.bezierCurveTo(p1[0] + nx - dx * 0.12, p1[1] + ny - dy * 0.12, p2[0] + nx + dx * 0.12, p2[1] + ny + dy * 0.12, ...p2)
    }
    ctx.lineTo(bx, by)
  }
  ctx.closePath()
}

export class Jigsaw extends Solo {
  get unit() { return 'time' }
  get hint() { return 'Drag every piece to its place on the board' }

  build() {
    const a = this.area
    this.size = Math.floor(Math.min((a.w - 40) / COLS, (a.h * 0.47) / ROWS))
    this.bx = this.w / 2 - (COLS * this.size) / 2
    this.by = a.y + 12
    this.tray = { x: a.x + 6, y: this.by + ROWS * this.size + 24, w: a.w - 12, h: a.y + a.h - (this.by + ROWS * this.size + 24) - 6 }
    this.picture = 1 + Math.floor(Math.random() * PICTURES)
    this.img = Object.assign(new Image(), { src: `img/jigsaw/${this.picture}.webp` })
    const tabs = cuts(), t = this.tray, s = this.size
    // Scattered over the tray in a shuffled grid, so every piece can be seen and grabbed.
    const spots = shuffle([...Array(ROWS * COLS).keys()]), per = 5
    this.pieces = spots.map((spot, i) => {
      const gx = spot % per, gy = Math.floor(spot / per), rows = Math.ceil((ROWS * COLS) / per)
      return {
        i, tabs: tabs[i], home: { x: this.bx + (i % COLS) * s, y: this.by + Math.floor(i / COLS) * s }, set: false,
        x: t.x + (gx + 0.5) * (t.w / per) - s / 2 + (Math.random() - 0.5) * 8, y: t.y + (gy + 0.5) * (t.h / rows) - s / 2 + (Math.random() - 0.5) * 8,
      }
    })
    this.drag = null
    this.done = false
  }

  /** Each piece painted once onto its own little canvas, with a margin for the tabs. */
  cutOut() {
    const s = this.size, m = Math.ceil(s * 0.34), dpr = this.dpr ?? 1
    const paper = () => {
      const cv = document.createElement('canvas')
      cv.width = cv.height = Math.ceil((s + 2 * m) * dpr)
      const g = cv.getContext('2d')
      g.scale(dpr, dpr)
      g.translate(m, m)
      return [cv, g]
    }
    for (const p of this.pieces) {
      const [shade, sg] = paper()
      outline(sg, s, p.tabs)
      sg.fillStyle = 'rgba(36,33,59,0.3)'
      sg.fill()
      p.shadow = shade
      const [cv, g] = paper()
      outline(g, s, p.tabs)
      g.save()
      g.clip()
      g.drawImage(this.img, -(p.i % COLS) * s, -Math.floor(p.i / COLS) * s, COLS * s, ROWS * s)
      g.restore()
      g.lineWidth = 2.5
      g.strokeStyle = C.ink
      g.stroke()
      p.canvas = cv
      p.m = m
    }
    this.cut = true
  }

  drawStatic(ctx) {
    this.backdrop(ctx, 'room', 'tables')
    const s = this.size
    box(ctx, this.bx - 8, this.by - 4, COLS * s + 16, ROWS * s + 16, 'rgba(36,33,59,0.4)', { r: 14 })
    box(ctx, this.bx - 8, this.by - 8, COLS * s + 16, ROWS * s + 16, '#F6E6C8', { stroke: C.ink, line: 4, r: 14 })
    box(ctx, this.tray.x, this.tray.y, this.tray.w, this.tray.h, 'rgba(255,255,255,0.12)', { stroke: 'rgba(255,255,255,0.35)', line: 2, r: 16 })
  }

  touchDown(id, x, y) {
    if (this.done || !this.cut || this.drag) return
    const s = this.size
    for (let k = this.pieces.length - 1; k >= 0; k--) {
      const p = this.pieces[k]
      if (p.set || x < p.x - 6 || x > p.x + s + 6 || y < p.y - 6 || y > p.y + s + 6) continue
      this.pieces.splice(k, 1)
      this.pieces.push(p)
      this.drag = { id, p, dx: x - p.x, dy: y - p.y }
      sfx('tick')
      return buzz(4)
    }
  }

  touchMove(id, x, y) {
    const d = this.drag
    if (d?.id !== id) return
    d.p.x = Math.max(-this.size / 2, Math.min(this.w - this.size / 2, x - d.dx))
    d.p.y = Math.max(this.area.y - this.size / 2, Math.min(this.h - this.size / 2, y - d.dy))
  }

  touchUp(id) {
    const d = this.drag
    if (d?.id !== id) return
    this.drag = null
    const p = d.p
    if (Math.hypot(p.x - p.home.x, p.y - p.home.y) > SNAP) return sfx('tap')
    Object.assign(p, p.home, { set: true })
    // Placed pieces go to the bottom of the pile.
    this.pieces.splice(this.pieces.indexOf(p), 1)
    this.pieces.unshift(p)
    sfx('pop')
    buzz(12)
    this.puff(p.x + this.size / 2, p.y + this.size / 2, '#FFF6D8', 6, 4)
    if (this.pieces.every(q => q.set)) {
      this.done = true
      this.stopped = this.time
      this.confetti(this.w / 2, this.by + (ROWS * this.size) / 2, [C.yellow, C.white, C.blue, '#FF5A6B'], 50)
      this.say('Picture done!', this.w / 2, this.tray.y + this.tray.h / 2, { size: 36, color: C.yellow, hold: 0.8 })
      this.after(1.6, () => this.finish(Math.round(this.elapsed)))
    }
  }

  draw(ctx) {
    const s = this.size
    if (!this.img.complete || !this.img.naturalWidth) {
      label(ctx, 'Loading…', this.w / 2, this.h / 2, 22)
      return this.drawHud(ctx, this.clock, { title: 'TIME' })
    }
    if (!this.cut) this.cutOut()
    ctx.save()
    ctx.globalAlpha = 0.16
    ctx.drawImage(this.img, this.bx, this.by, COLS * s, ROWS * s)
    ctx.restore()
    for (const p of this.pieces) {
      const lift = this.drag?.p === p ? 6 : 0, w = s + 2 * p.m
      if (!p.set) {
        ctx.drawImage(p.shadow, p.x - p.m + 2, p.y - p.m + 4 + lift, w, w)
      }
      ctx.drawImage(p.canvas, p.x - p.m, p.y - p.m - lift, w, w)
    }
    this.drawHud(ctx, this.clock, { title: 'TIME', extra: ['LEFT', `${this.pieces.filter(p => !p.set).length}`] })
  }
}
