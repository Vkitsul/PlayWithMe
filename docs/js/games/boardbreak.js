// Board Break: hold to gather focus; the focus bar swings up and down, faster each round. Let go while it is inside
// the gold band to break the stack of boards. Each round adds a board and narrows the band. Miss and you are out;
// if both miss the same round you both try again, three times at most.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, label, runner } from '../draw.js'

/** The focus bar 0..1 after holding t seconds in round n: it swings faster each round. */
export const focus = (t, n) => Math.abs(Math.sin(t * (2.2 + 0.45 * n)))
/** The gold band in round n: from `low` up to full focus. */
export const low = n => Math.min(0.97, 0.72 + 0.04 * n)

export class BoardBreak extends Scene {
  get hint() { return 'Hold to gather focus, let go inside the gold band to break the boards · a board more and a thinner band each round' }

  build() {
    this.n = 0
    this.ties = 0
    this.round()
  }

  round() {
    this.p = PLAYERS.map(() => ({ hold: null, result: null }))
    this.waiting = false
  }

  drawStatic(ctx) { this.ground(ctx, 'dojo') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over || this.waiting || me.result !== null || me.hold) return
    me.hold = { id, t0: this.time }
  }

  touchUp(id, x, y, pl) {
    const me = this.p[pl]
    if (me.hold?.id !== id) return
    const f = focus(this.time - me.hold.t0, this.n)
    me.hold = null
    me.result = f >= low(this.n)
    sfx(me.result ? 'boom' : 'thud')
    buzz(me.result ? 40 : 15)
    this.pop(me.result ? 'Crack!' : 'Ouch!', { players: [pl], size: 34, color: me.result ? C.yellow : '#FFB3BB', hold: 0.4 })
    if (this.p.some(m => m.result === null)) return
    this.waiting = true
    const ok = this.p.map(m => m.result)
    if (ok[0] !== ok[1]) return this.after(0.8, () => this.finish(ok[0] ? 0 : 1))
    if (ok[0]) (this.n++, (this.ties = 0))
    else if (++this.ties >= 3) return this.after(0.8, () => this.finish(null))
    this.after(1.2, () => this.round())
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), boards = this.n + 1
      for (let k = 0; k < boards; k++) {
        const b = this.sp(this.W / 2, 250 + k * 14, pl)
        box(ctx, b.x - 70, b.y - 6, 140, 12, me.result ? '#8A6A4A' : '#E9C79A', { stroke: C.ink, line: 2, r: 3 })
      }
      const me0 = this.sp(this.W / 2, 190, pl)
      runner(ctx, me0.x, me0.y, 24, PLAYER_COLOR[pl], { angle: a, mood: me.result === false ? 'sad' : 'happy' })
      const g = this.sp(40, 120, pl), hgt = 160, f = me.hold ? focus(this.time - me.hold.t0, this.n) : 0
      box(ctx, g.x - 12, g.y - hgt / 2, 24, hgt, 'rgba(36,33,59,0.4)', { r: 10 })
      // The gold band runs from `low` to full focus; full focus is the end of the bar away from the player.
      const lo = low(this.n), band = this.sp(40, 120 - hgt / 2 + ((lo + 1) / 2) * hgt, pl)
      box(ctx, g.x - 12, band.y - ((1 - lo) * hgt) / 2, 24, (1 - lo) * hgt, '#FFC93D', { r: 6 })
      const m = this.sp(40, 120 - hgt / 2 + f * hgt, pl)
      box(ctx, g.x - 16, m.y - 3, 32, 6, C.white, { stroke: C.ink, line: 2, r: 3 })
      const t = this.sp(this.W / 2, 30, pl)
      label(ctx, `${boards} board${boards > 1 ? 's' : ''}${me.result === true ? ' · broken!' : me.result === false ? ' · missed' : ''}`, t.x, t.y, 17, { angle: a })
    }
  }
}
