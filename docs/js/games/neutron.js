// Neutron (rules in rules/neutron.js): slide the neutron, then one of your pieces. Neutron on your home row wins.

import { C, PLAYER_COLOR, blob, box, disc, shine } from '../draw.js'
import { TurnBoard } from './turnboard.js'
import * as rules from '../rules/neutron.js'

const { N, NEUTRON } = rules

export class Neutron extends TurnBoard {
  get rules() { return rules }
  get count() { return N * N }
  get hint() { return 'Each turn: slide the neutron, then a piece, as far as they go · neutron on your own row wins' }

  setup() {
    this.cell = Math.min((this.W - 30) / N, (this.field.h - 280) / N, 72)
    this.r = this.cell * 0.38
  }

  spot(i) { return { x: this.w / 2 + ((i % N) - (N - 1) / 2) * this.cell, y: this.midY + ((N - 1) / 2 - Math.floor(i / N)) * this.cell } }

  drawStatic(ctx) {
    this.ground(ctx, 'space')
    const k = this.cell, a = this.spot((N - 1) * N)
    box(ctx, a.x - k / 2 - 8, a.y - k / 2 - 8, N * k + 16, N * k + 16, '#2A2850', { stroke: C.ink, line: 5, r: 14 })
    for (let i = 0; i < N * N; i++) {
      const p = this.spot(i), row = Math.floor(i / N)
      box(ctx, p.x - k / 2 + 3, p.y - k / 2 + 3, k - 6, k - 6, row === 0 ? '#3D5A9E' : row === N - 1 ? '#9E3D55' : '#3A3870', { r: 8 })
    }
  }

  piece(ctx, x, y, v, i) {
    const r = this.r
    if (v !== NEUTRON) {
      // A flying saucer, its pilot under the dome and lamps running round the rim.
      const bob = Math.sin(this.time * 2.4 + i * 1.3) * 2
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(this.angle(v))
      ctx.beginPath()
      ctx.ellipse(0, r * 0.95, r * 0.8, r * 0.18, 0, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(10,8,40,0.45)'
      ctx.fill()
      ctx.translate(0, bob)
      disc(ctx, 0, -r * 0.2, r * 0.74, '#BFE6FF', 3, false)
      ctx.restore()
      const up = v ? 1 : -1
      blob(ctx, x, y + up * (r * 0.22 - bob), r * 0.56, PLAYER_COLOR[v], { angle: this.angle(v), blink: (this.time + i * 0.37) % 4 > 3.88 })
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(this.angle(v))
      ctx.translate(0, bob)
      ctx.beginPath()
      ctx.ellipse(0, r * 0.38, r * 1.12, r * 0.42, 0, 0, Math.PI * 2)
      ctx.fillStyle = PLAYER_COLOR[v]
      ctx.fill()
      ctx.lineWidth = 3
      ctx.strokeStyle = C.ink
      ctx.stroke()
      for (let k = -2; k < 3; k++) disc(ctx, k * r * 0.4, r * (0.5 - k * k * 0.035), r * 0.11, Math.floor(this.time * 5 + k + i) % 3 ? '#FFFFFF' : C.yellow, 1.6, false)
      return ctx.restore()
    }
    // The neutron: a glowing core with two rings turning round it.
    disc(ctx, x, y, r * (1.05 + Math.sin(this.time * 5) * 0.07), 'rgba(255,214,74,0.3)', 0, false)
    disc(ctx, x, y, r * 0.55, C.yellow, 3, false)
    shine(ctx, x, y, r * 0.55)
    for (const e of [0, 1]) {
      const w = this.time * (e ? -0.8 : 0.8) + e * 1.6, u = this.time * 4 + e * 2
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(w)
      ctx.beginPath()
      ctx.ellipse(0, 0, r * 0.98, r * 0.36, 0, 0, Math.PI * 2)
      ctx.lineWidth = 2.2
      ctx.strokeStyle = '#FFF3B0'
      ctx.stroke()
      disc(ctx, Math.cos(u) * r * 0.98, Math.sin(u) * r * 0.36, r * 0.14, '#7FF0E0', 2, false)
      ctx.restore()
    }
  }

  turnText() { return this.s.phase === 'neutron' ? 'Slide the neutron' : 'Slide a piece' }
  status(pl) { return pl === this.s.turn ? (this.s.phase === 'neutron' ? 'Toward your own row!' : 'Then one of yours') : null }
}
