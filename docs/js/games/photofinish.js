// Photo Finish: three runners, one line, and hardly any time between them. Who was over it first? The first right tap gets the
// point, a wrong one gives it away. First to five.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, label, seg } from '../draw.js'

export const GOAL = 5, RUNNERS = ['#FFC93D', '#7BD88F', '#B48CFF'], WAIT = 4
const LANE = 44, AHEAD = 22

/** When each runner crosses and how fast they all go; the first is `gap` seconds in front of the next. */
export function race(gap, random = Math.random) {
  const first = 2 + random() * 0.6, late = [0, gap, gap + 0.05 + random() * 0.25].map(d => [random(), first + d]).sort((a, b) => a[0] - b[0]).map(v => v[1])
  return { due: late, first, speed: late.map(() => 125 + random() * 85), way: random() < 0.5 ? 1 : -1, winner: late.indexOf(first) }
}

export class PhotoFinish extends Scene {
  get hint() { return 'Whose nose was over the line first? · tap that runner, a wrong tap gives the point away · first to five' }

  build() {
    this.score = [0, 0]
    this.n = 0
    this.race()
  }

  race() {
    this.g = race(Math.max(0.05, 0.17 - this.n++ * 0.015))
    this.t = -0.5
    this.wrong = -1
    this.told = false
  }

  pad(i) { return { x: this.W / 2 + (i - 1) * 116, y: 92 } }

  drawStatic(ctx) {
    this.ground(ctx, 'gym')
    box(ctx, -10, this.midY - LANE * 1.5 - 8, this.w + 20, LANE * 3 + 16, '#E07A55', { stroke: C.ink, line: 5 })
    for (const k of [-0.5, 0.5]) seg(ctx, 0, this.midY + k * LANE, this.w, this.midY + k * LANE, 'rgba(255,255,255,0.6)', 3)
    // The line, in two rows of squares.
    for (let r = 0; r < 16; r++) for (const c of [0, 1]) box(ctx, this.w / 2 - 9 + c * 9, this.midY - LANE * 1.5 - 8 + r * 9.25, 9, 9.25, (r + c) % 2 ? C.ink : C.white)
  }

  touchDown(id, x, y, pl) {
    const l = this.lp(x, y, pl), i = [0, 1, 2].find(k => Math.abs(this.pad(k).x - l.x) < 54 && Math.abs(l.y - 92) < 44)
    if (!this.live || this.over || this.told || i === undefined || this.t < this.g.first) return
    const right = i === this.g.winner, w = right ? pl : 1 - pl
    if (!right) {
      this.wrong = pl
      sfx('splat')
      buzz(25)
    }
    this.score[w]++
    this.pop(right ? 'Good eye!' : 'Your point!', { players: [w], size: 34, color: PLAYER_COLOR[w], hold: 0.4 })
    this.tell(w)
  }

  tell(w) {
    this.told = true
    if (w >= 0 && this.wrong < 0) sfx('cheer')
    this.after(2, () => (w >= 0 && this.score[w] >= GOAL ? this.finish(w) : this.race()))
  }

  tick(dt) {
    this.t += dt
    if (!this.told && this.t > this.g.first + WAIT) this.tell(-1)
  }

  draw(ctx) {
    const g = this.g, on = this.live || this.over, t = this.told ? g.first : this.t
    if (on) g.due.forEach((d, i) => {
      const x = this.w / 2 + g.way * ((t - d) * g.speed[i] - AHEAD), y = this.midY + (i - 1) * LANE
      blob(ctx, x, y - (this.told ? 0 : Math.abs(Math.sin(this.t * 12 + i)) * 5), 19, RUNNERS[i], { angle: 0 })
    })
    for (const pl of PLAYERS) {
      const a = this.angle(pl), s = this.sp(this.W / 2, 28, pl), m = this.sp(this.W / 2, 220, pl)
      label(ctx, `You ${this.score[pl]} · them ${this.score[1 - pl]} · first to ${GOAL}`, s.x, s.y, 18, { angle: a })
      RUNNERS.forEach((col, i) => {
        const q = this.pad(i), p = this.sp(q.x, q.y, pl), right = this.told && i === g.winner
        box(ctx, p.x - 50, p.y - 40, 100, 80, right ? C.yellow : C.white, { stroke: C.ink, line: right ? 7 : 4, r: 18 })
        blob(ctx, p.x, p.y, 22, col, { angle: a })
      })
      if (on && !this.over) label(ctx, this.told ? (this.wrong === pl ? 'Wrong one…' : 'The photo!') : this.t < g.first ? 'Watch the line' : 'Who was first?', m.x, m.y, 26, { angle: a, fill: C.yellow })
    }
  }
}
