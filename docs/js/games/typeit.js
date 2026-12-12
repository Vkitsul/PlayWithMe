// Type It: a word and a small keyboard each. Type it letter by letter; a wrong key makes the keyboard stick for a moment. The
// same words for both, longer and longer. First to type six.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, label } from '../draw.js'

export const ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'], STUCK = 0.5
export const WORDS = ['frog cake moon ship duck lamp star jump', 'tiger bread cloud piano mouse grape', 'rocket banana jungle puzzle yellow wizard', 'penguin biscuit volcano picture monster', 'dinosaur elephant sandwich football mushroom', 'crocodile astronaut butterfly pineapple'].map(s => s.split(' '))
const STEP = 36.5, HIGH = 56

export class TypeIt extends Scene {
  get hint() { return 'Type the word, letter by letter · first to type six' }

  build() {
    this.all = WORDS.map(w => w[Math.floor(Math.random() * w.length)])
    this.p = PLAYERS.map(() => ({ k: 0, n: 0, wrong: -9, key: '', at: -9 }))
  }

  xy(r, i) { return { x: this.W / 2 + (i - (ROWS[r].length - 1) / 2) * STEP, y: 208 - r * (HIGH + 6) } }

  drawStatic(ctx) { this.tabletop(ctx, 'cafe') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl), r = Math.round((208 - l.y) / (HIGH + 6))
    if (!this.live || this.over || r < 0 || r > 2 || this.time - me.wrong < STUCK) return
    const c = ROWS[r][Math.round((l.x - this.W / 2) / STEP + (ROWS[r].length - 1) / 2)]
    if (!c) return
    Object.assign(me, { key: c, at: this.time })
    if (c !== this.all[me.k][me.n]) {
      me.wrong = this.time
      sfx('splat')
      return buzz(25)
    }
    sfx('tick')
    buzz(4)
    if (++me.n < this.all[me.k].length) return
    sfx('cheer')
    if (me.k === WORDS.length - 1) return this.finish(pl)
    Object.assign(me, { k: me.k + 1, n: 0 })
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), word = this.all[me.k], stuck = this.time - me.wrong < STUCK
      if (this.live || this.over) [...word].forEach((c, i) => {
        const p = this.sp(this.W / 2 + (i - (word.length - 1) / 2) * 34, 300, pl)
        box(ctx, p.x - 15.5, p.y - 23, 31, 46, i < me.n ? '#9BD37E' : i === me.n ? C.yellow : C.cream, { stroke: C.ink, line: 3.5, r: 7 })
        label(ctx, c, p.x, p.y, 25, { angle: a })
      })
      ROWS.forEach((row, r) => [...row].forEach((c, i) => {
        const q = this.xy(r, i), p = this.sp(q.x, q.y, pl), hit = c === me.key && this.time - me.at < 0.18
        box(ctx, p.x - 16, p.y - HIGH / 2, 32, HIGH, hit ? (stuck ? '#FF7A6B' : '#9BD37E') : stuck ? '#A7A3B8' : C.white, { stroke: C.ink, line: 3, r: 7 })
        label(ctx, c, p.x, p.y, 22, { angle: a })
      }))
      const t = this.sp(this.W / 2, 28, pl)
      label(ctx, `Word ${me.k + 1} of ${WORDS.length} · them ${this.p[1 - pl].k + 1}`, t.x, t.y, 17, { angle: a })
    }
  }
}
