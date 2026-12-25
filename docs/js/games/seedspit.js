// Seed Spit: take turns spitting watermelon seeds across the lawn. Hold to puff up; the power swings up and down,
// so let go at the right moment. The farther the better, but past the far edge is out. Three spits each; the
// longest one wins. A breeze blows with or against the spit; it is the same for both in every round.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, disc, label, seg } from '../draw.js'

export const SPITS = 3
/** How far a spit of power p goes, in shares of the lawn, in a breeze from -1 (in the face) to 1 (from behind). */
export const reach = (p, wind) => p * 1.1 * (1 + wind * 0.14)
const SWING = 1.3, FLY = 1.15, START = 70

/** Power from 0 to 1 and back, `t` seconds into a held breath. */
export const power = t => 1 - Math.abs(((t / SWING) % 2) - 1)

/** Where a seed is after a share k of its flight: how far along, and how high. It lands, hops twice and rolls out. */
export function hop(k) {
  for (const [from, to, a, b, high] of [[0, 0.5, 0, 0.78, 1], [0.5, 0.72, 0.78, 0.92, 0.35], [0.72, 0.86, 0.92, 0.98, 0.12]]) if (k < to) { const u = (k - from) / (to - from); return { far: a + (b - a) * u, high: 4 * u * (1 - u) * high } }
  return { far: 0.98 + 0.02 * Math.min(1, (k - 0.86) / 0.14), high: 0 }
}

export class SeedSpit extends Scene {
  get countdown() { return false }
  get hint() { return 'Hold to puff up, let go to spit · far is good, off the edge is out' }

  build() {
    this.turn = Math.random() < 0.5 ? 0 : 1
    this.len = this.h - START * 2
    this.spits = [[], []]
    this.winds = Array.from({ length: SPITS }, () => Math.random() * 2 - 1)
    this.breath = null
    this.seed = null
  }

  /** The breeze of this round, seen from whoever spits. */
  get breeze() { return this.winds[Math.min(SPITS - 1, this.spits[this.turn].length)] }

  drawStatic(ctx) {
    this.ground(ctx, 'meadow')
    // The spitting lane: mown in stripes, chalked round, with a tape on either side for each player.
    const f = this.field, x = f.x + 62, w = f.w - 124, y = this.h / 2 - this.len / 2
    for (let k = 0; k < 8; k++) box(ctx, x, y + (this.len * k) / 8, w, this.len / 8, k % 2 ? 'rgba(255,255,255,0.16)' : 'rgba(40,120,50,0.12)')
    box(ctx, x, y, w, this.len, null, { stroke: 'rgba(255,255,255,0.8)', line: 4, r: 4 })
    for (const pl of PLAYERS) for (let k = 1; k < 8; k++) {
      const p = this.sp(80, START + (this.len * k) / 8, pl), s = pl ? -1 : 1
      seg(ctx, p.x - s * 16, p.y, p.x - s * (k % 2 ? 9 : 0), p.y, 'rgba(255,255,255,0.8)', 3)
      if (k % 2 === 0) label(ctx, `${Math.round((this.len * k) / 80)}`, p.x + s * 16, p.y, 15, { angle: this.angle(pl), alpha: 0.85 })
    }
    // Ripe melons lie along the lane.
    for (const [u, v, r] of [[26, 0.2, 21], [36, 0.12, 14], [f.w - 28, -0.2, 21], [f.w - 36, -0.12, 14], [24, 0.02, 17], [f.w - 25, -0.02, 17]]) this.melon(ctx, f.x + u, this.h / 2 + v * this.h, r)
  }

  melon(ctx, x, y, r) {
    disc(ctx, x + 3, y + r * 0.4, r, 'rgba(20,50,30,0.25)', 0, false)
    disc(ctx, x, y, r, '#5DBB63', 3.5, false)
    ctx.save()
    ctx.beginPath()
    ctx.arc(x, y, r - 1.5, 0, Math.PI * 2)
    ctx.clip()
    for (const k of [-0.75, -0.25, 0.25, 0.75]) {
      ctx.beginPath()
      ctx.ellipse(x, y, Math.abs(k) * r, r, 0, k < 0 ? Math.PI / 2 : -Math.PI / 2, k < 0 ? Math.PI * 1.5 : Math.PI / 2)
      ctx.lineWidth = r * 0.17
      ctx.strokeStyle = '#2F8246'
      ctx.stroke()
    }
    disc(ctx, x - r * 0.35, y - r * 0.4, r * 0.18, 'rgba(255,255,255,0.55)', 0, false)
    ctx.restore()
    seg(ctx, x, y - r, x + r * 0.25, y - r * 1.35, C.ink, 5)
  }

