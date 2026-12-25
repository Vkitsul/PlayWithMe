// Rope Climb: tap the left and right sides of your half in turn, hand over hand, to climb. Tapping the same side
// twice slips you back down. First to the top of the rope wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, disc, label, seg } from '../draw.js'

export const TOP = 40, STEP = 1, SLIP = 2.5

/** Height after a grab with `hand` (0 left, 1 right) when the last one was `last`. */
export const climb = (h, hand, last) => (hand === last ? Math.max(0, h - SLIP) : h + STEP)

export class RopeClimb extends Scene {
  get hint() { return 'Tap left, right, left, right to climb · the same side twice slips you down · first to the top' }

  build() { this.p = PLAYERS.map(() => ({ h: 0, last: null, slip: -9 })) }

  drawStatic(ctx) {
    this.ground(ctx, 'gym')
    this.hall(ctx, 34)
  }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over) return
    const hand = this.lp(x, y, pl).x < this.W / 2 ? 0 : 1, same = hand === me.last
    me.h = climb(me.h, hand, me.last)
    me.last = hand
    if (same) {
      me.slip = this.time
      sfx('thud')
      buzz(25)
    } else sfx('tick')
    if (me.h >= TOP) {
      sfx('cheer')
      this.finish(pl)
    }
  }

  draw(ctx) {
    const top = this.H - 24, bot = 56, at = h => -(bot + 34 + (h / TOP) * (top - bot - 84))
    for (const pl of PLAYERS) this.facing(ctx, this.W / 2, 0, pl, () => {
      const me = this.p[pl], slip = this.time - me.slip < 0.4, sway = Math.sin(this.time * 2) * 3, y = at(me.h), far = this.p[1 - pl]
      const rope = (x, r) => {
        for (const [w, col] of [[r + 6, C.ink], [r, '#D9A05B']]) seg(ctx, x, -bot, x, -top, col, w)
        for (let q = -bot - 6; q > -top; q -= 12) seg(ctx, x - r / 2 + 1, q, x + r / 2 - 1, q - 6, '#A86F35', 2.5)
      }
      rope(0, 12)
      rope(112, 6)
      box(ctx, -60, -top - 8, 200, 14, '#8A5A34', { stroke: C.ink, line: 4, r: 6 })
      // The bell to ring at the top.
      for (const [x, r] of [[0, 15], [112, 9]]) {
        ctx.beginPath()
        ctx.moveTo(x - r, -top + 8 + r * 1.5)
        ctx.quadraticCurveTo(x - r * 0.8, -top + 6, x, -top + 6)
        ctx.quadraticCurveTo(x + r * 0.8, -top + 6, x + r, -top + 8 + r * 1.5)
        ctx.closePath()
        ctx.fillStyle = C.yellow
        ctx.fill()
        ctx.lineWidth = 3
        ctx.strokeStyle = C.ink
        ctx.stroke()
      }
      blob(ctx, 112, at(far.h), 13, PLAYER_COLOR[1 - pl])
      blob(ctx, sway + (me.last ? 5 : -5), y, 26, PLAYER_COLOR[pl], { mood: slip ? 'wow' : 'happy' })
      // Hand over hand up the rope, feet hugging it below.
      for (const hand of [0, 1]) disc(ctx, hand ? 8 : -8, y - 28 - (me.last === hand ? 13 : 0), 9, PLAYER_COLOR[pl], 3)
      for (const s of [-1, 1]) disc(ctx, s * 9, y + 28, 8, C.white, 3, false)
      for (const hand of [0, 1]) {
        const x = hand ? 118 : -118, next = me.last !== hand
        box(ctx, x - 34, -92, 68, 58, C.ink, { r: 18 })
        box(ctx, x - 34, -96, 68, 58, next ? '#9BE37E' : '#CFC8BC', { stroke: C.ink, line: 3.5, r: 18 })
        label(ctx, hand ? 'R' : 'L', x, -67, 28, { fill: C.ink, outline: null, alpha: next ? 1 : 0.4 })
      }
      label(ctx, `You ${Math.floor((me.h / TOP) * 100)}% · them ${Math.floor((far.h / TOP) * 100)}%`, 0, -20, 15)
    })
  }
}
