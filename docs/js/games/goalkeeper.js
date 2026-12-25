// Goalkeeper: shots fly at your goal from the middle, curling as they come, the same shots at both goals. Drag to
// move your keeper along the line; the keeper can't teleport, so read the curl early. Twenty shots; most saves wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, disc, label, runner, seg } from '../draw.js'

export const SHOTS = 20, LINE = 70, GOAL = 300, SPEED = 480, REACH = 44, WEAVE = 10

/** A shot: where it starts and ends across the pitch, how much it curls, how much it weaves (only from the tenth on), and how long it flies. */
export const shot = (k, random = Math.random) => ({ x0: 100 + random() * 180, x1: 189 + (random() - 0.5) * (GOAL - 30), bend: (random() - 0.5) * 160, weave: k < WEAVE ? 0 : (random() - 0.5) * 110, dur: Math.max(0.75, 1.5 - k * 0.035) })
/** Where a shot is at fraction f of its flight, in local coordinates; it reaches the keeper's line at f = 1. */
export const at = (s, f, top) => ({ x: s.x0 + (s.x1 - s.x0) * f + s.bend * Math.sin(Math.PI * f) + (s.weave ?? 0) * Math.sin(2 * Math.PI * f), y: top - (top - LINE) * f })

export class Goalkeeper extends Scene {
  get hint() { return 'Drag to move your keeper · shots curl, later ones weave · twenty shots, most saves wins' }

  build() {
    this.k = 0
    this.saves = [0, 0]
    this.keeper = [this.W / 2, this.W / 2]
    this.aim = [this.W / 2, this.W / 2]
    this.cur = null
    this.gap = 0.9
  }

  drawStatic(ctx) {
    this.ground(ctx, 'meadow')
    const g = GOAL / 2 + 6, white = 'rgba(255,255,255,0.85)'
    for (const pl of PLAYERS) this.facing(ctx, this.W / 2, 0, pl, () => {
      // The boxes painted on the grass, and a goal with a net behind the line.
      box(ctx, -g - 14, -this.H + 60, 2 * g + 28, this.H - 100, null, { stroke: white, line: 4, r: 2 })
      circle(ctx, 0, -190, 5)
      ctx.fillStyle = C.white
      ctx.fill()
      box(ctx, -g, -46, 2 * g, 38, 'rgba(36,33,59,0.3)', { r: 4 })
      for (let x = -g + 10; x < g; x += 12) seg(ctx, x, -46, x, -8, 'rgba(255,255,255,0.55)', 1.5)
      for (let y = -40; y < -8; y += 10) seg(ctx, -g, y, g, y, 'rgba(255,255,255,0.55)', 1.5)
      for (const [w, col] of [[13, C.ink], [7, C.white]]) {
        seg(ctx, -g, -46, g, -46, col, w)
        for (const side of [-1, 1]) seg(ctx, side * g, -46, side * g, -8, col, w)
      }
    })
  }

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
    for (const pl of PLAYERS) this.facing(ctx, this.W / 2, 0, pl, () => {
      const kx = this.keeper[pl] - this.W / 2, move = this.aim[pl] - this.keeper[pl]
      runner(ctx, kx, -LINE, 25, PLAYER_COLOR[pl], { angle: Math.max(-0.35, Math.min(0.35, move / 120)), stride: Math.abs(move) > 4 ? this.time * 18 : 0 })
      for (const side of [-1, 1]) disc(ctx, kx + side * 34, -LINE - 8, 12, '#FFC93D', 3)
      if (this.cur) {
        const s = this.cur, f = Math.min(1, s.t / s.dur), far = this.H - 30
        for (let i = 5; i >= 0; i--) {
          const b = at(s, Math.max(0, f - i * 0.03), far), x = b.x - this.W / 2
          if (i) {
            circle(ctx, x, -b.y, 12 - i * 1.6)
            ctx.fillStyle = `rgba(255,255,255,${0.4 - i * 0.06})`
            ctx.fill()
            continue
          }
          disc(ctx, x, -b.y, 14, C.white, 3)
          ctx.save()
          ctx.translate(x, -b.y)
          ctx.rotate(this.time * 9)
          circle(ctx, 0, 0, 4.5)
          ctx.fillStyle = C.ink
          ctx.fill()
          for (let n = 0; n < 5; n++) {
            const a = (n * Math.PI * 2) / 5
            seg(ctx, Math.cos(a) * 5, Math.sin(a) * 5, Math.cos(a) * 11, Math.sin(a) * 11, C.ink, 2)
          }
          ctx.restore()
        }
      }
      label(ctx, `Shot ${Math.min(this.k + 1, SHOTS)} of ${SHOTS} · saves ${this.saves[pl]} – ${this.saves[1 - pl]}`, 0, 36 - this.H, 15)
    })
  }
}
