// Toll Gate: hold your half to lift the barrier. Cars with a ticket go through, cars without one find it shut and turn off. Mind the tail of
// the car: a barrier that comes down on it costs a point, and so does one that slips through. The same cars for both, faster and faster.

import { Scene, PLAYERS, buzz, leader, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, disc, label, seg } from '../draw.js'

export const DURATION = 45
const GATE = 236, ROAD = 190, LIFT = 6, PAINT = ['#5BC0EB', '#FFB84D', '#B388EB', '#7BD389']

/** How far the stream of cars has moved after t seconds. */
export const flow = t => 135 * t + 1.5 * t * t

/** The cars by the place of their front bumper in the stream; `ok` has a ticket. Never more than three alike in a row. */
export function traffic(random = Math.random) {
  const out = []
  for (let at = 260; at < flow(DURATION);) {
    const len = 46 + Math.floor(random() * 3) * 16, last = out.slice(-3), same = last.length === 3 && last.every(c => c.ok === last[0].ok)
    out.push({ at, len, ok: same ? !last[0].ok : random() < 0.58, paint: PAINT[Math.floor(random() * 4)] })
    at += len + 46 + random() * 70
  }
  return out
}

export const fresh = () => ({ held: false, up: 0, k: 0, n: 0, under: null, past: [] })

/** Move the barrier for dt and look at the gate at time t: 'paid', 'slipped', 'stopped', 'crash', or null. */
export function gate(me, cars, t, dt) {
  me.up = Math.max(0, Math.min(1, me.up + (me.held ? LIFT : -LIFT) * dt))
  const s = flow(t), open = me.up > 0.5
  if (me.under !== null && s > cars[me.under].at + cars[me.under].len) me.under = null
  if (me.under !== null && !open) {
    me.past[me.under] = 'hit'
    me.under = null
    me.n--
    return 'crash'
  }
  const c = cars[me.k]
  if (!c || s < c.at) return null
  const k = me.k++
  me.past[k] = open ? 'in' : 'off'
  if (open) me.under = k
  if (open) me.n += c.ok ? 1 : -1
  return open ? (c.ok ? 'paid' : 'slipped') : c.ok ? 'stopped' : null
}

export class TollGate extends Scene {
  get hint() { return 'Hold to lift the barrier, let go to drop it · green tickets go through, red ones do not · never drop it on a car' }

  build() {
    this.timeLeft = DURATION
    this.cars = traffic()
    this.p = PLAYERS.map(fresh)
    this.ids = [null, null]
  }

  get now() { return DURATION - this.timeLeft }

  drawStatic(ctx) {
    this.ground(ctx, 'city')
    for (const pl of PLAYERS) {
      const a = this.sp(0, ROAD + 38, pl), b = this.sp(this.W, ROAD - 38, pl)
      box(ctx, -6, Math.min(a.y, b.y), this.w + 12, 76, '#6C7386', { stroke: C.ink, line: 5, r: 0 })
      for (let x = -28; x < this.W + 40; x += 48) seg(ctx, this.sp(x, ROAD - 30, pl).x, this.sp(x, ROAD - 30, pl).y, this.sp(x + 22, ROAD - 30, pl).x, this.sp(x, ROAD - 30, pl).y, '#E8EBF2', 3)
    }
  }

  touchDown(id, x, y, pl) {
    if (!this.live || this.over || this.ids[pl] !== null) return
    this.ids[pl] = id
    this.p[pl].held = true
    sfx('tick')
    buzz(5)
  }

  touchUp(id, x, y, pl) { if (this.ids[pl] === id) { this.ids[pl] = null; this.p[pl].held = false } }

