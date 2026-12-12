// Thin Ice: a safe way over the ice lights up for a moment, then goes dark. Slide your finger along it from memory, from
// the near side to the far one. One wrong tile and you splash back to the start, though you may look again. First
// across takes the round, and the next way is longer. First to five.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, label } from '../draw.js'

export const GOAL = 5, COLS = 5, ROWS = 6, CELL = 48, LOOK = 0.16, AGAIN = 1.1
const BOTTOM = 66

/** A way from the first row to the last with about `turns` sideways steps; it never comes back down. */
export function way(turns, random = Math.random) {
  const steps = Array(ROWS).fill(0)
  for (let k = 0; k < turns; k++) steps[Math.floor(random() * ROWS)]++
  let c = Math.floor(random() * COLS)
  return steps.flatMap((n, r) => {
    const row = [r * COLS + c], dir = random() < 0.5 ? -1 : 1
    // Turned away at the edge, it goes the other way instead, so every row keeps its side steps.
    const d = c + dir * n < 0 || c + dir * n >= COLS ? -dir : dir
    for (let k = 0; k < n && c + d >= 0 && c + d < COLS; k++) row.push(r * COLS + (c += d))
    return row
  })
}

export class ThinIce extends Scene {
  get hint() { return 'Remember the safe way, then slide your finger along it · first across takes the round' }

  build() {
    this.score = [0, 0]
    this.round = 0
    this.next()
  }

  /** A little longer at the start: the GO! covers the ice. */
  begin() { for (const me of this.p) me.look = this.time + 1.3 + this.way.length * LOOK }

  next() {
    this.way = way(3 + this.round)
    this.p = PLAYERS.map(() => ({ k: -1, id: null, look: this.time + 0.4 + this.way.length * LOOK }))
  }

  drawStatic(ctx) { this.ground(ctx, 'snow') }

  at(i) { return { x: this.W / 2 + ((i % COLS) - (COLS - 1) / 2) * CELL, y: BOTTOM + (Math.floor(i / COLS) + 0.5) * CELL } }

  touchDown(id, x, y, pl) {
    if (!this.live || this.over || this.p[pl].id !== null) return
    this.p[pl].id = id
    this.touchMove(id, x, y, pl)
  }

  touchMove(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl)
    if (me.id !== id || this.hold || this.over || this.time < me.look) return
    // Only the middle of a tile counts, so cutting a corner is no mistake.
    const i = Array.from({ length: COLS * ROWS }, (_, i) => i).find(i => Math.hypot(this.at(i).x - l.x, this.at(i).y - l.y) < CELL * 0.4)
    if (i === undefined || this.way.slice(0, me.k + 1).includes(i)) return
    if (i !== this.way[me.k + 1]) {
      const p = this.sp(this.at(i).x, this.at(i).y, pl)
      this.puff(p.x, p.y, '#7ED0F5', 14, 10)
      Object.assign(me, { k: -1, look: this.time + AGAIN })
      sfx('splash')
      return buzz(25)
    }
    me.k++
    sfx(`note${me.k % 4}`)
    if (me.k < this.way.length - 1) return
    this.score[pl]++
    this.hold = true
    sfx('cheer')
    this.pop('Across!', { players: [pl], size: 36, color: PLAYER_COLOR[pl], hold: 0.4 })
    if (this.score[pl] >= GOAL) return this.finish(pl)
    this.after(1.3, () => {
      this.hold = false
      this.round++
      this.next()
    })
  }

  touchUp(id, x, y, pl) { if (this.p[pl].id === id) this.p[pl].id = null }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), showing = this.live && (this.time < me.look || this.hold)
      for (let i = 0; i < COLS * ROWS; i++) {
        const q = this.at(i), p = this.sp(q.x, q.y, pl), k = this.way.indexOf(i), done = k >= 0 && k <= me.k
        box(ctx, p.x - CELL / 2 + 2, p.y - CELL / 2 + 2, CELL - 4, CELL - 4, done ? PLAYER_COLOR[pl] : showing && k >= 0 ? C.yellow : '#DFF4FF', { stroke: C.ink, line: 3, r: 9 })
      }
      const q = this.at(this.way[Math.max(0, me.k)]), b = this.sp(q.x, q.y, pl)
      if (me.k >= 0) blob(ctx, b.x, b.y, 15, PLAYER_COLOR[pl], { angle: a })
      const t = this.sp(this.W / 2, 22, pl)
      label(ctx, `You ${this.score[pl]} · them ${this.score[1 - pl]} · ${showing ? 'look!' : 'go!'}`, t.x, t.y, 17, { angle: a })
    }
  }
}
