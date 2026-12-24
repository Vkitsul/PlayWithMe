// Pearl Loop: one closed thread through all the pearls. On a black pearl it turns, and goes straight on through the squares before and
// after; on a white one it goes straight, and turns just before or just after. It never crosses itself and need not visit every
// square. The same board for both; first to close the loop.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, seg, shine } from '../draw.js'

export const N = 6
const SIDE = 52, MID = 216

export const key = (a, b) => (a < b ? a * 36 + b : b * 36 + a)
const ends = k => [Math.floor(k / 36), k % 36]
const beside = (a, b) => Math.abs((a % N) - (b % N)) + Math.abs(Math.floor(a / N) - Math.floor(b / N)) === 1

/** The neighbours each square is joined to. */
export function links(edges) {
  const out = Array.from({ length: N * N }, () => [])
  for (const k of edges) { const [a, b] = ends(k); out[a].push(b); out[b].push(a) }
  return out
}

const straight = l => l.length === 2 && Math.abs(l[0] - l[1]) !== N + 1 && Math.abs(l[0] - l[1]) !== N - 1

/** 'black' or 'white' if a pearl of that colour could lie on the square, else null. */
export function pearlAt(join, i) {
  if (join[i].length !== 2 || join[i].some(j => join[j].length !== 2)) return null
  if (straight(join[i])) return join[i].some(j => !straight(join[j])) ? 'white' : null
  return join[i].every(j => straight(join[j])) ? 'black' : null
}

/** A region of the 5 by 5 squares between the points, grown without holes; its edge is the loop. */
export function loop(random) {
  const M = N - 1, on = new Set([Math.floor(random() * M * M)]), has = (r, c) => r >= 0 && c >= 0 && r < M && c < M && on.has(r * M + c)
  for (let tries = 0; tries < 400 && on.size < 14; tries++) {
    const i = Math.floor(random() * M * M), r = Math.floor(i / M), c = i % M
    if (on.has(i)) continue
    // Going round the square once, filled and empty change just twice: no hole and no touching corners.
    const ring = [[-1, 0], [-1, 1], [0, 1], [1, 1], [1, 0], [1, -1], [0, -1], [-1, -1]].map(([dr, dc]) => has(r + dr, c + dc))
    if (ring.filter((v, k) => v !== ring[(k + 1) % 8]).length === 2 && (ring[0] || ring[2] || ring[4] || ring[6])) on.add(i)
  }
  const edges = new Set()
  for (let r = -1; r < M; r++) for (let c = -1; c < M; c++) {
    if (has(r, c) !== has(r, c + 1) && r >= 0) edges.add(key(r * N + c + 1, (r + 1) * N + c + 1))
    if (has(r, c) !== has(r + 1, c) && c >= 0) edges.add(key((r + 1) * N + c, (r + 1) * N + c + 1))
  }
  return edges
}

export function makePearls(random = Math.random) {
  for (;;) {
    const answer = loop(random), join = links(answer), pearls = join.map((_, i) => pearlAt(join, i)), n = c => pearls.filter(p => p === c).length
    if (answer.size < 18 || n('black') < 2 || n('white') < 4) continue
    // Not every white one is needed.
    return { answer, pearls: pearls.map(p => (p === 'white' && random() < 0.3 ? null : p)) }
  }
}

/** Are the pieces one closed thread, all of them? */
export function oneLoop(edges) {
  const join = links(edges)
  if (!edges.size || join.some(l => l.length && l.length !== 2)) return false
  const start = join.findIndex(l => l.length)
  let n = 1, last = start, i = join[start][0]
  while (i !== start) { const next = join[i].find(j => j !== last); last = i; i = next; n++ }
  return n === edges.size
}

export const solved = (pearls, edges) => oneLoop(edges) && pearls.every((p, i) => !p || pearlAt(links(edges), i) === p)

export class PearlLoop extends Scene {
  get hint() { return 'One closed loop · black: turn here, straight before and after · white: straight here, turn just before or after' }

  build() {
    this.pz = makePearls()
    this.p = PLAYERS.map(() => ({ edges: new Set(), id: null, last: null }))
  }

  at(i) { return { x: this.W / 2 + ((i % N) - (N - 1) / 2) * SIDE, y: MID + ((N - 1) / 2 - Math.floor(i / N)) * SIDE } }
  right(edges) { return solved(this.pz.pearls, edges) }
  cell(l) { return [...Array(N * N).keys()].findIndex((_, k) => Math.max(Math.abs(this.at(k).x - l.x), Math.abs(this.at(k).y - l.y)) < SIDE * 0.42) }

