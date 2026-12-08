// Sim (rules in rules/sim.js): drag from dot to dot to draw a line in your color. Whoever closes a triangle of their
// own color loses the round. First to two rounds; the starter alternates.

import { Scene, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, circle, crayon, notebook, seg } from '../draw.js'
import * as rules from '../rules/sim.js'

const WIN = 2

export class Sim extends Scene {
  get countdown() { return false }
  get hint() { return 'Drag dot to dot · close a triangle of your color and you lose' }

  build() {
    this.R = Math.min(this.W - 90, this.field.h * 0.44) / 2
    this.score = [0, 0]
    this.s = rules.initial(Math.random() < 0.5 ? 0 : 1)
    this.starter = this.s.turn
    this.reset()
  }

  reset() {
    this.pick = null
    this.hand = null
    this.grow = Array(rules.EDGES.length).fill(1)
    this.locked = false
  }

  dot(i) {
    const a = (i / rules.DOTS) * Math.PI * 2
    return { x: this.w / 2 + Math.cos(a) * this.R, y: this.midY + Math.sin(a) * this.R }
  }

  drawStatic(ctx) {
    this.tabletop(ctx, 'cafe')
    const r = this.R + 44
    notebook(ctx, this.w / 2 - r, this.midY - r, r * 2, r * 2, 22)
  }

  draw(ctx) {
    const s = this.s, t = this.time
    rules.EDGES.forEach(([a, b], e) => {
      const p = this.dot(a), q = this.dot(b)
      if (s.lines[e] === -1) return seg(ctx, p.x, p.y, q.x, q.y, 'rgba(36,33,59,0.12)', 5)
      const k = this.grow[e]
      crayon(ctx, p.x, p.y, p.x + (q.x - p.x) * k, p.y + (q.y - p.y) * k, PLAYER_COLOR[s.lines[e]], 10)
    })
    if (s.triangle) {
      const [a, b, c] = s.triangle.map(i => this.dot(i))
      ctx.beginPath()
      ctx.moveTo(a.x, a.y)
      ctx.lineTo(b.x, b.y)
      ctx.lineTo(c.x, c.y)
      ctx.closePath()
      ctx.fillStyle = `rgba(255,201,61,${0.35 + 0.25 * Math.sin(t * 10)})`
      ctx.fill()
      ctx.lineWidth = 6
      ctx.strokeStyle = C.ink
      ctx.stroke()
    }
    if (this.pick !== null && this.hand) {
      const p = this.dot(this.pick)
      seg(ctx, p.x, p.y, this.hand.x, this.hand.y, PLAYER_COLOR[s.turn], 6)
    }
    for (let i = 0; i < rules.DOTS; i++) {
      const p = this.dot(i), on = this.pick === i, r = on ? 17 + Math.sin(t * 9) * 2 : 14
      circle(ctx, p.x, p.y + 3, r)
      ctx.fillStyle = 'rgba(36,33,59,0.3)'
      ctx.fill()
      circle(ctx, p.x, p.y, r)
      ctx.fillStyle = on ? PLAYER_COLOR[s.turn] : C.white
      ctx.fill()
      ctx.lineWidth = 4
      ctx.strokeStyle = C.ink
      ctx.stroke()
    }
    const turn = this.locked ? -1 : s.turn, ly = (this.H - this.R) / 2
    this.drawTurnBar(ctx, turn)
    this.drawTurnText(ctx, turn, ly + 26)
    this.drawScore(ctx, this.score, ly - 22, 28)
  }

  dotAt(x, y) {
    for (let i = 0; i < rules.DOTS; i++) if (Math.hypot(this.dot(i).x - x, this.dot(i).y - y) < 38) return i
    return null
  }

  touchDown(id, x, y) {
    if (this.over || this.locked) return
    const i = this.dotAt(x, y)
    if (this.pick !== null && i !== null && i !== this.pick) return this.draw2(this.pick, i)
    this.pick = i
    this.hand = null
    if (i !== null) {
      sfx('tick')
      buzz(5)
    }
  }

  touchMove(id, x, y) { if (this.pick !== null) this.hand = { x, y } }

  touchUp(id, x, y) {
    this.hand = null
    const i = this.dotAt(x, y)
    if (this.pick !== null && i !== null && i !== this.pick) this.draw2(this.pick, i)
  }

  /** Draw the line between dots a and b, if it is still free. */
  draw2(a, b) {
    const e = rules.edge(a, b), s = this.s
    this.pick = null
    this.hand = null
    if (s.lines[e] !== -1) return buzz(6)
    this.s = rules.play(s, e)
    this.grow[e] = 0
    this.tween(this.grow, e, 1, 0.18)
    sfx('tap')
    buzz(8)
    if (this.s.lost === null) return
    const loser = this.s.lost, won = 1 - loser
    this.locked = true
    this.score[won]++
    this.after(0.2, () => {
      sfx('boom')
      this.shake(5)
      buzz(30)
      this.pop('Your triangle!', { players: [loser], size: 32, color: C.red, hold: 0.4 })
      this.pop('They closed one!', { players: [won], size: 32, color: C.yellow, hold: 0.4 })
      this.confetti(this.w / 2, this.midY, [PLAYER_COLOR[won], C.yellow, C.white], 14)
      if (this.score[won] >= WIN) return this.finish(won)
      this.after(1.6, () => {
        this.starter = 1 - this.starter
        this.s = rules.initial(this.starter)
        this.reset()
        this.pop('Next round', { size: 34, hold: 0.4 })
      })
    })
  }
}
