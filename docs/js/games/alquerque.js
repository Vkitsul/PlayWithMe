// Alquerque (rules in rules/alquerque.js): step forward or sideways along the lines, jump to take. Taking is
// compulsory and a man keeps jumping while it can. Take them all, or leave the other side without a move.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, label } from '../draw.js'
import { View3D } from '../three-kit.js'
import { Konane } from './konane.js'
import * as rules from '../rules/alquerque.js'

const { N, SIZE, DIRS } = rules, HOP = 0.3

export class Alquerque extends Scene {
  get countdown() { return false }
  get hint() { return 'Step forward or sideways · jump to take, you must when you can' }

  build() {
    this.s = rules.initial(Math.random() < 0.5 ? 0 : 1)
    this.cell = Math.min((this.W - 70) / (N - 1), (this.field.h - 250) / (N - 1))
    this.pick = null
    this.walk = null
    this.gone = []
    this.side = []
    this.ids = new Map()
    this.s.board.forEach((p, i) => {
      if (p < 0) return
      this.ids.set(i, this.side.length)
      this.side.push(p)
    })
  }

  at(i) { return { x: this.w / 2 + (i % N - 2) * this.cell, y: this.midY + (Math.floor(i / N) - 2) * this.cell } }

  drawStatic(ctx) {
    this.tabletop(ctx, 'cafe')
    const k = this.cell, s = (N - 1) * k + k * 1.1, x = this.w / 2 - s / 2, y = this.midY - s / 2
    box(ctx, x, y + 10, s, s, 'rgba(36,33,59,0.4)', { r: 28 })
    box(ctx, x, y, s, s, '#C98A4B', { stroke: C.ink, line: 5, r: 28 })
    box(ctx, x + 10, y + 10, s - 20, s - 20, '#E3B27A', { r: 20 })
    ctx.lineCap = 'round'
    for (const [lw, color] of [[9, C.ink], [4, '#FFE9C2']]) {
      ctx.beginPath()
      for (let i = 0; i < SIZE; i++) for (const [dc, dr] of DIRS[i]) {
        if (dr < 0 || (dr === 0 && dc < 0)) continue
        const c = i % N + dc, r = Math.floor(i / N) + dr
        if (c < 0 || c >= N || r >= N) continue
        const a = this.at(i), b = this.at(r * N + c)
        ctx.moveTo(a.x, a.y)
        ctx.lineTo(b.x, b.y)
      }
      ctx.lineWidth = lw
      ctx.strokeStyle = color
      ctx.stroke()
    }
    for (let i = 0; i < SIZE; i++) {
      const p = this.at(i)
      circle(ctx, p.x, p.y, 9)
      ctx.fillStyle = C.ink
      ctx.fill()
      circle(ctx, p.x, p.y, 5.5)
      ctx.fillStyle = '#FFE9C2'
      ctx.fill()
    }
  }

  build3D() {
    const v = new View3D(this, { floor: false })
    this.stones3 = this.side.map(pl => v.add(Konane.prototype.stone3.call({ cell: this.cell * 0.8, angle: p => this.angle(p) }, pl)))
    return v
  }

