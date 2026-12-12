// What's Gone, the old tray game: look at the things on the tray. A cloth goes over it, the things are moved about, and one
// is taken away. Which one? The first right answer scores; a wrong one is out for the round. First to five.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, label } from '../draw.js'
import { thing } from './lanternhunt.js'

export const GOAL = 5, COVER = 1.1, look = n => 1 + n * 0.45
const COLS = 5, CELL = 62, KINDS = 12

const mixed = (list, random) => [...list].sort(() => random() - 0.5)

/** n things, the one that goes, the rest in a new order, and four answers: the one that went and three that were never there
 * or are still there. */
export function tray(n, random = Math.random) {
  const all = mixed(Array(KINDS).keys(), random), before = all.slice(0, n), gone = before[0], left = mixed(before.slice(1), random)
  return { before: mixed(before, random), after: left, gone, choices: mixed([gone, ...mixed(left, random).slice(0, 2), all[n]], random) }
}

export class WhatsGone extends Scene {
  get hint() { return 'Remember the tray · which thing is gone? · first to five' }

  build() {
    this.score = [0, 0]
    this.round = 0
    this.next()
  }

  begin() { this.t0 = this.time }

  next() {
    this.n = Math.min(10, 5 + Math.floor(this.round++ / 2))
    this.q = tray(this.n)
    this.t0 = this.time
    this.done = false
    this.out = [null, null]
  }

  /** 0 look, 1 covered, 2 answer. */
  get phase() { const t = this.time - this.t0; return t < look(this.n) ? 0 : t < look(this.n) + COVER ? 1 : 2 }

  x(i) { return this.W / 2 + (i - 1.5) * 84 }

  drawStatic(ctx) { this.tabletop(ctx, 'tea') }

  touchDown(id, x, y, pl) {
    const l = this.lp(x, y, pl), i = [0, 1, 2, 3].find(i => Math.abs(this.x(i) - l.x) < 40 && Math.abs(86 - l.y) < 42)
    if (!this.live || this.over || this.done || this.phase < 2 || i === undefined || this.out[pl] !== null) return
    this.out[pl] = i
    const right = this.q.choices[i] === this.q.gone
    sfx(right ? 'cheer' : 'splat')
    buzz(right ? 10 : 25)
    if (!right && this.out[1 - pl] === null) return
    this.done = true
    if (right) {
      this.score[pl]++
      this.pop('That’s it!', { players: [pl], size: 32, color: PLAYER_COLOR[pl], hold: 0.3 })
      if (this.score[pl] >= GOAL) return this.finish(pl)
    }
    this.after(1.6, () => this.next())
  }

  draw(ctx) {
    const { before, after, gone, choices } = this.q, on = this.live || this.over, ph = this.phase
    for (const pl of PLAYERS) {
      const a = this.angle(pl), m = this.sp(this.W / 2, 248, pl)
      box(ctx, m.x - 168, m.y - 78, 336, 156, ph === 1 && on ? PLAYER_COLOR[pl] : '#C98B5A', { stroke: C.ink, line: 6, r: 24 })
      if (on && ph !== 1) (ph ? after : before).forEach((k, i, list) => {
        const row = Math.floor(i / COLS), wide = Math.min(COLS, list.length - row * COLS), p = this.sp(this.W / 2 + ((i % COLS) - (wide - 1) / 2) * CELL, 282 - row * 68, pl)
        thing(ctx, k, p.x, p.y, 17, a)
      })
      if (on && ph === 2) choices.forEach((k, i) => {
        const p = this.sp(this.x(i), 86, pl), col = this.done && k === gone ? '#9BD37E' : this.out[pl] === i ? '#FF9C93' : this.out[pl] !== null ? '#C9C4DA' : C.cream
        box(ctx, p.x - 36, p.y - 36, 72, 72, col, { stroke: C.ink, line: 4, r: 18 })
        thing(ctx, k, p.x, p.y, 18, a)
      })
      const t = this.sp(this.W / 2, 24, pl), s = this.sp(this.W / 2, 86, pl)
      if (on && ph < 2) label(ctx, ph ? 'One is going…' : 'Remember these!', s.x, s.y, 24, { angle: a })
      label(ctx, `You ${this.score[pl]} · them ${this.score[1 - pl]} · first to ${GOAL}`, t.x, t.y, 17, { angle: a })
    }
  }
}
