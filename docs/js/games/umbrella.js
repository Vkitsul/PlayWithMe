// Umbrella: your little blob wanders about in the rain; drag to hold the umbrella over it. The wind tilts the rain,
// so hold it upwind. The same rain, wind and wandering for both; the rain gets heavier. After 40 seconds the drier
// blob wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, label, runner, seg } from '../draw.js'

export const TIME = 40, FALL = 260, HEAD = 62, CANOPY = 150, WIDE = 44, BODY = 18

/** Where a drop dropped at x0 is at height y, with wind w (sideways speed per fall speed). */
export const dropX = (x0, top, y, w) => x0 + ((top - y) * w)

export class Umbrella extends Scene {
  get hint() { return 'Drag to hold the umbrella over your blob · the wind tilts the rain · the drier blob wins' }

  build() {
    this.drops = []
    this.wet = [0, 0]
    this.brolly = [this.W / 2, this.W / 2]
    this.aim = [this.W / 2, this.W / 2]
    this.swing = PLAYERS.map(() => ({ v: 0, a: 0, w: 0 }))
    this.spray = PLAYERS.map(() => [])
    this.walker = { x: this.W / 2, to: this.W / 2 }
    this.wind = 0
    this.windTo = 0
    this.spawn = 0
    this.t0 = null
  }

  drawStatic(ctx) {
    this.ground(ctx, 'meadow')
    this.vista(ctx, 48, false)
    // A grey day.
    for (const pl of PLAYERS) this.facing(ctx, 0, 0, pl, () => box(ctx, -this.field.x - 6, -this.H, this.w + 12, this.H - 48, 'rgba(92,104,140,0.5)'))
  }

  touchDown(id, x, y, pl) { this.aim[pl] = Math.max(30, Math.min(this.W - 30, this.lp(x, y, pl).x)) }
  touchMove(id, x, y, pl) { this.touchDown(id, x, y, pl) }

  tick(dt) {
    if (this.t0 === null) this.t0 = this.time
    const t = this.time - this.t0, top = this.H - 10
    if (t >= TIME) {
      const [a, b] = this.wet
      return this.finish(a === b ? null : a < b ? 0 : 1)
    }
    // The umbrella has weight: it follows the finger, and its canopy drags behind in the air.
    for (const pl of PLAYERS) {
      const s = this.swing[pl], was = this.brolly[pl]
      this.brolly[pl] += (this.aim[pl] - was) * Math.min(1, dt * 16)
      s.v = (this.brolly[pl] - was) / dt
      s.w += ((this.wind * 0.12 - Math.max(-0.5, Math.min(0.5, s.v * 0.0011)) - s.a) * 160 - s.w * 11) * dt
      s.a += s.w * dt
      for (const q of this.spray[pl]) (q.vy += 520 * dt), (q.x += q.vx * dt), (q.y += q.vy * dt), (q.t += dt)
      this.spray[pl] = this.spray[pl].filter(q => q.t < 0.45)
    }
    // The blob strolls to a new spot now and then; the wind turns now and then.
    const w = this.walker
    if (Math.abs(w.to - w.x) < 2) w.to = 40 + Math.random() * (this.W - 80)
    w.x += Math.sign(w.to - w.x) * Math.min(Math.abs(w.to - w.x), 45 * dt)
    if (Math.random() < dt / 4) this.windTo = (Math.random() - 0.5) * 1.6
    this.wind += (this.windTo - this.wind) * Math.min(1, dt)
    if ((this.spawn -= dt) <= 0) {
      this.spawn = Math.max(0.06, 0.3 - t * 0.006)
      // Drops start where they would land around the blob, give or take.
      const land = w.x + (Math.random() - 0.5) * 220
      this.drops.push({ x0: land - (top - HEAD) * this.wind, y: top, w: this.wind, hit: [false, false] })
    }
    let splash = false
    for (const d of this.drops) {
      const y0 = d.y
      d.y -= FALL * dt
      for (const pl of PLAYERS) {
        if (d.hit[pl]) continue
        // Through the canopy height: stopped if under the umbrella.
        if (y0 >= CANOPY && d.y < CANOPY && Math.abs(dropX(d.x0, top, CANOPY, d.w) - this.brolly[pl]) < WIDE) {
          d.hit[pl] = 'brolly'
          const off = dropX(d.x0, top, CANOPY, d.w) - this.brolly[pl]
          this.wash(pl, this.brolly[pl] + off, -CANOPY - Math.sqrt(Math.max(0, WIDE * WIDE - off * off)), off * 2.4)
        }
        else if (y0 >= HEAD && d.y < HEAD && Math.abs(dropX(d.x0, top, HEAD, d.w) - w.x) < BODY) {
          d.hit[pl] = 'blob'
          this.wet[pl]++
          splash = true
          this.wash(pl, w.x, -HEAD - 10, 0)
        }
      }
    }
    for (const d of this.drops) for (const pl of PLAYERS) if (!d.hit[pl] && d.y < 44) (d.hit[pl] = 'ground'), this.wash(pl, dropX(d.x0, top, 44, d.w), -44, 0)
    if (splash) sfx('splash')
    this.drops = this.drops.filter(d => d.y > 20)
  }

