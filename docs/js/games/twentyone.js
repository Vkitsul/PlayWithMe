// Twenty-One (rules in rules/twentyone.js): every card face up. Take a card or stand; nearer 21 wins the round.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, label } from '../draw.js'
import * as rules from '../rules/twentyone.js'

const { GOAL, total } = rules
const NAME = { 1: 'A', 11: 'J', 12: 'Q', 13: 'K' }
const BUTTONS = [{ x: -85, hit: true, text: 'Card', fill: '#FFD64A' }, { x: 85, hit: false, text: 'Stand', fill: '#9BD37E' }]

export class TwentyOne extends Scene {
  get countdown() { return false }
  get hint() { return 'Take a card or stand · over 21 is bust · aces count 11 or 1 · nearer 21 wins the round · first to five' }

  build() {
    this.s = rules.initial(Math.random() < 0.5 ? 0 : 1)
    this.turn = this.s.turn
    this.show = null
  }

  drawStatic(ctx) { this.tabletop(ctx, 'cafe') }

  touchDown(id, x, y, pl) {
    const s = this.s
    if (!this.live || this.over || this.show || pl !== s.turn) return
    const l = this.lp(x, y, pl), b = BUTTONS.find(b => Math.abs(l.x - (this.W / 2 + b.x)) < 75 && Math.abs(l.y - 110) < 26)
    if (!b) return
    sfx(b.hit ? 'tap' : 'tick')
    buzz(8)
    this.s = rules.play(s, { hit: b.hit })
    this.turn = this.s.turn
    if (!this.s.last || this.s.last === s.last) return
    // A round just ended: hold the final hands up for a moment.
    const { hands, win } = this.s.last
    this.show = { hands, until: this.time + 2 }
    this.pop(win < 0 ? 'Tie' : win === 0 ? 'Blue takes it' : 'Red takes it', { size: 32, color: win < 0 ? C.white : PLAYER_COLOR[win], hold: 1 })
    sfx(win < 0 ? 'tick' : 'pop')
    this.after(2, () => {
      this.show = null
      const w = rules.winner(this.s)
      if (w !== null) this.finish(w)
    })
  }

  card(ctx, x, y, rank, angle) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(angle)
    box(ctx, -22, -31, 44, 62, '#FFFDF7', { stroke: C.ink, line: 3, r: 7 })
    label(ctx, NAME[rank] ?? String(rank), 0, 0, 24, { fill: rank % 2 ? '#E0364F' : C.ink, outline: null })
    ctx.restore()
  }

  draw(ctx) {
    const s = this.s, hands = this.show?.hands ?? s.hands
    for (const pl of PLAYERS) {
      const a = this.angle(pl)
      // Your hand nearer you, theirs beyond it, both facing you.
      for (const [who, ly] of [[pl, 200], [1 - pl, 300]]) {
        const h = hands[who], t = total(h)
        h.forEach((r, k) => {
          const p = this.sp(this.W / 2 + (k - (h.length - 1) / 2) * 40, ly, pl)
          this.card(ctx, p.x, p.y, r, a)
        })
        const q = this.sp(this.W / 2, ly + 46, pl)
        const tag = who === pl ? 'You' : 'Them', state = t > 21 ? 'bust' : s.done[who] && !this.show ? 'stands' : ''
        label(ctx, `${tag}: ${t}${state ? ' · ' + state : ''}`, q.x, q.y, 15, { angle: a, fill: t > 21 ? '#FFB3BB' : C.white })
      }
      const sc = this.sp(this.W / 2, 34, pl)
      label(ctx, `Rounds: you ${s.points[pl]} · them ${s.points[1 - pl]} · first to ${GOAL}`, sc.x, sc.y, 15, { angle: a, alpha: 0.85 })
      if (!this.over && !this.show && s.turn === pl) for (const b of BUTTONS) this.button(ctx, b.text, { x: this.W / 2 + b.x, y: 110 }, pl, b.fill, 140)
    }
    const turn = this.over || this.show ? -1 : s.turn
    this.drawTurnBar(ctx, turn)
  }
}
