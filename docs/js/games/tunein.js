// Tune In: a wave is on the air, yours is off. Slide a finger over the pad: sideways for how close the waves are, up for how
// high. Hold yours on top of it for a moment and the next station comes. The same stations for both. First to six.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label } from '../draw.js'

export const GOAL = 6, HOLD = 0.5
const PAD = { x: 34, y: 62, w: 310, h: 120 }, SCREEN = { x: 24, y: 206, w: 330, h: 150 }

/** Where on the pad the stations are: [0..1, 0..1], each one well away from the last. */
export function stations(n, random = Math.random) {
  const all = [[0.5, 0.5]]
  while (all.length <= n) {
    const s = [0.04 + random() * 0.92, 0.08 + random() * 0.84], [a, b] = all.at(-1)
    if (Math.hypot(s[0] - a, s[1] - b) > 0.35) all.push(s)
  }
  return all.slice(1)
}

export const matches = ([a, b], [c, d]) => Math.abs(a - c) < 0.035 && Math.abs(b - d) < 0.09

export class TuneIn extends Scene {
  get hint() { return 'Slide on the pad: sideways for closer waves, up for higher ones · hold it on the dotted wave · first to six' }

  build() {
    this.all = stations(GOAL)
    this.p = PLAYERS.map(() => ({ k: 0, at: [0.5, 0.5], id: null, t: 0 }))
  }

  drawStatic(ctx) { this.ground(ctx, 'lab') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl)
    if (me.id !== null || l.y < PAD.y - 12 || l.y > PAD.y + PAD.h + 12) return
    me.id = id
    this.touchMove(id, x, y, pl)
  }

  touchMove(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl)
    if (me.id === id) me.at = [(l.x - PAD.x) / PAD.w, (l.y - PAD.y) / PAD.h].map(v => Math.max(0, Math.min(1, v)))
  }

  touchUp(id, x, y, pl) { if (this.p[pl].id === id) this.p[pl].id = null }

  tick(dt) {
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      if (this.over) return
      me.t = matches(me.at, this.all[me.k]) ? me.t + dt : 0
      if (me.t < HOLD) continue
      me.t = 0
      buzz(10)
      sfx('pop')
      if (me.k === GOAL - 1) return this.finish(pl)
      me.k++
      this.pop('Got it!', { players: [pl], size: 30, color: PLAYER_COLOR[pl], hold: 0.1 })
    }
  }

  /** The wave for a place on the pad, in pl's screen. */
  wave(ctx, [f, h], pl, color, width, dash = []) {
    ctx.beginPath()
    for (let i = 0; i <= 80; i++) {
      const u = i / 80, p = this.sp(SCREEN.x + 8 + u * (SCREEN.w - 16), SCREEN.y + SCREEN.h / 2 + Math.sin(u * Math.PI * 2 * (1.2 + f * 4)) * (8 + h * 56), pl)
      ctx[i ? 'lineTo' : 'moveTo'](p.x, p.y)
    }
    ctx.setLineDash(dash)
    ctx.lineWidth = width
    ctx.strokeStyle = color
    ctx.stroke()
    ctx.setLineDash([])
  }

  draw(ctx) {
    const rect = (r, pl, fill) => { const a = this.sp(r.x, r.y, pl), b = this.sp(r.x + r.w, r.y + r.h, pl); box(ctx, Math.min(a.x, b.x), Math.min(a.y, b.y), r.w, r.h, fill, { stroke: C.ink, line: 5, r: 18 }) }
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), t = this.sp(this.W / 2, 30, pl), d = this.sp(PAD.x + me.at[0] * PAD.w, PAD.y + me.at[1] * PAD.h, pl), m = this.sp(this.W / 2, PAD.y + PAD.h / 2, pl)
      rect(SCREEN, pl, '#16324A')
      rect(PAD, pl, '#EAF3FA')
      if (this.live || this.over) this.wave(ctx, this.all[me.k], pl, 'rgba(255,255,255,0.85)', 4, [3, 9])
      this.wave(ctx, me.at, pl, me.t ? C.yellow : PLAYER_COLOR[pl], 5)
      if (me.id === null) label(ctx, 'Slide here', m.x, m.y + (pl ? -34 : 34), 18, { angle: a, alpha: 0.6 })
      disc(ctx, d.x, d.y, 17, me.t ? C.yellow : PLAYER_COLOR[pl], 5)
      label(ctx, `Station ${me.k + 1} of ${GOAL} · them ${this.p[1 - pl].k + 1}`, t.x, t.y, 18, { angle: a })
    }
  }
}
