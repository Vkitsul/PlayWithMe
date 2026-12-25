// Post Round: start at the post office, call at every house once, and the way home closes by itself. The shorter round wins;
// two rounds of the same length go to the quicker postman. The same village for both. First to three.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, disc, label, seg } from '../draw.js'

export const GOAL = 3, HOUSES = 7, TIME = 20
const GAP = 72

/** How long the round over these stops is, home again at the end. */
export const length = (map, way) => way.reduce((s, i, k) => { const a = map[i], b = map[way[(k + 1) % way.length]]; return s + Math.hypot(a.x - b.x, a.y - b.y) }, 0)

/** The shortest round of all. */
export function best(map) {
  let top = Infinity
  const go = (way, sum) => {
    const a = map[way.at(-1)]
    if (sum >= top) return
    if (way.length === map.length) return void (top = Math.min(top, sum + Math.hypot(a.x - map[0].x, a.y - map[0].y)))
    map.forEach((b, i) => way.includes(i) || go([...way, i], sum + Math.hypot(a.x - b.x, a.y - b.y)))
  }
  go([0], 0)
  return top
}

/** Always on to the nearest house. */
export function greedy(map) {
  const way = [0], far = (a, b) => Math.hypot(map[a].x - map[b].x, map[a].y - map[b].y)
  while (way.length < map.length) way.push(map.map((_, i) => i).filter(i => !way.includes(i)).sort((a, b) => far(way.at(-1), a) - far(way.at(-1), b))[0])
  return way
}

/** The office and the houses; just going to the nearest one must not be good enough. */
export function village(random = Math.random) {
  for (;;) {
    const map = []
    for (let k = 0; k < 300 && map.length <= HOUSES; k++) {
      const p = { x: 40 + random() * 298, y: 84 + random() * 270 }
      if (map.every(q => Math.hypot(p.x - q.x, p.y - q.y) > GAP)) map.push(p)
    }
    if (map.length > HOUSES && length(map, greedy(map)) > best(map) * 1.04) return map
  }
}

export class PostRound extends Scene {
  get hint() { return 'Tap or drag from house to house, tap an old one to go back · the shorter round wins, then the quicker · first to three' }

  get praise() { return 'Better round!' }

  build() {
    this.score = [0, 0]
    this.round()
  }

  round() {
    this.map = village()
    this.top = best(this.map)
    this.t0 = this.time
    this.done = false
    this.p = PLAYERS.map(() => ({ way: [0], end: null, id: null }))
  }

  begin() { this.t0 = this.time }

  drawStatic(ctx) { this.ground(ctx, 'meadow') }

  visit(x, y, pl, back) {
    const me = this.p[pl], l = this.lp(x, y, pl)
    if (!this.live || this.over || this.done || me.end !== null) return
    const i = this.map.findIndex(q => Math.hypot(q.x - l.x, q.y - l.y) < 32)
    if (i < 0 || i === me.way.at(-1)) return
    const was = me.way.indexOf(i)
    if (was >= 0) {
      if (back) (me.way.length = was + 1, sfx('tick'))
      return
    }
    me.way.push(i)
    sfx('tap')
    buzz(5)
    if (me.way.length < this.map.length) return
    me.end = this.time
    sfx('pop')
    if (this.p.every(q => q.end !== null)) this.judge()
  }

  touchDown(id, x, y, pl) { this.visit(x, y, pl, true); this.p[pl].id = id }
  touchMove(id, x, y, pl) { if (this.p[pl].id === id) this.visit(x, y, pl, false) }
  touchUp(id, x, y, pl) { if (this.p[pl].id === id) this.p[pl].id = null }

  tick() { if (!this.done && this.time - this.t0 > TIME) this.judge() }

  long(me) { return length(this.map, me.way) }

  /** 0, 1, or -1 when nobody came home. */
  better() {
    const [a, b] = this.p.map(q => (q.end === null ? Infinity : this.long(q)))
    if (a === Infinity && b === Infinity) return -1
    return Math.abs(a - b) > 0.5 ? (a < b ? 0 : 1) : this.p[0].end <= this.p[1].end ? 0 : 1
  }

