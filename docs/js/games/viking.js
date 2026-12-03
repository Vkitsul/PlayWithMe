// Viking Chess (rules in rules/viking.js): one player brings the king to a corner, the other traps him. Catch a piece
// between two of yours to take it. The sides swap at every rematch.

import { Scene, PLAYERS, other, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, label } from '../draw.js'
import { THREE, View3D, blob, makeHat, puck, outline, toon } from '../three-kit.js'
import * as rules from '../rules/viking.js'

const { N } = rules, SLIDE = 0.24
/** Who had the king last time. */
let lastKing = Math.random() < 0.5 ? 0 : 1

export class VikingChess extends Scene {
  get countdown() { return false }
  get coinToss() { return false }
  get hint() { return 'King: reach a corner · attackers: trap the king' }

  build() {
    this.king = lastKing = other(lastKing)
    this.s = rules.initial()
    this.cell = Math.min((this.W - 22) / N, (this.field.h - 190) / N)
    this.pick = null
    this.opts = []
    this.walk = null
    this.last = null
    this.lost = []
    this.ids = new Map()
    this.kinds = []
    this.s.board.forEach((p, i) => {
      if (!p) return
      this.ids.set(i, this.kinds.length)
      this.kinds.push(p)
    })
  }

  /** The player to move. */
  get turn() { return this.s.turn === rules.DEFEND ? this.king : other(this.king) }

  at(i) { return { x: this.w / 2 + (i % N - 3) * this.cell, y: this.midY + (Math.floor(i / N) - 3) * this.cell } }

  drawStatic(ctx) {
    this.tabletop(ctx, 'cafe')
    const k = this.cell, s = N * k, x = this.w / 2 - s / 2, y = this.midY - s / 2
    box(ctx, x - 12, y - 3, s + 24, s + 24, 'rgba(36,33,59,0.4)', { r: 20 })
    box(ctx, x - 12, y - 12, s + 24, s + 24, '#7A4A2A', { stroke: C.ink, line: 5, r: 20 })
    // Zigzag carving around the frame.
    ctx.lineWidth = 2.5
    ctx.strokeStyle = '#E8B86A'
    ctx.lineJoin = 'round'
    for (const [ax, ay, dx, dy] of [[x, y - 6, 1, 0], [x, y + s + 6, 1, 0], [x - 6, y, 0, 1], [x + s + 6, y, 0, 1]]) {
      ctx.beginPath()
      for (let d = 0, i = 0; d <= s; d += s / 42, i++) ctx.lineTo(ax + dx * d + dy * (i % 2 ? 3 : -3), ay + dy * d + dx * (i % 2 ? 3 : -3))
      ctx.stroke()
    }
    for (let i = 0; i < rules.SIZE; i++) {
      const p = this.at(i), dark = (i % N + Math.floor(i / N)) % 2
      box(ctx, p.x - k / 2, p.y - k / 2, k, k, dark ? '#D9AE6E' : '#F3D9A4')
      if (rules.CORNERS.includes(i) || i === rules.THRONE) {
        const corner = i !== rules.THRONE
        box(ctx, p.x - k / 2 + 3, p.y - k / 2 + 3, k - 6, k - 6, corner ? '#2F9C95' : '#A8632F', { stroke: C.ink, line: 3, r: 8 })
        label(ctx, corner ? '✦' : '♛', p.x, p.y + 1, k * 0.5, { fill: '#FFD56B', outline: C.ink })
      }
    }
    ctx.lineWidth = 2
    ctx.strokeStyle = 'rgba(70,40,15,0.5)'
    for (let q = 0; q <= N; q++) {
      ctx.strokeRect(x, y + q * k, s, 0.01)
      ctx.strokeRect(x + q * k, y, 0.01, s)
    }
  }

