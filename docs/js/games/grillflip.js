// Garden Grill: six vegetables on the fire, some quicker than others. Tap one when its underside is golden to turn it, and again to take it
// off. Golden sides count one each, burnt ones cost one. The same food for both; most points in forty-five seconds.

import { Scene, PLAYERS, buzz, leader, sfx } from '../engine.js'
import { C, box, circle, label } from '../draw.js'

export const DURATION = 45, SLOTS = 6, DONE = 1, BURNT = 1.55, ASH = 2.3, REST = 0.5
const ART = ['🌽', '🍆', '🍄', '🥕', '🫑', '🧅', '🥔', '🍅'], CELL = 104
export const spot = i => ({ x: 189 + ((i % 3) - 1) * CELL, y: i < 3 ? 250 : 140 })

/** The food for each place on the grill: what it is and the seconds each side takes. */
export const menu = (random = Math.random) => Array.from({ length: SLOTS }, () => Array.from({ length: 30 }, () => ({ art: Math.floor(random() * ART.length), slow: 2.2 + random() * 3.4 })))

export const fresh = () => Array.from({ length: SLOTS }, (_, i) => ({ k: 0, side: 0, u: 0, n: 0, rest: i * 0.35 }))

export const worth = u => (u < DONE ? 0 : u < BURNT ? 1 : -1)

/** A tap: gives the points when the food leaves the grill, or null when it was only turned. */
export function turn(it) {
  it.n += worth(it.u)
  it.u = 0
  if (!it.side) { it.side = 1; return null }
  return off(it)
}

function off(it) {
  const n = it.n
  Object.assign(it, { k: it.k + 1, side: 0, u: 0, n: 0, rest: REST })
  return n
}

/** One moment on the fire; gives the points when it has gone up in smoke. */
export function cook(it, food, dt) {
  if (it.rest > 0) { it.rest -= dt; return null }
  it.u += dt / food[it.k % food.length].slow
  if (it.u < ASH) return null
  it.n -= 1
  return off(it)
}

export class GrillFlip extends Scene {
  get hint() { return 'Tap to turn when the ring is green, tap again to take it off · golden sides +1, burnt −1' }

  build() {
    this.timeLeft = DURATION
    this.all = menu()
    this.p = PLAYERS.map(() => ({ it: fresh(), n: 0 }))
  }

  drawStatic(ctx) {
    this.ground(ctx, 'garden')
    for (const pl of PLAYERS) {
      const p = this.sp(189, 195, pl)
      box(ctx, p.x - 168, p.y - 118, 336, 236, '#4A4560', { stroke: C.ink, line: 6, r: 30 })
      box(ctx, p.x - 154, p.y - 104, 308, 208, '#C8502F', { stroke: C.ink, line: 4, r: 20 })
      for (let k = -9; k <= 9; k++) box(ctx, p.x + k * 16 - 2, p.y - 102, 4, 204, '#3A3550')
    }
  }

  score(pl, i, n) {
    const me = this.p[pl], q = spot(i), p = this.sp(q.x, q.y, pl)
    me.n = Math.max(0, me.n + n)
    sfx(n > 0 ? 'pop' : 'splat')
    buzz(n > 0 ? 8 : 20)
    this.pop(n > 0 ? `+${n}` : `${n}`.replace('-', '−'), { players: [pl], at: { x: q.x, y: q.y + 34 }, size: 26, color: n > 0 ? C.yellow : '#FF8A7A', hold: 0.15 })
    this.puff(p.x, p.y, n > 0 ? '#FFE9A8' : '#6B6478', 14, 5)
  }

  touchDown(id, x, y, pl) {
    const l = this.lp(x, y, pl), i = [0, 1, 2, 3, 4, 5].find(k => Math.hypot(spot(k).x - l.x, spot(k).y - l.y) < 50)
    if (!this.live || this.over || i === undefined) return
    const it = this.p[pl].it[i]
    if (it.rest > 0) return
    const n = turn(it)
    if (n === null) { it.at = this.time; sfx('tap'); return buzz(6) }
    this.score(pl, i, n)
  }

  tick(dt) {
    this.timeLeft -= dt
    for (const pl of PLAYERS) this.p[pl].it.forEach((it, i) => { const n = cook(it, this.all[i], dt); if (n !== null) this.score(pl, i, n) })
    if (this.timeLeft <= 0) this.finish(leader(this.p.map(p => p.n)))
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), t = this.sp(this.W / 2, 30, pl)
      if (this.live || this.over) me.it.forEach((it, i) => {
        if (it.rest > 0) return
        const q = spot(i), p = this.sp(q.x, q.y, pl), hop = Math.max(0, 1 - (this.time - (it.at ?? -9)) / 0.25), part = Math.min(1, it.u / ASH), from = a - Math.PI / 2
        circle(ctx, p.x, p.y, 38)
        ctx.fillStyle = 'rgba(36,33,59,0.55)'
        ctx.fill()
        // The ring shows how far this side is: raw, golden, burnt.
        ctx.lineWidth = 8
        for (const [b, e, col] of [[0, DONE, '#F3E3B4'], [DONE, BURNT, '#6FD66B'], [BURNT, ASH, '#FF5A5A']]) {
          ctx.beginPath()
          ctx.arc(p.x, p.y, 40, from + (b / ASH) * Math.PI * 2, from + (e / ASH) * Math.PI * 2)
          ctx.globalAlpha = it.u >= b && it.u < e ? 1 : 0.35
          ctx.strokeStyle = col
          ctx.stroke()
        }
        ctx.globalAlpha = 1
        const h = from + part * Math.PI * 2
        circle(ctx, p.x + Math.cos(h) * 40, p.y + Math.sin(h) * 40, 7)
        ctx.fillStyle = C.white
        ctx.fill()
        ctx.lineWidth = 3
        ctx.strokeStyle = C.ink
        ctx.stroke()
        const up = this.sp(q.x, q.y + hop * 16, pl)
        label(ctx, ART[this.all[i][it.k % 30].art], up.x, up.y, 38, { angle: a + (it.side ? Math.PI : 0), outline: null })
        if (it.side) { const s = this.sp(q.x + 28, q.y - 28, pl); label(ctx, '2nd', s.x, s.y, 14, { angle: a, fill: C.yellow }) }
      })
      label(ctx, `${me.n} points · them ${this.p[1 - pl].n}`, t.x, t.y, 18, { angle: a })
    }
    this.drawClock(ctx, this.timeLeft, DURATION, 44, 24)
  }
}
