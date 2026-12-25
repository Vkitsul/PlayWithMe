// Blob Spread (rules in rules/blobspread.js): split next door or leap two squares; blobs you touch change color.

import { buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box } from '../draw.js'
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

  /** A blob in a sweet's wrapper, the two ends twisted out to the sides. */
  piece(ctx, x, y, v, i) {
    const r = this.r * 0.8
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(this.angle(v) + Math.sin(this.time * 2 + i) * 0.06)
    for (const e of [-1, 1]) {
      ctx.beginPath()
      for (const [u, w] of [[0.75, 0], [1.5, -0.62], [1.34, -0.2], [1.55, 0.02], [1.34, 0.22], [1.5, 0.62]]) ctx.lineTo(e * u * r, w * r)
      ctx.closePath()
      ctx.lineJoin = 'round'
      ctx.fillStyle = v ? '#FFB3BE' : '#A9D4FF'
      ctx.fill()
      ctx.lineWidth = 2.5
      ctx.strokeStyle = C.ink
      ctx.stroke()
    }
    ctx.restore()
    blob(ctx, x, y, r, PLAYER_COLOR[v], { angle: this.angle(v), blink: (this.time + i * 0.37) % 4 > 3.88 })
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
