// Goalkeeper: shots fly at your goal from the middle, curling as they come, the same shots at both goals. Drag to
// move your keeper along the line; the keeper can't teleport, so read the curl early. Twenty shots; most saves wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, disc, label } from '../draw.js'

export const SHOTS = 20, LINE = 70, GOAL = 300, SPEED = 480, REACH = 44

/** A shot: where it starts and ends across the pitch, how much it curls, and how long it flies. */
export const shot = (k, random = Math.random) => ({ x0: 100 + random() * 180, x1: 189 + (random() - 0.5) * (GOAL - 30), bend: (random() - 0.5) * 160, dur: Math.max(0.75, 1.5 - k * 0.035) })
/** Where a shot is at fraction f of its flight, in local coordinates; it reaches the keeper's line at f = 1. */
export const at = (s, f, top) => ({ x: s.x0 + (s.x1 - s.x0) * f + s.bend * Math.sin(Math.PI * f), y: top - (top - LINE) * f })

export class Goalkeeper extends Scene {
  get hint() { return 'Drag to move your keeper · shots curl, so move early · twenty shots, most saves wins' }

  build() {
    this.k = 0
    this.saves = [0, 0]
    this.keeper = [this.W / 2, this.W / 2]
    this.aim = [this.W / 2, this.W / 2]
    this.cur = null
    this.gap = 0.9
  }

  drawStatic(ctx) { this.ground(ctx, 'meadow') }

  touchDown(id, x, y, pl) { this.aim[pl] = this.lp(x, y, pl).x }
  touchMove(id, x, y, pl) { this.aim[pl] = this.lp(x, y, pl).x }

  tick(dt) {
    for (const pl of PLAYERS) {
      const d = this.aim[pl] - this.keeper[pl]
      this.keeper[pl] += Math.sign(d) * Math.min(Math.abs(d), SPEED * dt)
    }
    if (!this.cur) {
      if ((this.gap -= dt) > 0) return
      this.cur = { ...shot(this.k), t: 0, out: [null, null] }
      return sfx('shoot')
    }
    const s = this.cur
    s.t += dt
    if (s.t < s.dur) return
    const x = at(s, 1, this.H - 30).x
    for (const pl of PLAYERS) {
      const saved = Math.abs(x - this.keeper[pl]) < REACH
      if (saved) this.saves[pl]++
      this.pop(saved ? 'Save!' : 'Goal…', { players: [pl], size: 26, color: saved ? C.yellow : '#FFB3BB', hold: 0.2 })
    }
    sfx('thud')
    buzz(10)
    this.cur = null
    this.gap = 0.9
    if (++this.k >= SHOTS) {
      const [a, b] = this.saves
      this.finish(a === b ? null : a > b ? 0 : 1)
    }
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const a = this.angle(pl), g = this.sp(this.W / 2, 32, pl)
      ctx.save()
      ctx.translate(g.x, g.y)
      ctx.rotate(a)
      box(ctx, -GOAL / 2 - 6, -22, GOAL + 12, 34, 'rgba(255,255,255,0.35)', { stroke: C.white, line: 6, r: 4 })
      ctx.restore()
      const kp = this.sp(this.keeper[pl], LINE, pl)
      blob(ctx, kp.x, kp.y, 24, PLAYER_COLOR[pl], { angle: a })
      for (const side of [-1, 1]) {
        const h = this.sp(this.keeper[pl] + side * 30, LINE + 4, pl)
        disc(ctx, h.x, h.y, 9, '#FFFDF7', 2.5)
      }
      if (this.cur) {
        const b = at(this.cur, Math.min(1, this.cur.t / this.cur.dur), this.H - 30), p = this.sp(b.x, b.y, pl)
        disc(ctx, p.x, p.y, 12, '#FFFDF7', 3)
      }
      const t = this.sp(this.W / 2, 110, pl)
      label(ctx, `Shot ${Math.min(this.k + 1, SHOTS)} of ${SHOTS} · saves ${this.saves[pl]} – ${this.saves[1 - pl]}`, t.x, t.y, 15, { angle: a })
    }
  }
}