  get all() { return this.walk || this.over ? [] : rules.moves(this.s) }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), t = this.time, s = this.s, w = this.walk, all = this.all
    if (this.pick === null) for (const i of new Set(all.map(m => m.from))) {
      const p = this.at(i)
      circle(ctx, p.x, p.y, this.cell * 0.42 + Math.sin(t * 5) * 1.5)
      ctx.lineWidth = 4
      ctx.strokeStyle = C.yellow
      ctx.stroke()
    }
    for (const [i, id] of this.ids) {
      const m = this.stones3[id]
      let p = this.at(i), y = 0
      if (w?.id === id) {
        const k = Math.min(1, (t - w.t0) / HOP), a = this.at(w.m.from), b = this.at(w.m.to)
        p = { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k }
        y = Math.sin(k * Math.PI) * (w.m.over === null ? 14 : 56)
      } else if (this.pick === i) y = 9 + Math.sin(t * 8) * 4
      else if (this.over && this.won === this.side[id]) y = Math.abs(Math.sin(t * 7 + id)) * 14
      v.at(m, p, y)
      m.scale.setScalar(1)
      m.visible = true
    }
    for (const g of this.gone) {
      const k = Math.min(1, (t - g.t0) / 0.6), m = this.stones3[g.id]
      v.at(m, { x: g.from.x + (g.to.x - g.from.x) * k, y: g.from.y + (g.to.y - g.from.y) * k }, Math.sin(k * Math.PI) * 110)
      m.scale.setScalar(1 - k * 0.6)
      m.rotation.y = k * 7
      m.visible = k < 1
    }
    v.draw(ctx)
    if (this.pick !== null) for (const m of all.filter(m => m.from === this.pick)) {
      const p = this.at(m.to)
      circle(ctx, p.x, p.y, this.cell * 0.16 + Math.sin(t * 6 + m.to) * 1.5)
      ctx.fillStyle = m.over === null ? C.white : C.yellow
      ctx.fill()
      ctx.lineWidth = 3
      ctx.strokeStyle = C.ink
      ctx.stroke()
    }
    this.drawTurnBar(ctx, s.turn)
    const takes = all.some(m => m.over !== null)
    this.drawTurnText(ctx, s.turn, 46, s.chain !== null ? 'Jump again!' : takes ? 'You must take' : 'Your turn')
    for (const pl of PLAYERS) {
      const p = this.sp(this.W / 2, 78, pl)
      label(ctx, `You ${rules.count(s, pl)} · them ${rules.count(s, 1 - pl)}`, p.x, p.y, 15, { angle: this.angle(pl), alpha: 0.85 })
    }
  }

  near(x, y, ok) {
    let best = null
    for (let i = 0; i < SIZE; i++) {
      const p = this.at(i), d = Math.hypot(p.x - x, p.y - y)
      if (d < this.cell * 0.6 && ok(i) && (!best || d < best.d)) best = { i, d }
    }
    return best?.i ?? null
  }

  touchDown(id, x, y) {
    const all = this.all
    if (!all.length) return
    const from = this.s.chain ?? this.pick
    const to = from === null ? null : this.near(x, y, i => all.some(m => m.from === from && m.to === i))
    if (to !== null) return this.move(all.find(m => m.from === from && m.to === to))
    if (this.s.chain !== null) return
    const mine = this.near(x, y, i => all.some(m => m.from === i))
    this.pick = mine === this.pick ? null : mine
    if (mine !== null) {
      sfx('tick')
      buzz(6)
    }
  }

  move(m) {
    const s = this.s, id = this.ids.get(m.from), pl = s.turn
    this.walk = { id, m, t0: this.time }
    this.pick = null
    sfx(m.over === null ? 'tap' : 'pop')
    if (m.over !== null) this.after(HOP * 0.5, () => {
      const p = this.at(m.over)
      this.gone.push({ id: this.ids.get(m.over), from: p, to: this.sp(this.W * 0.1, 40, pl), t0: this.time })
      this.ids.delete(m.over)
      this.puff(p.x, p.y, '#FFF6E4', 8, 5)
      buzz(14)
    })
    this.after(HOP, () => {
      this.s = rules.play(s, m)
      this.ids.delete(m.from)
      this.ids.set(m.to, id)
      this.walk = null
      if (this.s.chain !== null) {
        this.pick = this.s.chain
        this.pop('Again!', { players: [pl], at: { x: this.W / 2, y: 120 }, size: 30, color: C.yellow, hold: 0.2 })
      }
      this.check()
    })
  }

  check() {
    const won = rules.winner(this.s)
    if (won === null) return
    if (won === 'draw') {
      this.pop('A draw', { size: 40, hold: 1 })
      return this.finish(null)
    }
    for (const [i, id] of this.ids) if (this.side[id] === won) {
      const p = this.at(i)
      this.confetti(p.x, p.y, [PLAYER_COLOR[won], C.white, C.yellow], 6)
    }
    const why = !rules.count(this.s, 1 - won) ? 'All taken!' : this.s.quiet >= rules.QUIET ? 'More men left!' : 'No moves left!'
    this.pop(why, { players: [won], size: 40, color: C.yellow, hold: 1 })
    this.finish(won)
  }
}
