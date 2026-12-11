// Bobsled: race down your own icy track. Hold the left or right side to lean the sled that way and stay in the
// middle of the run as it winds; the walls slow you right down. Same track for both. First to the bottom wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, label } from '../draw.js'

export const FINISH = 6000, GRAVITY = 70, DRAG = 0.12, LEAN = 900, DAMP = 3, HALF = 70, SLED = 110

/** The winding of the track: how far its middle sits to the side at distance d. */
export const bend = (w, d) => w.reduce((s, [amp, len, ph]) => s + amp * Math.sin(d / len + ph), 0)

export class Bobsled extends Scene {
  get hint() { return 'Hold left or right to lean the sled · stay in the middle of the run · walls slow you down · first to the bottom' }

  build() {
    this.wind = [[60, 260 + Math.random() * 60, Math.random() * 6], [35, 120 + Math.random() * 40, Math.random() * 6], [20, 70 + Math.random() * 20, Math.random() * 6]]
    this.p = PLAYERS.map(() => ({ d: 0, v: 0, x: bend(this.wind, 0), vx: 0, held: new Map(), bump: -9 }))
  }

  drawStatic(ctx) { this.ground(ctx, 'snow') }

  touchDown(id, x, y, pl) { if (this.live) this.p[pl].held.set(id, this.lp(x, y, pl).x < this.W / 2 ? -1 : 1) }
  touchUp(id, x, y, pl) { this.p[pl].held.delete(id) }

  tick(dt) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], lean = [...me.held.values()].reduce((s, v) => s + v, 0)
      me.v += (GRAVITY - DRAG * me.v * me.v * 0.01) * dt
      me.vx += (Math.sign(lean) * LEAN - DAMP * me.vx) * dt
      me.x += me.vx * dt
      me.d += me.v * dt
      // Off the middle of the run: the walls.
      const off = me.x - bend(this.wind, me.d)
      if (Math.abs(off) > HALF) {
        me.x = bend(this.wind, me.d) + Math.sign(off) * HALF
        me.vx = -me.vx * 0.3
        if (this.time - me.bump > 0.3) {
          me.v *= 0.75
          me.bump = this.time
          sfx('thud')
          buzz(20)
        }
      }
      if (me.d >= FINISH && !this.over) {
        sfx('cheer')
        this.finish(pl)
      }
    }
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), c0 = bend(this.wind, me.d)
      // The run ahead, drawn as slices that follow its winding.
      for (let ly = 0; ly < this.H; ly += 12) {
        const d = me.d + ly - SLED, cx = this.W / 2 + bend(this.wind, d) - c0
        const p = this.sp(cx, ly, pl)
        box(ctx, p.x - HALF - 26, p.y - 7, 2 * HALF + 52, 14, '#BFE3F5', { r: 0 })
        box(ctx, p.x - HALF - 26, p.y - 7, 12, 14, '#7FB6D9', { r: 0 })
        box(ctx, p.x + HALF + 14, p.y - 7, 12, 14, '#7FB6D9', { r: 0 })
        if (Math.abs(d - FINISH) < 6) box(ctx, p.x - HALF - 14, p.y - 4, 2 * HALF + 28, 8, C.white, { stroke: C.ink, line: 2, r: 4 })
      }
      const s = this.sp(this.W / 2 + me.x - c0, SLED, pl)
      box(ctx, s.x - 16, s.y - 26, 32, 52, this.time - me.bump < 0.3 ? '#E0364F' : '#FFC93D', { stroke: C.ink, line: 3, r: 12 })
      blob(ctx, s.x, s.y, 13, PLAYER_COLOR[pl], { angle: a })
      const t = this.sp(this.W / 2, 30, pl), share = q => Math.min(100, Math.floor((q.d / FINISH) * 100))
      label(ctx, `${Math.round(me.v / 2)} km/h · ${share(me)}% · them ${share(this.p[1 - pl])}%`, t.x, t.y, 16, { angle: a })
    }
  }
}
