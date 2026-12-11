// Traffic Lights (rules in rules/trafficlights.js): green, then yellow, then red. Three in a row of one colour wins.

import { C, box, disc, shine } from '../draw.js'
import { TurnBoard } from './turnboard.js'
import * as rules from '../rules/trafficlights.js'

const { ROWS, COLS, GREEN } = rules, LIGHT = ['#3FBF5A', '#FFC93D', '#E0364F']

export class TrafficLights extends TurnBoard {
  get rules() { return rules }
  get count() { return ROWS * COLS }
  get slides() { return false }
  get hint() { return 'Put a green on an empty square, or turn a green yellow, or a yellow red · three in a row of one colour wins' }

  setup() {
    this.cell = Math.min((this.W - 40) / COLS, (this.field.h - 260) / ROWS, 84)
    this.r = this.cell * 0.36
  }

  spot(i) { return { x: this.w / 2 + ((i % COLS) - (COLS - 1) / 2) * this.cell, y: this.midY + (Math.floor(i / COLS) - (ROWS - 1) / 2) * this.cell } }

  drawStatic(ctx) {
    this.ground(ctx, 'city')
    const k = this.cell
    box(ctx, this.w / 2 - (COLS * k) / 2 - 12, this.midY - (ROWS * k) / 2 - 12, COLS * k + 24, ROWS * k + 24, '#3B3950', { stroke: C.ink, line: 5, r: 18 })
    for (let i = 0; i < ROWS * COLS; i++) {
      const p = this.spot(i)
      disc(ctx, p.x, p.y, this.r, '#24213B', 0, false)
    }
  }

  piece(ctx, x, y, v) {
    disc(ctx, x, y, this.r + 6, 'rgba(255,255,255,0.12)', 0, false)
    disc(ctx, x, y, this.r, LIGHT[v - GREEN], 3)
    shine(ctx, x, y, this.r)
  }

  played() {
    const l = rules.line(this.s.board)
    if (l) for (const i of l) {
      const p = this.spot(i)
      this.puff(p.x, p.y, C.white, 14, 6)
    }
  }

  turnText() { return 'Light one up' }
}