  touchDown(id, x, y, pl) {
    if (!this.live || this.over || this.seed || pl !== this.turn) return
    this.breath = { id, t0: this.time }
  }

  touchUp(id) {
    const b = this.breath
    if (!b || b.id !== id) return
    this.breath = null
    const pl = this.turn, d = reach(power(this.time - b.t0), this.breeze) * this.len
    this.seed = { pl, d, t0: this.time }
    this.blown = { pl, t: this.time }
    const m = this.sp(this.W / 2, 62, pl)
    this.puff(m.x, m.y, '#FFB3BB', 9, 6)
    for (const u of [0.5, 0.72]) this.after(FLY * u, () => { const q = this.sp(this.W / 2, START + d * hop(u).far, pl); this.puff(q.x, q.y, '#CDE8B5', 7, 3); sfx('tick') })
    sfx('shoot')
    buzz(8)
    this.after(FLY, () => this.land())
  }

  land() {
    const { pl, d } = this.seed, out = d > this.len
    this.seed = null
    this.spits[pl].push(out ? -1 : d)
    sfx(out ? 'splat' : 'pop')
    this.pop(out ? 'Out!' : `${Math.round(d / 10)} cm`, { players: PLAYERS, size: 30, color: out ? '#FFB3BB' : PLAYER_COLOR[pl], hold: 0.4 })
    if (this.spits.every(s => s.length >= SPITS)) {
      const [a, b] = this.spits.map(s => Math.max(0, ...s))
      return this.after(1, () => this.finish(a === b ? null : a > b ? 0 : 1))
    }
    this.turn = 1 - pl
  }

