// Blob Spread (rules in rules/blobspread.js): split next door or leap two squares; blobs you touch change color.

import { buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box } from '../draw.js'
import { TurnBoard } from './turnboard.js'
import * as rules from '../rules/blobspread.js'

const { N } = rules

export class BlobSpread extends TurnBoard {
  get rules() { return rules }
  get count() { return N * N }
  get slides() { return false }
  get hint() { return 'Pick a blob: split next door or leap two squares · touching blobs turn your color' }

  setup() {
    this.g = Math.min((this.W - 24) / N, (this.field.h - 250) / N)
    this.r = this.g * 0.4
  }

  spot(i) { return { x: this.w / 2 + ((i % N) - (N - 1) / 2) * this.g, y: this.midY + ((N - 1) / 2 - Math.floor(i / N)) * this.g } }

  drawStatic(ctx) {
    this.ground(ctx, 'candy')
    const a = this.spot((N - 1) * N), g = this.g
    box(ctx, a.x - g / 2 - 8, a.y - g / 2 - 8, N * g + 16, N * g + 16, '#FFF0F6', { stroke: C.ink, line: 5, r: 16 })
    for (let i = 0; i < N * N; i++) {
      const p = this.spot(i)
      box(ctx, p.x - g / 2 + 2, p.y - g / 2 + 2, g - 4, g - 4, (i + Math.floor(i / N)) % 2 ? '#FFD6E8' : '#FFE6F1', { r: 6 })
    }
  }

  played(m, pl, before) {
    let flips = 0
    this.s.board.forEach((v, i) => {
      if (before.board[i] === 1 - pl && v === pl) {
        flips++
        const p = this.spot(i)
        this.puff(p.x, p.y, PLAYER_COLOR[pl], 6, 4)
      }
    })
    if (flips) {
      sfx('pop')
      buzz(10 + flips * 3)
    }
  }

  turnText() { return this.pick === null ? 'Pick a blob' : 'Next door splits, two away leaps' }
  status(pl) { return `${rules.count(this.s, pl)} blobs` }
}
