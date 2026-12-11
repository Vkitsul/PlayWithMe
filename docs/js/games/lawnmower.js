// Lawn Mower: your mower drives on its own; touch where you want it to head and it turns that way. Mow as much of the
// lawn as you can in 45 seconds, but steer round the flowerbeds: bump one and the mower stalls. Same lawn and beds
// for both; the bigger share mowed wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label } from '../draw.js'

export const TIME = 45, SPEED = 125, TURN = 3.6, BLADE = 19, STALL = 1, CELL = 18
export const X0 = 20, Y0 = 50, COLS = 19, ROWS = 18

/** Three flowerbeds, the same for both, kept off the starting corner. */
export const beds = (random = Math.random) => Array.from({ length: 3 }, (_, k) => ({ x: 80 + random() * 220, y: 130 + k * 85 + random() * 30, r: 22 + random() * 10 }))

/** The heading that turns from `h` towards `want` by at most `max`. */
export function steer(h, want, max) {
  const d = Math.atan2(Math.sin(want - h), Math.cos(want - h))
  return h + Math.max(-max, Math.min(max, d))
}

export class LawnMower extends Scene {
  get hint() { return 'Touch where to head and the mower turns that way · mow the most · mind the flowerbeds' }

  build() {
    this.beds = beds()
    this.m = PLAYERS.map(() => ({ x: X0 + 20, y: Y0 + 20, h: 0, aim: null, stall: 0, cut: new Uint8Array(COLS * ROWS), n: 0 }))
    this.t0 = null
  }

  drawStatic(ctx) { this.ground(ctx, 'meadow') }

  touchDown(id, x, y, pl) { this.m[pl].aim = this.lp(x, y, pl) }
  touchMove(id, x, y, pl) { this.m[pl].aim = this.lp(x, y, pl) }
  touchUp(id, x, y, pl) { this.m[pl].aim = null }

  tick(dt) {
    if (this.t0 === null) this.t0 = this.time
    if (this.time - this.t0 >= TIME) {
      const [a, b] = this.m.map(m => m.n)
      return this.finish(a === b ? null : a > b ? 0 : 1)
    }
    const W = X0 + COLS * CELL, H = Y0 + ROWS * CELL
    for (const m of this.m) {
      if (m.stall > 0) { m.stall -= dt; continue }
      if (m.aim) m.h = steer(m.h, Math.atan2(m.aim.y - m.y, m.aim.x - m.x), TURN * dt)
      let x = m.x + Math.cos(m.h) * SPEED * dt, y = m.y + Math.sin(m.h) * SPEED * dt
      // The lawn's edge turns you round; a flowerbed stops you.
      if (x < X0 + 8 || x > W - 8) { m.h = Math.PI - m.h; x = m.x }
      if (y < Y0 + 8 || y > H - 8) { m.h = -m.h; y = m.y }
      if (this.beds.some(b => Math.hypot(b.x - x, b.y - y) < b.r + 10)) {
        m.stall = STALL
        m.h += Math.PI
        sfx('thud')
        buzz(20)
        continue
      }
      m.x = x
      m.y = y
      for (let c = Math.floor((x - BLADE - X0) / CELL); c <= Math.floor((x + BLADE - X0) / CELL); c++)
        for (let r = Math.floor((y - BLADE - Y0) / CELL); r <= Math.floor((y + BLADE - Y0) / CELL); r++) {
          if (c < 0 || r < 0 || c >= COLS || r >= ROWS) continue
          const k = r * COLS + c
          if (m.cut[k] || Math.hypot(X0 + (c + 0.5) * CELL - x, Y0 + (r + 0.5) * CELL - y) > BLADE + 4) continue
          m.cut[k] = 1
          m.n++
        }
    }
  }

  /** How much of the mowable lawn is mown, 0–100; cells under a flowerbed don't count against you. */
  share(m) {
    const total = (this.free ??= [...Array(COLS * ROWS).keys()].filter(k => !this.beds.some(b => Math.hypot(b.x - (X0 + ((k % COLS) + 0.5) * CELL), b.y - (Y0 + (Math.floor(k / COLS) + 0.5) * CELL)) < b.r)).length)
    return Math.min(100, Math.round((100 * m.n) / total))
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const m = this.m[pl], a = this.angle(pl)
      for (let k = 0; k < COLS * ROWS; k++) {
        const p = this.sp(X0 + ((k % COLS) + 0.5) * CELL, Y0 + (Math.floor(k / COLS) + 0.5) * CELL, pl)
        box(ctx, p.x - CELL / 2, p.y - CELL / 2, CELL, CELL, m.cut[k] ? '#B8E08F' : '#4E9A3E', {})
      }
      for (const b of this.beds) {
        const p = this.sp(b.x, b.y, pl)
        disc(ctx, p.x, p.y, b.r, '#8A5A2B', 3)
        for (let f = 0; f < 5; f++) disc(ctx, p.x + Math.cos(f * 1.26) * b.r * 0.5, p.y + Math.sin(f * 1.26) * b.r * 0.5, 6, ['#E0364F', '#FFC93D', '#B98CFF'][f % 3], 1.5)
      }
      const p = this.sp(m.x, m.y, pl)
      ctx.save()
      ctx.translate(p.x, p.y)
      // Local y runs the other way to the screen's, so the heading flips.
      ctx.rotate(a - m.h)
      box(ctx, -15, -12, 30, 24, m.stall > 0 ? '#9A9AA8' : PLAYER_COLOR[pl], { stroke: C.ink, line: 3, r: 6 })
      ctx.restore()
      const left = this.t0 === null ? TIME : Math.max(0, TIME - (this.time - this.t0)), t = this.sp(this.W / 2, 22, pl)
      label(ctx, `Mown ${this.share(m)}% · them ${this.share(this.m[1 - pl])}% · ${Math.ceil(left)} s`, t.x, t.y, 15, { angle: a })
    }
  }
}
