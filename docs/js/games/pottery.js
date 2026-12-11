// Pottery: the clay spins on your wheel. Touch its side to shape it: wherever your finger is closer to the middle,
// clay comes away (it never comes back). Match the dotted outline of the model pot as closely as you can before the
// wheel stops. Both shape the same pot; the closer match wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, label } from '../draw.js'

export const SLICES = 30, TIME = 25, MIN = 0.18, RATE = 3

/** The model pot: a radius (0..1) for each slice, from a couple of smooth waves. */
export function model(random = Math.random) {
  const a = 0.15 + random() * 0.15, f = 2 + random() * 3, ph = random() * 6, b = random() * 0.2
  return Array.from({ length: SLICES }, (_, k) => {
    const y = k / (SLICES - 1)
    return Math.max(0.3, Math.min(0.92, 0.62 + a * Math.sin(y * f + ph) - b * y))
  })
}

/** How well a pot matches the model, 0..100. */
export const match = (pot, goal) => Math.max(0, Math.round(100 - (pot.reduce((s, r, k) => s + Math.abs(r - goal[k]), 0) / pot.length) * 400))

export class Pottery extends Scene {
  get hint() { return 'Touch the side of the spinning clay to take clay away · match the dotted outline · 25 seconds, closest match wins' }

  build() {
    this.goal = model()
    this.p = PLAYERS.map(() => ({ pot: Array(SLICES).fill(1), touch: new Map() }))
    this.base = 100
    this.tall = Math.min(260, this.H - 150)
    this.wide = Math.min(this.W / 2 - 30, 140)
    this.end = null
  }

  drawStatic(ctx) { this.tabletop(ctx, 'tea') }

  touchDown(id, x, y, pl) { if (this.live) this.p[pl].touch.set(id, this.lp(x, y, pl)) }
  touchMove(id, x, y, pl) { if (this.p[pl].touch.has(id)) this.p[pl].touch.set(id, this.lp(x, y, pl)) }
  touchUp(id, x, y, pl) { this.p[pl].touch.delete(id) }

  tick(dt) {
    this.end ??= this.time + TIME
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      for (const l of me.touch.values()) {
        const k = Math.round(((l.y - this.base) / this.tall) * (SLICES - 1)), reach = Math.max(MIN, Math.abs(l.x - this.W / 2) / this.wide)
        // The finger presses on its slice and, more gently, the ones beside it.
        for (let j = k - 2; j <= k + 2; j++) {
          if (j < 0 || j >= SLICES || me.pot[j] <= reach) continue
          const soft = 1 - Math.abs(j - k) * 0.3
          me.pot[j] = Math.max(reach, me.pot[j] - RATE * soft * dt)
        }
      }
    }
    if (this.time >= this.end && !this.over) {
      const [a, b] = this.p.map(me => match(me.pot, this.goal))
      for (const pl of PLAYERS) this.pop(`${[a, b][pl]}% match`, { players: [pl], size: 34, color: PLAYER_COLOR[pl], hold: 1 })
      sfx('cheer')
      buzz(20)
      this.finish(a === b ? null : a > b ? 0 : 1)
    }
  }

  draw(ctx) {
    const t = this.time
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), step = this.tall / (SLICES - 1)
      const w = this.sp(this.W / 2, this.base - 14, pl)
      box(ctx, w.x - this.wide - 10, w.y - 8, 2 * this.wide + 20, 16, '#6B4A3A', { stroke: C.ink, line: 3, r: 8 })
      me.pot.forEach((r, k) => {
        const p = this.sp(this.W / 2, this.base + k * step, pl), hw = r * this.wide
        // Stripes slide across the clay so the wheel looks like it spins.
        box(ctx, p.x - hw, p.y - step / 2 - 0.5, 2 * hw, step + 1, (k + Math.floor(t * 8)) % 4 ? '#C9774A' : '#B86A3F', { r: 0 })
      })
      this.goal.forEach((r, k) => {
        if (k % 2) return
        for (const side of [-1, 1]) {
          const p = this.sp(this.W / 2 + side * r * this.wide, this.base + k * step, pl)
          box(ctx, p.x - 2.5, p.y - 2.5, 5, 5, C.white, { r: 2.5 })
        }
      })
      const q = this.sp(this.W / 2, 40, pl), left = this.end === null ? TIME : Math.max(0, Math.ceil(this.end - t))
      label(ctx, `${match(me.pot, this.goal)}% match · ${left} s`, q.x, q.y, 18, { angle: a })
    }
  }
}
