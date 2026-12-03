// A joystick under each player's finger: it appears where they touch and follows until they let go.

import { PLAYERS } from './engine.js'
import { PLAYER_COLOR, C, circle } from './draw.js'

const REACH = 56

export class Sticks {
  constructor() { this.s = [null, null] }

  /** Returns false if this player's joystick is already under another finger. */
  down(id, x, y, pl) {
    if (this.s[pl]) return false
    this.s[pl] = { id, ox: x, oy: y, x, y }
    return true
  }

  move(id, x, y, pl) {
    const s = this.s[pl]
    // A finger that was already down when play began starts steering as soon as it moves.
    if (!s) return this.down(id, x, y, pl)
    if (s.id !== id) return
    s.x = x
    s.y = y
    // The base trails a finger that goes past the edge, so turning back always responds at once.
    const dx = x - s.ox, dy = y - s.oy, l = Math.hypot(dx, dy)
    if (l > REACH) {
      s.ox = x - (dx / l) * REACH
      s.oy = y - (dy / l) * REACH
    }
  }

  up(id, pl) { if (this.s[pl]?.id === id) this.s[pl] = null }

  /** Direction and strength (0 to 1) as a scene vector. */
  vec(pl) {
    const s = this.s[pl]
    if (!s) return { x: 0, y: 0 }
    const dx = s.x - s.ox, dy = s.y - s.oy
    return Math.hypot(dx, dy) < 6 ? { x: 0, y: 0 } : { x: dx / REACH, y: dy / REACH }
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const s = this.s[pl]
      if (!s) continue
      circle(ctx, s.ox, s.oy, REACH)
      ctx.fillStyle = 'rgba(255,255,255,0.18)'
      ctx.fill()
      ctx.strokeStyle = 'rgba(36,33,59,0.35)'
      ctx.lineWidth = 3
      ctx.stroke()
      circle(ctx, s.x, s.y, 20)
      ctx.globalAlpha = 0.75
      ctx.fillStyle = PLAYER_COLOR[pl]
      ctx.fill()
      ctx.globalAlpha = 1
      ctx.strokeStyle = C.ink
      ctx.stroke()
    }
  }
}
