// Daisy (rules in rules/daisy.js): tap one petal or two side by side, then Take. Scene from Plum Pick.

import { C, PLAYER_COLOR, blob, disc, seg } from '../draw.js'
import { PlumPick } from './plumpick.js'
import * as daisy from '../rules/daisy.js'

export class Daisy extends PlumPick {
  get hint() { return 'Pull one petal, or two side by side · whoever pulls the last one wins' }
  get rules() { return daisy }
  get gone() { return daisy.MISSING }
  get reach() { return 34 }

  turnOf(i) { return (i / daisy.SIZE) * Math.PI * 2 - Math.PI / 2 }

  at(i) { const t = this.turnOf(i); return { x: this.w / 2 + Math.cos(t) * 112, y: this.midY + Math.sin(t) * 112 } }

  drawStatic(ctx) {
    this.ground(ctx, 'meadow')
    // Grass and small leaves behind the flower, seen from above.
    const x = this.w / 2, y = this.midY
    disc(ctx, x, y + 8, 150, 'rgba(24,70,40,0.16)', 0, false)
    for (let k = 0; k < 7; k++) {
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(k * 0.9 + 0.2)
      ctx.beginPath()
      ctx.moveTo(40, 0)
      ctx.bezierCurveTo(90, -34, 140, -26, 176, 0)
      ctx.bezierCurveTo(140, 26, 90, 34, 40, 0)
      ctx.fillStyle = k % 2 ? '#4FA052' : '#62B862'
      ctx.fill()
      ctx.lineWidth = 4
      ctx.strokeStyle = C.ink
      ctx.stroke()
      seg(ctx, 60, 0, 164, 0, 'rgba(24,70,40,0.4)', 3)
      ctx.restore()
    }
  }

  /** The heart of the flower: seeds in a spiral, and a face for whoever is to move. */
  under(ctx) {
    const x = this.w / 2, y = this.midY
    blob(ctx, x, y, 50, '#FFC93D', { angle: this.angle(this.s.turn), mood: this.over ? 'wow' : 'happy' })
    for (let k = 34; k < 62; k++) { const r = 6.1 * Math.sqrt(k), a = k * 2.4; disc(ctx, x + Math.cos(a) * r, y + Math.sin(a) * r, 2, '#E09A22', 0, false) }
  }

  piece(ctx, i, on) {
    const p = this.at(i)
    ctx.save()
    ctx.translate(p.x, p.y)
    // Petals stir in the wind; a pulled one strains outward.
    ctx.rotate(this.turnOf(i) + Math.sin(this.time * (on ? 13 : 1.6) + i * 1.3) * (on ? 0.05 : 0.03))
    ctx.beginPath()
    ctx.ellipse(on ? 10 : 0, 0, 50, 22, 0, 0, Math.PI * 2)
    ctx.fillStyle = on ? PLAYER_COLOR[this.s.turn] : C.white
    ctx.fill()
    ctx.lineWidth = 4
    ctx.strokeStyle = C.ink
    ctx.stroke()
    for (const v of [-7, 0, 7]) seg(ctx, -30 + (on ? 10 : 0), v * 0.7, 22 - Math.abs(v) + (on ? 10 : 0), v, on ? 'rgba(255,255,255,0.45)' : 'rgba(120,130,190,0.35)', 2.5)
    ctx.restore()
  }

  ask(left) { return left <= 2 ? 'Take the last one!' : 'One petal, or two together' }
}
