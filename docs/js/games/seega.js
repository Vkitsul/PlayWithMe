// Seega (rules in rules/seega.js): fill the board two stones at a time, then step and sandwich the other side's stones
// to take them. The middle square is safe. Down to one stone loses.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, label } from '../draw.js'
import { View3D } from '../three-kit.js'
import { Konane } from './konane.js'
import * as rules from '../rules/seega.js'

const { N, SIZE, MID, STONES } = rules, STEP = 0.24

export class Seega extends Scene {
  get countdown() { return false }
  get hint() { return 'Place two stones a turn · then trap a stone between two of yours' }

  build() {
    this.s = rules.initial(Math.random() < 0.5 ? 0 : 1)
    this.cell = Math.min((this.W - 26) / N, (this.field.h - 250) / N)
    this.pick = null
    this.walk = null
    this.gone = []
    this.flying = []
    /** Stones 0 to 11 are Blue's, 12 to 23 Red's; `ids` says which stone stands on which square. */
    this.ids = new Map()
  }

  at(i) { return { x: this.w / 2 + (i % N - 2) * this.cell, y: this.midY + (Math.floor(i / N) - 2) * this.cell } }
  sideOf(id) { return id < STONES ? 0 : 1 }
  /** Where a stone waits before it is placed: a row along its player's end. */
  pile(id) {
    const pl = this.sideOf(id), k = id % STONES
    return this.sp(this.W / 2 + (k - (STONES - 1) / 2) * Math.min(28, (this.W - 30) / STONES), 98, pl)
  }

  drawStatic(ctx) {
    this.ground(ctx, 'desert')
    const k = this.cell, s = N * k, x = this.w / 2 - s / 2, y = this.midY - s / 2
    box(ctx, x - 12, y - 2, s + 24, s + 24, 'rgba(120,60,20,0.35)', { r: 22 })
    box(ctx, x - 12, y - 12, s + 24, s + 24, '#E8B86A', { stroke: C.ink, line: 5, r: 22 })
    for (let i = 0; i < SIZE; i++) {
      const p = this.at(i)
      box(ctx, p.x - k / 2 + 4, p.y - k / 2 + 4, k - 8, k - 8, i === MID ? '#F6D9A0' : (i + Math.floor(i / N)) % 2 ? '#D9A355' : '#CF9848', { stroke: 'rgba(120,70,20,0.55)', line: 2.5, r: 10 })
    }
    // The safe middle square carries a little sun.
    const m = this.at(MID)
    for (let a = 0; a < 8; a++) {
      ctx.beginPath()
      ctx.moveTo(m.x + Math.cos(a * Math.PI / 4) * k * 0.2, m.y + Math.sin(a * Math.PI / 4) * k * 0.2)
      ctx.lineTo(m.x + Math.cos(a * Math.PI / 4) * k * 0.32, m.y + Math.sin(a * Math.PI / 4) * k * 0.32)
      ctx.lineWidth = 4
      ctx.lineCap = 'round'
      ctx.strokeStyle = '#E0A21E'
      ctx.stroke()
    }
    circle(ctx, m.x, m.y, k * 0.15)
    ctx.fillStyle = C.yellow
    ctx.fill()
  }

  build3D() {
    const v = new View3D(this, { floor: false })
    this.stones3 = Array.from({ length: 2 * STONES }, (_, id) => v.add(Konane.prototype.stone3.call(this, this.sideOf(id))))
    return v
  }

