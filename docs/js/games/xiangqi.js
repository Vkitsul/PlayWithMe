// Xiangqi (rules in rules/xiangqi.js): Chinese chess, with cannons that shoot over a piece, elephants that stay on their
// bank of the river and generals that never leave the palace.

import { Scene, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, label } from '../draw.js'
import { THREE, View3D, canvasTexture, puck } from '../three-kit.js'
import * as rules from '../rules/xiangqi.js'

const { COLS, ROWS, SIZE } = rules, SLIDE = 0.26
const TELL = {
  g: 'General · one step, inside the palace', a: 'Advisor · one diagonal step, inside the palace', e: 'Elephant · two diagonal steps, on its own bank',
  h: 'Horse · one straight, one diagonal', r: 'Chariot · any straight line', c: 'Cannon · captures by jumping over one piece', s: 'Soldier · forward, past the river sideways too',
}

/** The picture of a piece around (0, 0), about 100 wide. */
function icon(c, k) {
  c.lineWidth = 9
  c.lineJoin = c.lineCap = 'round'
  c.strokeStyle = C.ink
  const path = (fill, draw) => {
    c.beginPath()
    draw()
    c.fillStyle = fill
    c.fill()
    c.stroke()
  }
  const poly = (fill, ...p) => path(fill, () => {
    p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)))
    c.closePath()
  })
  const dot = (x, y, r, fill = C.ink) => {
    c.beginPath()
    c.arc(x, y, r, 0, 7)
    c.fillStyle = fill
    c.fill()
  }
  if (k === 'g') {
    poly('#FFC93D', [-46, 34], [-50, -24], [-24, 2], [0, -42], [24, 2], [50, -24], [46, 34])
    path('#FF6B7A', () => c.roundRect(-46, 22, 92, 20, 8))
    for (const x of [-26, 0, 26]) dot(x, 32, 5, '#FFFDF7')
  } else if (k === 'a') {
    // A fan.
    path('#FFFDF7', () => {
      c.moveTo(0, 40)
      c.arc(0, 40, 80, -Math.PI * 0.82, -Math.PI * 0.18)
      c.closePath()
    })
    c.lineWidth = 6
    for (const a of [-0.66, -0.5, -0.34]) {
      c.beginPath()
      c.moveTo(0, 40)
      c.lineTo(Math.cos(a * Math.PI) * 78, 40 + Math.sin(a * Math.PI) * 78)
      c.stroke()
    }
    dot(0, 38, 13, '#FFC93D')
    c.beginPath()
    c.arc(0, 38, 13, 0, 7)
    c.stroke()
  } else if (k === 'e') {
    for (const s of [-1, 1]) path('#C9D2E4', () => c.ellipse(s * 38, -8, 20, 28, s * 0.2, 0, 7))
    path('#DDE4F2', () => c.arc(0, -8, 32, 0, 7))
    path('#DDE4F2', () => c.roundRect(-11, 4, 22, 46, 11))
    dot(-13, -10, 6)
    dot(13, -10, 6)
  } else if (k === 'h') {
    path('#E8B070', () => {
      c.moveTo(-26, 46)
      c.bezierCurveTo(-34, 0, -20, -42, 14, -48)
      c.lineTo(20, -30)
      c.bezierCurveTo(44, -16, 46, 6, 40, 16)
      c.lineTo(22, 18)
      c.bezierCurveTo(10, 8, 16, 26, 28, 46)
      c.closePath()
    })
    c.lineWidth = 13
    c.strokeStyle = '#7A4A2A'
    c.beginPath()
    c.moveTo(-24, 32)
    c.bezierCurveTo(-28, 0, -18, -26, 4, -40)
    c.stroke()
    dot(14, -18, 6)
  } else if (k === 'r') {
    path('#E8B070', () => c.arc(0, 0, 44, 0, 7))
    path('#FFF6E4', () => c.arc(0, 0, 28, 0, 7))
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 4
      c.beginPath()
      c.moveTo(-Math.cos(a) * 40, -Math.sin(a) * 40)
      c.lineTo(Math.cos(a) * 40, Math.sin(a) * 40)
      c.stroke()
    }
    path('#FFC93D', () => c.arc(0, 0, 12, 0, 7))
  } else if (k === 'c') {
    c.save()
    c.rotate(-0.5)
    path('#59627E', () => c.roundRect(-40, -22, 84, 38, 17))
    path('#8A95B4', () => c.roundRect(32, -27, 17, 48, 7))
    c.restore()
    path('#C98A4B', () => c.arc(-10, 24, 22, 0, 7))
    dot(-10, 24, 7)
  } else {
    // A helmet and a spear.
    c.lineWidth = 10
    c.beginPath()
    c.moveTo(38, 46)
    c.lineTo(38, -28)
    c.stroke()
    poly('#FFFDF7', [28, -22], [38, -50], [48, -22])
    c.lineWidth = 9
    path('#FFE0BD', () => c.arc(-8, 14, 28, 0, 7))
    path('#8A95B4', () => {
      c.arc(-8, 8, 33, Math.PI, 0)
      c.closePath()
    })
    dot(-18, 20, 5)
    dot(3, 20, 5)
  }
}

