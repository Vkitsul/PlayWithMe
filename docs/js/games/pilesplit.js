// Pile Split (rules in rules/pilesplit.js): tap a pebble to split its heap there. Heaps must split unevenly.

import { C, disc, label } from '../draw.js'
import { TurnBoard } from './turnboard.js'
import * as rules from '../rules/pilesplit.js'

const { MAX } = rules, TALL = 10, tall = h => h > TALL

export class PileSplit extends TurnBoard {
  get rules() { return rules }
  get count() { return MAX * MAX }
  get slides() { return false }
  get hint() { return 'Tap a pebble to split its heap there, into two different sizes · no split left and you lose' }

  /** A heap too tall for one column of fat pebbles zigzags and takes the room of two; there is never more than one. */
  get gap() { return Math.min(54, (this.W - 20) / (this.s.piles.length + (this.s.piles.some(tall) ? 1 : 0))) }
  get peb() { return Math.min(34, this.gap * 0.94, (this.field.h - 300) / TALL) }
  get r() { return this.peb * 0.6 }

  /** Heaps stand side by side across the middle; spot p * MAX + k is the k-th pebble of heap p. */
  spot(i) {
    const p = Math.floor(i / MAX), k = i % MAX, h = this.s.piles[p] ?? 0
    return k < h ? this.at(p, k) : { x: -999, y: -999 }
  }

  at(p, k) {
    const { piles } = this.s, gap = this.gap, room = h => (tall(h) ? 2 : 1), all = piles.reduce((a, h) => a + room(h), 0)
    const before = piles.slice(0, p).reduce((a, h) => a + room(h), 0), zigzag = tall(piles[p])
    const x = this.w / 2 + (before + room(piles[p]) / 2 - all / 2) * gap, inside = k >= 0 && k < piles[p]
    return { x: x + (zigzag && inside ? (k % 2 ? 0.5 : -0.5) * this.peb : 0), y: this.midY + (piles[p] / 2 - k - 0.5) * this.peb * (zigzag ? 0.55 : 1) }
  }

  drawStatic(ctx) { this.tabletop(ctx, 'beach') }

  piece() {}

  draw(ctx) {
    this.s.piles.forEach((n, p) => {
      for (let k = 0; k < n; k++) {
        const q = this.spot(p * MAX + k)
        disc(ctx, q.x, q.y, this.peb * 0.46, ['#9AA5B1', '#B8A48A', '#8C9C88', '#C2B6A8'][(k + p) % 4], 2.5)
        disc(ctx, q.x - this.peb * 0.13, q.y - this.peb * 0.15, this.peb * 0.1, 'rgba(255,255,255,0.6)', 0, false)
      }
      const top = this.at(p, n), bottom = this.at(p, -1)
      for (const pl of [0, 1]) {
        const at = pl ? { x: top.x, y: top.y - 10 } : { x: bottom.x, y: bottom.y + 10 }
        label(ctx, String(n), at.x, at.y, 15, { angle: this.angle(pl), fill: n > 2 ? C.white : 'rgba(255,255,255,0.5)' })
      }
    })
    super.draw(ctx)
  }

  turnText() { return 'Split a heap' }
  status(pl) { return pl === this.s.turn ? `${rules.moves(this.s).length} ways to split` : null }
}
