// Rubamazzo (rules in rules/rubamazzo.js). Tap a card to play it: it steals their pile if it matches its top card,
// takes a matching table card, or stays on the table. Cards are drawn as in Scopa (games/scopa.js); only the player
// whose turn it is sees their hand face up.

import { PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, label } from '../draw.js'
import { Scopa } from './scopa.js'
import * as rules from '../rules/rubamazzo.js'

export class Rubamazzo extends Scopa {
  get hint() { return 'Match the top of their pile to steal it all, or a table card to take it · the bigger pile wins' }

  build() {
    this.s = rules.deal(Math.random() < 0.5 ? 0 : 1)
    this.turn = this.s.turn
    this.pick = null
    this.chosen = []
    this.show = null
  }

  touchDown(id, x, y, pl) {
    const s = this.s
    if (!this.live || this.over || this.show || pl !== s.turn) return
    const l = this.lp(x, y, pl), hand = s.hands[pl]
    const k = hand.findIndex((_, j) => { const p = this.handAt(j, hand.length); return Math.abs(p.x - l.x) < 29 && Math.abs(p.y - l.y) < 36 })
    if (k < 0) return
    this.s = rules.play(s, hand[k])
    const what = this.s.last.what
    sfx(what === 'steal' ? 'cheer' : what === 'take' ? 'pop' : 'tap')
    buzz(what === 'steal' ? 30 : 6)
    if (what === 'steal') this.pop('Stolen!', { players: PLAYERS, size: 40, color: C.yellow, hold: 0.6 })
    const won = rules.winner(this.s)
    if (won === null) return (this.turn = this.s.turn)
    this.turn = -1
    this.show = true
    const [a, b] = this.s.piles.map(p => p.length)
    this.pop(`${a} – ${b}`, { players: PLAYERS, size: 40, color: C.yellow, hold: 1 })
    this.after(1.2, () => this.finish(won < 0 ? null : won))
  }

  draw(ctx) {
    const s = this.s, a = this.angle(Math.max(0, s.turn))
    s.table.forEach((c, k) => {
      const p = this.tableAt(k, s.table.length)
      this.card(ctx, p.x, p.y, c, a, true)
    })
    for (const pl of PLAYERS) {
      const ang = this.angle(pl), hand = s.hands[pl], mine = pl === s.turn && !this.show
      hand.forEach((c, k) => {
        const p = this.handAt(k, hand.length), q = this.sp(p.x, p.y, pl)
        this.card(ctx, q.x, q.y, c, ang, mine)
      })
      // Your pile, top card up, by your right hand.
      const pile = s.piles[pl], pp = this.sp(this.W - 42, 175, pl)
      if (pile.length) {
        if (pile.length > 1) this.card(ctx, pp.x + 3, pp.y + 3, 0, ang, false)
        this.card(ctx, pp.x, pp.y, pile.at(-1), ang, true)
      }
      const c = this.sp(this.W - 42, 225, pl)
      label(ctx, `${pile.length}`, c.x, c.y, 16, { angle: ang, fill: PLAYER_COLOR[pl] })
      const t = this.sp(this.W / 2 - 30, 175, pl)
      label(ctx, `Pile ${pile.length} · them ${s.piles[1 - pl].length} · deck ${s.deck.length}`, t.x, t.y, 14, { angle: ang })
    }
    this.drawTurnBar(ctx, this.over || this.show ? -1 : s.turn)
  }
}
