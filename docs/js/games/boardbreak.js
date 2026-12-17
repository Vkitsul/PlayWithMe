// Board Break: hold to gather focus; the focus bar swings up and down, faster each round. Let go while it is inside
// the gold band to break the stack of boards. Each round adds a board and narrows the band. Miss and you are out;
// if both miss the same round you both try again, three times at most.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, runner, seg } from '../draw.js'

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
    this.p = PLAYERS.map(() => ({ hold: null, result: null, at: -9 }))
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
    me.at = this.time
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
    for (const pl of PLAYERS) this.facing(ctx, 0, 0, pl, () => {
      const me = this.p[pl], cx = this.W / 2 + 16, boards = this.n + 1, shown = Math.min(boards, 6), top = -104 - shown * 14
      const f = me.hold ? focus(this.time - me.hold.t0, this.n) : 0, age = this.time - me.at, down = me.result !== null ? Math.min(1, age / 0.1) : 0
      // The fighter stands behind the boards with a headband on.
      runner(ctx, cx, top - 34, 30, PLAYER_COLOR[pl], { stride: 0, mood: me.result === false ? 'sad' : me.hold ? 'wow' : 'happy' })
      box(ctx, cx - 29, top - 56, 58, 9, C.white, { stroke: C.ink, line: 2.5, r: 4 })
      disc(ctx, cx, top - 52, 3.5, '#E0364F', 0, false)
      for (const d of [0, 1]) for (const [w, col] of [[9, C.ink], [4, C.white]]) seg(ctx, cx + 28, top - 51, cx + 42 + d * 3, top - 46 + d * 10 + Math.sin(this.time * 6 + d) * 3, col, w)
      // Two blocks with the boards across them; a good blow snaps every board in the middle.
      for (const s of [-1, 1]) box(ctx, cx + s * 74 - 19, -104, 38, 58, '#B9B4C4', { stroke: C.ink, line: 4, r: 6 })
      for (let k = 0; k < shown; k++) {
        const y = -110 - k * 14, broken = me.result === true && age > 0.08 ? Math.min(1, (age - 0.08) / 0.12) : 0
        for (const s of broken ? [-1, 1] : [0]) {
          ctx.save()
          ctx.translate(cx + s * 84, y)
          ctx.rotate(-s * broken * 0.45)
          box(ctx, s === 0 ? -84 : s > 0 ? -84 : 0, -6, s === 0 ? 168 : 84, 12, '#E9B877', { stroke: C.ink, line: 3, r: 3 })
          seg(ctx, s === 0 ? -60 : s > 0 ? -62 : 22, 0, s === 0 ? -20 : s > 0 ? -26 : 58, 0, '#C98A4A', 2.5)
          ctx.restore()
        }
      }
      // The hand rises with the focus and comes down on the boards.
      const high = top - 78 - f * 14, hy = high + (top + (me.result ? 22 : -8) - high) * down
      if (f > 0.1) disc(ctx, cx, hy, 20 + f * 12, `rgba(255,201,61,${f * 0.55})`, 0, false)
      disc(ctx, cx, hy, 16, PLAYER_COLOR[pl], 3.5)
      // Focus: let go while the marker is in the gold.
      const x = 26, bot = -44, h = 190, lo = low(this.n)
      box(ctx, x, bot - h, 34, h, C.cream, { stroke: C.ink, line: 4, r: 14 })
      box(ctx, x + 3, bot - h + 3, 28, (1 - lo) * h + 4, '#FFC93D', { r: 9 })
      if (f > 0.03) box(ctx, x + 9, bot - 4 - f * (h - 8), 16, f * (h - 8), f >= lo ? '#6CCB5F' : '#FF8F3A', { r: 7 })
      box(ctx, x - 5, bot - f * h - 4, 44, 9, C.white, { stroke: C.ink, line: 3, r: 4 })
      label(ctx, `${boards} board${boards > 1 ? 's' : ''}${me.result === true ? ' · broken!' : me.result === false ? ' · missed' : me.hold ? ' · let go in the gold' : ' · hold to focus'}`, this.W / 2, -22, 16)
    })
  }
}
