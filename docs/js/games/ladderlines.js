// Ladder Lines, after the old Japanese lottery "amidakuji": slide down the rope with the mark, and at every rung cross over
// to the next rope. Where do you come out? One answer each; the first right one scores. First to five.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, disc, label, runner, seg } from '../draw.js'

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
    if (right) {
      this.score[pl]++
      this.pop('Down you go!', { players: [pl], size: 30, color: PLAYER_COLOR[pl], hold: 0.3 })
      if (this.score[pl] >= GOAL) return this.finish(pl)
    }
    this.after(2, () => this.next())
  }

  draw(ctx) {
    const { rungs, from } = this.q
    for (const pl of PLAYERS) {
      const a = this.angle(pl)
      if (this.live || this.over) {
        const line = (x1, y1, x2, y2, col, w) => { const p = this.sp(x1, y1, pl), q = this.sp(x2, y2, pl); seg(ctx, p.x, p.y, q.x, q.y, col, w) }
        for (const [col, w] of [[C.ink, 11], ['#E8D3A8', 5]]) {
          for (let i = 0; i < ROPES; i++) line(this.x(i), HIGH, this.x(i), LOW - 8, col, w)
          rungs.forEach((r, k) => line(this.x(r), this.y(k), this.x(r + 1), this.y(k), col, w))
        }
        if (this.done) this.way.forEach((r, k) => {
          const top = k ? this.y(k - 1) : HIGH, low = k < rungs.length ? this.y(k) : LOW - 8
          line(this.x(r), top, this.x(r), low, PLAYER_COLOR[pl], 6)
          if (k < rungs.length && this.way[k + 1] !== r) line(this.x(r), low, this.x(this.way[k + 1]), low, PLAYER_COLOR[pl], 6)
        })
        const m = this.sp(this.x(from), HIGH + 22, pl)
        runner(ctx, m.x, m.y, 18, PLAYER_COLOR[pl], { angle: a })
      }
      for (let i = 0; i < ROPES; i++) {
        const p = this.sp(this.x(i), 82, pl)
        disc(ctx, p.x, p.y, 25, this.done && i === this.way.at(-1) ? '#9BD37E' : this.out[pl] === i ? '#FF9C93' : this.out[pl] !== null ? '#A7A3B8' : C.yellow, 4)
      }
      const t = this.sp(this.W / 2, 28, pl)
      label(ctx, `You ${this.score[pl]} · them ${this.score[1 - pl]} · first to ${GOAL}`, t.x, t.y, 17, { angle: a })
    }
  }
}
