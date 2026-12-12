// Secret Message, with the old pigpen cipher: every letter sits in a pen, and its sign is the shape of the fences around it.
// Read the signs and tap the letters in the pens. The same messages for both. First to read five.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, label, seg } from '../draw.js'
import { WORDS } from './typeit.js'

export const GOAL = 5, STUCK = 0.8
const CELL = 72, MID = 146

/** A word, and nine pens (from the lower left) that hold its letters and a few others. */
export function message(words, random = Math.random) {
  const word = words[Math.floor(random() * words.length)], pens = new Set(word)
  while (pens.size < 9) pens.add(String.fromCharCode(97 + Math.floor(random() * 26)))
  return { word, pens: [...pens].map(c => [random(), c]).sort((a, b) => a[0] - b[0]).map(c => c[1]) }
}

/** The fences around pen i: left, right, below, above. */
export const fences = i => [i % 3 > 0, i % 3 < 2, i > 2, i < 6]

export class SecretMessage extends Scene {
  get hint() { return 'Each sign is the fence around a letter · read the signs, tap the letters · first to read five' }

  build() {
    this.all = WORDS.slice(0, GOAL).map(w => message(w))
    this.p = PLAYERS.map(() => ({ k: 0, n: 0, wrong: -9, at: -1, hit: -9 }))
  }

  drawStatic(ctx) { this.ground(ctx, 'haunted') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl), g = this.all[me.k], c = Math.round((l.x - this.W / 2) / CELL) + 1, r = Math.round((l.y - MID) / CELL) + 1
    if (!this.live || this.over || this.time - me.wrong < STUCK || c < 0 || r < 0 || c > 2 || r > 2) return
    Object.assign(me, { at: r * 3 + c, hit: this.time })
    if (g.pens[me.at] !== g.word[me.n]) {
      me.wrong = this.time
      sfx('splat')
      return buzz(25)
    }
    sfx('tap')
    buzz(5)
    if (++me.n < g.word.length) return
    sfx('cheer')
    if (me.k === GOAL - 1) return this.finish(pl)
    this.pop(g.word, { players: [pl], size: 36, color: PLAYER_COLOR[pl], hold: 0.1 })
    Object.assign(me, { k: me.k + 1, n: 0 })
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), g = this.all[me.k], on = this.live || this.over, stuck = this.time - me.wrong < STUCK
      const line = (x1, y1, x2, y2, col, w) => { const p = this.sp(x1, y1, pl), q = this.sp(x2, y2, pl); seg(ctx, p.x, p.y, q.x, q.y, col, w) }
      const m = this.sp(this.W / 2, MID, pl), s = 1.5 * CELL
      box(ctx, m.x - s - 8, m.y - s - 4, 2 * s + 16, 2 * s + 8, stuck ? '#C9C6D6' : C.cream, { stroke: C.ink, line: 5, r: 14 })
      for (const d of [-0.5, 0.5]) (line(this.W / 2 + d * CELL, MID - s + 6, this.W / 2 + d * CELL, MID + s - 6, C.ink, 5), line(this.W / 2 - s + 6, MID + d * CELL, this.W / 2 + s - 6, MID + d * CELL, C.ink, 5))
      if (on) g.pens.forEach((c, i) => {
        const p = this.sp(this.W / 2 + ((i % 3) - 1) * CELL, MID + (Math.floor(i / 3) - 1) * CELL, pl), hit = me.at === i && this.time - me.hit < 0.25
        label(ctx, c.toUpperCase(), p.x, p.y, 34, { angle: a, fill: hit ? (stuck ? '#FF7A6B' : '#9BD37E') : C.white })
      })
      const step = Math.min(50, 350 / g.word.length), z = step * 0.32
      if (on) [...g.word].forEach((c, k) => {
        const x = this.W / 2 + (k - (g.word.length - 1) / 2) * step, y = 318, p = this.sp(x, y, pl), [left, right, below, above] = fences(g.pens.indexOf(c))
        box(ctx, p.x - step * 0.46, p.y - step * 0.46, step * 0.92, step * 0.92, k < me.n ? '#9BD37E' : k === me.n ? C.yellow : C.cream, { stroke: '#B9A77F', line: 2, r: 7 })
        if (k < me.n) return label(ctx, c.toUpperCase(), p.x, p.y, step * 0.6, { angle: a })
        if (left) line(x - z, y - z, x - z, y + z, C.ink, 4.5)
        if (right) line(x + z, y - z, x + z, y + z, C.ink, 4.5)
        if (below) line(x - z, y - z, x + z, y - z, C.ink, 4.5)
        if (above) line(x - z, y + z, x + z, y + z, C.ink, 4.5)
      })
      const t = this.sp(this.W / 2, 20, pl)
      label(ctx, `Message ${me.k + 1} of ${GOAL} · them ${this.p[1 - pl].k + 1}`, t.x, t.y, 17, { angle: a })
    }
  }
}
