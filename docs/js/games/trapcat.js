// Trap the Cat (rules in rules/trapcat.js). Tap a place for a bush, or a place next to the cat to walk there.

import { PLAYERS, Scene, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, disc, label, seg } from '../draw.js'
import * as rules from '../rules/trapcat.js'

const { N } = rules

export class TrapCat extends Scene {
  get countdown() { return false }
  get hint() { return 'One walks the cat, one plants bushes, then you swap · the cat that gets away soonest wins' }

  build() {
    this.s = rules.initial(Math.random() < 0.5 ? 0 : 1)
    this.turn = this.s.turn
    this.cell = this.field.w / (N + 0.5)
  }

  at(i) {
    const r = Math.floor(i / N), c = i % N
    return { x: this.w / 2 + (c - (N - 0.5) / 2 + 0.25 + (r % 2) / 2) * this.cell, y: this.midY + (r - (N - 1) / 2) * this.cell * 0.88 }
  }

  drawStatic(ctx) { this.ground(ctx, 'garden') }

  touchDown(id, x, y) {
    // The garden spans both halves, so a tap anywhere on it counts for the player to move.
    if (!this.live || this.over || this.hold) return
    const i = rules.moves(this.s).find(i => Math.hypot(this.at(i).x - x, this.at(i).y - y) < this.cell / 2)
    if (i === undefined) return
    const was = this.s, walk = was.turn === was.catIs
    this.s = rules.play(was, i)
    sfx(walk ? 'tap' : 'pop')
    buzz(7)
    if (this.s.catIs === was.catIs && !this.s.done) return (this.turn = this.s.turn)
    // A half is over: show the last position for a moment before the garden is cleared.
    this.hold = { ...was, cat: walk ? i : was.cat, bushes: walk ? was.bushes : [...was.bushes, i] }
    this.turn = -1
    sfx('cheer')
    this.pop(this.s.away ? 'The cat got away!' : 'Caught the cat!', { players: PLAYERS, size: 30, color: C.yellow, hold: 1 })
    this.after(1.8, () => {
      const won = rules.winner(this.s)
      if (won !== null) return this.finish(won < 0 ? null : won)
      this.hold = null
      this.turn = this.s.turn
    })
  }

  result(v) { return v > 500 ? `away in ${1000 - v}` : `caught after ${v}` }

  draw(ctx) {
    const s = this.hold ?? this.s, can = !this.hold && !this.over && s.turn === s.catIs ? rules.moves(s) : []
    for (let i = 0; i < N * N; i++) {
      const p = this.at(i), r = this.cell * 0.56
      const hex = (dy, col, line) => { ctx.beginPath(); for (let k = 0; k < 6; k++) ctx.lineTo(p.x + Math.sin((k * Math.PI) / 3) * r, p.y + dy + Math.cos((k * Math.PI) / 3) * r); ctx.closePath(); ctx.lineJoin = 'round'; ctx.fillStyle = col; ctx.fill(); if (line) { ctx.lineWidth = 2.5; ctx.strokeStyle = 'rgba(30,80,40,0.55)'; ctx.stroke() } }
      hex(4, '#5E8F4A')
      hex(0, can.includes(i) ? C.yellow : rules.edge(i) ? '#E3F6BE' : i % 2 ? '#B4DD85' : '#C2E696', true)
      if (can.includes(i)) disc(ctx, p.x, p.y, 4 + Math.sin(this.time * 6), PLAYER_COLOR[s.catIs], 2, false)
    }
    // Bushes spring up out of the ground, with a berry or two.
    const grown = (this.grown ??= new Map())
    for (const i of grown.keys()) if (!s.bushes.includes(i)) grown.delete(i)
    for (const i of s.bushes) {
      if (!grown.has(i)) grown.set(i, this.time)
      const p = this.at(i), age = this.time - grown.get(i), k = (this.cell / 40) * (1 - Math.exp(-age * 9) * Math.cos(age * 18))
      for (const [grow, col] of [[4, C.ink], [0, '#2F8F4E']]) for (const [u, v, r] of [[-8, 4, 10], [8, 4, 10], [0, -6, 11], [0, 5, 10]]) disc(ctx, p.x + u * k, p.y + v * k, (r + grow) * k, col, 0, false)
      for (const [u, v] of [[-7, 1], [6, 2], [0, -8]]) disc(ctx, p.x + u * k, p.y + v * k, 5 * k, '#5CC46B', 0, false)
      for (const [u, v] of [[-3, 6], [9, -2]]) disc(ctx, p.x + u * k, p.y + v * k, 2.6 * k, '#FF5A6B', 0, false)
    }
    // The cat leaps from tile to tile.
    const want = this.at(s.cat), w = (this.shown ??= { ...want }), a = this.angle(s.catIs), q = a ? -1 : 1, gap = Math.hypot(want.x - w.x, want.y - w.y)
    w.x += (want.x - w.x) * 0.16
    w.y += (want.y - w.y) * 0.16
    const c = { x: w.x, y: w.y - Math.min(20, gap * 0.45) }, col = PLAYER_COLOR[s.catIs], R = this.cell * 0.37, wag = Math.sin(this.time * 4) * 6
    disc(ctx, w.x, w.y + 6, R, 'rgba(20,60,30,0.35)', 0, false)
    for (const [t, tone] of [[9, C.ink], [4.5, col]]) { ctx.beginPath(); ctx.moveTo(c.x + R * 0.6 * q, c.y + R * 0.7 * q); ctx.quadraticCurveTo(c.x + R * 1.7 * q, c.y + R * 0.9 * q, c.x + (R * 1.5 + wag * 0.4) * q, c.y - (R * 0.1 + wag * 0.5) * q); ctx.lineCap = 'round'; ctx.lineWidth = t; ctx.strokeStyle = tone; ctx.stroke() }
    for (const e of [-1, 1]) { ctx.beginPath(); ctx.moveTo(c.x + e * R * 0.95, c.y - R * 0.1 * q); ctx.lineTo(c.x + e * R * 0.85, c.y - R * 1.35 * q); ctx.lineTo(c.x + e * R * 0.15, c.y - R * 0.85 * q); ctx.closePath(); ctx.lineJoin = 'round'; ctx.fillStyle = col; ctx.fill(); ctx.lineWidth = 3.5; ctx.strokeStyle = C.ink; ctx.stroke() }
    blob(ctx, c.x, c.y, R, col, { angle: a, mood: can.length && can.length < 3 ? 'sad' : 'happy' })
    for (const e of [-1, 1]) for (const v of [0.25, 0.5]) seg(ctx, c.x + e * R * 0.6, c.y + R * v * q, c.x + e * R * 1.25, c.y + R * (v + 0.05) * q, 'rgba(36,33,59,0.7)', 1.8)
    const first = this.s.score.find(v => v !== null)
    if (!this.hold) this.drawTurnText(ctx, s.turn, 50, s.turn === s.catIs ? 'Walk the cat to the edge' : 'Plant a bush')
    this.drawTurnBar(ctx, this.over || this.hold ? -1 : s.turn)
    if (first !== undefined) for (const pl of PLAYERS) {
      const t = this.sp(this.W / 2, 88, pl)
      label(ctx, `First cat: ${this.result(first)}`, t.x, t.y, 16, { angle: this.angle(pl) })
    }
  }
}
