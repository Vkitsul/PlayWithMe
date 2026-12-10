// Can Knockdown: a pyramid of six cans slides along a shelf near the middle of your side. Swipe up to throw;
// cans you hit fall, and so does everything they held up. First to clear all six wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label } from '../draw.js'

export const CAN = 34, BALL = 11, COOL = 0.7
const FLY = 0.45

/** Can k: row 0 has cans 0 to 2, row 1 cans 3 and 4, row 2 can 5. Offsets from the pyramid's center. */
export const SPOTS = [[-1, 0], [0, 0], [1, 0], [-0.5, 1], [0.5, 1], [0, 2]]
/** Which cans each can rests on. */
const ON = [[], [], [], [0, 1], [1, 2], [3, 4]]

/** Cans left standing after a ball at offset `x` from the pyramid's center hits it. */
export function knock(up, x) {
  const next = [...up]
  SPOTS.forEach(([dx], k) => {
    if (up[k] && Math.abs(dx * CAN - x) < CAN / 2 + BALL) next[k] = false
  })
  // Cans fall when a can below them is gone, bottom row first.
  for (let k = 3; k < 6; k++) if (ON[k].some(j => !next[j])) next[k] = false
  return next
}

export class CanKnockdown extends Scene {
  get hint() { return 'Swipe up to throw · knock all six cans off the shelf' }

  build() {
    this.up = PLAYERS.map(() => Array(6).fill(true))
    this.balls = []
    this.ready = [0, 0]
    this.swipe = new Map()
    this.phase = PLAYERS.map(() => Math.random() * 6)
  }

  shelfY() { return this.H - 130 }
  center(pl) { return this.W / 2 + Math.sin(this.time * 0.9 + this.phase[pl]) * (this.W / 2 - 80) }

  drawStatic(ctx) { this.ground(ctx, 'festival') }

  touchDown(id, x, y, pl) { this.swipe.set(id, { pl, x, y }) }

  touchUp(id, x, y) {
    const s = this.swipe.get(id)
    this.swipe.delete(id)
    if (!s || !this.live || this.over || this.time < this.ready[s.pl]) return
    const a = this.lp(s.x, s.y, s.pl), b = this.lp(x, y, s.pl), dy = b.y - a.y
    if (dy < 40) return
    const to = a.x + ((b.x - a.x) / dy) * (this.shelfY() - a.y)
    this.ready[s.pl] = this.time + COOL
    this.balls.push({ pl: s.pl, x0: a.x, y0: Math.min(a.y, this.H * 0.4), to, t0: this.time })
    sfx('shoot')
    buzz(6)
  }

  tick() {
    for (const b of this.balls.filter(b => this.time - b.t0 >= FLY)) {
      this.balls.splice(this.balls.indexOf(b), 1)
      const before = this.up[b.pl], after = knock(before, b.to - this.center(b.pl))
      const fell = before.filter(Boolean).length - after.filter(Boolean).length
      this.up[b.pl] = after
      if (!fell) continue
      const p = this.sp(b.to, this.shelfY(), b.pl)
      this.spark(p.x, p.y, 0.5)
      sfx(fell > 2 ? 'big' : 'hit')
      buzz(14)
      if (!after.some(Boolean) && !this.over) {
        sfx('cheer')
        this.confetti(p.x, p.y, [PLAYER_COLOR[b.pl], C.white, C.yellow], 30)
        this.finish(b.pl)
      }
    }
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const a = this.angle(pl), c = this.center(pl), sy = this.shelfY()
      const s0 = this.sp(this.W / 2, sy - CAN * 0.6, pl)
      box(ctx, s0.x - this.W / 2 + 20, s0.y - 6, this.W - 40, 12, '#A8632F', { stroke: C.ink, line: 3, r: 4 })
      SPOTS.forEach(([dx, row], k) => {
        if (!this.up[pl][k]) return
        const p = this.sp(c + dx * CAN, sy + row * CAN * 0.95, pl)
        ctx.save()
        ctx.translate(p.x, p.y)
        ctx.rotate(a)
        box(ctx, -CAN / 2 + 2, -CAN / 2, CAN - 4, CAN, '#C9D3DB', { stroke: C.ink, line: 3, r: 5 })
        box(ctx, -CAN / 2 + 2, -6, CAN - 4, 12, PLAYER_COLOR[pl])
        ctx.restore()
      })
      const t = this.sp(this.W / 2, 40, pl)
      label(ctx, this.time < this.ready[pl] ? 'Reloading…' : 'Swipe up to throw', t.x, t.y, 18, { angle: a, fill: C.white })
    }
    for (const b of this.balls) {
      const k = Math.min(1, (this.time - b.t0) / FLY)
      const p = this.sp(b.x0 + (b.to - b.x0) * k, b.y0 + (this.shelfY() - b.y0) * k, b.pl)
      disc(ctx, p.x, p.y, BALL * (1 + Math.sin(k * Math.PI) * 0.4), '#FFC93D', 3)
    }
  }
}