  get all() { return this.walk || this.over ? [] : rules.moves(this.s) }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), t = this.time, s = this.s, w = this.walk, all = this.all
    if (s.placing && !this.over) for (const i of rules.spots(s)) {
      const p = this.at(i)
      circle(ctx, p.x, p.y, 6 + Math.sin(t * 5 + i) * 1.5)
      ctx.fillStyle = 'rgba(255,255,255,0.7)'
      ctx.fill()
    }
    if (!s.placing && this.pick === null) for (const i of new Set(all.map(m => m.from))) {
      const p = this.at(i)
      circle(ctx, p.x, p.y, this.cell * 0.44 + Math.sin(t * 5) * 1.5)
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
        const k = Math.min(1, (t - g.t0) / 0.6)
        v.at(m, { x: g.from.x + (g.to.x - g.from.x) * k, y: g.from.y + (g.to.y - g.from.y) * k }, Math.sin(k * Math.PI) * 110)
        m.scale.setScalar(1 - k * 0.6)
        m.rotation.y = k * 7
        m.visible = k < 1
        return
      }
      const f = this.flying.find(f => f.id === id)
      if (f) {
        const k = Math.min(1, (t - f.t0) / 0.3), a = this.pile(id), b = this.at(f.to)
        v.at(m, { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k }, Math.sin(k * Math.PI) * 60)
        m.scale.setScalar(0.55 + 0.45 * k)
        return
      }
      if (!placed.has(id)) {
        v.at(m, this.pile(id), 0)
        m.scale.setScalar(0.55)
      }
    })
    for (const [i, id] of this.ids) {
      if (this.flying.some(f => f.id === id)) continue
      const m = this.stones3[id]
      let p = this.at(i), y = 0
      if (w?.id === id) {
        const k = Math.min(1, (t - w.t0) / STEP), a = this.at(w.m.from), b = this.at(w.m.to)
        p = { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k }
        y = Math.sin(k * Math.PI) * 18
      } else if (this.pick === i) y = 9 + Math.sin(t * 8) * 4
      else if (this.over && this.won === this.sideOf(id)) y = Math.abs(Math.sin(t * 7 + id)) * 14
      v.at(m, p, y)
    }
    v.draw(ctx)
    if (this.pick !== null) for (const m of all.filter(m => m.from === this.pick)) {
      const p = this.at(m.to), take = rules.takes(s, m).length
      circle(ctx, p.x, p.y, this.cell * 0.15 + Math.sin(t * 6 + m.to) * 1.5)
      ctx.fillStyle = take ? C.yellow : C.white
      ctx.fill()
      ctx.lineWidth = 3
      ctx.strokeStyle = C.ink
      ctx.stroke()
    }
    this.drawTurnBar(ctx, s.turn)
    const placedNow = 2 * STONES - s.left[0] - s.left[1]
    this.drawTurnText(ctx, s.turn, 46, s.placing ? (placedNow % 2 ? 'Place one more' : 'Place two stones') : 'Your turn')
    if (!s.placing) for (const pl of PLAYERS) {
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
    const s = this.s
    if (this.over || this.walk) return
    if (s.placing) {
      const i = this.near(x, y, j => rules.spots(s).includes(j))
      if (i === null) return
      const sid = s.turn * STONES + (STONES - s.left[s.turn])
      this.s = rules.place(s, i)
      this.ids.set(i, sid)
      const f = { id: sid, to: i, t0: this.time }
      this.flying.push(f)
      this.after(0.3, () => {
        this.flying.splice(this.flying.indexOf(f), 1)
        this.puff(this.at(i).x, this.at(i).y, '#FBE3B0', 7, 4)
      })
      sfx('tap')
      buzz(8)
      if (!this.s.placing) this.after(0.4, () => this.pop('Now move!', { size: 38, color: C.yellow, hold: 0.5 }))
      return
    }
    const all = this.all
    const to = this.pick === null ? null : this.near(x, y, i => all.some(m => m.from === this.pick && m.to === i))
    if (to !== null) return this.move({ from: this.pick, to })
    const mine = this.near(x, y, i => all.some(m => m.from === i))
    this.pick = mine === this.pick ? null : mine
    if (mine !== null) {
      sfx('tick')
      buzz(6)
    }
  }

  move(m) {
    const s = this.s, id = this.ids.get(m.from), pl = s.turn, taken = rules.takes(s, m)
    this.walk = { id, m, t0: this.time }
    this.pick = null
    sfx('tap')
    this.after(STEP, () => {
      this.s = rules.play(s, m)
      this.ids.delete(m.from)
      this.ids.set(m.to, id)
      this.walk = null
      for (const i of taken) {
        const p = this.at(i)
        this.gone.push({ id: this.ids.get(i), from: p, to: this.sp(this.W * 0.1, 40, pl), t0: this.time })
        this.ids.delete(i)
        this.puff(p.x, p.y, '#FBE3B0', 9, 6)
      }
      if (taken.length) {
        sfx('pop')
        buzz(18)
        this.shake(3)
        if (taken.length > 1) this.pop(`${taken.length} at once!`, { players: [pl], at: { x: this.W / 2, y: 120 }, size: 30, color: C.yellow, hold: 0.3 })
      }
      if (this.s.turn === pl && rules.winner(this.s) === null) this.pop('Walled in · pass', { players: [1 - pl], at: { x: this.W / 2, y: 120 }, size: 26, hold: 0.5 })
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
    for (const [i, id] of this.ids) if (this.sideOf(id) === won) {
      const p = this.at(i)
      this.confetti(p.x, p.y, [PLAYER_COLOR[won], C.white, C.yellow], 6)
    }
    this.pop(rules.count(this.s, 1 - won) <= 1 ? 'Trapped them all!' : 'More stones left!', { players: [won], size: 36, color: C.yellow, hold: 1 })
    this.finish(won)
  }
}
