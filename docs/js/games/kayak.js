// Kayak Slalom: paddle with taps on the left and right of your half. Each stroke pushes you on and turns you away from
// that side, so alternate to go straight; it glides on where it points. Steer round the rocks, and pass between the
// poles of every gate; a missed gate adds three seconds.
// Both run the same course; the lower time wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, boat, box, circle, disc, label, seg } from '../draw.js'

export const GATES = 20, GAP = 80, SPACING = 300, STROKE = 55, TURN = 0.62, DRAG = 0.8, SLIDE = 2.6, STONE = 17, PENALTY = 3, CURRENT = 30

/** The gates: middle x of each, down the course. */
export const course = (W, random = Math.random) => Array.from({ length: GATES }, () => 60 + random() * (W - 120))

export class KayakSlalom extends Scene {
  get hint() { return 'Tap left and right to paddle · a stroke turns you away from its side · pass between every pair of poles' }

  build() {
    this.gates = course(this.W)
    // A rock halfway to the next gate, off the straight line between them.
    this.rocks = this.gates.slice(1).flatMap((g, k) => {
      const mid = (g + this.gates[k]) / 2, x = mid + (Math.random() < 0.5 ? -1 : 1) * (52 + Math.random() * 40)
      return k % 2 && x > 30 && x < this.W - 30 ? [{ x, d: (k + 1.5) * SPACING }] : []
    })
    this.p = PLAYERS.map(() => ({ x: this.W / 2, d: 0, v: 0, vx: 0, a: 0, w: 0, hit: -9, gate: 0, missed: 0, done: null, side: 0, at: -9 }))
    this.clock = null
  }

  drawStatic(ctx) { this.ground(ctx, 'lake') }

