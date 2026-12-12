// Odd Shade: all tiles are the same colour, except one that is a touch lighter. Tap it. The boards get bigger and the
// difference smaller; a wrong tap freezes you. The same fourteen boards for both. First through them.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, box, label } from '../draw.js'

export const BOARDS = 14, FREEZE = 1
const SIDE = 270

/** Each board: tiles a side, hue, which tile is odd and how much lighter it is (percent). */
export const boards = (random = Math.random) => Array.from({ length: BOARDS }, (_, i) => {
  const n = Math.min(6, 2 + Math.floor((i + 1) / 2.5))
  return { n, hue: Math.floor(random() * 360), odd: Math.floor(random() * n * n), more: 15 - i * 0.75 }
})

export class OddShade extends Scene {
  get hint() { return 'Tap the tile that is a little lighter · first through fourteen boards' }

  build() {
    this.boards = boards()
    this.p = PLAYERS.map(() => ({ n: 0, frozen: -9 }))
  }

  drawStatic(ctx) { this.ground(ctx, 'stage') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], b = this.boards[me.n], l = this.lp(x, y, pl), k = SIDE / b.n
    const c = Math.floor((l.x - this.W / 2 + SIDE / 2) / k), r = Math.floor((l.y - 60) / k)
    if (!this.live || this.over || c < 0 || r < 0 || c >= b.n || r >= b.n || this.time - me.frozen < FREEZE) return
    if (r * b.n + c !== b.odd) {
      me.frozen = this.time
      sfx('splat')
      return buzz(30)
    }
    sfx('pop')
    buzz(6)
    if (me.n === BOARDS - 1) return this.finish(pl)
    me.n++
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], b = this.boards[me.n], k = SIDE / b.n, frozen = this.time - me.frozen < FREEZE
      ctx.globalAlpha = frozen ? 0.35 : 1
      if (this.live || this.over) for (let i = 0; i < b.n * b.n; i++) {
        const p = this.sp(this.W / 2 - SIDE / 2 + ((i % b.n) + 0.5) * k, 60 + (Math.floor(i / b.n) + 0.5) * k, pl)
        // No outlines: the dark edge would hide a small difference.
        box(ctx, p.x - k / 2 + 2, p.y - k / 2 + 2, k - 4, k - 4, `hsl(${b.hue} 62% ${50 + (i === b.odd ? b.more : 0)}%)`, { r: 8 })
      }
      ctx.globalAlpha = 1
      const t = this.sp(this.W / 2, 30, pl)
      label(ctx, `Board ${me.n + 1} of ${BOARDS} · them ${this.p[1 - pl].n + 1}`, t.x, t.y, 17, { angle: this.angle(pl), fill: C.white })
    }
  }
}
