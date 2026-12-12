// Tunnel Race: your miner digs down through soil, clay and rock. Tap left, right or below your miner to dig that way:
// soil takes one tap, clay two, rock five, so going round can beat going through. Same ground for both. First to the
// treasure at the bottom.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, disc, label } from '../draw.js'

export const COLS = 7, DEPTH = 45, CELL = 48, MINER_Y = 265, TAPS = [0, 1, 2, 5], COLORS = ['#4A3426', '#B57A4A', '#8F5636', '#8C8C9E']

/** Taps needed for every square, row by row; the miner starts in a free square at the top. */
export function soil(random = Math.random) {
  const g = Array.from({ length: DEPTH }, () => Array.from({ length: COLS }, () => { const r = random(); return r < 0.4 ? 1 : r < 0.65 ? 2 : 3 }))
  g[0] = g[0].map(() => 1)
  g[0][3] = 0
  return g.map(row => row.map(k => TAPS[k]))
}

/** The square a tap at (dx, dy) from the miner means, as [columns, rows]: the side the tap is furthest towards. */
export const toward = (dx, dy) => (Math.abs(dx) > Math.abs(dy) ? [Math.sign(dx), 0] : dy < 0 ? [0, 1] : null)

/** One dig from (c, r): breaks the square a little, and the miner moves in once it is clear. Changes `left`. */
export function dig(left, c, r, [dc, dr]) {
  const nc = c + dc, nr = r + dr
  if (nc < 0 || nc >= COLS || nr >= DEPTH) return null
  if (left[nr][nc] > 0) left[nr][nc]--
  return left[nr][nc] === 0 ? { c: nc, r: nr } : { c, r }
}

export class TunnelRace extends Scene {
  get hint() { return 'Tap left, right or below your miner to dig · rock takes five taps, so go round · first to the bottom' }

  build() {
    this.soil = soil()
    this.p = PLAYERS.map(() => ({ c: 3, r: 0, x: 3, y: 0, left: this.soil.map(row => [...row]) }))
  }

  drawStatic(ctx) { this.ground(ctx, 'vault') }

  cellX(c) { return this.W / 2 + (c - (COLS - 1) / 2) * CELL }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl)
    if (!this.live || this.over) return
    const dir = toward(l.x - this.cellX(me.c), l.y - MINER_Y), to = dir && dig(me.left, me.c, me.r, dir)
    if (!to) return
    const moved = to.c !== me.c || to.r !== me.r
    sfx(moved ? 'pop' : 'tap')
    buzz(5)
    if (!moved) return
    Object.assign(me, to)
    this.tween(me, 'x', to.c, 0.1)
    this.tween(me, 'y', to.r, 0.1)
    if (me.r === DEPTH - 1) this.finish(pl)
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), f = this.field
      ctx.save()
      ctx.beginPath()
      ctx.rect(f.x, pl === 0 ? this.midY + 2 : f.y + 38, f.w, this.H - 40)
      ctx.clip()
      for (let r = Math.max(0, Math.floor(me.y) - 3); r < Math.min(DEPTH, me.y + 7); r++) {
        for (let c = 0; c < COLS; c++) {
          const p = this.sp(this.cellX(c), MINER_Y - (r - me.y) * CELL, pl), full = this.soil[r][c], left = me.left[r][c]
          box(ctx, p.x - CELL / 2, p.y - CELL / 2, CELL, CELL, left ? COLORS[TAPS.indexOf(full)] : COLORS[0], { stroke: 'rgba(36,33,59,0.45)', line: 2, r: left ? 7 : 0 })
          if (r === DEPTH - 1) disc(ctx, p.x, p.y, 13, C.yellow, 3, false)
          else if (left > 1) label(ctx, `${left}`, p.x, p.y, 17, { angle: a, alpha: 0.85 })
        }
      }
      const m = this.sp(this.cellX(me.x), MINER_Y, pl), hat = this.sp(this.cellX(me.x), MINER_Y + 16, pl)
      blob(ctx, m.x, m.y, 18, PLAYER_COLOR[pl], { angle: a })
      disc(ctx, hat.x, hat.y, 7, C.yellow, 3, false)
      ctx.restore()
      const t = this.sp(this.W / 2, 18, pl)
      label(ctx, `Depth ${me.r} of ${DEPTH - 1} · them ${this.p[1 - pl].r}`, t.x, t.y, 17, { angle: a })
    }
  }
}
