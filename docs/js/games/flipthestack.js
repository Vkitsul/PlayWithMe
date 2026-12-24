// Flip the Stack, the puzzle of sorting pancakes: tap a pancake and the spatula turns over that one with all that lie on it.
// The biggest has to end up at the bottom, the smallest on top. The same stacks for both. First to sort four.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, label, seg } from '../draw.js'

export const SIZES = [4, 5, 5, 6], TURN = 0.3
const HIGH = 42, FOOT = 92, PAINT = ['#FFE08A', '#FFD07A', '#F5BC68', '#E9A75A', '#D9924B', '#C57F3E']

/** Turns over everything from i upwards; the stack goes from the bottom to the top. */
export const flip = (s, i) => [...s.slice(0, i), ...s.slice(i).reverse()]
export const sorted = s => s.every((v, i) => !i || v < s[i - 1])

/** Neighbours in the stack (and the plate) that do not belong together: every flip mends one of them at most. */
export const breaks = s => [s.length, ...s].filter((v, i, all) => i < all.length - 1 && Math.abs(v - all[i + 1]) !== 1).length

/** A stack of n pancakes, 0 the smallest, that takes at least n - 1 flips. */
export function stack(n, random = Math.random) {
  for (;;) {
    const s = [...Array(n).keys()].map(i => [random(), i]).sort((a, b) => a[0] - b[0]).map(x => x[1])
    if (breaks(s) >= n - 1) return s
  }
}

export class FlipTheStack extends Scene {
  get hint() { return 'Tap a pancake to turn it over with all that lie on it · biggest at the bottom, smallest on top · first to sort four' }

  build() {
    this.all = SIZES.map(n => stack(n))
    this.p = PLAYERS.map(() => ({ k: 0, s: this.all[0], from: 0, t: -9 }))
  }

  drawStatic(ctx) { this.tabletop(ctx, 'cafe') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl), i = Math.round((l.y - FOOT) / HIGH)
    if (!this.live || this.over || this.time - me.t < TURN || i < 0 || i >= me.s.length - 1 || Math.abs(l.x - this.W / 2) > 140) return
    Object.assign(me, { s: flip(me.s, i), from: i, t: this.time })
    sfx('tap')
    buzz(6)
    if (!sorted(me.s)) return
    sfx('cheer')
    if (me.k === SIZES.length - 1) return this.finish(pl)
    this.pop('Breakfast!', { players: [pl], size: 32, color: PLAYER_COLOR[pl], hold: 0.1 })
    this.after(0.5, () => Object.assign(me, { k: me.k + 1, s: this.all[me.k + 1], t: -9 }))
    me.t = this.time + 0.3
  }

  /** A pancake seen from the side, its middle at y: golden top and foot, a pale edge, and butter and syrup on the topmost. */
  pancake(ctx, v, y, top) {
    const w = 84 + v * 34, h = HIGH - 4
    box(ctx, -w / 2, y - h / 2, w, h, PAINT[v], { stroke: C.ink, line: 4.5, r: 17 })
    box(ctx, -w / 2 + 6, y - 5, w - 12, 10, 'rgba(255,246,214,0.75)', { r: 5 })
    for (let k = 0; k < 2 + v; k++) box(ctx, -w / 2 + 16 + ((k * 47 + v * 13) % (w - 40)), y - (k % 2 ? -8 : 13), 9, 4, 'rgba(120,64,20,0.35)', { r: 2 })
    if (!top) return
    ctx.beginPath()
    ctx.moveTo(-w * 0.36, y - h / 2 + 1)
    for (const [k, d] of [[-0.36, 14], [-0.18, 7], [0, 20], [0.18, 9]]) { ctx.quadraticCurveTo(w * k, y - h / 2 + d + 6, w * (k + 0.09), y - h / 2 + d); ctx.quadraticCurveTo(w * (k + 0.17), y - h / 2 + 3, w * (k + 0.18), y - h / 2 + 3) }
    ctx.lineTo(w * 0.36, y - h / 2 + 1)
    ctx.closePath()
    ctx.fillStyle = '#B4561E'
    ctx.fill()
    box(ctx, -13, y - h / 2 - 11, 26, 13, '#FFF0A0', { stroke: C.ink, line: 3, r: 4 })
    for (const s of [-1, 1]) { const u = (this.time * 0.5 + (s + 1) * 0.25) % 1; ctx.beginPath(); ctx.arc(s * 18 + Math.sin(u * 8) * 5, y - h / 2 - 16 - u * 26, 5 + u * 5, 0, Math.PI * 2); ctx.fillStyle = `rgba(255,255,255,${0.45 * (1 - u)})`; ctx.fill() }
  }

  draw(ctx) {
    for (const pl of this.halves(ctx)) {
      const me = this.p[pl], a = this.angle(pl), n = me.s.length, turn = Math.max(0, Math.min(1, (this.time - me.t) / TURN)), pl0 = this.sp(this.W / 2, FOOT - 30, pl)
      this.facing(ctx, this.W / 2, FOOT - 30, pl, () => {
        ctx.beginPath()
        ctx.ellipse(0, 12, 160, 13, 0, 0, Math.PI * 2)
        ctx.fillStyle = 'rgba(36,33,59,0.2)'
        ctx.fill()
      })
      box(ctx, pl0.x - 150, pl0.y - 10, 300, 20, C.white, { stroke: C.ink, line: 5, r: 10 })
      box(ctx, pl0.x - 138, pl0.y - 3, 276, 5, '#BFE0F5', { r: 2 })
      // Those above the spatula go up and over in one piece, land and squash a little.
      const ease = turn * turn * (3 - 2 * turn), mid = (me.from + n - 1) / 2, land = this.time - me.t - TURN, squash = land > 0 && land < 0.4 ? Math.sin(land * 24) * Math.exp(-land * 9) * 0.12 : 0
      this.facing(ctx, this.W / 2, FOOT - 21, pl, () => { ctx.scale(1 + squash, 1 - squash); me.s.forEach((v, i) => { if (i < me.from || turn >= 1) this.pancake(ctx, v, -21 - i * HIGH, i === n - 1) }) })
      if (turn < 1) this.facing(ctx, this.W / 2, FOOT + mid * HIGH + Math.sin(ease * Math.PI) * 44, pl, () => {
        ctx.rotate(-(1 - ease) * Math.PI)
        // Before the turn the lowest of them lay on the spatula, so it goes over with them.
        const low = -((n - 1 - mid) * HIGH) - HIGH / 2 - 4
        seg(ctx, -60, low, 175, low, C.ink, 11)
        seg(ctx, -60, low, 110, low, '#C9CDD8', 6)
        seg(ctx, 110, low, 175, low, PLAYER_COLOR[pl], 7)
        me.s.forEach((v, i) => { if (i >= me.from) this.pancake(ctx, v, -(i - mid) * HIGH, false) })
      })
      const t = this.sp(this.W / 2, 30, pl)
      label(ctx, `Stack ${me.k + 1} of ${SIZES.length} · them ${this.p[1 - pl].k + 1}`, t.x, t.y, 18, { angle: a })
    }
  }
}
