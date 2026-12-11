// Gale (rules in rules/gale.js): draw bridges between your own dots. Blue links left to right, Red top to bottom.

import { C, PLAYER_COLOR, box, disc } from '../draw.js'
import { TurnBoard } from './turnboard.js'
import * as rules from '../rules/gale.js'

const { K, dot } = rules

export class Gale extends TurnBoard {
  get rules() { return rules }
  get count() { return K * K }
  get slides() { return false }
  get reach() { return this.cell * 0.75 }
  get hint() { return 'Tap between two of your dots to bridge them · a bridge blocks the one across it · Blue links left to right, Red top to bottom' }

  setup() {
    this.cell = Math.min((this.W - 30) / K, 34)
    this.r = this.cell * 0.5
  }

  spot(i) { return { x: this.w / 2 + ((i % K) - (K - 1) / 2) * this.cell, y: this.midY + (Math.floor(i / K) - (K - 1) / 2) * this.cell } }

  drawStatic(ctx) {
    this.tabletop(ctx, 'room')
    const s = K * this.cell + 16, k = this.cell
    box(ctx, this.w / 2 - s / 2, this.midY - s / 2, s, s, '#FFF4DE', { stroke: C.ink, line: 5, r: 16 })
    // Each player's goal edges in their colour.
    const e = s / 2 - 4
    box(ctx, this.w / 2 - e, this.midY - e + k, 6, 2 * e - 2 * k, PLAYER_COLOR[0], { r: 3 })
    box(ctx, this.w / 2 + e - 6, this.midY - e + k, 6, 2 * e - 2 * k, PLAYER_COLOR[0], { r: 3 })
    box(ctx, this.w / 2 - e + k, this.midY - e, 2 * e - 2 * k, 6, PLAYER_COLOR[1], { r: 3 })
    box(ctx, this.w / 2 - e + k, this.midY + e - 6, 2 * e - 2 * k, 6, PLAYER_COLOR[1], { r: 3 })
    for (let i = 0; i < K * K; i++) {
      const v = dot(i)
      if (v < 0) continue
      const p = this.spot(i)
      disc(ctx, p.x, p.y, this.cell * 0.24, PLAYER_COLOR[v], 2.5, false)
    }
  }

  /** A bridge: across the crossing between Blue's dots or Red's, whichever way that player's dots lie. */
  piece(ctx, x, y, v, i) {
    const r = Math.floor(i / K), across = (r % 2 === 1) === (v === 0), l = this.cell * 0.62, t = 9
    box(ctx, x - (across ? l : t / 2), y - (across ? t / 2 : l), across ? 2 * l : t, across ? t : 2 * l, PLAYER_COLOR[v], { stroke: C.ink, line: 2.5, r: 4 })
  }

  turnText() { return 'Build a bridge' }
}
