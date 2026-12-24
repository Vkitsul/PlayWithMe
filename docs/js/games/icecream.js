// Ice Cream Order: scoops fall from the sky. Catch the ones on the order, from the bottom up; a wrong flavour spoils the cone and you begin
// it again. The same scoops and orders for both; most cones in fifty seconds.

import { Scene, PLAYERS, buzz, leader, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, label, seg } from '../draw.js'

export const DURATION = 50, SCOOPS = 3
const FLAVOUR = ['#FF9EB8', '#9BE0A8', '#FFE38A', '#B98A62'], DARK = ['#E0577F', '#5FB573', '#E0B23D', '#7E5636'], CONE = 92, R = 19
const BITS = [[-9, -4, 0.5], [2, -10, 2], [8, -3, 1], [-2, 1, 2.6]]

/** Orders one after the other, and what falls: when, where, which flavour, and how fast. */
export function summer(random = Math.random) {
  const d = k => Math.floor(random() * k), falls = []
  let x = 189
  for (let t = 0.2; t < DURATION; t += 0.5 - 0.14 * (t / DURATION)) {
    x = 40 + ((x - 40 + 80 + random() * 100) % 252)
    falls.push({ t, x, f: d(4), v: 128 + random() * 40 + t * 1.3 })
  }
  return { orders: Array.from({ length: 40 }, () => Array.from({ length: SCOOPS }, () => d(4))), falls }
}

export const fresh = () => ({ x: 189, held: 0, n: 0, took: new Set() })
export const height = (s, t, top) => top - s.v * (t - s.t)

/** Catch what is at the top of the cone at time t: null, or { i, good, full }. */
export function grab(me, all, t, top) {
  const y = CONE + me.held * 22
  const i = all.falls.findIndex((s, i) => t >= s.t && !me.took.has(i) && Math.abs(height(s, t, top) - y - 8) < 11 && Math.abs(s.x - me.x) < 30)
  if (i < 0) return null
  me.took.add(i)
  const good = all.falls[i].f === all.orders[me.n % 40][me.held]
  me.held = good ? me.held + 1 : 0
  if (me.held < SCOOPS) return { i, good, full: false }
  me.held = 0
  me.n++
  return { i, good, full: true }
}

export class IceCreamOrder extends Scene {
  get hint() { return 'Drag the cone · catch the scoops of the order from the bottom up · a wrong one spoils the cone' }

  build() {
    this.timeLeft = DURATION
    this.all = summer()
    this.p = PLAYERS.map(fresh)
    // How the pile leans, what fell off it, and the cones that were handed over.
    this.pile = PLAYERS.map(() => ({ x: 189, bend: 0, v: 0, at: -9, bits: [], sent: [] }))
  }

  get now() { return DURATION - this.timeLeft }

  drawStatic(ctx) { this.ground(ctx, 'candy') }

  touchDown(id, x, y, pl) { this.touchMove(id, x, y, pl) }
  touchMove(id, x, y, pl) { if (this.live && !this.over) this.p[pl].x = Math.max(28, Math.min(this.W - 84, this.lp(x, y, pl).x)) }

