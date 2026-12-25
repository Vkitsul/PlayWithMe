// Exact Change: a price comes up; tap coins to drop them in your tray until it adds up exactly. Tap the tray to take
// the last coin back. First to pay the exact price scores; first to five.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, disc, label, shine } from '../draw.js'

export const COINS = [1, 2, 5, 10, 20, 50], GOAL = 5

const WARES = ['🧸', '🎈', '🍎', '🪁', '📕', '🧁', '🎁', '🌻', '🍦', '⚽']

export const price = (random = Math.random) => 11 + Math.floor(random() * 89)

export class ExactChange extends Scene {
  get hint() { return 'Tap coins to pay the exact price · tap your tray to take the last coin back · first to five' }

  build() {
    this.score = [0, 0]
    this.cost = price()
    this.ware = 0
    this.p = PLAYERS.map(() => ({ tray: [] }))
  }

  drawStatic(ctx) { this.tabletop(ctx, 'cafe') }

  coin(k) { return { x: this.W / 2 + (k - (COINS.length - 1) / 2) * 56, y: 80 } }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl)
    if (!this.live || this.over || this.wait) return
    if (Math.abs(l.y - 190) < 40 && Math.abs(l.x - this.W / 2) < 150) {
      if (me.tray.length) me.tray.pop()
      return sfx('tick')
    }
    const k = COINS.findIndex((_, j) => Math.hypot(this.coin(j).x - l.x, this.coin(j).y - l.y) < 27)
    if (k < 0) return
    me.tray.push({ v: COINS[k], k, t: this.time })
    const sum = me.tray.reduce((s, c) => s + c.v, 0)
    sfx(sum > this.cost ? 'thud' : 'tap')
    if (sum !== this.cost) return sum > this.cost && buzz(20)
    this.score[pl]++
    sfx('cheer')
    this.pop('Paid!', { players: [pl], size: 32, color: PLAYER_COLOR[pl], hold: 0.3 })
    if (this.score[pl] >= GOAL) return this.finish(pl)
    this.wait = true
    this.after(0.9, () => {
      this.wait = false
      this.cost = price()
      this.ware = (this.ware + 1 + Math.floor(Math.random() * 8)) % WARES.length
      for (const m of this.p) m.tray = []
    })
  }

  /** A coin with a milled edge; the small ones are copper. */
  money(ctx, x, y, r, v, a) {
    const gold = v >= 10
    disc(ctx, x, y + r * 0.16, r, gold ? '#C98A1E' : '#8F5530', 3, false)
    disc(ctx, x, y, r, gold ? '#FFC93D' : '#E0A060', 3, false)
    circle(ctx, x, y, r * 0.76)
    ctx.lineWidth = 1.8
    ctx.strokeStyle = gold ? '#D99A1F' : '#A9683A'
    ctx.stroke()
    shine(ctx, x, y, r * 0.9)
    label(ctx, String(v), x, y, r * 0.86, { angle: a, fill: C.ink, outline: null })
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), sum = me.tray.reduce((s, c) => s + c.v, 0)
      COINS.forEach((v, k) => {
        const p = this.sp(this.coin(k).x, this.coin(k).y, pl)
        this.money(ctx, p.x, p.y, 21 + (v >= 10 ? 3 : 0), v, a)
      })
      const tr = this.sp(this.W / 2, 190, pl)
      // A velvet tray with a brass rim; red when there is too much in it.
      box(ctx, tr.x - 154, tr.y - 32, 308, 76, 'rgba(36,33,59,0.35)', { r: 20 })
      box(ctx, tr.x - 154, tr.y - 38, 308, 76, '#D9A441', { stroke: C.ink, line: 4, r: 20 })
      box(ctx, tr.x - 144, tr.y - 29, 288, 58, sum > this.cost ? '#B23A52' : '#3E7D5C', { stroke: C.ink, line: 3, r: 14 })
      box(ctx, tr.x - 138, tr.y - 25, 276, 9, 'rgba(20,16,40,0.25)', { r: 5 })
      const gap = Math.min(38, 246 / Math.max(1, me.tray.length - 1))
      me.tray.forEach((c, k) => {
        // Tossed over from the row, spinning, then flat in the tray.
        const u = Math.min(1, (this.time - c.t) / 0.26), from = this.coin(c.k), x = this.W / 2 + (k - (me.tray.length - 1) / 2) * gap, p = this.sp(from.x + (x - from.x) * u, from.y + (190 - from.y) * u + Math.sin(u * Math.PI) * 40, pl)
        ctx.save()
        ctx.translate(p.x, p.y)
        ctx.scale(1, u < 1 ? Math.max(0.15, Math.abs(Math.cos(u * Math.PI * 3))) : 1)
        this.money(ctx, 0, 0, 18, c.v, a)
        ctx.restore()
      })
      // What is for sale, with its price tag on a string.
      this.facing(ctx, this.W / 2, 292, pl, () => {
        const hop = this.wait ? Math.abs(Math.sin(this.time * 10)) * 8 : 0
        label(ctx, WARES[this.ware], -66, -hop, 50, { outline: null })
        ctx.rotate(Math.sin(this.time * 2) * 0.03)
        ctx.beginPath()
        ctx.moveTo(-46, 6)
        ctx.quadraticCurveTo(-28, 16, -10, 0)
        ctx.lineWidth = 3
        ctx.strokeStyle = C.ink
        ctx.stroke()
        ctx.beginPath()
        for (const [x, y] of [[-22, 0], [-2, -24], [92, -24], [92, 24], [-2, 24]]) ctx.lineTo(x, y)
        ctx.closePath()
        ctx.lineJoin = 'round'
        ctx.fillStyle = C.yellow
        ctx.fill()
        ctx.lineWidth = 4
        ctx.stroke()
        disc(ctx, -8, 0, 5, C.white, 2.5, false)
        label(ctx, `Pay ${this.cost}`, 45, 1, 27, { fill: C.ink, outline: null })
      })
      const t = this.sp(this.W / 2, 246, pl)
      label(ctx, `In the tray: ${sum}${sum > this.cost ? ' · too much!' : ''}`, t.x, t.y, 16, { angle: a, fill: sum > this.cost ? '#FFB3BB' : C.white })
      const s = this.sp(this.W / 2, 22, pl)
      label(ctx, `${this.score[pl]} of ${GOAL} · them ${this.score[1 - pl]}`, s.x, s.y, 15, { angle: a })
    }
  }
}
