// Halma (rules in rules/halma.js): step, or leap over any pieces in one long chain. First to fill the far camp wins.

import { Scene, PLAYERS, other, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle } from '../draw.js'
import { THREE, View3D, ball } from '../three-kit.js'
import * as rules from '../rules/halma.js'

const { COLS, ROWS } = rules, HOP = 0.2

export class Halma extends Scene {
  get countdown() { return false }
  get hint() { return 'Leap over pieces in chains · fill the camp on the far side' }

  build() {
    this.s = rules.initial(Math.random() < 0.5 ? 0 : 1)
    this.cell = Math.min((this.W - 12) / COLS, (this.field.h - 170) / ROWS)
    this.pick = null
    this.opts = new Map()
    this.walk = null
    this.last = null
    /** Which 3D ball stands on each square. */
    this.ids = new Map()
    this.s.board.forEach((p, i) => { if (p !== -1) this.ids.set(i, this.ids.size) })
  }

  at(i) { return { x: this.w / 2 + (i % COLS - (COLS - 1) / 2) * this.cell, y: this.midY + (Math.floor(i / COLS) - (ROWS - 1) / 2) * this.cell } }

  drawStatic(ctx) {
    this.tabletop(ctx, 'picnic')
    const k = this.cell, w = COLS * k, h = ROWS * k, x = this.w / 2 - w / 2, y = this.midY - h / 2
    box(ctx, x - 9, y - 2, w + 18, h + 20, 'rgba(36,33,59,0.35)', { r: 18 })
    box(ctx, x - 9, y - 9, w + 18, h + 18, '#A9683A', { stroke: C.ink, line: 5, r: 18 })
    for (let i = 0; i < rules.SIZE; i++) {
      const p = this.at(i), camp = PLAYERS.find(pl => rules.CAMP[pl].includes(i))
      const dark = (i % COLS + Math.floor(i / COLS)) % 2
      box(ctx, p.x - k / 2, p.y - k / 2, k, k, camp === undefined ? (dark ? '#F0CF9B' : '#FFE9C4') : camp ? (dark ? '#FFB0B8' : '#FFC6CC') : dark ? '#A9CBFF' : '#C2DAFF')
      circle(ctx, p.x, p.y, k * 0.3)
      ctx.fillStyle = 'rgba(90,50,20,0.14)'
      ctx.fill()
      ctx.lineWidth = 2
      ctx.strokeStyle = 'rgba(90,50,20,0.16)'
      ctx.stroke()
    }
    ctx.lineWidth = 3
    ctx.strokeStyle = C.ink
    ctx.strokeRect(x, y, w, h)
  }

