// Crossroads: you run the lights at a busy crossing. Cars come along both roads; only one road has green at a time,
// and a tap switches it. Every car through scores; let cars from both roads into the middle at once and they crash,
// costing points and blocking the crossing for a moment. Both crossings get the same traffic. 45 seconds.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, seg } from '../draw.js'

const PAINT = ['#4CC17E', '#FFC93D', '#FF8A5C', '#8FC7F2', '#B98CFF', '#FFFDF4']
export const TIME = 45, SPEED = 165, PULL = 380, BRAKE = 520, GAP = 38, BOX = 26, CRASH = 3, CLEAR = 1.5

/** Arrival times for each road over the whole game; the same list goes to both players. */
export function traffic(random = Math.random) {
  return [0, 1].map(() => {
    const out = []
    for (let t = 0.5 + random(); t < TIME; t += 0.9 + random() * 1.6) out.push(t)
    return out
  })
}

/** True when cars of both roads are inside the crossing. */
export const crash = (cars, mid) => [0, 1].every(r => cars.some(c => c.road === r && Math.abs(c.s - mid[r]) < BOX))

export class Crossroads extends Scene {
  get hint() { return 'Tap to switch which road has green · every car through scores · cars from both roads in the middle crash · 45 seconds' }

  build() {
    this.plan = traffic()
    this.p = PLAYERS.map(() => ({ cars: [], green: 0, next: [0, 0], through: 0, crashes: 0, blocked: -9, wrecks: [] }))
    this.cy = 200
    this.t0 = null
  }

  drawStatic(ctx) { this.ground(ctx, 'city') }

