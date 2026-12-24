// Peg Duel (rules in rules/pegduel.js). Tap a peg, then the hole it should jump to.

import { Scene, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, disc, shine } from '../draw.js'
import * as rules from '../rules/pegduel.js'

const { N } = rules

export class PegDuel extends Scene {
  get countdown() { return false }
  get hint() { return 'Jump a peg over its neighbour and take it · no jump left and you lose' }

  build() {
    this.s = rules.initial(Math.random() < 0.5 ? 0 : 1)
    this.turn = this.s.turn
    this.pick = null
    this.cell = Math.min((this.W - 24) / N, (this.field.h - 300) / N)
  }

  at(i) { return { x: this.w / 2 + ((i % N) - (N - 1) / 2) * this.cell, y: this.midY + (Math.floor(i / N) - (N - 1) / 2) * this.cell } }

  drawStatic(ctx) {
    this.tabletop(ctx, 'picnic')
    const x = this.w / 2, y = this.midY, R = (N * this.cell) / 2 + 8
    disc(ctx, x, y + 8, R, 'rgba(36,33,59,0.3)', 0, false)
    disc(ctx, x, y, R, '#8A5230', 5, false)
    disc(ctx, x, y, R - 9, '#C98A4B', 3, false)
    ctx.save()
    ctx.beginPath()
    ctx.arc(x, y, R - 11, 0, Math.PI * 2)
    ctx.clip()
    for (let k = 1; k < 9; k++) { ctx.beginPath(); ctx.ellipse(x - R * 0.3, y + R * 0.2, k * R * 0.19, k * R * 0.13, 0.4, 0, Math.PI * 2); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(110,62,28,0.2)'; ctx.stroke() }
    ctx.restore()
    for (let i = 0; i < N * N; i++) if (rules.on(i)) { const p = this.at(i); disc(ctx, p.x, p.y + 1.5, this.cell * 0.25, 'rgba(255,224,170,0.6)', 0, false); disc(ctx, p.x, p.y, this.cell * 0.24, '#5C3820', 2, false) }
  }

  touchDown(id, x, y) {
    // The board spans both halves, so a tap anywhere on it counts for the player to move.
    if (!this.live || this.over) return
    const i = [...Array(N * N).keys()].find(j => rules.on(j) && Math.abs(this.at(j).x - x) < this.cell / 2 && Math.abs(this.at(j).y - y) < this.cell / 2)
    if (i === undefined) return
    const all = rules.moves(this.s), jump = all.find(m => m.from === this.pick && m.to === i)
    if (!jump) {
      this.pick = this.pick !== i && all.some(m => m.from === i) ? i : null
      return sfx('tick')
    }
    this.s = rules.play(this.s, jump)
    this.jump = { ...jump, t: this.time, pl: this.turn }
    this.pick = null
    const p = this.at(jump.over)
    this.puff(p.x, p.y, C.cream, 10, 6)
    sfx('pop')
    buzz(8)
    const won = rules.winner(this.s)
    if (won !== null) return this.finish(won)
    this.turn = this.s.turn
  }

  draw(ctx) {
    const s = this.s, all = rules.moves(s), k = this.cell
    s.pegs.forEach((peg, i) => {
      const p = this.at(i)
      const j = this.jump, u = j ? Math.min(1, (this.time - j.t) / 0.32) : 1
      if (peg) {
        // A turned peg: it hops over its neighbour, and rises a little under a finger.
        const hop = j && j.to === i && u < 1, f = hop ? this.at(j.from) : p, up = hop ? Math.sin(u * Math.PI) * 30 : i === this.pick ? 9 + Math.sin(this.time * 9) * 2 : 0
        const x = f.x + (p.x - f.x) * u, y = f.y + (p.y - f.y) * u, col = i === this.pick || hop ? PLAYER_COLOR[s.turn === (hop ? j.pl : s.turn) ? s.turn : j.pl] : all.some(m => m.from === i) ? '#FFD35C' : '#E8D3A8', land = j && j.to === i && u >= 1 ? Math.max(0, 1 - (this.time - j.t - 0.32) / 0.25) : 0, q = Math.sin(land * Math.PI) * 0.16
        disc(ctx, x + 2 + up * 0.2, y + 5 + up * 0.35, k * 0.33, 'rgba(50,26,10,0.32)', 0, false)
        ctx.save()
        ctx.translate(x, y - up)
        ctx.scale(1 + q, 1 - q)
        disc(ctx, 0, 0, k * 0.35, col, 4, false)
        disc(ctx, 0, -k * 0.05, k * 0.21, 'rgba(255,255,255,0.35)', 0, false)
        shine(ctx, 0, 0, k * 0.34)
        ctx.restore()
      }
      else if (all.some(m => m.from === this.pick && m.to === i)) disc(ctx, p.x, p.y, k * 0.26, PLAYER_COLOR[s.turn], 3, false)
    })
    // The peg that was jumped tumbles over to whoever took it.
    const j = this.jump, u = j ? (this.time - j.t - 0.16) / 0.5 : 1
    if (u > 0 && u < 1) {
      const p = this.at(j.over), q = this.sp(this.W / 2 + 70, 40, j.pl), e = u * u
      ctx.globalAlpha = Math.min(1, (1 - u) * 4)
      disc(ctx, p.x + (q.x - p.x) * e, p.y + (q.y - p.y) * e - Math.sin(u * Math.PI) * 40, k * 0.34 * (1 + Math.sin(u * Math.PI) * 0.3), '#E8D3A8', 4, false)
      ctx.globalAlpha = 1
    }
    this.drawTurnText(ctx, s.turn, 60, `${all.length} jump${all.length === 1 ? '' : 's'} on the board`)
    this.drawTurnBar(ctx, this.over ? -1 : s.turn)
  }
}
