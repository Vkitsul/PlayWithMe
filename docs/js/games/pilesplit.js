// Pile Split (rules in rules/pilesplit.js): tap a pebble to split its heap there. Heaps must split unevenly.

import { C, PLAYER_COLOR, disc, label } from '../draw.js'
import { TurnBoard } from './turnboard.js'
import * as rules from '../rules/pilesplit.js'

const { MAX } = rules

export class PileSplit extends TurnBoard {
  get rules() { return rules }
  get count() { return MAX * MAX }
  get slides() { return false }
  get hint() { return 'Tap a pebble to split its heap there, into two different sizes · no split left and you lose' }

  setup() {
    this.peb = Math.min((this.field.h - 300) / MAX, 30)
    this.r = this.peb * 0.6
  }

  /** Heaps stand side by side across the middle; spot p * MAX + k is the k-th pebble of heap p. */
  spot(i) {
    const p = Math.floor(i / MAX), k = i % MAX, n = this.s.piles.length, h = this.s.piles[p] ?? 0
    const gap = Math.min(54, (this.W - 20) / Math.max(1, n))
    return { x: this.w / 2 + (p - (n - 1) / 2) * gap, y: this.midY + (h / 2 - k - 0.5) * this.peb }
  }

  drawStatic(ctx) { this.tabletop(ctx, 'beach') }

  piece() {}

  draw(ctx) {
    this.s.piles.forEach((n, p) => {
      for (let k = 0; k < n; k++) {
        const q = this.spot(p * MAX + k)
        disc(ctx, q.x, q.y, this.peb * 0.46, ['#9AA5B1', '#B8A48A', '#8C9C88', '#C2B6A8'][(k + p) % 4], 2.5)
      }
      const top = this.spot(p * MAX + n), bottom = this.spot(p * MAX - 1)
      for (const pl of [0, 1]) {
        const at = pl ? { x: top.x, y: top.y - 6 } : { x: bottom.x, y: bottom.y + 6 }
        label(ctx, String(n), at.x, at.y, 15, { angle: this.angle(pl), fill: n > 2 ? C.white : 'rgba(255,255,255,0.5)' })
      }
    })
    super.draw(ctx)
  }

  turnText() { return 'Split a heap' }
  status(pl) { return pl === this.s.turn ? `${rules.moves(this.s).length} ways to split` : null }
}