  piece3(kind) {
    const pl = kind === 'a' ? other(this.king) : this.king, color = PLAYER_COLOR[pl], r = this.cell * 0.34, g = new THREE.Group(), turn = this.angle(pl)
    const part = (geo, fill, x, y, z, grow = [1.1, 1.1, 1.1]) => {
      const m = outline(new THREE.Mesh(geo, toon(fill)), grow)
      m.position.set(x, y, z)
      m.castShadow = true
      g.add(m)
      return m
    }
    g.add(puck(color, r * 1.05, r * 0.5))
    if (kind === 'a') {
      // A round shield lying on the base, with a boss and rivets.
      part(new THREE.CylinderGeometry(r * 0.82, r * 0.82, r * 0.22, 26), '#FFF3DE', 0, r * 0.6, 0, [1.08, 1.3, 1.08])
      for (let i = 0; i < 4; i++) {
        const wedge = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.8, r * 0.8, r * 0.04, 12, 1, false, (i * Math.PI) / 2, Math.PI / 4), toon(color))
        wedge.position.y = r * 0.73
        g.add(wedge)
      }
      part(new THREE.SphereGeometry(r * 0.28, 16, 12), '#C9CEDB', 0, r * 0.74, 0, [1.18, 1.18, 1.18])
    } else {
      // Lower case: not one of the two mascots, so it wears a helmet instead of the player's hat.
      const size = r * (kind === 'k' ? 1.08 : 0.92), head = blob(color.toLowerCase(), size, 0)
      head.position.y = r * 0.35
      head.look(0, -1)
      g.add(head)
      g.head = head
      const back = new THREE.Group()
      back.position.set(0, r * 0.35 + size * 1.5, -size * 0.74)
      back.rotation.x = -1.1
      if (kind === 'k') {
        back.add(makeHat('crown', size * 1.15))
        const beard = part(new THREE.SphereGeometry(size * 0.4, 16, 12), '#F2B84A', 0, r * 0.35 + size * 1.3, size * 0.86, [1.14, 1.14, 1.14])
        beard.scale.set(1.25, 0.7, 0.8)
      } else {
        back.add(outline(new THREE.Mesh(new THREE.SphereGeometry(size * 0.5, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), toon('#9FB0CC')), [1.12, 1.12, 1.12]))
        for (const k of [-1, 1]) {
          const horn = outline(new THREE.Mesh(new THREE.ConeGeometry(size * 0.15, size * 0.62, 10), toon('#FFF6E4')), [1.3, 1.08, 1.3])
          horn.position.set(k * size * 0.62, size * 0.34, 0)
          horn.rotation.z = -k * 0.55
          back.add(horn)
        }
      }
      g.add(back)
    }
    g.rotation.y = turn
    return g
  }

  build3D() {
    const v = new View3D(this, { floor: false })
    this.pieces3 = this.kinds.map(kind => {
      const g = v.add(this.piece3(kind))
      if (g.head) v.ticks.push(g.head.tick)
      return g
    })
    return v
  }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), t = this.time, w = this.walk
    if (this.last) for (const i of this.last) {
      const p = this.at(i)
      box(ctx, p.x - this.cell / 2 + 2, p.y - this.cell / 2 + 2, this.cell - 4, this.cell - 4, 'rgba(255,201,61,0.45)', { r: 8 })
    }
    for (const m of this.pieces3) m.visible = false
    for (const [i, id] of this.ids) {
      const m = this.pieces3[id], pl = this.kinds[id] === 'a' ? other(this.king) : this.king
      let p = this.at(i), y = 0
      if (w && w.id === id) {
        const k = Math.min(1, (t - w.t0) / SLIDE), e = 1 - (1 - k) ** 2, a = this.at(w.from), b = this.at(w.to)
        p = { x: a.x + (b.x - a.x) * e, y: a.y + (b.y - a.y) * e }
        y = Math.sin(k * Math.PI) * 10
      } else if (this.pick === i) y = 7 + Math.sin(t * 8) * 3
      else if (this.over && this.won === pl) y = Math.abs(Math.sin(t * 7 + id)) * 12
      m.visible = true
      m.rotation.set(0, this.angle(pl), 0)
      v.at(m, p, y)
    }
    this.lost = this.lost.filter(f => t - f.t0 < 0.6)
    for (const f of this.lost) {
      const k = (t - f.t0) / 0.6, m = this.pieces3[f.id], p = this.at(f.i)
      m.visible = true
      v.at(m, { x: p.x + (p.x > this.w / 2 ? 1 : -1) * k * 220, y: p.y }, Math.sin(k * Math.PI) * 110)
      m.rotation.z = k * 8
    }
    v.draw(ctx)
    for (const i of this.opts) {
      const p = this.at(i)
      circle(ctx, p.x, p.y, this.cell * 0.15 + Math.sin(t * 6 + i) * 1.5)
      ctx.fillStyle = rules.CORNERS.includes(i) ? C.yellow : C.white
      ctx.fill()
      ctx.lineWidth = 3
      ctx.strokeStyle = C.ink
      ctx.stroke()
    }
    this.drawTurnBar(ctx, this.turn)
    this.drawTurnText(ctx, this.turn, 34)
    const y = this.H - (N * this.cell) / 2 - 36
    for (const pl of PLAYERS) {
      const p = this.sp(this.W / 2, y, pl)
      label(ctx, pl === this.king ? 'Your king wants a corner' : 'Trap the king!', p.x, p.y, 17, { angle: this.angle(pl), fill: '#FFE9A8' })
    }
  }

  near(x, y, ok) {
    let best = null
    for (let i = 0; i < rules.SIZE; i++) {
      const p = this.at(i), d = Math.hypot(p.x - x, p.y - y)
      if (d < this.cell * 0.75 && ok(i) && (!best || d < best.d)) best = { i, d }
    }
    return best
  }

  touchDown(id, x, y) {
    if (this.over || this.walk) return
    const to = this.near(x, y, i => this.opts.includes(i)), mine = this.near(x, y, i => rules.sideOf(this.s.board[i]) === this.s.turn)
    if (to && (!mine || to.d <= mine.d)) return this.move(this.pick, to.i)
    if (!mine || mine.i === this.pick) {
      this.pick = null
      this.opts = []
      return
    }
    this.pick = mine.i
    this.opts = rules.moves(this.s, mine.i)
    sfx('tick')
    buzz(6)
  }

  move(from, to) {
    const id = this.ids.get(from), pl = this.turn
    this.walk = { id, from, to, t0: this.time }
    this.pick = null
    this.opts = []
    this.after(SLIDE, () => {
      const { state, taken } = rules.play(this.s, from, to)
      this.s = state
      this.walk = null
      this.ids.delete(from)
      this.ids.set(to, id)
      this.last = [from, to]
      sfx('tap')
      buzz(12)
      for (const i of taken) {
        const p = this.at(i)
        this.lost.push({ id: this.ids.get(i), i, t0: this.time })
        this.ids.delete(i)
        this.puff(p.x, p.y, '#FFF6E4', 13, 6)
        this.spark(p.x, p.y, 1, C.yellow)
        this.shake(5)
        sfx('hit')
        this.joy = { pl, t: this.time }
      }
      const end = rules.result(this.s)
      if (end === null) return
      if (end === 'draw') {
        this.pop('Three times the same', { size: 30, hold: 1 })
        return this.finish(null)
      }
      const won = end === rules.DEFEND ? this.king : other(this.king), p = this.at(Math.max(0, this.s.board.indexOf('k')))
      this.confetti(p.x, p.y, [PLAYER_COLOR[won], C.white, C.yellow], 40)
      this.pop(end === rules.DEFEND ? 'The king escapes!' : 'The king is trapped!', { players: [won], size: 36, color: C.yellow, hold: 1 })
      this.finish(won)
    })
  }
}
