// Pottery: the clay spins on your wheel. Touch its side to shape it: wherever your finger is closer to the middle,
// clay comes away (it never comes back). Match the dotted outline of the model pot as closely as you can before the
// wheel stops. Both shape the same pot; the closer match wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, disc, label, seg } from '../draw.js'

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
    this.p = PLAYERS.map(() => ({ pot: Array(SLICES).fill(1), touch: new Map(), chips: [] }))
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
      for (const c of me.chips) { c.vy += 900 * dt; c.x += c.vx * dt; c.y += c.vy * dt }
      me.chips = me.chips.filter(c => this.time - c.t < 0.7)
      for (const l of me.touch.values()) {
        const k = Math.round(((l.y - this.base) / this.tall) * (SLICES - 1)), reach = Math.max(MIN, Math.abs(l.x - this.W / 2) / this.wide)
        // The finger presses on its slice and, more gently, the ones beside it.
        for (let j = k - 2; j <= k + 2; j++) {
          if (j < 0 || j >= SLICES || me.pot[j] <= reach) continue
          const soft = 1 - Math.abs(j - k) * 0.3
          if (j === k && Math.random() < dt * 30) { const s = Math.sign(l.x - this.W / 2) || 1; me.chips.push({ x: s * me.pot[j] * this.wide, y: this.base - l.y, vx: s * (60 + Math.random() * 120), vy: -80 - Math.random() * 120, r: 2.5 + Math.random() * 3, t: this.time }) }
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
    for (const pl of this.halves(ctx)) {
      const me = this.p[pl], a = this.angle(pl), step = this.tall / (SLICES - 1), spin = t * 9
      this.facing(ctx, this.W / 2, this.base, pl, () => {
        // The wheel under the clay, seen a little from above; a chalk mark on it goes round.
        const W = this.wide + 14
        box(ctx, -16, 14, 32, 60, '#8A5A34', { stroke: C.ink, line: 4 })
        for (const [y, col] of [[20, '#6B4A3A'], [12, '#A8764F']]) { ctx.beginPath(); ctx.ellipse(0, y, W, 17, 0, 0, Math.PI * 2); ctx.fillStyle = col; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = C.ink; ctx.stroke() }
        for (const q of [0, 2.1, 4.2]) disc(ctx, Math.cos(spin + q) * (W - 12), 12 + Math.sin(spin + q) * 12, 3.5, '#F3DDAE', 0, false)
        // The clay as one smooth body.
        const side = (list, s) => list.map((r, k) => [s * r * this.wide, -k * step]), body = [...side(me.pot, -1), ...side(me.pot, 1).reverse()], top = me.pot[SLICES - 1] * this.wide, high = -(SLICES - 1) * step
        ctx.beginPath()
        for (const [x, y] of body) ctx.lineTo(x, y)
        ctx.lineTo(me.pot[0] * this.wide, 10)
        ctx.quadraticCurveTo(0, 22, -me.pot[0] * this.wide, 10)
        ctx.closePath()
        const g = ctx.createLinearGradient(-this.wide, 0, this.wide, 0)
        for (const [u, col] of [[0, '#8F4E2C'], [0.22, '#C9774A'], [0.38, '#F0AE82'], [0.55, '#D98A5B'], [1, '#7E4326']]) g.addColorStop(u, col)
        ctx.fillStyle = g
        ctx.lineJoin = 'round'
        ctx.lineWidth = 5
        ctx.strokeStyle = C.ink
        ctx.stroke()
        ctx.fill()
        ctx.save()
        ctx.clip()
        // Finger grooves wind upwards as it turns, and wet streaks run round.
        for (let k = 0; k < 16; k++) { const y = high - 10 + ((k * 21 + t * 26) % (this.tall + 30)); ctx.beginPath(); ctx.ellipse(0, y, this.wide, 10, 0, 0, Math.PI); ctx.lineWidth = 2.5; ctx.strokeStyle = 'rgba(80,36,14,0.22)'; ctx.stroke() }
        for (let k = 0; k < 9; k++) { const q = spin * 0.6 + k * 1.9, c = Math.cos(q); if (Math.sin(q) > 0) { const y = -((k * 37) % this.tall), r = me.pot[Math.min(SLICES - 1, Math.round(-y / step))] * this.wide; seg(ctx, c * r, y, c * r * 0.9 + 5, y + 2, `rgba(255,236,214,${0.5 * Math.sin(q)})`, 4) } }
        ctx.restore()
        // Its open mouth.
        ctx.beginPath()
        ctx.ellipse(0, high, top, 9, 0, 0, Math.PI * 2)
        ctx.fillStyle = '#E0986B'
        ctx.fill()
        ctx.lineWidth = 4
        ctx.stroke()
        ctx.beginPath()
        ctx.ellipse(0, high + 1, Math.max(4, top - 11), 5, 0, 0, Math.PI * 2)
        ctx.fillStyle = '#6E3A20'
        ctx.fill()
        // The model as a dotted line.
        ctx.setLineDash([2, 10])
        ctx.lineCap = 'round'
        for (const [w, col] of [[8, C.ink], [5, C.white]]) for (const s of [-1, 1]) { ctx.beginPath(); for (const [x, y] of side(this.goal, s)) ctx.lineTo(x, y); ctx.lineWidth = w; ctx.strokeStyle = col; ctx.stroke() }
        ctx.setLineDash([])
        for (const c of me.chips) { ctx.globalAlpha = Math.min(1, (0.7 - t + c.t) * 3); disc(ctx, c.x, c.y, c.r, '#D98A5B', 2, false); ctx.globalAlpha = 1 }
        // The potter's hands are where the fingers are.
        for (const l of me.touch.values()) blob(ctx, l.x - this.W / 2 + (l.x < this.W / 2 ? -24 : 24), this.base - l.y, 13, PLAYER_COLOR[pl], { look: { x: 0, y: this.base - l.y } })
      })
      const q = this.sp(this.W / 2, 28, pl), left = this.end === null ? TIME : Math.max(0, Math.ceil(this.end - t))
      label(ctx, `${match(me.pot, this.goal)}% match · ${left} s`, q.x, q.y, 18, { angle: a })
    }
  }
}
