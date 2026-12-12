// Stepping Stones: cross the lake on the stones of one times table. In every row one stone is in the table and two are not;
// step on a wrong one and you splash back two rows. The same lake for both. First across.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, label } from '../draw.js'

export const ROWS = 14, FREEZE = 0.9
const GAP = 78, STEP = 84, NEAR = 74

/** A times table from 3 to 9 and the rows: three numbers close together, one of them in the table. */
export function lake(random = Math.random) {
  const by = 3 + Math.floor(random() * 7)
  return { by, rows: Array.from({ length: ROWS }, () => {
    const right = by * (2 + Math.floor(random() * 9)), wrong = [-4, -3, -2, -1, 1, 2, 3, 4].filter(d => d % by).map(d => right + d).sort(() => random() - 0.5).slice(0, 2)
    return [right, ...wrong].sort(() => random() - 0.5)
  }) }
}

export class SteppingStones extends Scene {
  get hint() { return 'Step only on the numbers of the times table · first across the lake' }

  build() {
    this.lake = lake()
    this.p = PLAYERS.map(() => ({ n: 0, x: 1, look: 0, frozen: -9 }))
  }

  drawStatic(ctx) { this.ground(ctx, 'lake') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl), k = Math.round((l.x - this.W / 2) / 100) + 1
    if (!this.live || this.over || k < 0 || k > 2 || Math.abs(l.y - NEAR - GAP) > STEP / 2 || this.time - me.frozen < FREEZE) return
    if (this.lake.rows[me.n][k] % this.lake.by) {
      me.frozen = this.time
      me.n = Math.max(0, me.n - 2)
      sfx('splash')
      buzz(30)
    } else {
      me.x = k
      me.n++
      sfx(`note${me.n % 4}`)
      buzz(6)
    }
    this.tween(me, 'look', me.n, 0.2)
    if (me.n === ROWS) this.finish(pl)
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), wet = this.time - me.frozen < FREEZE
      if (this.live || this.over) this.lake.rows.forEach((row, r) => {
        const y = NEAR + GAP + (r - me.look) * STEP
        if (y < NEAR + 30 || y > this.H - 40) return
        row.forEach((n, k) => {
          const p = this.sp(this.W / 2 + (k - 1) * 100, y, pl)
          box(ctx, p.x - 40, p.y - 27, 80, 54, r === me.n && !wet ? C.cream : '#B8BFCE', { stroke: C.ink, line: 4, r: 24 })
          label(ctx, `${n}`, p.x, p.y, 25, { angle: a })
        })
      })
      const b = this.sp(this.W / 2 + (me.x - 1) * 100, NEAR + 8, pl), t = this.sp(this.W / 2, 24, pl)
      blob(ctx, b.x, b.y, 22, wet ? '#7ED0F5' : PLAYER_COLOR[pl], { angle: a })
      label(ctx, `Table of ${this.lake.by} · row ${me.n} of ${ROWS} · them ${this.p[1 - pl].n}`, t.x, t.y, 17, { angle: a })
    }
  }
}
