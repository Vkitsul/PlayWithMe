// Mail Sort: letters land on your desk one at a time. Drag or flick each one toward the bin of its colour: left, right
// or up. A wrong bin and you fumble for a moment. Both desks get the same letters; first to sort 25 wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label } from '../draw.js'

export const GOAL = 25, FUMBLE = 0.8, SWIPE = 30
const COLORS = ['#E0364F', '#3FBF5A', '#FFC93D'], MARKS = ['●', '▲', '■']

/** The bin a swipe of (dx, dy) in local space points at: 0 left, 1 right, 2 up the desk, or null. */
export function aim(dx, dy) {
  if (Math.hypot(dx, dy) < SWIPE) return null
  return Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 0 : 1) : dy > 0 ? 2 : null
}

export class MailSort extends Scene {
  get hint() { return 'Flick each letter into the box of its colour: left, right or up · wrong bins fumble · first to 25' }

  build() {
    // Which colour goes in which bin, and the letters, are the same for both.
    this.bins = [0, 1, 2].sort(() => Math.random() - 0.5)
    this.mail = Array.from({ length: 80 }, () => Math.floor(Math.random() * 3))
    this.p = PLAYERS.map(() => ({ k: 0, done: 0, fumble: -9, swipe: null, fly: null, at: null, gulp: [-9, -9, -9] }))
  }

  drawStatic(ctx) { this.tabletop(ctx, 'room') }

  binAt(b) { return [{ x: 50, y: 200 }, { x: this.W - 50, y: 200 }, { x: this.W / 2, y: this.H - 50 }][b] }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over || this.time - me.fumble < FUMBLE) return
    me.swipe = { id, ...this.lp(x, y, pl) }
    me.at = this.lp(x, y, pl)
  }

  touchMove(id, x, y, pl) { if (this.p[pl].swipe?.id === id) this.p[pl].at = this.lp(x, y, pl) }

  touchUp(id, x, y, pl) {
    const me = this.p[pl], s = me.swipe
    if (s?.id !== id) return
    me.swipe = null
    const l = this.lp(x, y, pl), b = aim(l.x - s.x, l.y - s.y)
    if (b === null || this.over) return
    const colour = this.mail[me.k % this.mail.length]
    me.fly = { b, colour, t0: this.time, dx: Math.max(-90, Math.min(90, l.x - s.x)), dy: Math.max(-60, Math.min(90, l.y - s.y)) }
    me.gulp[b] = this.time + 0.22
    me.k++
    if (this.bins[b] !== colour) {
      me.fumble = this.time
      sfx('splat')
      return buzz(30)
    }
    me.done++
    sfx('tap')
    buzz(6)
    if (me.done >= GOAL) {
      sfx('cheer')
      this.finish(pl)
    }
  }

  /** An envelope with a flap, a stamp and the mark of its colour. */
  letter(ctx, colour) {
    box(ctx, -44, -29, 88, 58, '#FFFDF7', { stroke: C.ink, line: 3.5, r: 6 })
    ctx.beginPath()
    for (const [x, y] of [[-42, -26], [0, 6], [42, -26]]) ctx.lineTo(x, y)
    ctx.lineWidth = 3
    ctx.strokeStyle = '#CFC6B4'
    ctx.stroke()
    disc(ctx, 0, 3, 17, COLORS[colour], 3, false)
    label(ctx, MARKS[colour], 0, 3, 17)
    box(ctx, 27, -24, 12, 14, '#8FC7F2', { stroke: C.ink, line: 2, r: 2 })
  }

  draw(ctx) {
    for (const pl of this.halves(ctx)) {
      const me = this.p[pl], a = this.angle(pl)
      // Letter boxes with a slot; they swallow a letter with a gulp and shake their head at a wrong one.
      for (const b of [0, 1, 2]) {
        const q = this.binAt(b), u = this.time - me.gulp[b], g = u > 0 && u < 0.5 ? Math.exp(-u * 7) * Math.cos(u * 26) : 0, wrong = me.fly?.b === b && this.time - me.fumble < FUMBLE
        this.facing(ctx, q.x, q.y, pl, () => {
          if (wrong) ctx.translate(Math.sin(this.time * 45) * 4, 0)
          ctx.scale(1 + g * 0.16, 1 - g * 0.16)
          ctx.beginPath()
          ctx.ellipse(4, 34, 38, 8, 0, 0, Math.PI * 2)
          ctx.fillStyle = 'rgba(36,33,59,0.2)'
          ctx.fill()
          ctx.beginPath()
          ctx.roundRect(-36, -36, 72, 70, [28, 28, 9, 9])
          ctx.fillStyle = COLORS[this.bins[b]]
          ctx.fill()
          ctx.lineWidth = 4
          ctx.strokeStyle = C.ink
          ctx.stroke()
          box(ctx, -25, -20, 50, 11, C.ink, { r: 5 })
          box(ctx, -25, -26, 50, 7, 'rgba(255,255,255,0.45)', { r: 3 })
          label(ctx, MARKS[this.bins[b]], 0, 11, 25)
        })
      }
      const fumbling = this.time - me.fumble < FUMBLE
      if (me.fly && this.time - me.fly.t0 < 0.25) {
        const k = (this.time - me.fly.t0) / 0.25, q = this.binAt(me.fly.b), x0 = this.W / 2 + me.fly.dx, y0 = 200 + me.fly.dy
        this.facing(ctx, x0 + (q.x - x0) * k, y0 + (q.y + 14 - y0) * k, pl, () => { ctx.rotate(k * 5 * (me.fly.b ? 1 : -1)); ctx.scale(1 - k * 0.6, 1 - k * 0.6); this.letter(ctx, me.fly.colour) })
      }
      if (!this.over) {
        // The pile, the next two peeping out, and the top letter under the finger.
        const s = me.swipe, dx = s ? Math.max(-90, Math.min(90, me.at.x - s.x)) : 0, dy = s ? Math.max(-60, Math.min(90, me.at.y - s.y)) : 0, up = me.fly ? Math.min(1, (this.time - me.fly.t0) / 0.18) : 1
        for (const n of [2, 1]) this.facing(ctx, this.W / 2 + n * 5, 200 - n * 7, pl, () => { ctx.rotate(((me.k + n) % 3 - 1) * 0.09); this.letter(ctx, this.mail[(me.k + n) % this.mail.length]) })
        this.facing(ctx, this.W / 2 + dx + (fumbling ? Math.sin(this.time * 50) * 4 : 0), 200 + dy, pl, () => {
          ctx.rotate(dx * 0.004)
          ctx.scale(0.86 + up * 0.14 + (s ? 0.08 : 0), 0.86 + up * 0.14 + (s ? 0.08 : 0))
          this.letter(ctx, this.mail[me.k % this.mail.length])
        })
      }
      const t = this.sp(this.W / 2, 40, pl)
      label(ctx, fumbling ? 'Oops, wrong bin!' : `${me.done} of ${GOAL} · them ${this.p[1 - pl].done}`, t.x, t.y, 17, { angle: a, fill: fumbling ? '#FFB3BB' : C.white })
      const tag = this.sp(this.W - 40, 40, pl)
      disc(ctx, tag.x, tag.y, 10, PLAYER_COLOR[pl], 2, false)
    }
  }
}
