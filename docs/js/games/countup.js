// Count Up: the numbers one to twenty, all mixed up. Tap them in order, then a second board backwards from twenty to one. The
// same boards for both; a wrong number stops you for a moment. First to finish.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, label } from '../draw.js'

export const MANY = 20, FREEZE = 0.7
const COLS = 5, CW = 70, CH = 76

const mixed = random => Array.from({ length: MANY }, (_, i) => i + 1).sort(() => random() - 0.5)

/** The number to tap after n right ones on board k. */
export const wanted = (k, n) => (k ? MANY - n : n + 1)

export class CountUp extends Scene {
  get hint() { return 'Tap one to twenty in order, then twenty back to one · first to finish' }

  build() {
    this.boards = [mixed(Math.random), mixed(Math.random)]
    this.p = PLAYERS.map(() => ({ k: 0, n: 0, frozen: -9 }))
  }

  drawStatic(ctx) { this.ground(ctx, 'candy') }

  at(i) { return { x: this.W / 2 + ((i % COLS) - (COLS - 1) / 2) * CW, y: 100 + Math.floor(i / COLS) * CH } }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl), i = this.boards[0].findIndex((_, k) => Math.abs(this.at(k).x - l.x) < CW / 2 && Math.abs(this.at(k).y - l.y) < CH / 2)
    if (!this.live || this.over || i < 0 || this.time - me.frozen < FREEZE) return
    const v = this.boards[me.k][i], want = wanted(me.k, me.n)
    if (me.k ? v > want : v < want) return
    if (v !== want) {
      me.frozen = this.time
      sfx('splat')
      return buzz(20)
    }
    sfx(`note${me.n % 4}`)
    buzz(4)
    if (++me.n < MANY) return
    if (me.k) return this.finish(pl)
    Object.assign(me, { k: 1, n: 0 })
    sfx('cheer')
    this.pop('Now backwards!', { players: [pl], size: 32, color: PLAYER_COLOR[pl], hold: 0.3 })
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), want = wanted(me.k, me.n), wrong = this.time - me.frozen < FREEZE, them = this.p[1 - pl]
      if (this.live || this.over) this.boards[me.k].forEach((v, i) => {
        const q = this.at(i), p = this.sp(q.x, q.y, pl), done = me.k ? v > want : v < want
        box(ctx, p.x - 31, p.y - 33, 62, 66, done ? 'rgba(255,255,255,0.35)' : wrong ? '#A7A3B8' : C.cream, { stroke: C.ink, line: done ? 2 : 4, r: 16 })
        if (!done) label(ctx, `${v}`, p.x, p.y, 27, { angle: a })
      })
      const t = this.sp(this.W / 2, 30, pl)
      label(ctx, `Next: ${want} · them ${them.k * MANY + them.n} of ${2 * MANY}, you ${me.k * MANY + me.n}`, t.x, t.y, 17, { angle: a })
    }
  }
}
