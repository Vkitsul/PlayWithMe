// Dara (rules in rules/dara.js): place your twelve stones without making three in a row, then step to make exactly
// three and take any stone of the other player. Under three stones, or stuck, loses.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, label } from '../draw.js'
import { View3D } from '../three-kit.js'
import { Konane } from './konane.js'
import * as rules from '../rules/dara.js'

const { ROWS, COLS, SIZE, MEN } = rules, STEP = 0.24

export class Dara extends Scene {
  get countdown() { return false }
  get hint() { return 'Place stones without three in a row · then step to make three and take one' }

  build() {
    this.s = rules.initial(Math.random() < 0.5 ? 0 : 1)
    this.cell = Math.min((this.W - 26) / COLS, (this.field.h - 250) / ROWS)
    this.pick = null
    this.walk = null
    this.gone = []
    this.flying = []
    /** Stones 0 to 11 are Blue's, 12 to 23 Red's; `ids` says which stone stands on which square. */
    this.ids = new Map()
  }

  at(i) { return { x: this.w / 2 + (i % COLS - (COLS - 1) / 2) * this.cell, y: this.midY + (Math.floor(i / COLS) - (ROWS - 1) / 2) * this.cell } }
  sideOf(id) { return id < MEN ? 0 : 1 }
  pile(id) {
    const k = id % MEN
    return this.sp(this.W / 2 + (k - (MEN - 1) / 2) * Math.min(28, (this.W - 30) / MEN), 98, this.sideOf(id))
  }

  drawStatic(ctx) {
    this.tabletop(ctx, 'picnic')
    const k = this.cell, w = COLS * k, h = ROWS * k, x = this.w / 2 - w / 2, y = this.midY - h / 2
    box(ctx, x - 12, y - 2, w + 24, h + 24, 'rgba(36,33,59,0.35)', { r: 22 })
    box(ctx, x - 12, y - 12, w + 24, h + 24, '#7A5A9E', { stroke: C.ink, line: 5, r: 22 })
    for (let i = 0; i < SIZE; i++) {
      const p = this.at(i)
      box(ctx, p.x - k / 2 + 4, p.y - k / 2 + 4, k - 8, k - 8, (i + Math.floor(i / COLS)) % 2 ? '#B89AD8' : '#C9AEE6', { stroke: 'rgba(36,33,59,0.45)', line: 2.5, r: k * 0.5 })
    }
  }

  build3D() {
    const v = new View3D(this, { floor: false })
    this.stones3 = Array.from({ length: 2 * MEN }, (_, id) => v.add(Konane.prototype.stone3.call(this, this.sideOf(id))))
    return v
  }

