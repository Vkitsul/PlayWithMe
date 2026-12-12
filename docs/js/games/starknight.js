// Star Knight: hop like a chess knight, two squares one way and one to the side, to land on the star. Tap where to hop.
// The same stars for both. First to catch seven.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, circle, label } from '../draw.js'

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
      box(ctx, m.x - s / 2 - 6, m.y - s / 2 - 6, s + 12, s + 12, C.ink, { r: 14 })
      for (let i = 0; i < N * N; i++) {
        const q = this.xy(i), p = this.sp(q.x, q.y, pl)
        box(ctx, p.x - CELL / 2, p.y - CELL / 2, CELL, CELL, (X(i) + Y(i)) % 2 ? '#B98A5E' : '#F3DDB3', { r: 4 })
        if (on && i === this.stars[me.k]) label(ctx, '★', p.x, p.y, 40, { angle: a, fill: C.yellow })
      }
      if (on && me.f === 1) for (const i of hops(me.i)) {
        const q = this.xy(i), p = this.sp(q.x, q.y, pl)
        circle(ctx, p.x, p.y, 8)
        ctx.fillStyle = 'rgba(36,33,59,0.35)'
        ctx.fill()
      }
      const f = this.xy(me.from ?? me.i), to = this.xy(me.i), p = this.sp(f.x + (to.x - f.x) * me.f, f.y + (to.y - f.y) * me.f + Math.sin(me.f * Math.PI) * 16, pl)
      blob(ctx, p.x, p.y, 21, PLAYER_COLOR[pl], { angle: a })
      const t = this.sp(this.W / 2, 36, pl)
      label(ctx, `Stars ${me.k} of ${GOAL} · them ${this.p[1 - pl].k}`, t.x, t.y, 18, { angle: a })
    }
  }
}
