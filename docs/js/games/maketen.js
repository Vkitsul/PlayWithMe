// Make Ten: twenty numbers. Tap two that add up to ten and they are gone. Every number has a partner somewhere. A pair
// that does not fit stops you for a moment. The same numbers for both. First to clear two boards.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, label } from '../draw.js'

export const BOARDS = 2, COLS = 5, ROWS = 4, FREEZE = 1
const CELL = 64, LOW = 60

/** Ten pairs that each make ten, shuffled. */
export const board = (random = Math.random) => Array.from({ length: (COLS * ROWS) / 2 }, () => 1 + Math.floor(random() * 9)).flatMap(n => [n, 10 - n]).sort(() => random() - 0.5)

export class MakeTen extends Scene {
  get hint() { return 'Tap two numbers that make ten · first to clear two boards' }

  build() {
    this.boards = Array.from({ length: BOARDS }, () => board())
    this.p = PLAYERS.map(() => ({ n: 0, gone: new Set(), pick: null, frozen: -9 }))
  }

  drawStatic(ctx) { this.ground(ctx, 'arcade') }

  at(i) { return { x: this.W / 2 + ((i % COLS) - (COLS - 1) / 2) * CELL, y: LOW + (Math.floor(i / COLS) + 0.5) * CELL } }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl), nums = this.boards[me.n]
    const i = nums.findIndex((_, i) => !me.gone.has(i) && Math.abs(this.at(i).x - l.x) < CELL / 2 && Math.abs(this.at(i).y - l.y) < CELL / 2)
    if (!this.live || this.over || i < 0 || this.time - me.frozen < FREEZE) return
    buzz(6)
    if (me.pick === null || me.pick === i) {
      me.pick = me.pick === i ? null : i
      return sfx('tick')
    }
    const sum = nums[i] + nums[me.pick]
    if (sum !== 10) {
      Object.assign(me, { pick: null, frozen: this.time })
      this.pop(`${sum}!`, { players: [pl], size: 34, color: '#FFB3BB', hold: 0.2 })
      sfx('splat')
      return buzz(25)
    }
    me.gone.add(i).add(me.pick)
    me.pick = null
    sfx(`note${(me.gone.size / 2) % 4}`)
    if (me.gone.size < nums.length) return
    if (++me.n >= BOARDS) {
      me.n--
      return this.finish(pl)
    }
    me.gone = new Set()
    sfx('cheer')
    this.pop('Cleared!', { players: [pl], size: 36, color: PLAYER_COLOR[pl], hold: 0.3 })
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), frozen = this.time - me.frozen < FREEZE, left = p => (BOARDS - p.n) * COLS * ROWS - p.gone.size
      if (this.live || this.over) this.boards[me.n].forEach((n, i) => {
        if (me.gone.has(i)) return
        const p = this.sp(this.at(i).x, this.at(i).y, pl), on = i === me.pick
        box(ctx, p.x - 27, p.y - 27, 54, 54, on ? PLAYER_COLOR[pl] : frozen ? '#C9C3D6' : C.cream, { stroke: C.ink, line: 4, r: 14 })
        label(ctx, `${n}`, p.x, p.y, 28, { angle: a })
      })
      const t = this.sp(this.W / 2, 30, pl)
      label(ctx, `${left(me)} left · them ${left(this.p[1 - pl])}`, t.x, t.y, 17, { angle: a })
    }
  }
}
