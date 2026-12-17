// Ice Cream Order: scoops fall from the sky. Catch the ones on the order, from the bottom up; a wrong flavour spoils the cone and you begin
// it again. The same scoops and orders for both; most cones in fifty seconds.

import { Scene, PLAYERS, buzz, leader, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, circle, disc, label, seg } from '../draw.js'

export const DURATION = 50, SCOOPS = 3
const FLAVOUR = ['#FF9EB8', '#9BE0A8', '#FFE38A', '#B98A62'], CONE = 92, R = 19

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
  }

  get now() { return DURATION - this.timeLeft }

  drawStatic(ctx) { this.ground(ctx, 'candy') }

  touchDown(id, x, y, pl) { this.touchMove(id, x, y, pl) }
  touchMove(id, x, y, pl) { if (this.live && !this.over) this.p[pl].x = Math.max(28, Math.min(this.W - 84, this.lp(x, y, pl).x)) }

  tick(dt) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], got = grab(me, this.all, this.now, this.H - 6)
      if (!got) continue
      const s = this.sp(me.x, CONE + 40, pl)
      sfx(got.full ? 'cheer' : got.good ? 'pop' : 'splat')
      buzz(got.good ? 8 : 30)
      this.puff(s.x, s.y, FLAVOUR[this.all.falls[got.i].f], 14, 7)
      if (got.full || !got.good) this.pop(got.full ? 'Cone done!' : 'Wrong one!', { players: [pl], size: 28, color: got.full ? C.yellow : '#FF8A7A', hold: 0.2 })
    }
    this.timeLeft -= dt
    if (this.timeLeft <= 0) this.finish(leader(this.p.map(p => p.n * 10 + p.held)))
  }

  scoop(ctx, pl, x, y, f, r = R) {
    const p = this.sp(x, y, pl), g = this.sp(x - r * 0.35, y + r * 0.35, pl)
    disc(ctx, p.x, p.y, r, FLAVOUR[f], r / 5.5)
    circle(ctx, g.x, g.y, r * 0.2)
    ctx.fillStyle = 'rgba(255,255,255,0.8)'
    ctx.fill()
  }

  cone(ctx, pl, x, y, k = 1) {
    ctx.beginPath()
    for (const [dx, dy] of [[-18, 0], [18, 0], [0, -44]]) { const p = this.sp(x + dx * k, y + dy * k, pl); ctx.lineTo(p.x, p.y) }
    ctx.closePath()
    ctx.fillStyle = '#F0B266'
    ctx.fill()
    ctx.lineWidth = 4 * k
    ctx.lineJoin = 'round'
    ctx.strokeStyle = C.ink
    ctx.stroke()
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), t = this.sp(this.W / 2, 20, pl), order = this.all.orders[me.n % 40]
      if (this.live || this.over) {
        this.all.falls.forEach((s, i) => { const y = height(s, this.now, this.H - 6); if (this.now >= s.t && y > 34 && !me.took.has(i)) this.scoop(ctx, pl, s.x, y, s.f) })
        // The ice cream seller holds the cone.
        this.facing(ctx, me.x, 62, pl, () => {
          const right = me.held > 0
          blob(ctx, -30, 4, 17, PLAYER_COLOR[pl], { mood: right ? 'happy' : 'wow', look: { x: 60, y: -260 } })
          box(ctx, -45, -20, 30, 9, C.white, { stroke: C.ink, line: 3, r: 4 })
          seg(ctx, -14, 6, -2, 2, C.ink, 9)
          seg(ctx, -14, 6, -2, 2, PLAYER_COLOR[pl], 4.5)
        })
        this.cone(ctx, pl, me.x, CONE - 8)
        for (let k = 0; k < me.held; k++) this.scoop(ctx, pl, me.x, CONE + 2 + k * 22, order[k])
        // The order, on a card at the side.
        const c = this.sp(this.W - 34, 178, pl)
        box(ctx, c.x - 27, c.y - 62, 54, 124, '#FFFDF4', { stroke: C.ink, line: 4, r: 10 })
        this.cone(ctx, pl, this.W - 34, 156, 0.75)
        order.forEach((f, k) => this.scoop(ctx, pl, this.W - 34, 164 + k * 21, f, k === me.held ? 15 : 12))
      }
      label(ctx, `${me.n} cones · them ${this.p[1 - pl].n}`, t.x, t.y, 17, { angle: a })
    }
    this.drawClock(ctx, this.timeLeft, DURATION, 44, 24)
  }
}
