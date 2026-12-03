// Slide Puzzle: the same scrambled picture for both. Tap a tile in line with the gap to slide it. First to 2 pictures.

import { Scene, PLAYERS, other, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, label } from '../draw.js'
import { View3D, card3, paintTexture } from '../three-kit.js'

const N = 3, WIN = 2, LAST = N * N - 1

/** Pictures painted on a 100 by 100 square. */
const PICTURES = [
  c => {
    c.fillStyle = '#58C4F0'
    c.fillRect(0, 0, 100, 100)
    sun(c, 50, 50, 46, 16, '#FFC93D')
    face(c, 50, 50, 1.15)
  },
  c => {
    c.fillStyle = '#FF9EB8'
    c.fillRect(0, 0, 100, 100)
    for (const k of [-1, 1]) blobAt(c, 50 + k * 27, 24, 15, '#FFFDF7')
    blobAt(c, 50, 55, 38, '#FFFDF7')
    for (const k of [-1, 1]) {
      circle(c, 50 + k * 27, 25, 7)
      c.fillStyle = '#FF9EB8'
      c.fill()
    }
    face(c, 50, 54, 1.15)
  },
  c => {
    c.fillStyle = '#FFE08A'
    c.fillRect(0, 0, 100, 100)
    c.beginPath()
    c.moveTo(74, 52)
    c.lineTo(97, 30)
    c.lineTo(97, 74)
    c.closePath()
    ink(c, '#FF8F3A')
    blobAt(c, 42, 52, 36, '#FF6B7E')
    for (const [x, y] of [[62, 34], [66, 54], [60, 72]]) blobAt(c, x, y, 5, '#FFC93D', 3)
    face(c, 34, 50, 1)
  },
  c => {
    c.fillStyle = '#3B3F9A'
    c.fillRect(0, 0, 100, 100)
    for (const [x, y] of [[12, 14], [84, 12], [90, 50], [10, 60], [22, 88], [78, 90]]) sun(c, x, y, 7, 5, '#FFC93D', 2)
    c.beginPath()
    c.ellipse(50, 56, 48, 15, -0.35, 0, Math.PI * 2)
    ink(c, '#FFC93D')
    blobAt(c, 50, 52, 31, '#B98CFF')
    face(c, 50, 50, 1)
  },
  c => {
    c.fillStyle = '#8FE0A8'
    c.fillRect(0, 0, 100, 100)
    box(c, 40, 56, 20, 38, '#FFF3DE', { stroke: C.ink, line: 4, r: 8 })
    c.beginPath()
    c.arc(50, 56, 42, Math.PI, 0)
    c.closePath()
    ink(c, '#FF5A6B')
    for (const [x, y, r] of [[50, 28, 8], [26, 42, 6], [74, 42, 6], [40, 48, 4], [61, 48, 4]]) {
      circle(c, x, y, r)
      c.fillStyle = C.white
      c.fill()
    }
    face(c, 50, 74, 0.62)
  },
]

function ink(c, fill, line = 4) {
  c.lineJoin = 'round'
  c.fillStyle = fill
  c.fill()
  c.lineWidth = line
  c.strokeStyle = C.ink
  c.stroke()
}
function blobAt(c, x, y, r, fill, line = 4) {
  circle(c, x, y, r)
  ink(c, fill, line)
}
function sun(c, x, y, r, points, fill, line = 4) {
  c.beginPath()
  for (let i = 0; i < points * 2; i++) {
    const a = (i * Math.PI) / points - Math.PI / 2, d = i % 2 ? r * (points < 8 ? 0.5 : 0.78) : r
    c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d)
  }
  c.closePath()
  ink(c, fill, line)
}
function face(c, x, y, s) {
  for (const k of [-1, 1]) {
    blobAt(c, x + k * 12 * s, y - 4 * s, 8 * s, '#FFFFFF', 3)
    circle(c, x + k * 12 * s, y - 3 * s, 4 * s)
    c.fillStyle = C.ink
    c.fill()
    circle(c, x + k * 20 * s, y + 8 * s, 4 * s)
    c.fillStyle = 'rgba(255,90,120,0.5)'
    c.fill()
  }
  c.beginPath()
  c.arc(x, y + 6 * s, 8 * s, 0.2, Math.PI - 0.2)
  c.lineWidth = 3.5
  c.lineCap = 'round'
  c.strokeStyle = C.ink
  c.stroke()
}

export class SlidePuzzle extends Scene {
  get hint() { return 'Tap tiles to slide them into the gap · rebuild the picture' }

  build() {
    this.score = [0, 0]
    this.size = Math.min(this.W - 24, this.H - 88)
    this.cell = this.size / N
    this.order = PICTURES.map((_, i) => i).sort(() => Math.random() - 0.5)
    this.round = 0
    this.state = 'wait'
    this.boards = PLAYERS.map(() => [])
    this.deal()
  }

  /** A scramble made of legal slides, so it can always be undone. */
  deal() {
    this.pic = this.order[this.round % this.order.length]
    const b = Array.from({ length: N * N }, (_, i) => i)
    let gap = LAST, was = -1
    for (let k = 0; k < 18 + this.round * 4; k++) {
      const next = [gap - N, gap + N, ...(gap % N ? [gap - 1] : []), ...(gap % N < N - 1 ? [gap + 1] : [])].filter(i => i >= 0 && i < N * N && i !== was)
      const to = next[Math.floor(Math.random() * next.length)]
      ;[b[gap], b[to]] = [b[to], b[gap]]
      was = gap
      gap = to
    }
    if (b.every((p, i) => p === i)) return this.deal()
    this.boards = PLAYERS.map(() => [...b])
    this.round++
    this.t0 = this.time
    this.moves = [0, 0]
    this.show = this.boards.map(board => board.map((_, i) => this.slot(i)))
  }

