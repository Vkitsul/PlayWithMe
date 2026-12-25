// Village Roads: join all the houses with as little road as you can; nobody has to get home again. It is played like Post Round
// (games/postround.js): the shorter net wins, equal ones go to the quicker builder. The same village for both. First to three.

import { PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, seg } from '../draw.js'
import { GOAL, PostRound } from './postround.js'

export const HOUSES = 9, TIME = 22
const GAP = 66

const far = (map, a, b) => Math.hypot(map[a].x - map[b].x, map[a].y - map[b].y)
export const net = (map, roads) => roads.reduce((s, [a, b]) => s + far(map, a, b), 0)

/** Everything that can be reached from house i. */
export function reach(roads, i) {
  const out = new Set([i])
  for (const j of out) for (const [a, b] of roads) { if (a === j) out.add(b); if (b === j) out.add(a) }
  return out
}

/** The shortest net: always the shortest road that joins two parts. */
export function shortest(map) {
  const all = map.flatMap((_, a) => map.map((_, b) => [a, b]).filter(([x, y]) => x < y)).sort((p, q) => far(map, ...p) - far(map, ...q)), roads = []
  for (const r of all) if (!reach(roads, r[0]).has(r[1])) roads.push(r)
  return roads
}

export function village(random = Math.random) {
  for (;;) {
    const map = []
    for (let k = 0; k < 300 && map.length < HOUSES; k++) {
      const p = { x: 40 + random() * 298, y: 84 + random() * 275 }
      if (map.every(q => Math.hypot(p.x - q.x, p.y - q.y) > GAP)) map.push(p)
    }
    if (map.length === HOUSES) return map
  }
}

export class VillageRoads extends PostRound {
  get hint() { return 'Slide from house to house to build a road, again to take it away · join them all · the shorter net wins · first to three' }

  round() {
    this.map = village()
    this.top = net(this.map, shortest(this.map))
    this.t0 = this.time
    this.done = false
    this.p = PLAYERS.map(() => ({ roads: [], end: null, id: null, from: null }))
  }

  get praise() { return 'Better roads!' }
  long(me) { return net(this.map, me.roads) }

  house(x, y, pl) { const l = this.lp(x, y, pl); return this.map.findIndex(q => Math.hypot(q.x - l.x, q.y - l.y) < 31) }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], i = this.house(x, y, pl)
    if (!this.live || this.over || this.done || me.end !== null || me.id !== null || i < 0) return
    Object.assign(me, { id, from: i })
    sfx('tick')
  }

  touchMove(id, x, y, pl) {
    const me = this.p[pl], i = me.id === id ? this.house(x, y, pl) : -1
    if (i < 0 || i === me.from || this.over || this.done || me.end !== null) return
    const a = Math.min(i, me.from), b = Math.max(i, me.from), n = me.roads.length
    me.from = i
    me.roads = me.roads.filter(r => r[0] !== a || r[1] !== b)
    if (me.roads.length < n) return sfx('tick')
    // A road between two houses that are joined already would only be longer.
    if (reach(me.roads, a).has(b)) return buzz(20)
    me.roads.push([a, b])
    sfx('tap')
    buzz(5)
    if (me.roads.length < this.map.length - 1) return
    me.end = this.time
    sfx('pop')
    if (this.p.every(q => q.end !== null)) this.judge()
  }

  touchUp(id, x, y, pl) { if (this.p[pl].id === id) Object.assign(this.p[pl], { id: null, from: null }) }

  tick() { if (!this.done && this.time - this.t0 > TIME) this.judge() }

  /** A cottage with a door, a lit window and a smoking chimney once a road reaches it. */
  cottage(ctx, i, on, color) {
    ctx.beginPath()
    ctx.ellipse(3, 17, 24, 7, 0, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(30,60,20,0.3)'
    ctx.fill()
    box(ctx, 7, -25, 8, 15, '#B5694A', { stroke: C.ink, line: 3, r: 2 })
    if (on) for (let k = 0; k < 3; k++) { const u = (this.time * 0.6 + k / 3 + i * 0.17) % 1; disc(ctx, 11 + Math.sin(u * 5) * 3, -28 - u * 18, 3 + u * 3, `rgba(255,255,255,${0.7 * (1 - u)})`, 0, false) }
    box(ctx, -17, -7, 34, 24, ['#FFF6E4', '#FFE3C9', '#E4EEFF'][i % 3], { stroke: C.ink, line: 3.5, r: 3 })
    box(ctx, -11, 3, 9, 14, '#8A5230', { stroke: C.ink, line: 2, r: 3 })
    box(ctx, 3, 0, 9, 8, on ? '#FFE27A' : '#8FB4D9', { stroke: C.ink, line: 2, r: 2 })
    ctx.beginPath()
    ctx.moveTo(-23, -5)
    ctx.lineTo(0, -25)
    ctx.lineTo(23, -5)
    ctx.closePath()
    ctx.lineJoin = 'round'
    ctx.fillStyle = color
    ctx.fill()
    ctx.lineWidth = 3.5
    ctx.strokeStyle = C.ink
    ctx.stroke()
  }

  draw(ctx) {
    const on = this.live || this.over
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), at = i => this.sp(this.map[i].x, this.map[i].y, pl), t = this.sp(this.W / 2, 22, pl), u = this.sp(this.W / 2, 46, pl), TILE = ['#E8925A', '#C9708F', '#8C7BC9']
      if (on) {
        for (const [w, col] of [[16, C.ink], [11, '#D9B27A']]) for (const [i, j] of me.roads) { const p = at(i), q = at(j); seg(ctx, p.x, p.y, q.x, q.y, col, w) }
        // Pebbles along the way.
        for (const [i, j] of me.roads) { const p = at(i), q = at(j), n = Math.floor(Math.hypot(p.x - q.x, p.y - q.y) / 11); for (let k = 1; k < n; k++) disc(ctx, p.x + ((q.x - p.x) * k) / n + (k % 2 ? 2 : -2), p.y + ((q.y - p.y) * k) / n + (k % 2 ? -2 : 2), 1.8, '#FFF1D2', 0, false) }
        const group = reach(me.roads, me.roads.at(-1)?.[0] ?? -1)
        this.map.forEach((_, i) => {
          const p = at(i)
          if (me.from === i) disc(ctx, p.x, p.y, 27, 'rgba(255,255,255,0.6)', 0, false)
          this.facing(ctx, this.map[i].x, this.map[i].y, pl, () => this.cottage(ctx, i, group.has(i), group.has(i) ? PLAYER_COLOR[pl] : TILE[i % 3]))
        })
      }
      label(ctx, `You ${this.score[pl]} · them ${this.score[1 - pl]} · first to ${GOAL}`, t.x, t.y, 17, { angle: a })
      const more = me.end === null ? null : Math.round((this.long(me) / this.top - 1) * 100)
      if (on) label(ctx, this.done ? (more === null ? 'Not joined in time' : more ? `${more}% longer than the best` : 'The shortest there is!') : `${Math.max(0, Math.ceil(TIME - (this.time - this.t0)))} s · ${this.map.length - 1 - me.roads.length} roads to go`, u.x, u.y, 17, { angle: a, fill: C.yellow })
    }
  }
}