  draw(ctx) {
    // Dandelion fluff drifts along with the breeze.
    const wind = this.breeze * (this.turn ? 1 : -1), f = this.field
    this.drift = (this.drift ?? 0) + wind * 1.6
    for (let k = 0; k < 14; k++) {
      const x = f.x + ((k * 83) % f.w) + Math.sin(this.time * 1.3 + k) * 8, y = f.y + ((((k * 131 + this.drift * (0.8 + (k % 3) * 0.2)) % f.h) + f.h) % f.h)
      seg(ctx, x, y, x, y - wind * 9, 'rgba(255,255,255,0.7)', 1.5)
      for (let n = -2; n <= 2; n++) seg(ctx, x, y, x + n * 3, y + (Math.sign(wind) || 1) * (6 - Math.abs(n)), 'rgba(255,255,255,0.8)', 1.5)
    }
    // Every seed that landed, flagged in its spitter's color.
    for (const pl of PLAYERS) this.spits[pl].forEach((d, k) => {
      if (d < 0) return
      this.facing(ctx, this.W / 2 + (k - 1) * 30, START + d, pl, () => {
        box(ctx, -4, -6, 8, 12, '#2A2140', { r: 4 })
        seg(ctx, 0, -4, 0, -32, C.ink, 4)
        ctx.beginPath()
        for (const [x, y] of [[1, -33], [20, -26], [1, -18]]) ctx.lineTo(x, y)
        ctx.closePath()
        ctx.lineJoin = 'round'
        ctx.fillStyle = PLAYER_COLOR[pl]
        ctx.fill()
        ctx.lineWidth = 3
        ctx.strokeStyle = C.ink
        ctx.stroke()
      })
    })
    const s = this.seed
    if (s) {
      const k = Math.min(1, (this.time - s.t0) / FLY), at = q => { const h = hop(Math.max(0, q)); return { ...this.sp(this.W / 2, START + s.d * h.far, s.pl), up: h.high * 34 } }, p = at(k)
      ctx.beginPath()
      ctx.ellipse(p.x + p.up * 0.5, p.y + p.up * 0.7, 7, 9, 0, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(36,33,59,0.25)'
      ctx.fill()
      for (let q = 1; q < 6; q++) { const e = at(k - q * 0.012); disc(ctx, e.x, e.y, 6 - q, 'rgba(255,255,255,0.45)', 0, false) }
      ctx.save()
      ctx.translate(p.x, p.y)
      ctx.rotate(k * 26)
      const big = 1 + p.up / 22
      box(ctx, -5 * big, -7.5 * big, 10 * big, 15 * big, '#2A2140', { stroke: '#5B4F80', line: 2, r: 5 * big })
      ctx.restore()
    }
    for (const pl of PLAYERS) {
      const a = this.angle(pl), me = this.sp(this.W / 2, 30, pl), puff = this.breath && pl === this.turn ? power(this.time - this.breath.t0) : 0
      // Cheeks swell with the breath; the body jerks forward with the spit.
      const jerk = this.blown?.pl === pl ? Math.exp(-(this.time - this.blown.t) * 9) * 14 : 0, body = this.sp(this.W / 2, 30 - puff * 8 + jerk, pl)
      if (puff) for (const s of [-1, 1]) { const c = this.sp(this.W / 2 + s * (20 + puff * 9), 27, pl); disc(ctx, c.x, c.y, 9 + puff * 9 + (puff > 0.9 ? Math.sin(this.time * 50) : 0), PLAYER_COLOR[pl], 3, false) }
      blob(ctx, body.x, body.y, 26 + puff * 5, PLAYER_COLOR[pl], { angle: a, mood: puff || jerk > 2 ? 'wow' : 'happy' })
      // A slice of watermelon in hand.
      this.facing(ctx, this.W / 2 - 54, 34, pl, () => {
        ctx.rotate(0.25)
        for (const [r, fill, line] of [[25, '#4FB35A', 4], [19, '#E9F7C9', 0], [16, '#FF5A6B', 0]]) {
          ctx.beginPath()
          ctx.arc(0, -8, r, 0, Math.PI)
          ctx.closePath()
          ctx.fillStyle = fill
          ctx.fill()
          if (line) { ctx.lineWidth = line; ctx.strokeStyle = C.ink; ctx.lineJoin = 'round'; ctx.stroke() }
        }
        for (const [x, y] of [[-8, -3], [0, 1], [8, -3]]) box(ctx, x - 1.5, y - 2, 3, 5, C.ink, { r: 1.5 })
      })
      // The power meter beside the spitter, with the out zone marked.
      const g = this.sp(this.W - 26, 40, pl), top = this.sp(this.W - 26, 40 + 140, pl), y0 = Math.min(g.y, top.y)
      box(ctx, g.x - 8, y0, 16, 140, 'rgba(255,255,255,0.3)', { stroke: C.ink, line: 2, r: 8 })
      const edge = this.sp(this.W - 26, 40 + 140 / 1.1, pl)
      box(ctx, g.x - 8, Math.min(edge.y, top.y), 16, 140 - 140 / 1.1, '#FF5A6B', { r: 6 })
      if (puff) {
        const m = this.sp(this.W - 26, 40 + 140 * puff, pl)
        box(ctx, g.x - 13, m.y - 3, 26, 6, C.yellow, { stroke: C.ink, line: 2, r: 3 })
      }
      const best = Math.max(0, ...this.spits[pl]), t = this.sp(this.W / 2, 74, pl)
      if (pl === this.turn && !this.over && !s) {
        const b = this.breeze, u = this.sp(this.W / 2, 100, pl)
        label(ctx, Math.abs(b) < 0.15 ? 'No wind' : `${Math.abs(b) > 0.6 ? 'Strong wind' : 'Wind'} ${b > 0 ? 'behind you ▲' : 'in your face ▼'}`, u.x, u.y, 16, { angle: a, fill: C.yellow })
      }
      label(ctx, `Best ${Math.round(best / 10)} cm · ${SPITS - this.spits[pl].length} left`, t.x, t.y, 15, { angle: a, alpha: 0.85 })
    }
    const turn = this.over ? -1 : this.turn
    this.drawTurnBar(ctx, turn)
  }
}
