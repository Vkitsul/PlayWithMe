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
      this.asked = this.time
      this.q = puzzle()
    })
  }

  draw(ctx) {
    const { north, needle } = this.q, cy = 265, r = 82
    for (const pl of PLAYERS) {
      const a = this.angle(pl), at = (k, rr) => this.sp(this.W / 2 + Math.sin((k * Math.PI) / 4) * rr, cy + Math.cos((k * Math.PI) / 4) * rr, pl)
      const c = this.sp(this.W / 2, cy, pl)
      // A brass case, a paper rose, and a needle that swings before it settles.
      disc(ctx, c.x, c.y + 7, r + 12, 'rgba(90,40,10,0.35)', 0, false)
      disc(ctx, c.x, c.y, r + 11, '#E0A63A', 4.5, false)
      disc(ctx, c.x, c.y, r + 5, '#F6D27A', 0, false)
      disc(ctx, c.x, c.y, r, '#FFF4DC', 3.5, false)
      for (const k of [1, 3, 5, 7, 0, 2, 4, 6]) {
        const tip2 = at(k, r * (k % 2 ? 0.42 : 0.62))
        for (const [s, col] of [[-1, k % 2 ? '#E8C79A' : '#D9A05F'], [1, k % 2 ? '#F4DDB6' : '#F0C88C']]) { const side = at(k + s, r * 0.15); ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.lineTo(side.x, side.y); ctx.lineTo(tip2.x, tip2.y); ctx.closePath(); ctx.fillStyle = col; ctx.fill() }
      }
      for (let k = 0; k < 8; k++) {
        const p0 = at(k, r - 4), p1 = at(k, r - (k % 2 ? 10 : 16))
        seg(ctx, p0.x, p0.y, p1.x, p1.y, C.ink, k % 2 ? 2 : 3.5)
      }
      const n = at(north, r + 14)
      disc(ctx, n.x, n.y, 13, '#E0364F', 3)
      label(ctx, 'N', n.x, n.y, 14, { angle: a, outline: null })
      const age = this.time - (this.asked ?? 0), way = needle + Math.sin(age * 13) * Math.exp(-age * 3.2) * 1.1
      const kite = (k, long, col) => { const tip = at(k, long), l = at(k - 2, 9), q = at(k + 2, 9); ctx.beginPath(); ctx.moveTo(l.x, l.y); ctx.lineTo(tip.x, tip.y); ctx.lineTo(q.x, q.y); ctx.closePath(); ctx.lineJoin = 'round'; ctx.fillStyle = col; ctx.fill(); ctx.lineWidth = 3.5; ctx.strokeStyle = C.ink; ctx.stroke() }
      kite(way + 4, r * 0.42, C.white)
      kite(way, r * 0.82, PLAYER_COLOR[pl])
      disc(ctx, c.x, c.y, 8, '#F6D27A', 3)
      // The glass.
      ctx.beginPath()
      ctx.arc(c.x, c.y, r - 9, Math.PI * 1.08, Math.PI * 1.42)
      ctx.lineWidth = 7
      ctx.lineCap = 'round'
      ctx.strokeStyle = 'rgba(255,255,255,0.75)'
      ctx.stroke()
      const frozen = this.time - this.frozen[pl] < FREEZE
      DIRS.forEach((d, k) => this.button(ctx, d, this.slot(k), pl, this.wait && k === this.q.answer ? '#9BD37E' : frozen ? '#E8B0B8' : '#FFFDF7', 84))
      const t = this.sp(this.W / 2, 22, pl)
      label(ctx, `${this.score[pl]} of ${GOAL} · them ${this.score[1 - pl]}`, t.x, t.y, 15, { angle: a })
    }
  }
}
