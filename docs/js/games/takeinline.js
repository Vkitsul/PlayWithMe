// Take in Line (rules in rules/takeinline.js): sweep the acorns you want with one finger.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, disc, label, seg } from '../draw.js'
import * as rules from '../rules/takeinline.js'

const { N } = rules, STEP = 78

export class TakeInLine extends Scene {
  get countdown() { return false }
  get hint() { return 'Sweep over acorns side by side in one row or column, as many as you like · whoever takes the last one loses' }

  build() {
    this.s = rules.initial(Math.random() < 0.5 ? 0 : 1)
    this.turn = this.s.turn
    this.sweep = null
  }

  spot(i) { return { x: this.w / 2 + ((i % N) - 1.5) * STEP, y: this.midY + (Math.floor(i / N) - 1.5) * STEP } }
  under(x, y) { return this.s.left.findIndex((_, i) => { const p = this.spot(i); return Math.max(Math.abs(p.x - x), Math.abs(p.y - y)) < STEP / 2 }) }

  drawStatic(ctx) { this.tabletop(ctx, 'picnic') }

  touchDown(id, x, y, pl) {
    // Either side of the table may be touched: the acorns lie across both halves.
    const i = this.under(x, y)
    if (!this.live || this.over || this.sweep || i < 0 || !this.s.left[i]) return
    this.sweep = { id, from: i, taken: [i] }
    sfx('tick')
  }

  touchMove(id, x, y) {
    if (this.sweep?.id !== id) return
    const i = this.under(x, y), line = i < 0 ? null : rules.run(this.sweep.from, i)
    if (!line?.every(k => this.s.left[k]) || line.length === this.sweep.taken.length) return
    this.sweep.taken = line
    sfx('tick')
    buzz(4)
  }

  touchUp(id, x, y) {
    if (this.sweep?.id !== id) return
    const { taken } = this.sweep
    this.sweep = null
    // Let go outside the square to think again.
    if (this.over || this.under(x, y) < 0) return
    for (const i of taken) { const p = this.spot(i); this.puff(p.x, p.y, PLAYER_COLOR[this.turn], 13, 5) }
    this.s = rules.play(this.s, taken)
    this.turn = this.s.turn
    sfx('pop')
    buzz(10)
    const won = rules.winner(this.s)
    if (won === null) return
    this.pop('The last one!', { players: PLAYERS, size: 32, color: C.yellow, hold: 0.8 })
    this.finish(won)
  }

  draw(ctx) {
    this.s.left.forEach((on, i) => {
      const p = this.spot(i), hot = this.sweep?.taken.includes(i)
      if (!on) return disc(ctx, p.x, p.y, 5, 'rgba(60,40,30,0.25)', 0, false)
      if (hot) disc(ctx, p.x, p.y, 34, PLAYER_COLOR[this.turn], 0, false)
      disc(ctx, p.x, p.y + 5, 20, '#D98F4E', 4)
      seg(ctx, p.x, p.y - 20, p.x + 3, p.y - 27, C.ink, 6)
      for (const [w, col] of [[21, C.ink], [13, '#8A5A34']]) seg(ctx, p.x - 12, p.y - 8, p.x + 12, p.y - 8, col, w)
    })
    const n = this.s.left.filter(Boolean).length
    for (const pl of PLAYERS) {
      const t = this.sp(this.W / 2, 96, pl), u = this.sp(this.W / 2, 64, pl), mine = pl === this.turn
      if (!this.over) label(ctx, mine ? 'Sweep some acorns' : 'Waiting…', t.x, t.y, 23, { angle: this.angle(pl), alpha: mine ? 1 : 0.7 })
      label(ctx, `${n} left · the last one loses`, u.x, u.y, 17, { angle: this.angle(pl) })
    }
    this.drawTurnBar(ctx, this.over ? -1 : this.turn)
  }
}
