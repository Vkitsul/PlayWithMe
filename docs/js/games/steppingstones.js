// Stepping Stones: cross the lake on the stones of one times table. In every row one stone is in the table and two are not;
// step on a wrong one and you splash back two rows. The same lake for both. First across.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, disc, label } from '../draw.js'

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
      const p = this.sp(this.W / 2 + (k - 1) * 100, NEAR + GAP, pl)
      this.puff(p.x, p.y, '#D8F3FF', 22, 9)
      me.n = Math.max(0, me.n - 2)
      sfx('splash')
      buzz(30)
    } else {
      me.from = me.x
      me.hop = this.time
      me.x = k
      me.n++
      sfx(`note${me.n % 4}`)
      buzz(6)
    }
    this.tween(me, 'look', me.n, 0.2)
    if (me.n === ROWS) this.finish(pl)
  }

  draw(ctx) {
    for (const pl of this.halves(ctx)) {
      const me = this.p[pl], a = this.angle(pl), wet = this.time - me.frozen < FREEZE
      if (this.live || this.over) this.lake.rows.forEach((row, r) => {
        const y = NEAR + GAP + (r - me.look) * STEP
        if (y < NEAR - 60 || y > this.H + 30) return
        row.forEach((n, k) => {
          const p = this.sp(this.W / 2 + (k - 1) * 100, y, pl)
          const bob = Math.sin(this.time * 1.6 + r * 2 + k * 1.3), next = r === me.n && !wet, sunk = r === me.n - 1 && k === me.x ? 3 : 0
          // Rings on the water, then a mossy boulder that bobs a little.
          for (const q of [0, 0.5]) { const u = (this.time * 0.35 + q + k * 0.3 + r * 0.17) % 1; ctx.beginPath(); ctx.ellipse(p.x, p.y + 8, 42 + u * 13, 27 + u * 9, 0, 0, Math.PI * 2); ctx.lineWidth = 2.5; ctx.strokeStyle = `rgba(255,255,255,${0.4 * (1 - u)})`; ctx.stroke() }
          this.facing(ctx, this.W / 2 + (k - 1) * 100, y + bob * 1.2 - sunk, pl, () => {
            box(ctx, -41, -21, 82, 52, '#6F7789', { stroke: C.ink, line: 4.5, r: 24 })
            box(ctx, -38, -27, 76, 48, next ? '#FFF3D2' : '#B8BFCE', { stroke: next ? C.yellow : 'rgba(36,33,59,0.35)', line: next ? 4 : 2, r: 23 })
            box(ctx, -24, -22, 34, 6, 'rgba(255,255,255,0.6)', { r: 3 })
            for (const [u, v, q] of [[-33, 14, 7], [-25, 20, 6], [32, -8, 6]]) disc(ctx, u, v, q, '#6DB86A', 0, false)
            label(ctx, `${n}`, 0, 0, 26, next ? { fill: C.ink, outline: null } : {})
          })
        })
      })
      // A hop from stone to stone, with a stretch on the way up and a squash on landing.
      const h = Math.min(1, (this.time - (me.hop ?? -9)) / 0.24), q = Math.max(0, 1 - (this.time - (me.hop ?? -9) - 0.24) / 0.2), sq = h < 1 ? 0.12 : -Math.sin(q * Math.PI) * 0.18, x = me.x + ((me.from ?? me.x) - me.x) * (1 - h)
      const b = this.sp(this.W / 2 + (x - 1) * 100, NEAR + 12 + Math.sin(h * Math.PI) * 34, pl), t = this.sp(this.W / 2, 24, pl)
      ctx.save()
      ctx.translate(b.x, b.y)
      ctx.scale(1 - sq, 1 + sq)
      blob(ctx, 0, 0, 23, wet ? '#7ED0F5' : PLAYER_COLOR[pl], { angle: a, mood: wet ? 'sad' : 'happy' })
      ctx.restore()
      label(ctx, `Table of ${this.lake.by} · row ${me.n} of ${ROWS} · them ${this.p[1 - pl].n}`, t.x, t.y, 17, { angle: a })
    }
  }
}
