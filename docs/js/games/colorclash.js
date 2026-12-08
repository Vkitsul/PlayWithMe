// Color Clash: a color name flashes up, printed in some color. Tap your half only when the ink matches the word.
// First right tap scores; a wrong tap costs a point and a short freeze. First to seven.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, label } from '../draw.js'

const GOAL = 7, FREEZE = 1
const INKS = [['RED', '#E8303F'], ['BLUE', '#2E7BE8'], ['GREEN', '#2FA34A'], ['YELLOW', '#F2B705'], ['PINK', '#F25FA8']]

export class ColorClash extends Scene {
  get hint() { return 'Tap only when the ink matches the word' }
  get crowd() { return [[44, this.W]] }

  build() {
    this.score = [0, 0]
    this.frozen = [0, 0]
    this.card = null
    this.round = 0
    this.wait = 0.8
  }

  drawStatic(ctx) { this.ground(ctx, 'stage') }

  deal() {
    this.round++
    const word = Math.floor(Math.random() * INKS.length), match = Math.random() < 0.42
    let ink = word
    while (!match && ink === word) ink = Math.floor(Math.random() * INKS.length)
    this.card = { word, ink, match, t0: this.time, life: Math.max(0.9, 1.7 - this.round * 0.03), taken: null }
    sfx('tick')
  }

  draw(ctx) {
    const t = this.time, c = this.card
    for (const pl of PLAYERS) {
      const p = this.sp(this.W / 2, this.H - 74, pl), a = this.angle(pl)
      ctx.save()
      ctx.translate(p.x, p.y)
      ctx.rotate(a)
      const pop = c ? Math.min(1, (t - c.t0) / 0.12) : 0
      box(ctx, -130, -46 + 5, 260, 92, C.ink, { r: 22 })
      box(ctx, -130, -46, 260, 92, c?.taken === pl ? '#FFF3C4' : C.cream, { stroke: C.ink, line: 4, r: 22 })
      if (c && c.taken === null) label(ctx, INKS[c.word][0], 0, 0, 46 * pop, { fill: INKS[c.ink][1], outline: null })
      else if (c) label(ctx, c.taken === pl ? 'Yours!' : 'Too slow', 0, 0, 30, { fill: c.taken === pl ? PLAYER_COLOR[pl] : '#9A95B0', outline: null })
      if (c && c.taken === null) {
        // A shrinking bar shows how long the word stays.
        const left = Math.max(0, 1 - (t - c.t0) / c.life)
        box(ctx, -110, 30, 220 * left, 7, 'rgba(36,33,59,0.35)', { r: 3.5 })
      }
      ctx.restore()
      if (this.frozen[pl] > 0) {
        const q = this.sp(this.W / 2, this.H * 0.35, pl)
        label(ctx, 'Frozen!', q.x, q.y, 30, { fill: '#8FD8FF', angle: a })
      }
    }
    this.drawScore(ctx, this.score, this.H * 0.36 + 60, 26)
  }

  touchDown(id, x, y, pl) {
    const c = this.card
    if (this.frozen[pl] > 0) return
    if (!c || c.taken !== null) return
    if (c.match) {
      c.taken = pl
      this.score[pl]++
      const p = this.sp(this.W / 2, this.H - 74, pl)
      this.confetti(p.x, p.y, [PLAYER_COLOR[pl], C.yellow, C.white], 14)
      buzz(20)
      this.wait = 0.9
      if (this.score[pl] >= GOAL) this.finish(pl)
      return
    }
    this.score[pl] = Math.max(0, this.score[pl] - 1)
    this.frozen[pl] = FREEZE
    this.shake(3)
    sfx('splat')
    buzz(30)
  }

  tick(dt) {
    for (const pl of PLAYERS) this.frozen[pl] -= dt
    const c = this.card
    if (c && c.taken === null && this.time - c.t0 > c.life) {
      this.card = null
      this.wait = 0.35 + Math.random() * 0.5
    }
    if (c?.taken !== null && c && this.time - c.t0 > c.life + 0.6) this.card = null
    if (!this.card) {
      this.wait -= dt
      if (this.wait <= 0) this.deal()
    }
  }
}
