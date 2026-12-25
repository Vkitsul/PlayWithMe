// Five Field Kono (rules in rules/kono.js): step diagonally, no captures. Take over the other player's home spots.

import { C, PLAYER_COLOR, circle } from '../draw.js'
import { TurnBoard } from './turnboard.js'
import * as rules from '../rules/kono.js'

const { N } = rules

export class FiveFieldKono extends TurnBoard {
  get rules() { return rules }
  get count() { return N * N }
  get wears() { return 'band' }
  get hint() { return 'Step diagonally · fill the spots where their pieces started' }

  setup() {
    this.g = Math.min((this.W - 98) / 4, (this.field.h - 260) / (N - 1))
    this.r = this.g * 0.3
  }

  spot(i) { return { x: this.w / 2 + ((i % N) - 2) * this.g, y: this.midY + (Math.floor(i / N) - 2) * this.g } }

  drawStatic(ctx) {
    this.ground(ctx, 'dojo')
    const g = this.g, o = this.spot(12), half = 2 * g + this.r * 1.7
    ctx.fillStyle = '#F2D7A6'
    ctx.strokeStyle = C.ink
    ctx.lineWidth = 5
    ctx.beginPath()
    ctx.roundRect(o.x - half, o.y - half, half * 2, half * 2, 20)
    ctx.fill()
    ctx.stroke()
    ctx.lineWidth = 3
    ctx.strokeStyle = '#8A5A30'
    ctx.beginPath()
    for (let k = 0; k < N; k++) {
      ctx.moveTo(o.x - 2 * g, o.y + (k - 2) * g)
      ctx.lineTo(o.x + 2 * g, o.y + (k - 2) * g)
      ctx.moveTo(o.x + (k - 2) * g, o.y - 2 * g)
      ctx.lineTo(o.x + (k - 2) * g, o.y + 2 * g)
    }
    ctx.stroke()
    rules.HOMES.forEach((home, pl) => home.forEach(i => {
      const p = this.spot(i)
      circle(ctx, p.x, p.y, this.r * 1.15)
      ctx.fillStyle = PLAYER_COLOR[pl] + '44'
      ctx.fill()
    }))
  }

  status(pl) { return `${rules.taken(this.s, pl)} of their 7 home spots taken` }
}
