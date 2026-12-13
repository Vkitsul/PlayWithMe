// Call It (rules in rules/callit.js), on the scene of Knockout Whist (games/knockoutwhist.js).

import { PLAYERS, buzz, sfx } from '../engine.js'
import { C, box, label } from '../draw.js'
import { KnockoutWhist } from './knockoutwhist.js'
import * as rules from '../rules/callit.js'

export class CallIt extends KnockoutWhist {
  get rules() { return rules }
  get hint() { return 'Say how many tricks you will take, then follow suit, ace high · exactly right: ten and one a trick, else nothing' }
  get naming() { return false }
  get calling() { return this.s.bids.includes(null) && !this.hold && !this.over }

  drawStatic(ctx) { this.tabletop(ctx, 'room') }

  /** The buttons for zero to the size of the hand, in one row or two. */
  callAt(n) {
    const all = this.s.size + 1, per = all > 5 ? Math.ceil(all / 2) : all, r = Math.floor(n / per), len = r ? all - per : per
    return { x: this.W / 2 + ((n % per) - (len - 1) / 2) * 60, y: (all > 5 ? 238 : 190) - r * 56 }
  }

  touchDown(id, x, y, pl) {
    if (!this.live || !this.calling) return super.touchDown(id, x, y, pl)
    const l = this.lp(x, y, pl), n = rules.calls(this.s).find(n => Math.hypot(this.callAt(n).x - l.x, this.callAt(n).y - l.y) < 29)
    if (pl !== this.s.turn || n === undefined) return
    this.s = rules.call(this.s, n)
    sfx('pop')
    buzz(8)
  }

  news({ got }) { for (const pl of PLAYERS) this.pop(got[pl] ? `Called it! +${got[pl]}` : 'Not what you said', { players: [pl], size: 28, color: got[pl] ? C.yellow : C.white, hold: 0.7 }) }

  draw(ctx) {
    super.draw(ctx)
    if (!this.calling || !this.live) return
    const pl = this.s.turn, a = this.angle(pl), can = rules.calls(this.s), t = this.sp(this.W / 2, this.s.size > 4 ? 284 : 236, pl), w = this.sp(this.W / 2, 170, 1 - pl)
    for (let n = 0; n <= this.s.size; n++) {
      const q = this.callAt(n), p = this.sp(q.x, q.y, pl), ok = can.includes(n)
      box(ctx, p.x - 25, p.y - 24, 50, 48, ok ? '#FFFDF7' : '#B9B4AA', { stroke: C.ink, line: 4, r: 12 })
      label(ctx, `${n}`, p.x, p.y, 27, { angle: a, alpha: ok ? 1 : 0.5 })
    }
    label(ctx, 'How many tricks?', t.x, t.y, 21, { angle: a, fill: C.yellow })
    label(ctx, 'They are thinking…', w.x, w.y, 17, { angle: this.angle(1 - pl) })
  }

  status(pl) {
    const { bids, tricks, points } = this.s, of = k => `${tricks[k]}/${bids[k] ?? '?'}`
    return `Tricks ${of(pl)} · them ${of(1 - pl)} · points ${points[pl]} – ${points[1 - pl]}`
  }
}
