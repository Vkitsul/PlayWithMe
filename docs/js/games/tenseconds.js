// Ten Seconds: the clocks start together. Tap when you think exactly ten seconds have gone; the clock hides itself
// after three. Nearer to ten wins the round. First to three rounds.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, disc, label } from '../draw.js'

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
      const a = this.angle(pl), c = this.sp(this.W / 2, 200, pl), run = this.t0 !== null, mine = this.stops[pl]
      const t = run ? this.time - this.t0 : 0
      disc(ctx, c.x, c.y, 90, mine !== null ? '#9BD37E' : '#FFFDF7', 5)
      let text = '?'
      if (!run && this.result) text = this.result[pl] === null ? '—' : this.result[pl].toFixed(2)
      else if (run && t < SHOWN) text = t.toFixed(1)
      else if (!run) text = 'Ready'
      label(ctx, text, c.x, c.y, text.length > 4 ? 34 : 44, { fill: C.ink, outline: null, angle: a })
      const s = this.sp(this.W / 2, 34, pl)
      label(ctx, mine !== null && run ? 'Stopped · waiting' : `You ${this.points[pl]} · them ${this.points[1 - pl]} · first to ${GOAL}`, s.x, s.y, 17, { angle: a })
      if (!run && this.result) {
        const o = this.sp(this.W / 2, 320, pl), them = this.result[1 - pl]
        label(ctx, `Them: ${them === null ? '—' : them.toFixed(2)}`, o.x, o.y, 18, { angle: a })
      }
    }
  }
}
