// Daisy (rules in rules/daisy.js): tap one petal or two side by side, then Take. Scene from Plum Pick.

import { C, PLAYER_COLOR, disc } from '../draw.js'
import { PlumPick } from './plumpick.js'
import * as daisy from '../rules/daisy.js'

export class Daisy extends PlumPick {
  get hint() { return 'Pull one petal, or two side by side · whoever pulls the last one wins' }
  get rules() { return daisy }
  get gone() { return daisy.MISSING }
  get reach() { return 34 }

  turnOf(i) { return (i / daisy.SIZE) * Math.PI * 2 - Math.PI / 2 }

  at(i) { const t = this.turnOf(i); return { x: this.w / 2 + Math.cos(t) * 112, y: this.midY + Math.sin(t) * 112 } }

  drawStatic(ctx) { this.ground(ctx, 'meadow') }

  under(ctx) { disc(ctx, this.w / 2, this.midY, 52, '#FFC93D', 5, false) }

  piece(ctx, i, on) {
    const p = this.at(i)
    ctx.save()
    ctx.translate(p.x, p.y)
    ctx.rotate(this.turnOf(i))
    ctx.beginPath()
    ctx.ellipse(on ? 10 : 0, 0, 50, 22, 0, 0, Math.PI * 2)
    ctx.fillStyle = on ? PLAYER_COLOR[this.s.turn] : C.white
    ctx.fill()
    ctx.lineWidth = 4
    ctx.strokeStyle = C.ink
    ctx.stroke()
    ctx.restore()
  }

  ask(left) { return left <= 2 ? 'Take the last one!' : 'One petal, or two together' }
}
