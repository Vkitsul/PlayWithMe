// Paper Pile: coloured sheets lie across each other. Take them off one by one, but only a sheet with nothing on top of it; a
// covered one will not come and costs a moment. The same piles for both. First to clear three.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, label } from '../draw.js'

export const PILES = [7, 9, 11], FREEZE = 1
const WIDE = 330, TALL = 292, FOOT = 58
const PAINT = ['#FF5A5A', '#FFD34D', '#4C9BFF', '#7BD88F', '#FF9ECF', '#A86BF0', '#FF8A3D', '#5FD3D3', '#FFFDF3', '#8A8FA3', '#B98A5E']

export const over = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h

/** Sheets of the pile that can be taken: none of the later ones lies on them. */
export const free = (pile, gone = new Set()) => pile.flatMap((s, i) => (gone.has(i) || pile.some((t, j) => j > i && !gone.has(j) && over(s, t)) ? [] : [i]))

/** n sheets from the lowest to the highest, at most three of them free at the start, every one overlapping clearly. */
export function pile(n, random = Math.random) {
  for (;;) {
    const all = Array.from({ length: n }, () => {
      const w = 84 + Math.floor(random() * 70), h = 64 + Math.floor(random() * 64)
      return { w, h, x: Math.floor(random() * (WIDE - w)), y: Math.floor(random() * (TALL - h)) }
    })
    // An overlap thinner than eight points would be a matter of eyesight.
    const clear = all.every((s, i) => all.every((t, j) => j <= i || !over(s, t) || (Math.min(s.x + s.w, t.x + t.w) - Math.max(s.x, t.x) > 8 && Math.min(s.y + s.h, t.y + t.h) - Math.max(s.y, t.y) > 8)))
    if (clear && free(all).length <= 3) return all
  }
}

export class PaperPile extends Scene {
  get hint() { return 'Take the sheets from the top, never one that is covered · first to clear three piles' }

  build() {
    this.all = PILES.map(n => pile(n))
    this.p = PLAYERS.map(() => ({ k: 0, gone: new Set(), wrong: -9, at: -1 }))
  }

  drawStatic(ctx) { this.tabletop(ctx, 'room') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl), all = this.all[me.k], px = l.x - (this.W - WIDE) / 2, py = l.y - FOOT
    if (!this.live || this.over || this.time - me.wrong < FREEZE) return
    const i = all.findLastIndex((s, k) => !me.gone.has(k) && px >= s.x && px <= s.x + s.w && py >= s.y && py <= s.y + s.h)
    if (i < 0) return
    if (!free(all, me.gone).includes(i)) {
      Object.assign(me, { wrong: this.time, at: i })
      sfx('splat')
      return buzz(25)
    }
    me.gone.add(i)
    sfx('pop')
    buzz(5)
    if (me.gone.size < all.length) return
    sfx('cheer')
    if (me.k === PILES.length - 1) return this.finish(pl)
    Object.assign(me, { k: me.k + 1, gone: new Set() })
    this.pop('Tidy!', { players: [pl], size: 36, color: PLAYER_COLOR[pl], hold: 0.1 })
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), all = this.all[me.k], wrong = this.time - me.wrong < FREEZE
      if (this.live || this.over) all.forEach((s, i) => {
        if (me.gone.has(i)) return
        const off = wrong && i === me.at ? Math.sin(this.time * 50) * 3 : 0, p = this.sp((this.W - WIDE) / 2 + s.x + off, FOOT + s.y, pl), q = this.sp((this.W - WIDE) / 2 + s.x + s.w + off, FOOT + s.y + s.h, pl)
        box(ctx, Math.min(p.x, q.x), Math.min(p.y, q.y), s.w, s.h, PAINT[i], { stroke: wrong && i === me.at ? '#E0364F' : C.ink, line: 4, r: 5 })
      })
      const t = this.sp(this.W / 2, 30, pl), them = this.p[1 - pl]
      label(ctx, `Pile ${me.k + 1} of ${PILES.length}, ${all.length - me.gone.size} left · them ${them.k + 1}, ${PILES[them.k] - them.gone.size}`, t.x, t.y, 17, { angle: a })
    }
  }
}
