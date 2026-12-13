// Lost Luggage: your ticket shows a colour and a pattern. Take only the cases from the two belts that have both; a wrong one costs a point.
// After a while there is a new ticket. The same belts for both; most points in forty-five seconds.

import { Scene, PLAYERS, buzz, leader, sfx } from '../engine.js'
import { C, box, disc, label, seg } from '../draw.js'

export const DURATION = 45, TICKET = 7.5
const TINT = ['#FF5A6B', '#4FA3FF', '#FFC93D', '#5CC46A'], BELTS = [{ y: 148, way: 1 }, { y: 246, way: -1 }], FAR = 470

/** The tickets one after the other, and for each belt what comes when: the colour 0..3 and the pattern 0..2. */
export function day(random = Math.random) {
  const d = k => Math.floor(random() * k), tickets = []
  while (tickets.length < 7) { const k = [d(4), d(3)]; if (`${k}` !== `${tickets.at(-1)}`) tickets.push(k) }
  const belts = BELTS.map(() => {
    const out = []
    for (let t = -3; t < DURATION; t += 0.95 - 0.35 * (Math.max(0, t) / DURATION) + random() * 0.35) {
      const own = tickets[Math.min(6, Math.max(0, Math.floor((t + 2) / TICKET)))], r = random()
      // Many cases are nearly right: the colour or the pattern only.
      out.push({ t, kind: r < 0.3 ? own : r < 0.55 ? [own[0], d(3)] : r < 0.8 ? [d(4), own[1]] : [d(4), d(3)] })
    }
    return out
  })
  return { tickets, belts }
}

export const ticketAt = (all, t) => all.tickets[Math.min(6, Math.max(0, Math.floor(t / TICKET)))]
/** How far along the belt a case is at time t; the belts run faster and faster. */
const run = t => 92 * t + 0.9 * t * Math.max(0, t)
export const along = (c, t) => run(t) - run(c.t)

export class LostLuggage extends Scene {
  get hint() { return 'Take the cases with the colour and the pattern of your ticket · a wrong one costs a point · the ticket changes' }

  build() {
    this.timeLeft = DURATION
    this.all = day()
    this.p = PLAYERS.map(() => ({ n: 0, took: new Set() }))
  }

  get now() { return DURATION - this.timeLeft }

  drawStatic(ctx) {
    this.ground(ctx, 'city')
    for (const pl of PLAYERS) for (const b of BELTS) { const p = this.sp(this.W / 2, b.y - 12, pl); box(ctx, p.x - this.w / 2 - 10, p.y - 36, this.w + 20, 72, '#4A4760', { stroke: C.ink, line: 5 }) }
  }

  at(b, c) { const d = along(c, this.now); return { x: BELTS[b].way > 0 ? d - 46 : this.W + 46 - d, y: BELTS[b].y } }

  touchDown(id, x, y, pl) {
    if (!this.live || this.over) return
    const me = this.p[pl], l = this.lp(x, y, pl)
    for (const b of [0, 1]) for (const [k, c] of this.all.belts[b].entries()) {
      const p = this.at(b, c)
      if (me.took.has(`${b},${k}`) || Math.abs(p.x - l.x) > 33 || Math.abs(p.y - l.y) > 36) continue
      const own = ticketAt(this.all, this.now), good = c.kind[0] === own[0] && c.kind[1] === own[1], s = this.sp(p.x, p.y, pl)
      me.took.add(`${b},${k}`)
      me.n = Math.max(0, me.n + (good ? 1 : -1))
      sfx(good ? 'pop' : 'splat')
      buzz(good ? 8 : 25)
      this.puff(s.x, s.y, good ? TINT[c.kind[0]] : '#8A84A8', 14, 7)
      return this.pop(good ? '+1' : '−1', { players: [pl], at: { x: p.x, y: p.y + 36 }, size: 25, color: good ? C.yellow : '#FF8A7A', hold: 0.12 })
    }
  }

  tick(dt) {
    const old = ticketAt(this.all, this.now)
    this.timeLeft -= dt
    if (ticketAt(this.all, this.now) !== old) { sfx('go'); this.changed = this.time }
    if (this.timeLeft <= 0) this.finish(leader(this.p.map(p => p.n)))
  }

  /** A case in the middle of a player's own coordinates. */
  bag(ctx, x, y, [tint, pattern], k = 1) {
    box(ctx, x - 11 * k, y - 29 * k, 22 * k, 14 * k, 'rgba(0,0,0,0)', { stroke: C.ink, line: 5 * k, r: 5 * k })
    box(ctx, x - 28 * k, y - 20 * k, 56 * k, 42 * k, TINT[tint], { stroke: C.ink, line: 3.5 * k, r: 8 * k })
    if (pattern === 0) for (const d of [-14, 0, 14]) seg(ctx, x + d * k, y - 15 * k, x + d * k, y + 17 * k, C.white, 5 * k)
    if (pattern === 1) for (const [dx, dy] of [[-16, -9], [0, -9], [16, -9], [-16, 10], [0, 10], [16, 10]]) disc(ctx, x + dx * k, y + dy * k, 4 * k, C.white, 0, false)
    if (pattern === 2) label(ctx, '★', x, y + 1 * k, 34 * k, { fill: C.white, outline: null })
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), t = this.sp(this.W / 2, 22, pl), m = this.sp(this.W / 2, 332, pl), here = (p, f) => { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(a); f(); ctx.restore() }
      if (this.live || this.over) {
        for (const b of [0, 1]) {
          const q = this.sp(this.W / 2, BELTS[b].y - 33, pl)
          for (let k = -8; k < 9; k++) { const p = this.sp(this.W / 2 + k * 30 + BELTS[b].way * (run(this.now) % 30), BELTS[b].y - 38, pl); if (Math.abs(p.x - q.x) < this.w / 2) seg(ctx, p.x - 6, p.y, p.x + 6, p.y, '#8A86A8', 4) }
          this.all.belts[b].forEach((c, k) => { const d = along(c, this.now); if (d > 0 && d < FAR && !me.took.has(`${b},${k}`)) here(this.sp(this.at(b, c).x, BELTS[b].y, pl), () => this.bag(ctx, 0, 0, c.kind)) })
        }
        const fresh = Math.max(0, 1 - (this.time - (this.changed ?? -9)) / 0.5)
        here(m, () => {
          box(ctx, -86, -36, 172, 74, '#FFF6DF', { stroke: fresh > 0 ? C.yellow : C.ink, line: 4 + fresh * 5, r: 12 })
          label(ctx, 'Yours:', -42, 2, 20, { fill: C.ink, outline: null })
          this.bag(ctx, 36, 4, ticketAt(this.all, this.now), 1 + fresh * 0.2)
        })
      }
      label(ctx, `${me.n} cases · them ${this.p[1 - pl].n}`, t.x, t.y, 17, { angle: a })
    }
    this.drawClock(ctx, this.timeLeft, DURATION, 44, 24)
  }
}
