// Shopping List: read the list, then it goes back in the pocket. Tap everything that was on it. A wrong thing and you have to
// look at the list again. Every list is one longer. The same lists for both. First to do the shopping four times.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, label } from '../draw.js'

export const GOAL = 4, SHELF = 15
export const GOODS = ['apples', 'bread', 'milk', 'eggs', 'rice', 'fish', 'soap', 'cheese', 'honey', 'beans', 'pasta', 'tea', 'jam', 'salt', 'nuts', 'corn', 'butter', 'grapes', 'candles', 'flour']

/** Seconds a list of n things stays in sight. */
export const sight = n => 1 + 0.55 * n

/** What lies on the shelf, and which of it is on the list. */
export function trip(n, random = Math.random) {
  const shelf = GOODS.map(g => [random(), g]).sort((a, b) => a[0] - b[0]).map(g => g[1]).slice(0, SHELF)
  return { shelf, list: [...shelf].sort(() => random() - 0.5).slice(0, n) }
}

export class ShoppingList extends Scene {
  get hint() { return 'Remember the list, then tap everything on it · first to do the shopping four times' }

  build() {
    this.all = Array.from({ length: GOAL }, (_, i) => trip(4 + i))
    this.p = PLAYERS.map(() => ({ k: 0, got: new Set(), t0: 0, wrong: -9 }))
  }

  begin() { for (const me of this.p) me.t0 = this.time }

  reading(me) { return this.time - me.t0 < sight(this.all[me.k].list.length) }
  xy(i) { return { x: this.W / 2 + ((i % 3) - 1) * 116, y: 316 - Math.floor(i / 3) * 58 } }

  drawStatic(ctx) { this.ground(ctx, 'kitchen') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl), { shelf, list } = this.all[me.k]
    if (!this.live || this.over || this.reading(me)) return
    const g = shelf.find((_, i) => { const q = this.xy(i); return Math.abs(q.x - l.x) < 56 && Math.abs(q.y - l.y) < 27 })
    if (!g || me.got.has(g)) return
    if (!list.includes(g)) {
      Object.assign(me, { t0: this.time, wrong: this.time })
      sfx('splat')
      return buzz(25)
    }
    me.got.add(g)
    sfx('pop')
    buzz(5)
    if (me.got.size < list.length) return
    sfx('cheer')
    if (me.k === GOAL - 1) return this.finish(pl)
    Object.assign(me, { k: me.k + 1, got: new Set(), t0: this.time + 0.5 })
    this.pop('All bought!', { players: [pl], size: 32, color: PLAYER_COLOR[pl], hold: 0.1 })
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), { shelf, list } = this.all[me.k], t = this.sp(this.W / 2, 34, pl)
      if (!(this.live || this.over)) continue
      if (this.reading(me)) {
        const m = this.sp(this.W / 2, 206, pl)
        box(ctx, m.x - 110, m.y - 146, 220, 292, this.time - me.wrong < 0.5 ? '#FFB3A7' : C.cream, { stroke: C.ink, line: 5, r: 12 })
        list.forEach((g, i) => { const p = this.sp(this.W / 2, 206 + ((list.length - 1) / 2 - i) * 38, pl); label(ctx, g, p.x, p.y, 26, { angle: a }) })
      } else shelf.forEach((g, i) => {
        const q = this.xy(i), p = this.sp(q.x, q.y, pl), got = me.got.has(g)
        box(ctx, p.x - 54, p.y - 24, 108, 48, got ? '#9BD37E' : C.white, { stroke: C.ink, line: 4, r: 14 })
        label(ctx, g, p.x, p.y, 19, { angle: a })
      })
      label(ctx, `List ${me.k + 1} of ${GOAL}, ${me.got.size} of ${list.length} · them ${this.p[1 - pl].k + 1}`, t.x, t.y, 17, { angle: a })
    }
  }
}