  drawStatic(ctx) { this.ground(ctx, 'sea') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], i = this.cell(this.lp(x, y, pl))
    if (this.live && !this.over && me.id === null && i >= 0) Object.assign(me, { id, last: i })
  }

  touchMove(id, x, y, pl) {
    const me = this.p[pl]
    if (me.id !== id || this.over) return
    const i = this.cell(this.lp(x, y, pl))
    if (i < 0 || i === me.last) return
    // A quick finger may skip squares: go on along the row or column.
    while (me.last !== i) {
      const dc = Math.sign((i % N) - (me.last % N)), dr = Math.sign(Math.floor(i / N) - Math.floor(me.last / N)), next = me.last + (dc || dr * N)
      this.join(me, me.last, next)
      me.last = next
    }
    if (!this.right(me.edges)) return
    sfx('cheer')
    this.finish(pl)
  }

  touchUp(id, x, y, pl) { if (this.p[pl].id === id) this.p[pl].id = null }

  join(me, a, b) {
    const k = key(a, b), all = links(me.edges)
    if (!beside(a, b)) return
    if (me.edges.delete(k)) return sfx('tick')
    if (all[a].length > 1 || all[b].length > 1) return buzz(20)
    me.edges.add(k)
    sfx('tap')
    buzz(4)
  }

  thread(ctx, pl) {
    for (const [w, col] of [[13, C.ink], [8, PLAYER_COLOR[pl]], [2.5, 'rgba(255,255,255,0.55)']]) for (const k of this.p[pl].edges) {
      const [u, v] = ends(k).map(i => this.at(i)), p = this.sp(u.x, u.y, pl), q = this.sp(v.x, v.y, pl)
      seg(ctx, p.x, p.y, q.x, q.y, col, w)
    }
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], join = links(me.edges), a = this.angle(pl), m = this.sp(this.W / 2, MID, pl), t = this.sp(this.W / 2, 34, pl), good = g => { const j = links(g); return this.pz.pearls.filter((p, i) => p && pearlAt(j, i) === p).length }
      box(ctx, m.x - (N * SIDE) / 2 - 7, m.y - (N * SIDE) / 2 - 7, N * SIDE + 14, N * SIDE + 14, '#7A5236', { stroke: C.ink, line: 5, r: 14 })
      for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) disc(ctx, m.x + u * ((N * SIDE) / 2 + 1), m.y + v * ((N * SIDE) / 2 + 1), 9, '#FFD35C', 3)
      this.pz.pearls.forEach((_, i) => { const q = this.at(i), p = this.sp(q.x, q.y, pl); box(ctx, p.x - SIDE / 2 + 1.5, p.y - SIDE / 2 + 1.5, SIDE - 3, SIDE - 3, (i + Math.floor(i / N)) % 2 ? '#BFA8E2' : '#CDB9E8', { r: 9 }); disc(ctx, p.x, p.y, 3, 'rgba(80,50,130,0.35)', 0, false) })
      if (this.live || this.over) this.pz.pearls.forEach((v, i) => {
        if (!v) return
        const q = this.at(i), p = this.sp(q.x, q.y, pl)
        const right = pearlAt(join, i) === v, r = 17 + (right ? Math.sin(this.time * 5 + i) : 0)
        if (right) disc(ctx, p.x, p.y, 23, '#7BE08A', 0, false)
        disc(ctx, p.x, p.y, r, v === 'black' ? '#3B3552' : C.white, 4)
        // Mother-of-pearl: pink on one side, sea green on the other.
        disc(ctx, p.x + 5, p.y + 5, 8, v === 'black' ? 'rgba(120,110,200,0.4)' : 'rgba(255,170,205,0.4)', 0, false)
        disc(ctx, p.x - 5, p.y + 3, 6, v === 'black' ? 'rgba(90,190,190,0.3)' : 'rgba(140,225,215,0.4)', 0, false)
        shine(ctx, p.x, p.y, r)
      })
      this.thread(ctx, pl)
      label(ctx, `${good(me.edges)} of ${this.pz.pearls.filter(Boolean).length} pearls right · them ${good(this.p[1 - pl].edges)}`, t.x, t.y, 17, { angle: a })
    }
  }
}
