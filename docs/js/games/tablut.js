// Tablut (rules in rules/tablut.js), drawn on the Hasami Shogi board: slide like a rook and sandwich to take. One
// player, drawn each game, guards the king and wins when it reaches an edge; the other must take the king.

import { PLAYER_COLOR, C, box, blob } from '../draw.js'
import { HasamiShogi } from './hasami.js'
import * as rules from '../rules/tablut.js'

export class Tablut extends HasamiShogi {
  get hint() { return 'Slide like a rook, sandwich to take · the king escapes on any edge · the attackers must trap it' }
  get rules() { return rules }

  status(pl) { return pl === this.s.def ? 'Defend · get the king to an edge' : 'Attack · trap the king' }

  drawStatic(ctx) {
    super.drawStatic(ctx)
    const k = this.cell, p = this.at(rules.THRONE)
    box(ctx, p.x - k / 2 + 3, p.y - k / 2 + 3, k - 6, k - 6, 'rgba(255,201,61,0.55)', { stroke: C.ink, line: 2, r: 6 })
  }

  piece(ctx, x, y, v, i) {
    if (v !== rules.KING) return super.piece(ctx, x, y, v, i)
    const r = this.cell * 0.46, pl = this.s.def
    blob(ctx, x, y, r, PLAYER_COLOR[pl], { angle: this.angle(pl) })
    // A little crown on top, drawn the same for both players.
    ctx.beginPath()
    ctx.moveTo(x - r * 0.5, y - r * 0.6)
    ctx.lineTo(x - r * 0.5, y - r * 1.1)
    ctx.lineTo(x - r * 0.25, y - r * 0.85)
    ctx.lineTo(x, y - r * 1.2)
    ctx.lineTo(x + r * 0.25, y - r * 0.85)
    ctx.lineTo(x + r * 0.5, y - r * 1.1)
    ctx.lineTo(x + r * 0.5, y - r * 0.6)
    ctx.closePath()
    ctx.fillStyle = C.yellow
    ctx.fill()
    ctx.lineWidth = 2
    ctx.strokeStyle = C.ink
    ctx.stroke()
  }
}
