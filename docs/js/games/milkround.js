// Milk Round: start at the dairy, call at all seven houses and drive home again. Tap the houses in the order you like; tap
// the last one again to take it back. The shorter round wins, and if both are as short, the quicker one. Twenty seconds
// a round. First to three.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, seg } from '../draw.js'

export const GOAL = 3, HOUSES = 7, TIME = 20

/** The dairy first, then the houses, none too close to another. */
export function town(W, H, random = Math.random) {
  for (;;) {
    const list = [{ x: W / 2, y: 70 }]
    for (let k = 0; k < 300 && list.length <= HOUSES; k++) {
      const h = { x: 36 + random() * (W - 72), y: 76 + random() * (H - 126) }
      if (list.every(o => Math.hypot(o.x - h.x, o.y - h.y) > 70)) list.push(h)
    }
    if (list.length > HOUSES) return list
  }
}

const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)

/** Length of the round over these houses and home again. */
export const length = (town, order) => order.reduce((s, h, k) => s + far(town[h], town[order[k - 1] ?? 0]), 0) + far(town[order.at(-1) ?? 0], town[0])

/** The shortest round there is. shortcut: tries every order, fine for seven houses; more need something cleverer. */
export function shortest(town) {
  let best = Infinity
  const go = (at, left, sum) => {
    if (sum >= best) return
    if (!left.length) return void (best = Math.min(best, sum + far(town[at], town[0])))
    for (const h of left) go(h, left.filter(x => x !== h), sum + far(town[at], town[h]))
  }
  go(0, town.map((_, i) => i).slice(1), 0)
  return best
}

export class MilkRound extends Scene {
  get hint() { return 'Tap all the houses in the order that makes the shortest round · first to three' }

  build() {
    this.score = [0, 0]
    this.next()
  }

  begin() { this.t0 = this.time }

  next() {
    this.town = town(this.W, this.H)
    this.t0 = this.time
    this.best = null
    this.p = PLAYERS.map(() => ({ order: [], done: null }))
  }

  drawStatic(ctx) { this.ground(ctx, 'meadow') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl), h = this.town.findIndex((h, i) => i && far(h, l) < 35)
    if (!this.live || this.over || this.best !== null || me.done !== null || h < 0) return
    if (me.order.at(-1) === h) me.order.pop()
    else if (me.order.includes(h)) return
    else me.order.push(h)
    sfx(`note${me.order.length % 4}`)
    buzz(6)
    if (me.order.length === HOUSES) me.done = this.time
  }

  tick() {
    if (this.best !== null || (this.time - this.t0 < TIME && this.p.some(me => me.done === null))) return
    this.best = shortest(this.town)
    const [a, b] = this.p.map(me => (me.done === null ? Infinity : Math.round(length(this.town, me.order))))
    // Equal rounds go to the quicker driver; nobody home in time, nobody scores.
    const won = a === b ? (a === Infinity || this.p[0].done === this.p[1].done ? null : this.p[0].done < this.p[1].done ? 0 : 1) : a < b ? 0 : 1
    for (const pl of PLAYERS) this.pop(won === null ? 'Too late!' : won === pl ? (a === b ? 'Quicker!' : 'Shorter!') : a === b ? 'Same, but slower' : 'Longer…', { players: [pl], size: 32, color: won === pl ? PLAYER_COLOR[pl] : C.white, hold: 0.7 })
    if (won !== null) this.score[won]++
    sfx(won === null ? 'thud' : 'cheer')
    if (won !== null && this.score[won] >= GOAL) return this.after(1.2, () => this.finish(won))
    this.after(2.6, () => this.next())
  }

  draw(ctx) {
    const left = Math.max(0, Math.ceil(TIME - (this.time - this.t0)))
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), at = i => this.sp(this.town[i].x, this.town[i].y, pl)
      const stops = [0, ...me.order, ...(me.done !== null ? [0] : [])]
      for (const [col, w] of [[C.ink, 17], ['#8A8FA0', 12], [PLAYER_COLOR[pl], 4]]) stops.slice(1).forEach((h, k) => { const p = at(stops[k]), q = at(h); seg(ctx, p.x, p.y, q.x, q.y, col, w) })
      if (this.live || this.over) this.town.forEach((_, i) => {
        const p = at(i), on = me.order.includes(i)
        ctx.save()
        ctx.translate(p.x, p.y)
        ctx.rotate(a)
        if (!i) {
          // The dairy: a silo beside it.
          box(ctx, 15, -22, 15, 38, C.white, { stroke: C.ink, line: 3.5, r: 7 })
          ctx.fillStyle = 'rgba(62,139,255,0.35)'
          ctx.fillRect(18, -8, 9, 6)
        } else box(ctx, 7, -23, 7, 13, '#A8642F', { stroke: C.ink, line: 3, r: 2 })
        box(ctx, -15, -6, 30, 22, i ? (on ? PLAYER_COLOR[pl] : C.cream) : '#8FC7FF', { stroke: C.ink, line: 4, r: 4 })
        box(ctx, -4, 3, 8, 13, '#8A5230', { stroke: C.ink, line: 2.5, r: 2 })
        for (const x of [-10, 10]) box(ctx, x - 3, 1, 6, 6, on ? C.yellow : '#BFE6FF', { stroke: C.ink, line: 2, r: 1 })
        ctx.beginPath()
        ctx.moveTo(-20, -5)
        ctx.lineTo(0, -23)
        ctx.lineTo(20, -5)
        ctx.closePath()
        ctx.fillStyle = i ? '#E0654F' : C.white
        ctx.fill()
        ctx.lineWidth = 4
        ctx.strokeStyle = C.ink
        ctx.stroke()
        // A bottle on the step of a house that is served.
        if (on) {
          box(ctx, 17, 3, 9, 14, C.white, { stroke: C.ink, line: 2.5, r: 3 })
          box(ctx, 18.5, -3, 6, 6, C.red, { stroke: C.ink, line: 2, r: 2 })
        }
        ctx.restore()
      })
      // The milk float stands where the round has got to.
      if (this.live || this.over) { const h = this.town[stops.at(-1)]; this.facing(ctx, h.x, h.y - 27, pl, () => {
        box(ctx, -19, -11, 27, 17, C.white, { stroke: C.ink, line: 3, r: 4 })
        box(ctx, 6, -6, 14, 12, PLAYER_COLOR[pl], { stroke: C.ink, line: 3, r: 4 })
        for (const x of [-14, -7, 0]) seg(ctx, x, -6, x, 1, PLAYER_COLOR[pl], 3)
        for (const x of [-11, 11]) disc(ctx, x, 7, 4.5, C.ink, 0, false), disc(ctx, x, 7, 1.8, C.white, 0, false)
      }) }
      const t = this.sp(this.W / 2, 24, pl)
      const text = this.best === null ? `You ${this.score[pl]} · them ${this.score[1 - pl]} · ${left} s` : me.done === null ? 'Not home in time' : `${Math.round(length(this.town, me.order))} m · the best is ${Math.round(this.best)} m`
      label(ctx, text, t.x, t.y, 17, { angle: a })
    }
  }
}
