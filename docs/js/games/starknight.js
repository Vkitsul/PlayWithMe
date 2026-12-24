// Star Knight: hop like a chess knight, two squares one way and one to the side, to land on the star. Tap where to hop.
// The same stars for both. First to catch seven.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, horse, label, seg } from '../draw.js'

export const N = 5, GOAL = 7
const CELL = 58, MID = 216
const X = i => i % N, Y = i => Math.floor(i / N)

export const hops = i => [...Array(N * N).keys()].filter(j => Math.abs(X(i) - X(j)) * Math.abs(Y(i) - Y(j)) === 2)

/** Fewest hops from one square to another. */
export function far(a, b) {
  let n = 0
  for (let at = new Set([a]); !at.has(b); n++) at = new Set([...at].flatMap(hops))
  return n
}

export class StarKnight extends Scene {
  get hint() { return 'Hop like a knight: two squares and one to the side · land on the star · first to seven' }

  build() {
    let at = 12
    this.stars = Array.from({ length: GOAL }, () => {
      const all = [...Array(N * N).keys()].filter(i => i !== at && far(at, i) > 1)
      return (at = all[Math.floor(Math.random() * all.length)])
    })
    this.p = PLAYERS.map(() => ({ k: 0, i: 12, x: 0, y: 0, f: 1 }))
  }

  xy(i) { return { x: this.W / 2 + (X(i) - 2) * CELL, y: MID + (Y(i) - 2) * CELL } }

  drawStatic(ctx) { this.tabletop(ctx, 'room') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl)
    if (!this.live || this.over || me.f < 1) return
    const to = hops(me.i).find(i => { const q = this.xy(i); return Math.max(Math.abs(q.x - l.x), Math.abs(q.y - l.y)) < CELL / 2 })
    if (to === undefined) return
    Object.assign(me, { from: me.i, i: to, f: 0 })
    this.tween(me, 'f', 1, 0.16)
    sfx('tap')
    buzz(5)
    if (to !== this.stars[me.k]) return
    me.k++
    sfx('cheer')
    const p = this.sp(this.xy(to).x, this.xy(to).y, pl)
    this.spark(p.x, p.y, 0.8, C.yellow)
    if (me.k === GOAL) this.finish(pl)
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), m = this.sp(this.W / 2, MID, pl), s = N * CELL, on = this.live || this.over
      box(ctx, m.x - s / 2 - 13, m.y - s / 2 - 7, s + 26, s + 26, 'rgba(10,8,40,0.45)', { r: 18 })
      box(ctx, m.x - s / 2 - 13, m.y - s / 2 - 13, s + 26, s + 26, '#8A5230', { stroke: C.ink, line: 5, r: 18 })
      box(ctx, m.x - s / 2 - 3, m.y - s / 2 - 3, s + 6, s + 6, C.ink, { r: 6 })
      for (let i = 0; i < N * N; i++) {
        const q = this.xy(i), p = this.sp(q.x, q.y, pl)
        box(ctx, p.x - CELL / 2, p.y - CELL / 2, CELL, CELL, (X(i) + Y(i)) % 2 ? '#B98A5E' : '#F3DDB3', { r: 4 })
        box(ctx, p.x - CELL / 2 + 5, p.y - CELL / 2 + 4, CELL - 10, 4, 'rgba(255,255,255,0.3)', { r: 2 })
        if (on && i === this.stars[me.k]) {
          // The star to catch turns slowly in its own light.
          for (let q = 0; q < 8; q++) { const t = (q / 8) * Math.PI * 2 + this.time * 0.7; seg(ctx, p.x + Math.cos(t) * 21, p.y + Math.sin(t) * 21, p.x + Math.cos(t) * 26, p.y + Math.sin(t) * 26, 'rgba(255,246,190,0.9)', 4) }
          label(ctx, '★', p.x, p.y, 38 + Math.sin(this.time * 5) * 3, { angle: a + Math.sin(this.time * 2) * 0.2, fill: C.yellow })
        }
      }
      if (on && me.f === 1) for (const i of hops(me.i)) {
        const q = this.xy(i), p = this.sp(q.x, q.y, pl)
        disc(ctx, p.x, p.y, 8 + Math.sin(this.time * 5) * 1.5, PLAYER_COLOR[pl] + 'AA', 2.5, false)
      }
      const f = this.xy(me.from ?? me.i), to = this.xy(me.i), p = this.sp(f.x + (to.x - f.x) * me.f, f.y + (to.y - f.y) * me.f, pl), up = Math.sin(me.f * Math.PI)
      disc(ctx, p.x + 3, p.y + 10 + up * 8, 19, 'rgba(36,20,10,0.35)', 0, false)
      this.facing(ctx, f.x + (to.x - f.x) * me.f, f.y + (to.y - f.y) * me.f + up * 24, pl, () => { ctx.rotate(up * 0.35 * Math.sign(to.x - f.x)); ctx.scale((to.x < f.x ? -1 : 1) * (1 + up * 0.12), 1 + up * 0.12); horse(ctx, PLAYER_COLOR[pl]) })
      const t = this.sp(this.W / 2, 36, pl)
      label(ctx, `Stars ${me.k} of ${GOAL} · them ${this.p[1 - pl].k}`, t.x, t.y, 18, { angle: a })
    }
  }
}