  begin() {
    this.t0 = this.time
    this.state = 'play'
  }

  /** Local center of cell `i` (0 is the top left for its player). */
  slot(i) { return { x: this.W / 2 + (i % N - 1) * this.cell, y: 62 + this.size / 2 + (1 - Math.floor(i / N)) * this.cell } }

  drawStatic(ctx) {
    this.tabletop(ctx, 'room')
    for (const pl of PLAYERS) this.local(ctx, pl, () => {
      const s = this.size, x = this.W / 2 - s / 2, y = 62
      box(ctx, x - 9, y - 14, s + 18, s + 18, 'rgba(10,6,40,0.45)', { r: 18 })
      box(ctx, x - 9, y - 9, s + 18, s + 18, '#B4773F', { stroke: C.ink, line: 5, r: 18 })
      box(ctx, x - 2, y - 2, s + 4, s + 4, '#6E4529', { stroke: C.ink, line: 3, r: 8 })
    })
  }

  build3D() {
    const v = new View3D(this, { floor: false }), k = this.cell - 5
    // Every picture's tiles are made once; only the current ones are shown.
    this.tiles3 = PICTURES.map(paint => PLAYERS.map(pl => Array.from({ length: N * N }, (_, i) => {
      const map = paintTexture(60, 60, c => {
        c.save()
        c.scale(60 / (100 / N), 60 / (100 / N))
        c.translate(-(i % N) * (100 / N), -Math.floor(i / N) * (100 / N))
        paint(c)
        c.restore()
        c.lineWidth = 2
        c.strokeStyle = 'rgba(255,255,255,0.5)'
        c.strokeRect(1, 1, 58, 58)
        circle(c, 10, 10, 7)
        c.fillStyle = 'rgba(36,33,59,0.65)'
        c.fill()
        label(c, String(i + 1), 10, 10.5, 9, { outline: null })
      })
      const g = v.add(card3(k, k, map, map, 14))
      g.rotation.y = this.angle(pl)
      g.visible = false
      return g
    })))
    return v
  }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), t = this.time
    this.tiles3.forEach((sets, n) => sets.forEach((tiles, pl) => tiles.forEach((g, i) => {
      const done = this.state === 'show' && this.by === pl
      g.visible = n === this.pic && (i !== LAST || done)
      if (!g.visible) return
      const at = this.boards[pl].indexOf(i), want = this.slot(at), s = this.show[pl][i]
      s.x += (want.x - s.x) * 0.4
      s.y += (want.y - s.y) * 0.4
      const inn = Math.min(1, Math.max(0, (t - this.t0) * 3 - i * 0.08))
      v.at(g, this.sp(s.x, s.y, pl), done ? Math.abs(Math.sin(t * 6 + i * 0.5)) * 16 : (1 - inn) * 60)
      g.scale.setScalar(Math.max(0.01, inn))
    })))
    v.draw(ctx)
    this.drawScore(ctx, this.score, 28, 24)
    for (const pl of PLAYERS) {
      const right = this.boards[pl].filter((p, i) => p === i && p !== LAST).length, p = this.sp(this.W - 54, 28, pl)
      label(ctx, `${right}/${LAST}`, p.x, p.y, 20, { angle: this.angle(pl), fill: right > 5 ? C.yellow : C.white })
    }
  }

  touchDown(id, x, y, pl) {
    if (this.state !== 'play') return
    const l = this.lp(x, y, pl), b = this.boards[pl], gap = b.indexOf(LAST)
    for (let i = 0; i < N * N; i++) {
      const s = this.slot(i)
      if (i === gap || Math.abs(l.x - s.x) > this.cell / 2 || Math.abs(l.y - s.y) > this.cell / 2) continue
      const sameRow = Math.floor(i / N) === Math.floor(gap / N), sameCol = i % N === gap % N
      if (!sameRow && !sameCol) return buzz(5)
      // Everything between the finger and the gap moves along.
      const step = sameRow ? Math.sign(i - gap) : Math.sign(i - gap) * N
      for (let k = gap; k !== i; k += step) b[k] = b[k + step]
      b[i] = LAST
      this.moves[pl]++
      buzz(12)
      if (b.every((p, k) => p === k)) this.award(pl)
      return
    }
  }

  award(pl) {
    this.state = 'show'
    this.by = pl
    this.score[pl]++
    this.show[pl][LAST] = this.slot(LAST)
    const p = this.sp(this.W / 2, 62 + this.size / 2, pl)
    this.confetti(p.x, p.y, [PLAYER_COLOR[pl], C.white, C.yellow], 40)
    this.pop('Done!', { players: [pl], size: 52, color: C.yellow })
    this.pop('So close!', { players: [other(pl)], size: 34 })
    sfx('cheer')
    buzz(30)
    this.after(2, () => {
      if (this.score[pl] >= WIN) return this.finish(pl)
      this.deal()
      this.state = 'play'
    })
  }
}
