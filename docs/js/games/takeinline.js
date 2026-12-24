// Take in Line (rules in rules/takeinline.js): sweep the acorns you want with one finger.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, disc, label, seg } from '../draw.js'
import * as rules from '../rules/takeinline.js'

const { N } = rules, STEP = 78

export class TakeInLine extends Scene {
  get countdown() { return false }
  get hint() { return 'Sweep over acorns side by side in one row or column, as many as you like · whoever takes the last one loses' }

  build() {
    this.s = rules.initial(Math.random() < 0.5 ? 0 : 1)
    this.turn = this.s.turn
    this.sweep = null
  }

  spot(i) { return { x: this.w / 2 + ((i % N) - 1.5) * STEP, y: this.midY + (Math.floor(i / N) - 1.5) * STEP } }
  under(x, y) { return this.s.left.findIndex((_, i) => { const p = this.spot(i); return Math.max(Math.abs(p.x - x), Math.abs(p.y - y)) < STEP / 2 }) }

  drawStatic(ctx) { this.tabletop(ctx, 'picnic') }

  touchDown(id, x, y, pl) {
    // Either side of the table may be touched: the acorns lie across both halves.
    const i = this.under(x, y)
    if (!this.live || this.over || this.sweep || i < 0 || !this.s.left[i]) return
    this.sweep = { id, from: i, taken: [i] }
    sfx('tick')
  }

  touchMove(id, x, y) {
    if (this.sweep?.id !== id) return
    const i = this.under(x, y), line = i < 0 ? null : rules.run(this.sweep.from, i)
    if (!line?.every(k => this.s.left[k]) || line.length === this.sweep.taken.length) return
    this.sweep.taken = line
    sfx('tick')
    buzz(4)
  }

  touchUp(id, x, y) {
    if (this.sweep?.id !== id) return
    const { taken } = this.sweep
    this.sweep = null
    // Let go outside the square to think again.
    if (this.over || this.under(x, y) < 0) return
    this.rolled = taken.map((i, k) => ({ ...this.spot(i), pl: this.turn, t: this.time + k * 0.06 }))
    this.s = rules.play(this.s, taken)
    this.turn = this.s.turn
    sfx('pop')
    buzz(10)
    const won = rules.winner(this.s)
    if (won === null) return
    this.pop('The last one!', { players: PLAYERS, size: 32, color: C.yellow, hold: 0.8 })
    this.finish(won)
  }

  /** An acorn: a ridged nut in a scaly cap. */
  acorn(ctx, x, y, a = 0, size = 1) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(a)
    ctx.scale(size, size)
    ctx.beginPath()
    ctx.moveTo(-17, -4)
    ctx.bezierCurveTo(-19, 16, -6, 24, 0, 29)
    ctx.bezierCurveTo(6, 24, 19, 16, 17, -4)
    ctx.closePath()
    ctx.lineJoin = 'round'
    ctx.fillStyle = '#E09A55'
    ctx.fill()
    ctx.lineWidth = 4
    ctx.strokeStyle = C.ink
    ctx.stroke()
    ctx.beginPath()
    ctx.ellipse(-7, 8, 3.5, 9, 0.15, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(255,240,210,0.6)'
    ctx.fill()
    seg(ctx, 0, -17, 4, -27, C.ink, 7)
    seg(ctx, 0, -17, 4, -26, '#8A5A34', 2.5)
    ctx.beginPath()
    ctx.moveTo(-22, -3)
    ctx.bezierCurveTo(-22, -24, 22, -24, 22, -3)
    ctx.quadraticCurveTo(0, 4, -22, -3)
    ctx.closePath()
    ctx.fillStyle = '#8A5A34'
    ctx.fill()
    ctx.lineWidth = 4
    ctx.strokeStyle = C.ink
    ctx.stroke()
    for (const [u, v] of [[-12, -8], [-4, -7], [4, -7], [12, -8], [-8, -13], [0, -13], [8, -13]]) { ctx.beginPath(); ctx.arc(u, v, 3.4, 0.2, Math.PI - 0.2); ctx.lineWidth = 1.8; ctx.strokeStyle = 'rgba(36,20,10,0.55)'; ctx.stroke() }
    ctx.restore()
  }

  draw(ctx) {
    this.s.left.forEach((on, i) => {
      const p = this.spot(i), hot = this.sweep?.taken.includes(i)
      // Each one lies on an oak leaf.
      ctx.save()
      ctx.translate(p.x, p.y + 6)
      ctx.rotate(i * 1.7)
      ctx.beginPath()
      for (let k = 0; k <= 40; k++) { const a = (k / 40) * Math.PI * 2, r = 25 + 4.5 * Math.sin(a * 7); ctx.lineTo(Math.cos(a) * r * 1.12, Math.sin(a) * r * 0.72) }
      ctx.closePath()
      ctx.fillStyle = ['#E8863C', '#D9A53A', '#C9603A'][i % 3]
      ctx.globalAlpha = on ? 1 : 0.6
      ctx.fill()
      ctx.lineWidth = 3
      ctx.lineJoin = 'round'
      ctx.strokeStyle = C.ink
      ctx.stroke()
      seg(ctx, -24, 0, 26, 0, 'rgba(36,33,59,0.35)', 2)
      ctx.restore()
      if (!on) return
      if (hot) { disc(ctx, p.x, p.y, 35, PLAYER_COLOR[this.turn], 0, false); disc(ctx, p.x, p.y, 30, 'rgba(255,255,255,0.35)', 0, false) }
      this.acorn(ctx, p.x, p.y - (hot ? 7 : 0), hot ? Math.sin(this.time * 14 + i) * 0.14 : Math.sin(i * 5) * 0.12, 0.95)
    })
    // Taken acorns roll away to whoever swept them.
    for (const g of this.rolled ?? []) {
      const u = Math.max(0, (this.time - g.t) / 0.65), q = this.sp(this.W / 2, -40, g.pl)
      if (u < 1) this.acorn(ctx, g.x + (q.x - g.x) * u * u, g.y + (q.y - g.y) * u * u - Math.abs(Math.sin(u * Math.PI * 2)) * 16 * (1 - u), u * 9 * (g.x < this.w / 2 ? 1 : -1))
    }
    const n = this.s.left.filter(Boolean).length
    for (const pl of PLAYERS) {
      const t = this.sp(this.W / 2, 96, pl), u = this.sp(this.W / 2, 64, pl), mine = pl === this.turn
      if (!this.over) label(ctx, mine ? 'Sweep some acorns' : 'Waiting…', t.x, t.y, 23, { angle: this.angle(pl), alpha: mine ? 1 : 0.7 })
      label(ctx, `${n} left · the last one loses`, u.x, u.y, 17, { angle: this.angle(pl) })
    }
    this.drawTurnBar(ctx, this.over ? -1 : this.turn)
  }
}
