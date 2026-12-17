// Ladder Lines, after the old Japanese lottery "amidakuji": slide down the rope with the mark, and at every rung cross over
// to the next rope. Where do you come out? One answer each; the first right one scores. First to five.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, label, seg } from '../draw.js'

export const GOAL = 5, ROPES = 5
const GAP = 68, LOW = 112, HIGH = 352

/** Rungs from top to bottom: each joins rope r and r + 1. Never the same rung twice running, that would change nothing. */
export function ladder(n, random = Math.random) {
  const rungs = []
  while (rungs.length < n) { const r = Math.floor(random() * (ROPES - 1)); if (r !== rungs.at(-1)) rungs.push(r) }
  return { rungs, from: Math.floor(random() * ROPES) }
}

/** The rope you are on after each rung; the last one is the way out. */
export const slide = ({ rungs, from }) => rungs.reduce((way, r) => [...way, way.at(-1) === r ? r + 1 : way.at(-1) === r + 1 ? r : way.at(-1)], [from])

export class LadderLines extends Scene {
  get hint() { return 'Slide down and take every rung you meet · tap where you come out · first to five' }

  build() {
    this.score = [0, 0]
    this.round = 0
    this.next()
  }

  next() {
    this.q = ladder(Math.min(13, 7 + this.round++))
    this.way = slide(this.q)
    this.done = false
    this.out = [null, null]
  }

  drawStatic(ctx) { this.ground(ctx, 'festival') }

  x(i) { return this.W / 2 + (i - (ROPES - 1) / 2) * GAP }

  /** Height of rung k. */
  y(k) { return HIGH - ((k + 1) * (HIGH - LOW)) / (this.q.rungs.length + 1) }

  touchDown(id, x, y, pl) {
    const l = this.lp(x, y, pl), i = [...Array(ROPES).keys()].find(i => Math.abs(this.x(i) - l.x) < GAP / 2 && Math.abs(82 - l.y) < 40)
    if (!this.live || this.over || this.done || i === undefined || this.out[pl] !== null) return
    this.out[pl] = i
    const right = i === this.way.at(-1)
    sfx(right ? 'cheer' : 'splat')
    buzz(right ? 10 : 25)
    if (!right && this.out[1 - pl] === null) return
    this.done = true
    this.doneAt = this.time
    if (right) {
      this.score[pl]++
      this.pop('Down you go!', { players: [pl], size: 30, color: PLAYER_COLOR[pl], hold: 0.3 })
      if (this.score[pl] >= GOAL) return this.finish(pl)
    }
    this.after(2, () => this.next())
  }

  draw(ctx) {
    const { rungs, from } = this.q, end = LOW - 8, stops = [[this.x(from), HIGH + 14]]
    this.way.forEach((r, k) => {
      if (k) stops.push([this.x(r), this.y(k - 1)])
      stops.push([this.x(r), k < rungs.length ? this.y(k) : end])
    })
    for (const pl of PLAYERS) this.facing(ctx, 0, 0, pl, () => {
      if (this.live || this.over) {
        box(ctx, this.x(0) - 30, -HIGH - 4, GAP * (ROPES - 1) + 60, 16, '#FF8F3A', { stroke: C.ink, line: 4, r: 8 })
        for (const [col, w] of [[C.ink, 15], ['#F2D49B', 8]]) {
          for (let i = 0; i < ROPES; i++) seg(ctx, this.x(i), -HIGH + 12, this.x(i), -end, col, w)
          rungs.forEach((r, k) => seg(ctx, this.x(r) + (w === 8 ? 3 : 0), -this.y(k), this.x(r + 1) - (w === 8 ? 3 : 0), -this.y(k), w === 8 ? '#D9A05B' : col, w))
        }
        // Once answered the mascot slides down and paints the way it took.
        let at = stops[0]
        if (this.done) {
          const long = stops.map((p, i) => (i ? Math.hypot(p[0] - stops[i - 1][0], p[1] - stops[i - 1][1]) : 0))
          let left = Math.min(1, (this.time - this.doneAt) / 1.3) * long.reduce((a, b) => a + b, 0)
          for (let i = 1; i < stops.length && left > 0; i++) {
            const f = Math.min(1, left / (long[i] || 1)), a = stops[i - 1]
            at = [a[0] + (stops[i][0] - a[0]) * f, a[1] + (stops[i][1] - a[1]) * f]
            seg(ctx, a[0], -a[1], at[0], -at[1], PLAYER_COLOR[pl], 8)
            left -= long[i]
          }
        }
        blob(ctx, at[0], -at[1], 19, PLAYER_COLOR[pl], { mood: this.done ? 'wow' : 'happy' })
      }
      for (let i = 0; i < ROPES; i++) {
        const x = this.x(i), right = this.done && i === this.way.at(-1), mine = this.out[pl] === i
        // Cushions to land on.
        box(ctx, x - 29, -100, 58, 46, C.ink, { r: 18 })
        box(ctx, x - 29, -104 + (mine ? 4 : 0), 58, 46, right ? '#9BE37E' : mine ? '#FF9C93' : this.out[pl] !== null ? '#B9B4C4' : C.yellow, { stroke: C.ink, line: 4, r: 18 })
        label(ctx, String.fromCharCode(65 + i), x, -81 + (mine ? 4 : 0), 22, { fill: C.ink, outline: null })
      }
      label(ctx, `You ${this.score[pl]} · them ${this.score[1 - pl]} · first to ${GOAL}`, this.W / 2, -26, 16)
    })
  }
}
