// Wrong Way Round: sixteen times the same letter, turned every which way. One of them is not only turned, it is seen in a
// mirror. Find it. The same boards for both. First to find seven.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, label } from '../draw.js'

export const GOAL = 7, MANY = 16, FREEZE = 1.2
/** Letters that look different in a mirror, however they are turned. */
export const LETTERS = 'FGJLPRSZN4527'
const CELL = 70, MID = 208

export function board(last, random = Math.random) {
  let letter
  do letter = LETTERS[Math.floor(random() * LETTERS.length)]; while (letter === last)
  return { letter, odd: Math.floor(random() * MANY), turns: Array.from({ length: MANY }, () => (Math.floor(random() * 8) * Math.PI) / 4) }
}

export class WrongWayRound extends Scene {
  get hint() { return 'All are turned, only one is mirrored: tap it · first to find seven' }

  build() {
    this.all = []
    for (let i = 0; i < GOAL; i++) this.all.push(board(this.all.at(-1)?.letter))
    this.p = PLAYERS.map(() => ({ k: 0, wrong: -9, at: -1 }))
  }

  xy(i) { return { x: this.W / 2 + ((i % 4) - 1.5) * CELL, y: MID + (Math.floor(i / 4) - 1.5) * CELL } }

  drawStatic(ctx) { this.tabletop(ctx, 'room') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl)
    if (!this.live || this.over || this.time - me.wrong < FREEZE) return
    const i = [...Array(MANY).keys()].find(k => { const q = this.xy(k); return Math.max(Math.abs(q.x - l.x), Math.abs(q.y - l.y)) < CELL / 2 })
    if (i === undefined) return
    if (i !== this.all[me.k].odd) {
      Object.assign(me, { wrong: this.time, at: i })
      sfx('splat')
      return buzz(25)
    }
    sfx('cheer')
    buzz(8)
    if (me.k === GOAL - 1) return this.finish(pl)
    me.k++
    this.pop('Found it!', { players: [pl], size: 32, color: PLAYER_COLOR[pl], hold: 0.05 })
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), b = this.all[me.k], wrong = this.time - me.wrong < FREEZE
      for (let i = 0; i < MANY; i++) {
        const q = this.xy(i), p = this.sp(q.x, q.y, pl)
        box(ctx, p.x - 32, p.y - 32, 64, 64, wrong ? (i === me.at ? '#FFB3A7' : '#C9C6D6') : C.cream, { stroke: C.ink, line: 4, r: 12 })
        if (!(this.live || this.over)) continue
        ctx.save()
        ctx.translate(p.x, p.y)
        ctx.rotate(a + b.turns[i])
        if (i === b.odd) ctx.scale(-1, 1)
        label(ctx, b.letter, 0, 0, 40, { fill: C.ink, outline: null })
        ctx.restore()
      }
      const t = this.sp(this.W / 2, 32, pl)
      label(ctx, `Found ${me.k} of ${GOAL} · them ${this.p[1 - pl].k}`, t.x, t.y, 18, { angle: a })
    }
  }
}