export class Xiangqi extends Scene {
  get countdown() { return false }
  get hint() { return 'Trap the general · the cannon jumps to capture' }

  build() {
    this.s = rules.create()
    this.s.turn = Math.random() < 0.5 ? 0 : 1
    this.cell = Math.min((this.W - 14) / COLS, (this.field.h - 172) / ROWS)
    this.pick = null
    this.opts = []
    this.walk = this.last = null
    this.lost = []
    this.kinds = []
    this.ids = new Map()
    this.s.board.forEach((p, i) => {
      if (!p) return
      this.ids.set(i, this.kinds.length)
      this.kinds.push(p)
    })
  }

  at(i) { return { x: this.w / 2 + (i % COLS - 4) * this.cell, y: this.midY + (Math.floor(i / COLS) - 4.5) * this.cell } }

  drawStatic(ctx) {
    this.tabletop(ctx, 'tea')
    const k = this.cell, w = k * 9, h = k * 10, x = this.w / 2 - w / 2, y = this.midY - h / 2
    box(ctx, x - 5, y + 3, w + 10, h + 12, 'rgba(36,33,59,0.4)', { r: 18 })
    box(ctx, x - 5, y - 5, w + 10, h + 10, '#A8632F', { stroke: C.ink, line: 5, r: 18 })
    box(ctx, x + 2, y + 2, w - 4, h - 4, '#F6D9A0', { r: 13 })
    // The river.
    const a = this.at(0), b = this.at(SIZE - 1), ry = this.midY - k / 2
    box(ctx, x + 2, ry + 3, w - 4, k - 6, '#9BD8F0')
    for (let i = 0; i < 8; i++) for (const j of [0, 1]) {
      const wx = x + 22 + i * ((w - 30) / 8), wy = ry + k * (0.36 + j * 0.3)
      ctx.beginPath()
      ctx.moveTo(wx + j * 12, wy)
      ctx.quadraticCurveTo(wx + 6 + j * 12, wy - 5, wx + 12 + j * 12, wy)
      ctx.quadraticCurveTo(wx + 18 + j * 12, wy + 5, wx + 24 + j * 12, wy)
      ctx.lineWidth = 2.5
      ctx.strokeStyle = 'rgba(255,255,255,0.85)'
      ctx.stroke()
    }
    ctx.lineWidth = 2.4
    ctx.strokeStyle = '#8A5A2B'
    ctx.lineCap = 'round'
    ctx.beginPath()
    for (let r = 0; r < ROWS; r++) {
      ctx.moveTo(a.x, a.y + r * k)
      ctx.lineTo(b.x, a.y + r * k)
    }
    for (let q = 0; q < COLS; q++) {
      const px = a.x + q * k
      ctx.moveTo(px, a.y)
      ctx.lineTo(px, q % 8 ? a.y + 4 * k : b.y)
      ctx.moveTo(px, a.y + 5 * k)
      ctx.lineTo(px, b.y)
    }
    ctx.stroke()
    // The palaces.
    for (const [pl, r] of [[1, 0], [0, 7]]) {
      const p = this.at(r * COLS + 3)
      box(ctx, p.x, p.y, k * 2, k * 2, PLAYER_COLOR[pl] + '30')
      ctx.beginPath()
      ctx.moveTo(p.x, p.y)
      ctx.lineTo(p.x + 2 * k, p.y + 2 * k)
      ctx.moveTo(p.x + 2 * k, p.y)
      ctx.lineTo(p.x, p.y + 2 * k)
      ctx.lineWidth = 2.4
      ctx.strokeStyle = '#8A5A2B'
      ctx.stroke()
    }
    ctx.lineWidth = 4
    ctx.strokeRect(a.x, a.y, b.x - a.x, b.y - a.y)
  }