  /** Where each road meets the crossing, measured along the road from where cars appear. */
  get mid() { return [this.W / 2 + 20, this.H + 20 - this.cy] }
  at(c) { return c.road ? { x: this.W / 2, y: this.H + 20 - c.s } : { x: -20 + c.s, y: this.cy } }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over) return
    me.green = 1 - me.green
    sfx('tick')
  }

  tick(dt) {
    this.t0 ??= this.time
    const now = this.time - this.t0, mid = this.mid
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      for (const r of [0, 1]) while (me.next[r] < this.plan[r].length && this.plan[r][me.next[r]] <= now) {
        me.cars.push({ road: r, s: r ? 0 : -20, v: SPEED, col: PAINT[(me.next[r] + r * 2) % PAINT.length] })
        me.next[r]++
      }
      const blocked = this.time - me.blocked < CLEAR
      for (const r of [0, 1]) {
        // Front car first, so each car can keep its distance from the one ahead.
        const line = me.cars.filter(c => c.road === r).sort((a, b) => b.s - a.s)
        const stop = mid[r] - BOX - 14
        line.forEach((c, k) => {
          // They pull away gently and brake in time for the line or the car in front.
          const end = Math.min((me.green !== r || blocked) && c.s <= stop ? stop : 9e9, k > 0 ? line[k - 1].s - GAP + (line[k - 1].v ** 2) / (2 * BRAKE) : 9e9)
          const v = Math.min(SPEED, c.v + PULL * dt, Math.sqrt(2 * BRAKE * Math.max(0, end - c.s)))
          let s = c.s + v * dt
          if ((me.green !== r || blocked) && c.s <= stop) s = Math.min(s, stop)
          if (k > 0) s = Math.min(s, line[k - 1].s - GAP)
          s = Math.max(c.s, s)
          c.slow = v < c.v - 0.5 || v < 6
          c.v = dt ? (s - c.s) / dt : c.v
          c.s = s
        })
      }
      if (crash(me.cars, mid)) {
        // The ones that met spin off, each carried on by the other.
        const hit = me.cars.filter(c => Math.abs(c.s - mid[c.road]) < BOX), of = r => Math.max(0, ...hit.filter(c => c.road === r).map(c => c.v))
        for (const c of hit) me.wrecks.push({ ...c, ...this.at(c), vx: of(0) * (c.road ? 0.7 : 0.45) + 20, vy: -of(1) * (c.road ? 0.45 : 0.7), w: c.road ? 7 : -8, turn: 0, t: this.time })
        me.cars = me.cars.filter(c => !hit.includes(c))
        this.shake(8)
        me.crashes++
        me.blocked = this.time
        const p = this.sp(this.W / 2, this.cy, pl)
        this.puff(p.x, p.y, '#8A8FA0', 18, 8)
        sfx('boom')
        buzz(40)
      }
      for (const w of me.wrecks) { const f = Math.exp(-2.6 * dt); w.x += w.vx * dt; w.y += w.vy * dt; w.turn += w.w * dt; w.vx *= f; w.vy *= f; w.w *= f }
      me.wrecks = me.wrecks.filter(w => this.time - w.t < CLEAR)
      const before = me.cars.length
      me.cars = me.cars.filter(c => c.s < (c.road ? this.H + 60 : this.W + 60))
      me.through += before - me.cars.length
    }
    if (now >= TIME && !this.over) {
      const [a, b] = this.p.map(me => me.through - CRASH * me.crashes)
      this.finish(a === b ? null : a > b ? 0 : 1)
    }
  }

  draw(ctx) {
    for (const pl of this.halves(ctx)) {
      const me = this.p[pl], a = this.angle(pl)
      const h0 = this.sp(0, this.cy - 22, pl), h1 = this.sp(this.W, this.cy + 22, pl)
      box(ctx, -6, Math.min(h0.y, h1.y), this.w + 12, 44, '#5A5A6E', { r: 0 })
      const v0 = this.sp(this.W / 2 - 22, 0, pl), v1 = this.sp(this.W / 2 + 22, this.H, pl)
      box(ctx, Math.min(v0.x, v1.x), pl ? -6 : this.midY, 44, this.h - this.midY + 6, '#5A5A6E', { r: 0 })
      // Kerbs, lane marks and zebra crossings round the junction.
      this.facing(ctx, this.W / 2, this.cy, pl, () => {
        const up = this.cy - this.H + 6, down = this.cy + 60, wide = this.w / 2 + 6
        for (const side of [-1, 1]) {
          seg(ctx, side * 23, 24, side * 23, down, '#C9CDD8', 4)
          seg(ctx, side * 23, -24, side * 23, up, '#C9CDD8', 4)
          for (const y of [-23, 23]) seg(ctx, side * 24, y, side * wide, y, '#C9CDD8', 4)
          for (let x = 46; x < wide; x += 26) seg(ctx, side * x, 0, side * (x + 11), 0, 'rgba(255,255,255,0.7)', 3)
          for (const v of [-15, -5, 5, 15]) {
            seg(ctx, side * 28, v, side * 37, v, C.white, 5)
            seg(ctx, v, side * 28, v, side * 37, C.white, 5)
          }
        }
        for (let y = -46; y > up + 12; y -= 26) seg(ctx, 0, y, 0, y - 11, 'rgba(255,255,255,0.7)', 3)
      })
      // The two lights: one per road, beside its stop line.
      const blocked = this.time - me.blocked < CLEAR
      const l0 = this.sp(this.W / 2 - 50, this.cy + 40, pl), l1 = this.sp(this.W / 2 + 40, this.cy + 52, pl)
      for (const [k, l] of [l0, l1].entries()) {
        const go = me.green === k && !blocked
        ctx.save()
        ctx.translate(l.x, l.y)
        ctx.rotate(a)
        box(ctx, -12, -22, 24, 44, '#3B3F55', { stroke: C.ink, line: 3, r: 9 })
        disc(ctx, 0, -10, 7.5, go ? '#6B3540' : '#FF4A5E', 2, false)
        disc(ctx, 0, 10, 7.5, go ? '#5BE37A' : '#2F5540', 2, false)
        ctx.restore()
      }
      for (const c of [...me.cars, ...me.wrecks]) {
        const wreck = c.turn !== undefined, q = wreck ? c : this.at(c), p = this.sp(q.x, q.y, pl), long = c.road === 0
        ctx.save()
        ctx.translate(p.x, p.y)
        ctx.globalAlpha = wreck ? Math.min(1, (CLEAR - this.time + c.t) * 3) : 1
        ctx.rotate(a + (long ? Math.PI / 2 : Math.PI) + (c.turn ?? 0))
        ctx.scale(1.15, 1.15)
        ctx.fillStyle = 'rgba(20,20,40,0.25)'
        ctx.fillRect(-9, -14, 24, 34)
        // Seen from above, the bonnet first.
        for (const side of [-1, 1]) for (const y of [-11, 5]) box(ctx, side * 10 - 2.5, y, 5, 8, C.ink, { r: 2 })
        box(ctx, -10, -16, 20, 32, c.col, { stroke: C.ink, line: 2.5, r: 7 })
        box(ctx, -7, -8, 14, 6, '#BFE6FF', { stroke: C.ink, line: 1.8, r: 2 })
        box(ctx, -6.5, 8, 13, 4, '#BFE6FF', { stroke: C.ink, line: 1.5, r: 2 })
        for (const side of [-1, 1]) disc(ctx, side * 6, -14, 2, '#FFF6C8', 0, false)
        // Brake lights, and smoke from a wreck.
        for (const side of [-1, 1]) disc(ctx, side * 6.5, 14.5, c.slow ? 3 : 1.8, c.slow ? '#FF3B4E' : '#9E3340', 0, false)
        if (wreck) for (let k = 0; k < 3; k++) { const u = (this.time * 1.5 + k / 3) % 1; disc(ctx, Math.sin(u * 5 + k) * 6, -10 - u * 26, 5 + u * 9, `rgba(90,90,110,${0.6 * (1 - u)})`, 0, false) }
        ctx.restore()
      }
      const t = this.sp(this.W / 2, 30, pl), now = this.t0 === null ? 0 : this.time - this.t0
      label(ctx, `${me.through - CRASH * me.crashes} points · ${Math.max(0, Math.ceil(TIME - now))} s`, t.x, t.y, 17, { angle: a })
      const tag = this.sp(this.W - 40, 30, pl)
      disc(ctx, tag.x, tag.y, 10, PLAYER_COLOR[pl], 2, false)
    }
  }
}
