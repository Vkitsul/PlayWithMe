// Ten Seconds: the clocks start together. Tap when you think exactly ten seconds have gone; the clock hides itself
// after three. Nearer to ten wins the round. First to three rounds.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, seg } from '../draw.js'

export const GOAL = 3, TARGET = 10, SHOWN = 3, LATE = 15

/** The round's winner from the two stopped times (null = not stopped): 0, 1 or -1 for a tie. */
export function judge(a, b) {
  const da = a === null ? Infinity : Math.abs(a - TARGET), db = b === null ? Infinity : Math.abs(b - TARGET)
  return da === db ? -1 : da < db ? 0 : 1
}

export class TenSeconds extends Scene {
  get hint() { return 'Tap when you think ten seconds have gone · the clock hides after three · nearer wins · first to three' }

  build() {
    this.points = [0, 0]
    this.round(0)
  }

  round(delay) {
    this.t0 = null
    this.stops = [null, null]
    this.next = this.time + delay
  }

  drawStatic(ctx) { this.ground(ctx, 'stage') }

  touchDown(id, x, y, pl) {
    if (!this.live || this.over || this.t0 === null || this.stops[pl] !== null) return
    this.stops[pl] = this.time - this.t0
    sfx('tick')
    buzz(10)
    if (this.stops.every(t => t !== null)) this.score()
  }

  tick() {
    if (this.t0 === null && this.next !== null && this.time >= this.next && !this.over) {
      this.t0 = this.time
      this.next = null
      sfx('go')
    }
    if (this.t0 !== null && !this.over && this.time - this.t0 > LATE && this.stops.some(t => t === null)) this.score()
  }

  score() {
    const w = judge(...this.stops)
    this.result = [...this.stops]
    this.t0 = null
    this.next = null
    if (w >= 0) this.points[w]++
    this.pop(w < 0 ? 'Tie!' : `${this.points[0]} – ${this.points[1]}`, { size: 36, color: w < 0 ? C.white : PLAYER_COLOR[w], hold: 1 })
    sfx(w < 0 ? 'tick' : 'pop')
    if (this.points.some(p => p >= GOAL)) return this.after(2, () => this.finish(this.points[0] >= GOAL ? 0 : 1))
    this.round(2.5)
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const a = this.angle(pl), run = this.t0 !== null, mine = this.stops[pl], t = run ? this.time - this.t0 : 0, them = this.result?.[1 - pl]
      let text = '?'
      if (!run && this.result) text = this.result[pl] === null ? '—' : this.result[pl].toFixed(2)
      else if (run && t < SHOWN) text = t.toFixed(1)
      else if (!run) text = 'Ready'
      const hid = run && t >= SHOWN, best = !run && this.result && this.result[pl] !== null && (them === null || Math.abs(this.result[pl] - TARGET) <= Math.abs(them - TARGET))
      this.facing(ctx, this.W / 2, 190, pl, () => {
        // A stopwatch: the button on top goes down when it is stopped.
        const down = mine !== null ? 7 : 0
        box(ctx, -9, -112 + down, 18, 26, '#B9C2D0', { stroke: C.ink, line: 4, r: 4 })
        box(ctx, -16, -120 + down, 32, 14, PLAYER_COLOR[pl], { stroke: C.ink, line: 4, r: 7 })
        for (const side of [-1, 1]) {
          ctx.save()
          ctx.rotate(side * 0.65)
          box(ctx, -7, -104, 14, 16, '#B9C2D0', { stroke: C.ink, line: 4, r: 4 })
          ctx.restore()
        }
        disc(ctx, 0, 0, 92, PLAYER_COLOR[pl], 5)
        disc(ctx, 0, 0, 78, mine !== null && run ? '#C9F2B4' : best ? '#FFE9A8' : '#FFFDF7', 4, false)
        for (let k = 0; k < 20; k++) {
          const u = (k * Math.PI) / 10, long = k % 2 ? 5 : 10
          seg(ctx, Math.sin(u) * 72, -Math.cos(u) * 72, Math.sin(u) * (72 - long), -Math.cos(u) * (72 - long), k === 0 ? C.red : C.ink, k % 2 ? 2.5 : 4)
        }
        if (hid && mine === null) {
          // Nobody sees the hand now: the watch covers its eyes with a mask.
          for (const side of [-1, 1]) disc(ctx, side * 20, -8, 12, C.ink, 0, false), seg(ctx, side * 12, -8, side * 28, -8, '#FFFDF7', 3)
          label(ctx, '?', 0, 32, 34, { fill: PLAYER_COLOR[pl], plate: false })
        } else {
          const now = run ? (mine !== null ? null : t) : this.result?.[pl]
          if (now !== null && now !== undefined) {
            const u = (now / TARGET) * Math.PI * 2
            seg(ctx, 0, 0, Math.sin(u) * 56, -Math.cos(u) * 56, C.red, 5)
            disc(ctx, 0, 0, 6, C.ink, 0, false)
          }
          label(ctx, mine !== null && run ? '✓' : text, 0, 34, text.length > 4 ? 28 : 34, { fill: C.ink, outline: null, plate: false })
        }
      })
      const s = this.sp(this.W / 2, 34, pl)
      label(ctx, mine !== null && run ? 'Stopped · waiting' : `You ${this.points[pl]} · them ${this.points[1 - pl]} · first to ${GOAL}`, s.x, s.y, 17, { angle: a })
      if (!run && this.result) {
        const o = this.sp(this.W / 2, 72, pl)
        label(ctx, `Them: ${them === null ? '—' : them.toFixed(2)}`, o.x, o.y, 18, { angle: a })
      }
    }
  }
}