  get all() { return this.walk || this.over ? [] : rules.actions(this.s) }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), t = this.time, s = this.s, w = this.walk, all = this.all, k = this.cell
    if (rules.placing(s)) for (const a of all) {
      const p = this.at(a.to)
      circle(ctx, p.x, p.y, 6 + Math.sin(t * 5 + a.to) * 1.5)
      ctx.fillStyle = 'rgba(255,255,255,0.75)'
      ctx.fill()
    }
    if (s.taking) for (const a of all) {
      const p = this.at(a.take)
      circle(ctx, p.x, p.y, k * 0.44 + Math.sin(t * 8) * 2)
      ctx.lineWidth = 5
      ctx.strokeStyle = C.red
      ctx.stroke()
    } else if (!rules.placing(s) && this.pick === null) for (const i of new Set(all.map(a => a.from))) {
      const p = this.at(i)
      circle(ctx, p.x, p.y, k * 0.44 + Math.sin(t * 5) * 1.5)
      ctx.lineWidth = 4
      ctx.strokeStyle = C.yellow
      ctx.stroke()
    }
    const placed = new Set(this.ids.values())
    this.stones3.forEach((m, id) => {
      m.visible = true
      m.scale.setScalar(1)
      const g = this.gone.find(g => g.id === id)
      if (g) {
        const f = Math.min(1, (t - g.t0) / 0.6)
        v.at(m, { x: g.from.x + (g.to.x - g.from.x) * f, y: g.from.y + (g.to.y - g.from.y) * f }, Math.sin(f * Math.PI) * 110)
        m.scale.setScalar(1 - f * 0.6)
        m.rotation.y = f * 7
        m.visible = f < 1
        return
      }
      const fl = this.flying.find(f => f.id === id)
      if (fl) {
        const f = Math.min(1, (t - fl.t0) / 0.3), a = this.pile(id), b = this.at(fl.to)
        v.at(m, { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f }, Math.sin(f * Math.PI) * 60)
        m.scale.setScalar(0.55 + 0.45 * f)
        return
      }
      if (!placed.has(id)) {
        v.at(m, this.pile(id), 0)
        m.scale.setScalar(0.55)
      }
    })
    for (const [i, id] of this.ids) {
      if (this.flying.some(f => f.id === id)) continue
      let p = this.at(i), y = 0
      if (w?.id === id) {
        const f = Math.min(1, (t - w.t0) / STEP), a = this.at(w.a.from), b = this.at(w.a.to)
        p = { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f }
        y = Math.sin(f * Math.PI) * 18
      } else if (this.pick === i) y = 9 + Math.sin(t * 8) * 4
      else if (this.over && this.won === this.sideOf(id)) y = Math.abs(Math.sin(t * 7 + id)) * 14
      v.at(this.stones3[id], p, y)
    }
    v.draw(ctx)
    if (this.pick !== null) for (const a of all.filter(a => a.from === this.pick)) {
      const p = this.at(a.to), three = rules.lines(s, a)
      circle(ctx, p.x, p.y, k * 0.15 + Math.sin(t * 6 + a.to) * 1.5)
      ctx.fillStyle = three ? C.yellow : C.white
      ctx.fill()
      ctx.lineWidth = 3
      ctx.strokeStyle = C.ink
      ctx.stroke()
    }
    this.drawTurnBar(ctx, s.turn)
    this.drawTurnText(ctx, s.turn, 46, s.taking ? 'Three! Take a stone' : rules.placing(s) ? 'Place a stone' : 'Your turn')
    if (!rules.placing(s)) for (const pl of PLAYERS) {
      const p = this.sp(this.W / 2, 78, pl)
      label(ctx, `You ${rules.men(s, pl)} · them ${rules.men(s, 1 - pl)}`, p.x, p.y, 15, { angle: this.angle(pl), alpha: 0.85 })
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
    const s = this.s, all = this.all
    if (!all.length) return
    if (s.taking) {
      const i = this.near(x, y, j => all.some(a => a.take === j))
      if (i === null) return buzz(4)
      return this.take(i)
    }
    if (rules.placing(s)) {
      const i = this.near(x, y, j => all.some(a => a.to === j))
      if (i === null) {
        if (this.near(x, y, j => s.board[j] === -1) !== null) this.pop('No three while placing', { players: [s.turn], at: { x: this.W / 2, y: 120 }, size: 22, hold: 0.3 })
        return buzz(6)
      }
      return this.place(i)
    }
    const to = this.pick === null ? null : this.near(x, y, i => all.some(a => a.from === this.pick && a.to === i))
    if (to !== null) return this.step({ from: this.pick, to })
    const mine = this.near(x, y, i => all.some(a => a.from === i))
    this.pick = mine === this.pick ? null : mine
    if (mine !== null) {
      sfx('tick')
      buzz(6)
    }
  }

  place(i) {
    const s = this.s, sid = s.turn * MEN + (MEN - s.hand[s.turn])
    this.s = rules.play(s, { to: i })
    this.ids.set(i, sid)
    const f = { id: sid, to: i, t0: this.time }
    this.flying.push(f)
    this.after(0.3, () => {
      this.flying.splice(this.flying.indexOf(f), 1)
      this.puff(this.at(i).x, this.at(i).y, '#EFE4FF', 7, 4)
    })
    sfx('tap')
    buzz(8)
    if (!rules.placing(this.s)) this.after(0.4, () => {
      this.pop('Now step!', { size: 38, color: C.yellow, hold: 0.5 })
      this.check()
    })
  }

  step(a) {
    const s = this.s, id = this.ids.get(a.from)
    this.walk = { id, a, t0: this.time }
    this.pick = null
    sfx('tap')
    this.after(STEP, () => {
      this.s = rules.play(s, a)
      this.ids.delete(a.from)
      this.ids.set(a.to, id)
      this.walk = null
      if (this.s.taking) {
        const p = this.at(a.to)
        this.confetti(p.x, p.y, [PLAYER_COLOR[s.turn], C.yellow], 12)
        this.pop('Three in a row!', { players: [s.turn], at: { x: this.W / 2, y: 120 }, size: 28, color: C.yellow, hold: 0.3 })
        sfx('cheer')
        buzz(20)
      }
      this.check()
    })
  }

  take(i) {
    const pl = this.s.turn, p = this.at(i)
    this.gone.push({ id: this.ids.get(i), from: p, to: this.sp(this.W * 0.1, 40, pl), t0: this.time })
    this.ids.delete(i)
    this.s = rules.play(this.s, { take: i })
    this.puff(p.x, p.y, '#EFE4FF', 9, 6)
    sfx('pop')
    buzz(18)
    this.shake(3)
    this.check()
  }

  check() {
    const won = rules.winner(this.s)
    if (won === null) return
    if (won === 'draw') {
      this.pop('A draw', { size: 40, hold: 1 })
      return this.finish(null)
    }
    for (const [i, id] of this.ids) if (this.sideOf(id) === won) {
      const p = this.at(i)
      this.confetti(p.x, p.y, [PLAYER_COLOR[won], C.white, C.yellow], 6)
    }
    this.pop(rules.men(this.s, 1 - won) < 3 ? 'Down to two!' : this.s.quiet >= rules.QUIET ? 'More stones left!' : 'No moves left!', { players: [won], size: 36, color: C.yellow, hold: 1 })
    this.finish(won)
  }
}