  get now() { return this.clock === null ? 0 : this.time - this.clock }
  get end() { return (GATES + 0.5) * SPACING }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over || me.done !== null) return
    const side = this.lp(x, y, pl).x < this.W / 2 ? -1 : 1
    Object.assign(me, { side, at: this.time })
    me.v += STROKE
    me.w -= side * TURN * 3
    sfx('splash')
  }

  tick(dt) {
    this.clock ??= this.time
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      if (me.done !== null) continue
      me.v = CURRENT + (me.v - CURRENT) * Math.exp(-DRAG * dt)
      // The nose turns, the hull follows: sideways it slips only for a moment.
      me.w += (-me.w * 3.2 - me.a * 1.4) * dt
      me.a = Math.max(-0.9, Math.min(0.9, me.a + me.w * dt))
      me.vx += (Math.tan(me.a) * me.v * 1.25 - me.vx) * Math.min(1, SLIDE * dt)
      me.d += me.v * dt
      for (const r of this.rocks) {
        const dx = me.x - r.x, dy = me.d - r.d, l = Math.hypot(dx, dy) || 1
        if (l > STONE + 13) continue
        me.x = r.x + (dx / l) * (STONE + 13)
        if (this.time - me.hit > 0.4) {
          me.hit = this.time
          me.v *= 0.35
          me.w += (dx > 0 ? 1 : -1) * 2.4
          const q = this.sp(r.x, 98, pl)
          this.puff(q.x, q.y, '#DDF4FF', 14, 7)
          sfx('thud')
          buzz(20)
        }
        me.vx = Math.sign(dx) * Math.max(60, Math.abs(me.vx))
      }
      me.x = Math.max(14, Math.min(this.W - 14, me.x + me.vx * dt))
      while (me.gate < GATES && me.d >= (me.gate + 1) * SPACING) {
        const ok = Math.abs(me.x - this.gates[me.gate]) < GAP / 2
        if (!ok) {
          me.missed++
          sfx('thud')
          buzz(20)
          this.pop(`Missed a gate · +${PENALTY} s`, { players: [pl], size: 24, color: '#FFB3BB', hold: 0.3 })
        } else sfx('tick')
        me.gate++
      }
      if (me.d >= this.end) me.done = this.now + me.missed * PENALTY
    }
    if (this.over || this.p.some(m => m.done === null)) return
    const [a, b] = this.p.map(m => m.done)
    this.finish(Math.abs(a - b) < 0.01 ? null : a < b ? 0 : 1)
  }

  draw(ctx) {
    for (const pl of PLAYERS) this.facing(ctx, 0, 0, pl, () => {
      const me = this.p[pl], them = this.p[1 - pl], view = me.d - 60
      // Ripples and the odd lily pad drift by with the speed.
      for (let i = 0; i < 9; i++) {
        const y = this.H - (((i * 47 + me.d) % this.H) + this.H) % this.H, x = 30 + ((i * 97) % (this.W - 60))
        if (i % 3) seg(ctx, x, -y, x + 22, -y, 'rgba(255,255,255,0.4)', 3)
        else disc(ctx, x, -y, 11, '#5DBB63', 2.5, false)
      }
      // Banks of the river, and rocks with foam around them.
      for (const s of [-1, 1]) {
        ctx.beginPath()
        ctx.moveTo(this.W / 2 + s * (this.W / 2 + 40), 6)
        for (let y = 0; y <= this.H + 14; y += 14) ctx.lineTo(this.W / 2 + s * (this.W / 2 - 5 - 5 * Math.sin((y + view) / 37) - 4 * Math.sin((y + view) / 13 + s)), -y)
        ctx.lineTo(this.W / 2 + s * (this.W / 2 + 40), -this.H - 14)
        ctx.fillStyle = '#7CC36A'
        ctx.fill()
        ctx.lineWidth = 4
        ctx.strokeStyle = '#E9D9A6'
        ctx.stroke()
      }
      for (const r of this.rocks) {
        const y = r.d - view + 38
        if (y < -30 || y > this.H + 30) continue
        circle(ctx, r.x, -y, STONE + 6 + Math.sin(this.time * 4 + r.x) * 2)
        ctx.lineWidth = 4
        ctx.strokeStyle = 'rgba(255,255,255,0.7)'
        ctx.stroke()
        disc(ctx, r.x + 9, -y + 7, STONE * 0.55, '#7F8798', 3, false)
        disc(ctx, r.x - 2, -y, STONE, '#9AA3B8', 3.5, false)
      }
      // Gates ahead, scrolling down: striped poles on a wire, the next one lit.
      this.gates.forEach((gx, k) => {
        const y = (k + 1) * SPACING - view + 90, next = k === me.gate
        if (y < 40 || y > this.H - 28) return
        const col = k < me.gate ? '#8A8FA0' : k % 2 ? '#FF5A6B' : '#3FBF5A'
        seg(ctx, gx - GAP / 2, -y, gx + GAP / 2, -y, next ? C.yellow : 'rgba(255,255,255,0.6)', next ? 5 : 3)
        for (const s of [-1, 1]) {
          const x = gx + (s * GAP) / 2
          box(ctx, x - 7, -y - 24, 14, 34, col, { stroke: C.ink, line: 3, r: 6 })
          box(ctx, x - 5, -y - 12, 10, 8, C.white, { r: 2 })
        }
      })
      const stroke = Math.max(0, 1 - (this.time - me.at) / 0.35)
      if (me.v > 60) for (const s of [-1, 1]) seg(ctx, me.x + s * 8, -68, me.x + s * (14 + me.v * 0.03), -68 + Math.min(34, me.v * 0.12), 'rgba(255,255,255,0.75)', 4)
      if (stroke > 0.3) {
        circle(ctx, me.x + me.side * 34, -84, 16 * (1.3 - stroke))
        ctx.lineWidth = 3
        ctx.strokeStyle = 'rgba(255,255,255,0.8)'
        ctx.stroke()
      }
      boat(ctx, me.x, -98, 76, PLAYER_COLOR[pl], PLAYER_COLOR[pl], { angle: me.a, dip: me.side * stroke, mood: this.time - me.hit < 0.8 ? 'wow' : undefined })
      for (const s of [-1, 1]) {
        const on = me.side === s && this.time - me.at < 0.18
        box(ctx, this.W / 2 + s * 138 - 30, -74, 60, 44, on ? '#9BE37E' : C.cream, { stroke: C.ink, line: 3.5, r: 15 })
        label(ctx, s < 0 ? 'L' : 'R', this.W / 2 + s * 138, -52, 22, { fill: C.ink, outline: null })
      }
      const time = me.done ?? this.now + me.missed * PENALTY
      label(ctx, `Gate ${Math.min(GATES, me.gate + 1)} of ${GATES} · them ${Math.min(GATES, them.gate + 1)} · ${time.toFixed(1)} s`, this.W / 2, -20, 15)
    })
  }
}
