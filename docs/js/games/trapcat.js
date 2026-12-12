// Trap the Cat (rules in rules/trapcat.js). Tap a place for a bush, or a place next to the cat to walk there.

import { PLAYERS, Scene, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, disc, label } from '../draw.js'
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
      const p = this.at(i), bush = s.bushes.includes(i)
      disc(ctx, p.x, p.y, this.cell * 0.44, bush ? '#2F8F4E' : can.includes(i) ? C.yellow : rules.edge(i) ? '#D9F2B4' : '#B9E08A', 3, false)
      if (bush) for (const [u, v] of [[-5, 3], [5, 3], [0, -5]]) disc(ctx, p.x + u, p.y + v, 6, '#4DBB5F', 0, false)
    }
    const c = this.at(s.cat), a = this.angle(s.catIs)
    for (const e of [-1, 1]) { const q = a ? -1 : 1; disc(ctx, c.x + e * 9, c.y - 11 * q, 6, PLAYER_COLOR[s.catIs], 3, false) }
    blob(ctx, c.x, c.y, this.cell * 0.36, PLAYER_COLOR[s.catIs], { angle: a })
    const first = this.s.score.find(v => v !== null)
    if (!this.hold) this.drawTurnText(ctx, s.turn, 50, s.turn === s.catIs ? 'Walk the cat to the edge' : 'Plant a bush')
    this.drawTurnBar(ctx, this.over || this.hold ? -1 : s.turn)
    if (first !== undefined) for (const pl of PLAYERS) {
      const t = this.sp(this.W / 2, 88, pl)
      label(ctx, `First cat: ${this.result(first)}`, t.x, t.y, 16, { angle: this.angle(pl) })
    }
  }
}
