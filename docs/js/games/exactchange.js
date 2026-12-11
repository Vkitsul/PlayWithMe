// Exact Change: a price comes up; tap coins to drop them in your tray until it adds up exactly. Tap the tray to take
// the last coin back. First to pay the exact price scores; first to five.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label } from '../draw.js'

export const COINS = [1, 2, 5, 10, 20, 50], GOAL = 5

export const price = (random = Math.random) => 11 + Math.floor(random() * 89)

export class ExactChange extends Scene {
  get hint() { return 'Tap coins to pay the exact price · tap your tray to take the last coin back · first to five' }

  build() {
    this.score = [0, 0]
    this.cost = price()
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
    me.tray.push(COINS[k])
    const sum = me.tray.reduce((s, v) => s + v, 0)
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
      for (const m of this.p) m.tray = []
    })
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), sum = me.tray.reduce((s, v) => s + v, 0)
      COINS.forEach((v, k) => {
        const p = this.sp(this.coin(k).x, this.coin(k).y, pl)
        disc(ctx, p.x, p.y, 20 + (v >= 10 ? 4 : 0), v >= 10 ? '#FFC93D' : '#E0A060', 3)
        label(ctx, String(v), p.x, p.y, 16, { angle: a, fill: C.ink, outline: null })
      })
      const tr = this.sp(this.W / 2, 190, pl)
      box(ctx, tr.x - 150, tr.y - 34, 300, 68, 'rgba(36,33,59,0.35)', { stroke: C.ink, line: 3, r: 16 })
      me.tray.slice(-9).forEach((v, k) => {
        const p = this.sp(this.W / 2 - 128 + k * 32, 190, pl)
        disc(ctx, p.x, p.y, 13, v >= 10 ? '#FFC93D' : '#E0A060', 2, false)
        label(ctx, String(v), p.x, p.y, 11, { angle: a, fill: C.ink, outline: null })
      })
      const pr = this.sp(this.W / 2, 290, pl)
      label(ctx, `Pay ${this.cost}`, pr.x, pr.y, 34, { angle: a, fill: C.yellow })
      const t = this.sp(this.W / 2, 250, pl)
      label(ctx, `In the tray: ${sum}${sum > this.cost ? ' · too much!' : ''}`, t.x, t.y, 16, { angle: a, fill: sum > this.cost ? '#FFB3BB' : C.white })
      const s = this.sp(this.W / 2, 22, pl)
      label(ctx, `${this.score[pl]} of ${GOAL} · them ${this.score[1 - pl]}`, s.x, s.y, 15, { angle: a })
    }
  }
}
