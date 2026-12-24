// Factor Chain (rules in rules/factorchain.js). Tap a number that divides the last one taken, or that the last one
// divides; the numbers you may take glow and turn to face whoever is to move.

import { Scene, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, seg, shine } from '../draw.js'
import * as rules from '../rules/factorchain.js'

const COLS = 5, ROWS = rules.N / COLS

export class FactorChain extends Scene {
  get countdown() { return false }
  get hint() { return 'Take a factor or a multiple of the last number · nothing left to take and you lose' }

  build() {
    this.s = rules.initial(Math.random() < 0.5 ? 0 : 1)
    this.turn = this.s.turn
    this.taken = {}
    this.chain = []
    this.cell = Math.min((this.W - 30) / COLS, (this.field.h - 300) / ROWS)
  }

  at(n) { return { x: this.w / 2 + (((n - 1) % COLS) - (COLS - 1) / 2) * this.cell, y: this.midY + (Math.floor((n - 1) / COLS) - (ROWS - 1) / 2) * this.cell } }

  drawStatic(ctx) {
    this.tabletop(ctx, 'room')
    const w = COLS * this.cell + 20, h = ROWS * this.cell + 20
    box(ctx, this.w / 2 - w / 2, this.midY - h / 2, w, h, '#8A5230', { stroke: C.ink, line: 5, r: 20 })
    box(ctx, this.w / 2 - w / 2 + 8, this.midY - h / 2 + 8, w - 16, h - 16, '#2F6E5A', { stroke: 'rgba(36,33,59,0.5)', line: 3, r: 14 })
    // Old chalk that was wiped off.
    for (let k = 0; k < 7; k++) seg(ctx, this.w / 2 - w * 0.36 + k * w * 0.1, this.midY - h * 0.32 + ((k * 67) % 100) * h * 0.006, this.w / 2 - w * 0.26 + k * w * 0.1, this.midY - h * 0.36 + ((k * 67) % 100) * h * 0.006, 'rgba(255,255,255,0.05)', 18)
  }

  touchDown(id, x, y) {
    // The board spans both halves, so a tap anywhere on it counts for the player to move.
    if (!this.live || this.over) return
    const n = this.s.left.find(n => { const p = this.at(n); return Math.hypot(p.x - x, p.y - y) < this.cell / 2 })
    if (!n) return
    if (!rules.moves(this.s).includes(n)) {
      buzz(15)
      return sfx('tick')
    }
    this.taken[n] = this.s.turn
    this.chain.push({ n, t: this.time })
    this.s = rules.play(this.s, n)
    sfx('pop')
    buzz(6)
    const won = rules.winner(this.s)
    if (won !== null) return this.finish(won)
    this.turn = this.s.turn
  }

  draw(ctx) {
    const s = this.s, legal = this.over ? [] : rules.moves(s), a = this.angle(s.turn)
    // The chain itself, drawn in chalk from number to number; the newest link grows.
    this.chain.slice(1).forEach((c, k, all) => {
      const p = this.at(this.chain[k].n), q = this.at(c.n), u = Math.min(1, (this.time - c.t) / 0.3), fresh = k === all.length - 1
      seg(ctx, p.x, p.y, p.x + (q.x - p.x) * u, p.y + (q.y - p.y) * u, `rgba(255,255,255,${fresh ? 0.95 : Math.max(0.12, 0.5 - (all.length - k) * 0.08)})`, fresh ? 5 : 3)
    })
    for (let n = 1; n <= rules.N; n++) {
      const by = this.taken[n], can = legal.includes(n), born = this.chain.at(-1)?.n === n ? this.time - this.chain.at(-1).t : 9, big = 1 + Math.sin(born * 18) * Math.exp(-born * 6) * 0.35, spot = this.at(n), p = { x: spot.x, y: spot.y - (can ? 2 + Math.sin(this.time * 4 + n) * 2 : 0) }, r = this.cell * 0.4 * big
      if (n === s.last) disc(ctx, p.x, p.y, r + 5, C.yellow, 3, false)
      if (by !== undefined) ctx.globalAlpha = n === s.last ? 1 : 0.42
      disc(ctx, p.x, p.y, r, by !== undefined ? PLAYER_COLOR[by] : can ? '#FFF3D2' : '#7FA997', 3.5, can)
      if (can) shine(ctx, p.x, p.y, r)
      label(ctx, `${n}`, p.x, p.y, 21, can ? { angle: a, fill: C.ink, outline: null } : { angle: a })
      ctx.globalAlpha = 1
    }
    this.drawTurnText(ctx, s.turn, 60, s.last === null ? 'Start with an even number' : `A factor or multiple of ${s.last}`)
    this.drawTurnBar(ctx, this.over ? -1 : s.turn)
  }
}
