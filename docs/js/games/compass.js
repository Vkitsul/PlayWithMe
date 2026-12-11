// Compass: the map is turned, so north (the red mark) can point anywhere. Read which way the needle points from north
// and tap that direction. First right answer scores, a wrong tap freezes you for a second. First to seven.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, disc, label, seg } from '../draw.js'

export const GOAL = 7, FREEZE = 1, DIRS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']

/** North's mark and the needle, in eighths of a turn clockwise from the player's "up"; `answer` names the needle. */
export function puzzle(random = Math.random) {
  const north = Math.floor(random() * 8), needle = Math.floor(random() * 8)
  return { north, needle, answer: (needle - north + 8) % 8 }
}

export class Compass extends Scene {
  get hint() { return 'North is the red mark · which way does the needle point? · first to seven' }

  build() {
    this.score = [0, 0]
    this.frozen = [-9, -9]
    this.q = puzzle()
  }

  drawStatic(ctx) { this.ground(ctx, 'desert') }

  slot(k) { return { x: this.W / 2 + ((k % 4) - 1.5) * 92, y: k < 4 ? 120 : 72 } }

  touchDown(id, x, y, pl) {
    if (!this.live || this.over || this.wait || this.time - this.frozen[pl] < FREEZE) return
    const l = this.lp(x, y, pl), k = DIRS.findIndex((_, j) => Math.abs(this.slot(j).x - l.x) < 44 && Math.abs(this.slot(j).y - l.y) < 22)
    if (k < 0) return
    if (k !== this.q.answer) {
      this.frozen[pl] = this.time
      sfx('splat')
      return buzz(30)
    }
    this.score[pl]++
    sfx('pop')
    this.pop(DIRS[k], { players: [pl], size: 30, color: PLAYER_COLOR[pl], hold: 0.3 })
    if (this.score[pl] >= GOAL) return this.finish(pl)
    this.wait = true
    this.after(0.9, () => {
      this.wait = false
      this.q = puzzle()
    })
  }

  draw(ctx) {
    const { north, needle } = this.q, cy = 265, r = 82
    for (const pl of PLAYERS) {
      const a = this.angle(pl), at = (k, rr) => this.sp(this.W / 2 + Math.sin((k * Math.PI) / 4) * rr, cy + Math.cos((k * Math.PI) / 4) * rr, pl)
      const c = this.sp(this.W / 2, cy, pl)
      disc(ctx, c.x, c.y, r, '#FFF4DC', 4)
      for (let k = 0; k < 8; k++) {
        const p0 = at(k, r - 4), p1 = at(k, r - (k % 2 ? 10 : 16))
        seg(ctx, p0.x, p0.y, p1.x, p1.y, C.ink, k % 2 ? 2 : 3.5)
      }
      const n = at(north, r + 14)
      disc(ctx, n.x, n.y, 13, '#E0364F', 3)
      label(ctx, 'N', n.x, n.y, 14, { angle: a, outline: null })
      const tip = at(needle, r * 0.78), tail = at(needle + 4, r * 0.3)
      seg(ctx, tail.x, tail.y, tip.x, tip.y, PLAYER_COLOR[pl], 7)
      disc(ctx, tip.x, tip.y, 7, PLAYER_COLOR[pl], 2.5)
      disc(ctx, c.x, c.y, 7, C.ink, 0, false)
      const frozen = this.time - this.frozen[pl] < FREEZE
      DIRS.forEach((d, k) => this.button(ctx, d, this.slot(k), pl, this.wait && k === this.q.answer ? '#9BD37E' : frozen ? '#E8B0B8' : '#FFFDF7', 84))
      const t = this.sp(this.W / 2, 22, pl)
      label(ctx, `${this.score[pl]} of ${GOAL} · them ${this.score[1 - pl]}`, t.x, t.y, 15, { angle: a })
    }
  }
}