  tick(dt) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], q = this.pile[pl], was = me.held, order = this.all.orders[me.n % 40]
      // The pile lags behind the cone and swings back.
      q.v += (-(me.x - q.x) * 26 - q.bend * 190 - q.v * 9) * dt
      q.bend = Math.max(-16, Math.min(16, q.bend + q.v * dt))
      q.x = me.x
      for (const b of q.bits) { b.vy -= 900 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.w * dt }
      q.bits = q.bits.filter(b => b.y > -30)
      q.sent = q.sent.filter(c => this.now - c.t < 0.9)
      const got = grab(me, this.all, this.now, this.H - 6)
      if (!got) continue
      q.at = this.now
      if (got.full) q.sent.push({ x: me.x, order, t: this.now })
      if (!got.good) [...order.slice(0, was), this.all.falls[got.i].f].forEach((f, k) => q.bits.push({ x: me.x + q.bend * k * 0.5, y: CONE + 2 + k * 22, f, vx: (Math.random() - 0.5) * 260, vy: 120 + Math.random() * 160, a: 0, w: (Math.random() - 0.5) * 14 }))
      const s = this.sp(me.x, CONE + 40, pl)
      sfx(got.full ? 'cheer' : got.good ? 'pop' : 'splat')
      buzz(got.good ? 8 : 30)
      this.puff(s.x, s.y, FLAVOUR[this.all.falls[got.i].f], 14, 7)
      if (got.full || !got.good) this.pop(got.full ? 'Cone done!' : 'Wrong one!', { players: [pl], size: 28, color: got.full ? C.yellow : '#FF8A7A', hold: 0.2 })
    }
    this.timeLeft -= dt
    if (this.timeLeft <= 0) this.finish(leader(this.p.map(p => p.n * 10 + p.held)))
  }

  /** A scoop: a round top, a ragged melting rim, and bits in it. */
  scoop(ctx, pl, x, y, f, r = R, turn = 0, flat = 0) {
    this.facing(ctx, x, y, pl, () => {
      ctx.rotate(turn)
      ctx.scale((r / R) * (1 + flat), (r / R) * (1 - flat))
      ctx.beginPath()
      ctx.arc(0, 0, R, Math.PI * 0.92, Math.PI * 0.08)
      for (let k = 0; k < 4; k++) { const x0 = R + 1 - k * (R / 2 + 0.5); ctx.quadraticCurveTo(x0 - 1, 13 + (k % 2) * 5, x0 - R / 2, 7) }
      ctx.closePath()
      ctx.fillStyle = FLAVOUR[f]
      ctx.fill()
      ctx.lineWidth = 3.5
      ctx.lineJoin = 'round'
      ctx.strokeStyle = C.ink
      ctx.stroke()
      for (const [bx, by, q] of BITS) seg(ctx, bx, by, bx + Math.cos(q) * 3.5, by + Math.sin(q) * 3.5, DARK[f], 2.6)
      ctx.beginPath()
      ctx.arc(0, 0, R - 6, Math.PI * 1.1, Math.PI * 1.45)
      ctx.lineWidth = 4
      ctx.lineCap = 'round'
      ctx.strokeStyle = 'rgba(255,255,255,0.75)'
      ctx.stroke()
    })
  }

  /** A waffle cone, its rim at y. */
  cone(ctx, pl, x, y, k = 1) {
    this.facing(ctx, x, y, pl, () => {
      ctx.scale(k, k)
      const wafer = new Path2D('M-18 0L18 0L0 44Z')
      ctx.fillStyle = '#F0B266'
      ctx.fill(wafer)
      ctx.save()
      ctx.clip(wafer)
      for (let d = -50; d < 60; d += 9) for (const s of [-1, 1]) seg(ctx, d, 0, d + s * 26, 46, '#C98640', 2)
      ctx.restore()
      ctx.lineWidth = 4
      ctx.lineJoin = 'round'
      ctx.strokeStyle = C.ink
      ctx.stroke(wafer)
      box(ctx, -20, -4, 40, 8, '#F7C98A', { stroke: C.ink, line: 3.5, r: 4 })
    })
  }

  draw(ctx) {
    for (const pl of this.halves(ctx)) {
      const me = this.p[pl], q = this.pile[pl], a = this.angle(pl), t = this.sp(this.W / 2, 20, pl), order = this.all.orders[me.n % 40]
      if (this.live || this.over) {
        this.all.falls.forEach((s, i) => { const y = height(s, this.now, this.H - 6); if (this.now >= s.t && y > 34 && !me.took.has(i)) this.scoop(ctx, pl, s.x, y, s.f, R, Math.sin(this.time * 3 + i) * 0.14) })
        // The ice cream seller holds the cone.
        this.facing(ctx, me.x, 62, pl, () => {
          const right = me.held > 0
          blob(ctx, -30, 4, 17, PLAYER_COLOR[pl], { mood: right ? 'happy' : 'wow', look: { x: 60, y: -260 } })
          box(ctx, -45, -20, 30, 9, C.white, { stroke: C.ink, line: 3, r: 4 })
          seg(ctx, -14, 6, -2, 2, C.ink, 9)
          seg(ctx, -14, 6, -2, 2, PLAYER_COLOR[pl], 4.5)
        })
        this.cone(ctx, pl, me.x, CONE - 8)
        for (let k = 0; k < me.held; k++) this.scoop(ctx, pl, me.x + q.bend * (k + 1) * 0.45, CONE + 2 + k * 22, order[k], R, q.bend * 0.012 * (k + 1), Math.sin(Math.min(1, (this.now - q.at) / 0.25) * Math.PI) * 0.16)
        for (const b of q.bits) this.scoop(ctx, pl, b.x, b.y, b.f, R, b.a)
        // A finished cone floats off to whoever ordered it.
        for (const c of q.sent) { const u = (this.now - c.t) / 0.9, y = CONE - 8 + u * u * 230; ctx.globalAlpha = 1 - u * u; this.cone(ctx, pl, c.x, y); c.order.forEach((f, k) => this.scoop(ctx, pl, c.x, y + 10 + k * 22, f)); ctx.globalAlpha = 1 }
        // The order, on a card at the side.
        const c = this.sp(this.W - 34, 178, pl)
        box(ctx, c.x - 27, c.y - 62, 54, 124, '#FFFDF4', { stroke: C.ink, line: 4, r: 10 })
        this.cone(ctx, pl, this.W - 34, 156, 0.75)
        order.forEach((f, k) => this.scoop(ctx, pl, this.W - 34, 164 + k * 21, f, k === me.held ? 15 + Math.sin(this.time * 7) * 1.2 : 12))
      }
      label(ctx, `${me.n} cones · them ${this.p[1 - pl].n}`, t.x, t.y, 17, { angle: a })
    }
    this.drawClock(ctx, this.timeLeft, DURATION, 44, 24)
  }
}