  tick(dt) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], got = gate(me, this.cars, this.now, dt)
      // The bar as it is seen is springy: it wobbles at the top and claps down on its rest.
      me.barV = (me.barV ?? 0) + ((me.up - (me.bar ?? 0)) * 900 - (me.barV ?? 0) * 22) * dt
      me.bar = (me.bar ?? 0) + me.barV * dt
      if (!got) continue
      const bad = got !== 'paid'
      sfx({ paid: 'pop', slipped: 'splat', stopped: 'tick', crash: 'boom' }[got])
      if (bad) buzz(25)
      if (got === 'crash') { const h = this.sp(GATE - 20, ROAD, pl); this.puff(h.x, h.y, '#C9CEDB', 14, 9); this.spark(h.x, h.y, 1, C.yellow); this.shake(4) }
      this.pop({ paid: '+1', slipped: 'No ticket! −1', stopped: 'It had a ticket!', crash: 'Crash! −1' }[got], { players: [pl], at: { x: this.W / 2, y: 300 }, size: 24, color: bad ? '#FF8A7A' : C.yellow, hold: 0.1 })
    }
    this.timeLeft -= dt
    if (this.timeLeft <= 0) this.finish(leader(this.p.map(p => p.n)))
  }

  draw(ctx) {
    const s = flow(this.now)
    for (const pl of this.halves(ctx)) {
      const me = this.p[pl], t = this.sp(this.W / 2, 26, pl), a = this.angle(pl)
      if (this.live || this.over) this.cars.forEach((c, k) => {
        const past = me.past[k], turned = past === 'off' ? s - c.at : 0, x = past === 'off' ? GATE - 26 - Math.min(24, turned * 0.1) : GATE + s - c.at, y = ROAD - turned * 1.1
        if (x < -this.field.x - 10 || x - c.len > this.w - this.field.x + 10 || y < 60) return
        // A car that is sent away swings its nose towards the player and drives off.
        this.facing(ctx, x, y, pl, () => {
          const u = Math.min(1, turned / 70), way = (u * u * (3 - 2 * u) * Math.PI) / 2, bob = Math.sin(this.time * 14 + k) * 0.7
          ctx.globalAlpha = Math.min(1, (y - 60) / 50)
          ctx.rotate(way)
          box(ctx, -c.len + 3, -14, c.len, 40, 'rgba(20,20,40,0.25)', { r: 12 })
          for (const wx of [-12, -c.len + 12]) for (const wy of [-18, 18]) box(ctx, wx - 7, wy - 4, 14, 8, C.ink, { r: 3 })
          ctx.translate(0, bob)
          box(ctx, -c.len, -18, c.len, 36, past === 'hit' ? '#A0A6B5' : c.paint, { stroke: C.ink, line: 4, r: 10 })
          box(ctx, -c.len + 6, -14, c.len - 14, 5, 'rgba(255,255,255,0.4)', { r: 2.5 })
          for (const s of [-1, 1]) box(ctx, -6, s * 11 - 3, 5, 6, '#FFF3A8', { r: 2 }), box(ctx, -c.len + 1.5, s * 11 - 3, 4, 6, '#E8485A', { r: 2 })
          box(ctx, -20, -13, 10, 26, '#DDF3FF', { stroke: C.ink, line: 2.5, r: 4 })
          box(ctx, -c.len + 9, -12, 7, 24, '#DDF3FF', { stroke: C.ink, line: 2.5, r: 3 })
          ctx.translate(-c.len / 2 - 3, 0)
          disc(ctx, 0, 0, 11, c.ok ? '#3DBB6E' : '#E8485A', 3, false)
          ctx.rotate(-way)
          label(ctx, c.ok ? '✓' : '✗', 0, 0, 16, { fill: C.white, outline: null })
          ctx.globalAlpha = 1
        })
      })
      // The barrier swings up and out of the way.
      const b = (me.bar ?? 0) * 1.35, hx = GATE + 4, hy = ROAD - 54, e = this.sp(hx + Math.sin(b) * 104, hy + Math.cos(b) * 104, pl), h = this.sp(hx, hy, pl)
      this.facing(ctx, hx, hy, pl, () => {
        // The booth, and the post the bar comes to rest on, with a lamp.
        box(ctx, -26, -22, 60, 54, 'rgba(20,20,40,0.25)', { r: 10 })
        box(ctx, -30, -28, 60, 54, '#F3E7CF', { stroke: C.ink, line: 4, r: 10 })
        for (let k = 0; k < 5; k++) box(ctx, -28 + k * 11.4, 16, 11.4, 9, k % 2 ? C.white : '#E8485A', {})
        box(ctx, -8, -118, 16, 14, '#8A93A8', { stroke: C.ink, line: 3.5, r: 4 })
        disc(ctx, 0, -128, 6, me.up > 0.5 ? '#6BE38A' : '#FF5A6B', 3, false)
      })
      seg(ctx, h.x, h.y, e.x, e.y, C.ink, 15)
      for (let k = 0; k < 6; k++) seg(ctx, h.x + ((e.x - h.x) * k) / 6, h.y + ((e.y - h.y) * k) / 6, h.x + ((e.x - h.x) * (k + 1)) / 6, h.y + ((e.y - h.y) * (k + 1)) / 6, k % 2 ? C.white : '#E8485A', 8)
      // The keeper at the gate, in a peaked cap.
      blob(ctx, h.x, h.y, 19, PLAYER_COLOR[pl], { angle: a, mood: me.up > 0.5 ? 'wow' : 'happy' })
      this.facing(ctx, hx, hy, pl, () => { box(ctx, -13, -27, 26, 12, '#3B4A8A', { stroke: C.ink, line: 3, r: 5 }); box(ctx, -18, -17, 36, 6, '#3B4A8A', { stroke: C.ink, line: 3, r: 3 }); disc(ctx, 0, -22, 3, C.yellow, 0, false) })
      label(ctx, `${me.n} points · them ${this.p[1 - pl].n}`, t.x, t.y, 17, { angle: a })
    }
    this.drawClock(ctx, this.timeLeft, DURATION, 44, 24)
  }
}
