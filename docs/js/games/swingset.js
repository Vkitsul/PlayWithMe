// Swing Set: pump your swing by tapping right as it stops at the end of each swing. Tap in the middle of a swing and
// you lose height. First to swing level with the top bar wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, label, seg } from '../draw.js'

export const GOAL = Math.PI / 2, START = 0.25
const RATE = 3.2, DAMP = 0.015

/** New swing height after a tap at phase `p` (0 at an end of the swing, 1 at the bottom). */
export const pump = (amp, p) => (p < 0.3 ? amp + 0.12 * (1 - p / 0.3) + 0.03 : Math.max(0.12, amp * 0.85))

export class SwingSet extends Scene {
  get hint() { return 'Tap as the swing stops at each end · first to swing as high as the bar wins' }

  build() {
    this.sw = PLAYERS.map(() => ({ amp: START, phase: Math.random() * Math.PI, last: -9 }))
    this.len = Math.min(this.H * 0.55, 210)
  }

  drawStatic(ctx) { this.ground(ctx, 'courtyard') }

  /** Swing angle; |cos| of the phase is how near the middle of a swing it is. */
  angleOf(s) { return s.amp * Math.sin(s.phase) }

  touchDown(id, x, y, pl) {
    const s = this.sw[pl]
    if (!this.live || this.over || this.time - s.last < 0.25) return
    s.last = this.time
    const p = Math.abs(Math.cos(s.phase))
    const before = s.amp
    s.amp = pump(s.amp, p)
    sfx(s.amp > before ? 'tap' : 'thud')
    buzz(s.amp > before ? 5 : 20)
    if (s.amp >= GOAL) {
      sfx('cheer')
      this.confetti(this.w / 2, this.midY, [PLAYER_COLOR[pl], C.white, C.yellow], 30)
      this.finish(pl)
    }
  }

  tick(dt) {
    for (const s of this.sw) {
      s.phase += dt * RATE * (1 - s.amp * 0.12)
      s.amp = Math.max(0.08, s.amp - DAMP * dt * s.amp)
    }
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const s = this.sw[pl], a = this.angle(pl), L = this.len
      const top = this.sp(this.W / 2, 40 + L, pl), dir = pl ? -1 : 1
      // The frame: a bar across, the rope hanging toward the player's own edge.
      seg(ctx, top.x - 110, top.y, top.x + 110, top.y, '#8A5230', 10)
      seg(ctx, top.x - 110, top.y, top.x - 140, top.y + dir * L, '#8A5230', 8)
      seg(ctx, top.x + 110, top.y, top.x + 140, top.y + dir * L, '#8A5230', 8)
      const th = this.angleOf(s), sx = top.x + Math.sin(th) * L, sy = top.y + dir * Math.cos(th) * L
      seg(ctx, top.x, top.y, sx, sy, C.ink, 3)
      box(ctx, sx - 22, sy - 5, 44, 10, '#C98B4F', { stroke: C.ink, line: 2, r: 4 })
      blob(ctx, sx, sy - dir * 20, 18, PLAYER_COLOR[pl], { angle: a, mood: s.amp > 1 ? 'wow' : 'happy' })
      // A height meter up to the goal.
      const m = this.sp(24, 40, pl), m2 = this.sp(24, 40 + 160, pl)
      box(ctx, m.x - 7, Math.min(m.y, m2.y), 14, 160, 'rgba(255,255,255,0.3)', { stroke: C.ink, line: 2, r: 7 })
      const k = Math.min(1, s.amp / GOAL), lvl = this.sp(24, 40 + 160 * k, pl)
      box(ctx, m.x - 7, Math.min(m.y, lvl.y), 14, 160 * k, PLAYER_COLOR[pl], { r: 7 })
      const t = this.sp(this.W / 2, 22, pl)
      label(ctx, 'Tap at each end of the swing', t.x, t.y, 15, { angle: a, alpha: 0.85 })
    }
  }
}