  build3D() {
    const v = new View3D(this, { floor: false }), r = this.cell * 0.36
    const white = new THREE.MeshBasicMaterial({ color: '#FFFFFF' }), ink = new THREE.MeshBasicMaterial({ color: C.ink })
    this.balls3 = []
    for (const [i, id] of this.ids) {
      const pl = this.s.board[i], g = ball(PLAYER_COLOR[pl], r)
      const face = new THREE.Group()
      for (const s of [-1, 1]) {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(r * 0.27, 12, 8), white), dot = new THREE.Mesh(new THREE.SphereGeometry(r * 0.14, 10, 8), ink)
        eye.scale.y = 0.45
        eye.position.set(s * r * 0.33, r * 1.93, -r * 0.1)
        dot.position.y = r * 0.16
        eye.add(dot)
        face.add(eye)
      }
      face.rotation.y = this.angle(pl)
      g.add(face)
      g.face = face
      this.balls3[id] = v.add(g)
    }
    return v
  }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), t = this.time, w = this.walk
    if (this.last && !w) for (const i of [this.last.from, this.last.to]) {
      const p = this.at(i)
      circle(ctx, p.x, p.y, this.cell * 0.42)
      ctx.fillStyle = 'rgba(255,201,61,0.5)'
      ctx.fill()
    }
    for (const [i, id] of this.ids) {
      const m = this.balls3[id], pl = this.s.board[i]
      let p = this.at(i), y = 0
      if (w && w.id === id) {
        const k = Math.min(w.path.length - 1.001, (t - w.t0) / HOP), n = Math.floor(k), a = this.at(w.path[n]), b = this.at(w.path[n + 1])
        p = { x: a.x + (b.x - a.x) * (k - n), y: a.y + (b.y - a.y) * (k - n) }
        y = Math.sin((k - n) * Math.PI) * (w.jump ? 42 : 14)
      } else if (this.pick === i) y = 8 + Math.sin(t * 8) * 4
      else if (this.over && this.won === pl) y = Math.abs(Math.sin(t * 7 + id)) * 14
      v.at(m, p, y)
      const blink = (t + id * 0.7) % 3.4 < 0.12
      for (const e of m.face.children) e.scale.z = blink ? 0.15 : 1
    }
    v.draw(ctx)
    for (const [to, path] of this.opts) {
      const p = this.at(to)
      circle(ctx, p.x, p.y, this.cell * (path.length > 1 ? 0.2 : 0.16) + Math.sin(t * 6 + to) * 1.5)
      ctx.fillStyle = path.length > 1 ? C.yellow : C.white
      ctx.fill()
      ctx.lineWidth = 3
      ctx.strokeStyle = C.ink
      ctx.stroke()
    }
    this.drawTurnBar(ctx, this.s.turn)
    this.drawTurnText(ctx, this.s.turn, 46)
  }

  near(x, y, ok) {
    let best = null
    for (let i = 0; i < rules.SIZE; i++) {
      const p = this.at(i), d = Math.hypot(p.x - x, p.y - y)
      if (d < this.cell * 0.75 && ok(i) && (!best || d < best.d)) best = { i, d }
    }
    return best?.i ?? null
  }

  touchDown(id, x, y) {
    if (this.over || this.walk) return
    const to = this.pick === null ? null : this.near(x, y, i => this.opts.has(i)), mine = this.near(x, y, i => this.s.board[i] === this.s.turn)
    // The square under the finger decides between moving there and picking another piece.
    const d = i => (i === null ? Infinity : Math.hypot(this.at(i).x - x, this.at(i).y - y))
    if (to !== null && d(to) <= d(mine)) return this.move(this.pick, to)
    if (mine === null || mine === this.pick) {
      this.pick = null
      this.opts = new Map()
      return
    }
    this.pick = mine
    this.opts = rules.moves(this.s, mine)
    sfx('tick')
    buzz(6)
  }

  move(from, to) {
    const path = [from, ...this.opts.get(to)], id = this.ids.get(from), pl = this.s.turn
    const gap = Math.max(Math.abs(path[1] % COLS - from % COLS), Math.abs(Math.floor(path[1] / COLS) - Math.floor(from / COLS)))
    this.walk = { id, path, t0: this.time, jump: gap === 2 }
    this.pick = null
    this.opts = new Map()
    for (let k = 1; k < path.length; k++) this.after(k * HOP, () => {
      const p = this.at(path[k])
      this.puff(p.x, p.y, '#FFF6E4', 6, 3)
      sfx('pop')
      buzz(8)
    })
    this.after((path.length - 1) * HOP, () => {
      this.s = rules.play(this.s, from, to)
      this.ids.delete(from)
      this.ids.set(to, id)
      this.walk = null
      this.last = { from, to }
      if (path.length > 3) this.pop(`${path.length - 1} leaps!`, { players: [pl], at: { x: this.W / 2, y: 84 }, size: 32, color: C.yellow, hold: 0.3 })
      const won = rules.winner(this.s)
      if (won !== null) {
        for (const i of rules.CAMP[other(won)]) {
          const p = this.at(i)
          this.confetti(p.x, p.y, [PLAYER_COLOR[won], C.white, C.yellow], 6)
        }
        this.pop('All home!', { players: [won], size: 50, color: C.yellow, hold: 1 })
        return this.finish(won)
      }
      if (!rules.canMove(this.s)) this.s = { ...this.s, turn: other(this.s.turn) }
    })
  }
}