  /** A drop breaks into three little ones. */
  wash(pl, x, y, vx) { for (const k of [-1, 0, 1]) this.spray[pl].push({ x, y, vx: vx + k * 45, vy: -70 - Math.random() * 60, t: 0 }) }

  draw(ctx) {
    const top = this.H - 10
    for (const pl of this.halves(ctx)) this.facing(ctx, 0, 0, pl, () => {
      // The rain cloud over the middle.
      for (const [r, c] of [[34, '#7F8AA8'], [27, '#A9B3CB']]) for (let k = 0; k < 9; k++) { circle(ctx, k * 50 - 8 + Math.sin(this.time * 0.6 + k * 2) * 7, -this.H + (r < 30 ? -4 : 0), r + (k % 3) * 5); ctx.fillStyle = c; ctx.fill() }
      // Puddles grow as the rain goes on.
      const grown = Math.min(1, this.wet[pl] / 30)
      for (const [x, s] of [[70, 1], [this.W - 90, 0.8], [this.W / 2, 0.6]]) {
        ctx.beginPath()
        ctx.ellipse(x, -44, s * (16 + 34 * grown), s * (5 + 9 * grown), 0, 0, Math.PI * 2)
        ctx.fillStyle = 'rgba(124,196,240,0.75)'
        ctx.fill()
      }
      for (const d of this.drops) {
        if (d.hit[pl]) continue
        const x = dropX(d.x0, top, d.y, d.w)
        for (const [w, col] of [[7, C.ink], [4, '#8FD3FF']]) seg(ctx, x, -d.y, x - d.w * 14, -d.y - 14, col, w)
      }
      for (const q of this.spray[pl]) { circle(ctx, q.x, q.y, 3.4 * (1 - q.t / 0.5)); ctx.fillStyle = '#D5F0FF'; ctx.fill() }
      const soaked = this.wet[pl] > 10, u = this.brolly[pl]
      runner(ctx, this.walker.x, -46, 22, PLAYER_COLOR[pl], { stride: this.walker.x / 5, mood: soaked ? 'sad' : 'happy' })
      // The umbrella: ribs, a scalloped edge, a hooked handle.
      ctx.save()
      ctx.translate(u, -CANOPY)
      ctx.rotate(this.swing[pl].a)
      for (const [w, col] of [[8, C.ink], [3.5, C.white]]) {
        ctx.beginPath()
        ctx.moveTo(0, -4)
        ctx.lineTo(0, 66)
        ctx.arc(8, 66, 8, Math.PI, 0, true)
        ctx.lineWidth = w
        ctx.lineCap = 'round'
        ctx.strokeStyle = col
        ctx.stroke()
      }
      ctx.beginPath()
      ctx.arc(0, 0, WIDE, Math.PI, 0)
      for (let i = 0; i < 4; i++) ctx.quadraticCurveTo(WIDE - (i + 0.5) * (WIDE / 2), -9, WIDE - (i + 1) * (WIDE / 2), 0)
      ctx.closePath()
      ctx.lineJoin = 'round'
      ctx.fillStyle = PLAYER_COLOR[pl]
      ctx.fill()
      ctx.lineWidth = 4
      ctx.strokeStyle = C.ink
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(-WIDE / 2, 0)
      ctx.quadraticCurveTo(-WIDE / 2.2, -WIDE * 0.75, 0, -WIDE)
      ctx.quadraticCurveTo(WIDE / 2.2, -WIDE * 0.75, WIDE / 2, 0)
      ctx.lineWidth = 2.5
      ctx.stroke()
      circle(ctx, 0, -WIDE - 4, 4)
      ctx.fillStyle = C.ink
      ctx.fill()
      ctx.restore()
      const left = this.t0 === null ? TIME : Math.max(0, TIME - (this.time - this.t0))
      label(ctx, `Wet ${this.wet[pl]} · them ${this.wet[1 - pl]} · ${Math.ceil(left)} s`, this.W / 2, -18, 15)
    })
  }
}