  piece3({ k, pl }) {
    const r = this.cell * 0.44, g = new THREE.Group(), base = puck(PLAYER_COLOR[pl], r, r * 0.62), face = new THREE.Mesh(new THREE.CircleGeometry(r * 0.94, 36), new THREE.MeshBasicMaterial({
      map: canvasTexture(192, 192, c => {
        c.fillStyle = pl ? '#FFE3E3' : '#E1EEFF'
        c.fillRect(0, 0, 192, 192)
        c.translate(96, 96)
        c.beginPath()
        c.arc(0, 0, 84, 0, 7)
        c.lineWidth = 14
        c.strokeStyle = PLAYER_COLOR[pl]
        c.stroke()
        c.scale(1.12, 1.12)
        icon(c, k)
      }),
    }))
    face.rotation.x = -Math.PI / 2
    face.position.y = r * 0.62 + 0.6
    g.add(base, face)
    g.rotation.y = this.angle(pl)
    return g
  }

  build3D() {
    const v = new View3D(this, { floor: false })
    this.pieces3 = this.kinds.map(p => v.add(this.piece3(p)))
    return v
  }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), t = this.time, w = this.walk, s = this.s, k = this.cell
    if (this.last) for (const i of this.last) {
      const p = this.at(i)
      circle(ctx, p.x, p.y, k * 0.49)
      ctx.fillStyle = 'rgba(255,201,61,0.6)'
      ctx.fill()
    }
    for (const m of this.pieces3) m.visible = false
    for (const [i, id] of this.ids) {
      const m = this.pieces3[id], { pl, k: kind } = this.kinds[id]
      let p = this.at(i), y = 0
      if (w?.id === id) {
        const q = Math.min(1, (t - w.t0) / SLIDE), e = 1 - (1 - q) ** 2, a = this.at(w.from), b = this.at(w.to)
        p = { x: a.x + (b.x - a.x) * e, y: a.y + (b.y - a.y) * e }
        y = Math.sin(q * Math.PI) * (kind === 'c' || kind === 'h' ? 44 : 12)
      } else if (this.pick === i) y = 8 + Math.sin(t * 8) * 3
      else if (this.over && this.won === pl) y = Math.abs(Math.sin(t * 7 + id)) * 12
      m.visible = true
      m.rotation.set(0, this.angle(pl), 0)
      if (s.check && kind === 'g' && pl === s.turn && !this.over) p = { x: p.x + Math.sin(t * 34) * 1.6, y: p.y }
      v.at(m, p, y)
    }
    this.lost = this.lost.filter(f => t - f.t0 < 0.6)
    for (const f of this.lost) {
      const q = (t - f.t0) / 0.6, m = this.pieces3[f.id], p = this.at(f.i)
      m.visible = true
      v.at(m, { x: p.x + (p.x > this.w / 2 ? 1 : -1) * q * 220, y: p.y }, Math.sin(q * Math.PI) * 110)
      m.rotation.z = q * 8
    }
    v.draw(ctx)
    if (s.check && !this.over) {
      const i = s.board.findIndex(p => p?.k === 'g' && p.pl === s.turn), p = this.at(i)
      circle(ctx, p.x, p.y, k * 0.52 + Math.sin(t * 9) * 2)
      ctx.lineWidth = 5
      ctx.strokeStyle = C.red
      ctx.stroke()
    }
    for (const i of this.opts) {
      const p = this.at(i), hit = s.board[i]
      circle(ctx, p.x, p.y, hit ? k * 0.48 : k * 0.16 + Math.sin(t * 6 + i) * 1.5)
      if (!hit) {
        ctx.fillStyle = C.white
        ctx.fill()
      }
      ctx.lineWidth = hit ? 8 : 3
      ctx.strokeStyle = C.ink
      ctx.stroke()
      if (hit) {
        ctx.lineWidth = 4
        ctx.strokeStyle = C.yellow
        ctx.stroke()
      }
    }
    this.drawTurnBar(ctx, s.turn)
    this.drawTurnText(ctx, s.turn, 34, s.check ? 'Save your general!' : 'Your turn')
    if (this.pick !== null && s.board[this.pick]) {
      const p = this.sp(this.W / 2, 62, s.turn)
      label(ctx, TELL[s.board[this.pick].k], p.x, p.y, 14, { angle: this.angle(s.turn), fill: '#FFE9A8' })
    }
  }

  near(x, y, ok) {
    let best = null
    for (let i = 0; i < SIZE; i++) {
      const p = this.at(i), d = Math.hypot(p.x - x, p.y - y)
      if (d < this.cell * 0.75 && ok(i) && (!best || d < best.d)) best = { i, d }
    }
    return best
  }

  touchDown(id, x, y) {
    const s = this.s
    if (this.over || s.over || this.walk) return
    const to = this.near(x, y, i => this.opts.includes(i)), mine = this.near(x, y, i => s.board[i]?.pl === s.turn)
    if (to && (!mine || to.d <= mine.d)) return this.move(this.pick, to.i)
    if (!mine || mine.i === this.pick) {
      this.pick = null
      this.opts = []
      return
    }
    this.pick = mine.i
    this.opts = rules.moves(s, mine.i)
    sfx('tick')
    buzz(6)
  }

  move(from, to) {
    const id = this.ids.get(from), pl = this.s.turn
    this.walk = { id, from, to, t0: this.time }
    this.pick = null
    this.opts = []
    if (this.kinds[id].k === 'c' && this.s.board[to]) sfx('shoot')
    this.after(SLIDE, () => {
      const s = this.s, taken = rules.play(s, from, to), p = this.at(to)
      this.walk = null
      if (taken) {
        this.lost.push({ id: this.ids.get(to), i: to, t0: this.time })
        this.puff(p.x, p.y, '#FFF6E4', 13, 6)
        this.spark(p.x, p.y, 1, C.yellow)
        this.shake(taken.k === 's' ? 4 : 7)
        sfx('hit')
        this.joy = { pl, t: this.time }
      } else sfx('tap')
      this.ids.delete(from)
      this.ids.set(to, id)
      this.last = [from, to]
      buzz(12)
      if (!s.over) {
        if (s.check) this.pop('Check!', { at: { x: this.W / 2, y: 108 }, size: 40, color: C.yellow, hold: 0.4 })
        return
      }
      const why = { mate: 'Checkmate!', stuck: 'No move left!', repeat: 'Three times the same', perpetual: 'Checking forever loses', quiet: 'Nothing taken for long' }[s.why]
      if (s.won === null) this.pop(why, { size: 30, hold: 1 })
      else {
        this.confetti(p.x, p.y, [PLAYER_COLOR[s.won], C.white, C.yellow], 40)
        this.pop(why, { players: [s.won], size: 36, color: C.yellow, hold: 1 })
      }
      this.finish(s.won)
    })
  }
}