  judge() {
    this.done = true
    const w = this.better()
    sfx(w < 0 ? 'splat' : 'cheer')
    if (w >= 0) {
      this.score[w]++
      this.pop(this.praise, { players: [w], size: 30, color: PLAYER_COLOR[w], hold: 0.5 })
    }
    this.after(2.2, () => (w >= 0 && this.score[w] >= GOAL ? this.finish(w) : this.round()))
  }

  draw(ctx) {
    const on = this.live || this.over
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), at = i => this.sp(this.map[i].x, this.map[i].y, pl), t = this.sp(this.W / 2, 22, pl), u = this.sp(this.W / 2, 46, pl)
      if (on) {
        // Footpaths join every house to its two nearest.
        this.map.forEach((h, i) => {
          const near = this.map.map((q, j) => ({ j, d: Math.hypot(q.x - h.x, q.y - h.y) })).filter(q => q.j !== i).sort((m, n) => m.d - n.d).slice(0, 2)
          for (const { j, d } of near) for (let u = 0; u <= 1; u += 11 / d) { const q = this.sp(h.x + (this.map[j].x - h.x) * u, h.y + (this.map[j].y - h.y) * u, pl); disc(ctx, q.x, q.y, 4.5, 'rgba(240,214,150,0.75)', 0, false) }
        })
        const way = me.end === null ? me.way : [...me.way, 0]
        for (const [w, col] of [[11, C.ink], [6, '#FFE3A6']]) way.slice(1).forEach((i, k) => { const p = at(way[k]), q = at(i); seg(ctx, p.x, p.y, q.x, q.y, col, w) })
        this.map.forEach((_, i) => {
          const p = at(i), up = pl ? 1 : -1, seen = me.way.includes(i)
          if (!i) { disc(ctx, p.x, p.y, 23, C.yellow, 4); return label(ctx, '✉', p.x, p.y, 28, { angle: a }) }
          box(ctx, p.x - 15, p.y - 11, 30, 24, seen ? '#9BD37E' : C.cream, { stroke: C.ink, line: 4, r: 4 })
          ctx.beginPath()
          ctx.moveTo(p.x - 21, p.y + up * 9)
          ctx.lineTo(p.x, p.y + up * 27)
          ctx.lineTo(p.x + 21, p.y + up * 9)
          ctx.closePath()
          ctx.fillStyle = seen ? '#4E9A5B' : '#E0564A'
          ctx.fill()
          ctx.lineWidth = 4
          ctx.strokeStyle = C.ink
          ctx.stroke()
          this.facing(ctx, this.map[i].x, this.map[i].y, pl, () => {
            // A door, a lit window and a letter once the post is in.
            box(ctx, -10, -1, 9, 13, '#8A5230', { stroke: C.ink, line: 2.5, r: 2 })
            box(ctx, 3, -2, 8, 8, seen ? C.yellow : '#BFE6FF', { stroke: C.ink, line: 2.5, r: 2 })
            if (seen) box(ctx, 10, -24, 16, 11, C.white, { stroke: C.ink, line: 2.5, r: 2 }), seg(ctx, 11, -23, 18, -18, C.ink, 2), seg(ctx, 25, -23, 18, -18, C.ink, 2)
          })
        })
        const b = at(me.end === null ? me.way.at(-1) : 0)
        blob(ctx, b.x + 18, b.y, 14, PLAYER_COLOR[pl], { angle: a })
        ctx.save()
        ctx.translate(b.x + 18, b.y)
        ctx.rotate(a)
        box(ctx, -13, -14, 26, 6, '#3B4A8A', { stroke: C.ink, line: 2.5, r: 3 })
        box(ctx, -8, -21, 16, 9, '#3B4A8A', { stroke: C.ink, line: 2.5, r: 4 })
        ctx.restore()
      }
      label(ctx, `You ${this.score[pl]} · them ${this.score[1 - pl]} · first to ${GOAL}`, t.x, t.y, 17, { angle: a })
      const more = me.end === null ? null : Math.round((length(this.map, me.way) / this.top - 1) * 100)
      if (on) label(ctx, this.done ? (more === null ? 'Not home in time' : more ? `${more}% longer than the best` : 'The shortest there is!') : `${Math.max(0, Math.ceil(TIME - (this.time - this.t0)))} s`, u.x, u.y, 17, { angle: a, fill: C.yellow })
    }
  }
}
