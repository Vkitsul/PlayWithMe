// Old Maid (rules in rules/oldmaid.js). On your turn the other's cards lie face down in your half: tap one to draw
// it. Pairs go away on their own; whoever is left with the lone king loses the hand. Best of three hands. Cards are
// drawn as in Scopa (games/scopa.js).

import { PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, label } from '../draw.js'
import { Scopa } from './scopa.js'
import * as rules from '../rules/oldmaid.js'

export const WINS = 2

export class OldMaid extends Scopa {
  get hint() { return 'Draw one of their face-down cards · pairs go away · do not get stuck with the lone king · best of three' }

  build() {
    this.wins = [0, 0]
    this.redeal()
  }

  redeal() {
    this.s = rules.deal()
    this.turn = this.s.turn
    this.hold = false
  }

  /** Card k of n in a row, in the owner's coordinates; rows squeeze to fit. */
  rowAt(k, n, y) { return { x: this.W / 2 + (k - (n - 1) / 2) * Math.min(56, 320 / Math.max(1, n - 1)), y } }

  touchDown(id, x, y, pl) {
    const s = this.s
    if (!this.live || this.over || this.hold || pl !== s.turn) return
    const l = this.lp(x, y, pl), backs = s.hands[1 - pl]
    let k = -1
    for (let j = backs.length - 1; j >= 0; j--) {
      const p = this.rowAt(j, backs.length, 250)
      if (Math.abs(p.x - l.x) < 26 && Math.abs(p.y - l.y) < 38) { k = j; break }
    }
    if (k < 0) return
    this.s = rules.pick(s, k)
    sfx(this.s.paired ? 'pop' : 'tap')
    buzz(6)
    this.pop(this.s.paired ? 'A pair!' : 'No pair', { players: [pl], size: 26, color: this.s.paired ? C.yellow : C.white, hold: 0.3 })
    this.hold = true
    this.turn = -1
    this.after(0.9, () => {
      this.hold = false
      const won = rules.winner(this.s)
      if (won === null) return (this.turn = this.s.turn)
      this.wins[won]++
      sfx('cheer')
      this.pop('Stuck with the king!', { players: [1 - won], size: 28, color: '#FFB3BB', hold: 0.8 })
      if (this.wins[won] >= WINS) return this.finish(won)
      this.after(1.6, () => this.redeal())
    })
  }

  draw(ctx) {
    const s = this.s
    for (const pl of PLAYERS) {
      const ang = this.angle(pl), mine = s.hands[pl], mover = pl === s.turn && !this.over
      // Your own hand, face up only on your turn.
      mine.forEach((c, k) => {
        const p = this.rowAt(k, mine.length, 62), q = this.sp(p.x, p.y, pl)
        this.card(ctx, q.x, q.y, c, ang, mover || this.over)
      })
      if (mover && !this.hold) {
        const backs = s.hands[1 - pl]
        backs.forEach((c, k) => {
          const p = this.rowAt(k, backs.length, 250), q = this.sp(p.x, p.y, pl)
          this.card(ctx, q.x, q.y, c, ang, false, true)
        })
        const t = this.sp(this.W / 2, 320, pl)
        label(ctx, 'Draw one of theirs', t.x, t.y, 18, { angle: ang, fill: C.yellow })
      }
      const t = this.sp(this.W / 2, 140, pl)
      label(ctx, `${mine.length} cards · hands won ${this.wins[pl]} – ${this.wins[1 - pl]}`, t.x, t.y, 15, { angle: ang, fill: PLAYER_COLOR[pl] })
    }
    this.drawTurnBar(ctx, this.over || this.hold ? -1 : s.turn)
  }
}
