// Knight Swap: two red and two blue knights on a small board. Bring each one to a star of its colour, hopping like chess knights. The same
// boards for both; first through three.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, chessman, label } from '../draw.js'

export const COLS = 4, ROWS = 3, BOARDS = 3
const SIDE = 74, Y = 205, TINT = ['#3D8BFF', '#FF5A6B']
const ALL = [...Array(COLS * ROWS).keys()]
export const HOPS = ALL.map(i => ALL.filter(j => { const c = Math.abs((i % COLS) - (j % COLS)), r = Math.abs(Math.floor(i / COLS) - Math.floor(j / COLS)); return c * r === 2 }))

/** The fewest hops from one board (0, 1 or null on each square) to every other one, as a map. */
function walk(from) {
  const key = b => b.map(v => v ?? '-').join(''), far = new Map([[key(from), 0]]), list = [from]
  for (const b of list) b.forEach((v, i) => {
    if (v === null) return
    for (const j of HOPS[i]) {
      if (b[j] !== null) continue
      const n = [...b]
      n[j] = v
      n[i] = null
      const k = key(n)
      if (!far.has(k)) { far.set(k, far.get(key(b)) + 1); list.push(n) }
    }
  })
  return list.map(b => ({ b, far: far.get(key(b)) }))
}

/** A start and a goal that lie `hops` apart. */
export function makeBoard(hops, random = Math.random) {
  for (;;) {
    const start = Array(COLS * ROWS).fill(null)
    for (const v of [0, 0, 1, 1]) { let i; do i = Math.floor(random() * ALL.length); while (start[i] !== null); start[i] = v }
    const ends = walk(start).filter(e => e.far === hops)
    if (ends.length) return { start, goal: ends[Math.floor(random() * ends.length)].b }
  }
}

export const solved = (g, at) => at.every((v, i) => v === g.goal[i])

export class KnightSwap extends Scene {
  get hint() { return 'Tap a knight, then a square it can hop to · every knight onto a star of its colour · first through three' }

  build() {
    this.all = [5, 7, 9].map(n => makeBoard(n))
    this.p = PLAYERS.map(() => ({ k: 0, at: [...this.all[0].start], pick: null, n: 0 }))
  }

  at(i) { return { x: this.W / 2 + ((i % COLS) - (COLS - 1) / 2) * SIDE, y: Y + ((ROWS - 1) / 2 - Math.floor(i / COLS)) * SIDE } }

  drawStatic(ctx) { this.ground(ctx, 'courtyard') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl), i = ALL.findIndex(k => Math.max(Math.abs(this.at(k).x - l.x), Math.abs(this.at(k).y - l.y)) < SIDE / 2)
    if (!this.live || this.over || i < 0) return
    if (me.at[i] !== null) { me.pick = me.pick === i ? null : i; return sfx('tick') }
    if (me.pick === null || !HOPS[me.pick].includes(i)) return buzz(12)
    me.at[i] = me.at[me.pick]
    me.at[me.pick] = null
    me.pick = null
    me.n++
    sfx('tap')
    buzz(6)
    if (!solved(this.all[me.k], me.at)) return
    if (me.k + 1 === BOARDS) { sfx('cheer'); return this.finish(pl) }
    me.k++
    me.at = [...this.all[me.k].start]
    sfx('pop')
    this.pop('Next one!', { players: [pl], size: 34, color: PLAYER_COLOR[pl], hold: 0.3 })
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), m = this.sp(this.W / 2, Y, pl), t = this.sp(this.W / 2, 44, pl), { goal } = this.all[me.k], to = me.pick === null ? [] : HOPS[me.pick].filter(j => me.at[j] === null)
      box(ctx, m.x - (COLS * SIDE) / 2 - 7, m.y - (ROWS * SIDE) / 2 - 7, COLS * SIDE + 14, ROWS * SIDE + 14, '#7A5236', { stroke: C.ink, line: 5, r: 14 })
      for (const i of ALL) {
        const q = this.at(i), p = this.sp(q.x, q.y, pl)
        box(ctx, p.x - SIDE / 2, p.y - SIDE / 2, SIDE, SIDE, to.includes(i) ? '#FFE27A' : ((i % COLS) + Math.floor(i / COLS)) % 2 ? '#C99B6B' : '#F3DFB8', {})
        if (!this.live && !this.over) continue
        const v = me.at[i], g = goal[i], s = this.sp(q.x + (v === null ? 0 : 25), q.y + (v === null ? 0 : 25), pl)
        if (g !== null && v === null) label(ctx, '★', s.x, s.y, 42, { angle: a, fill: TINT[g] })
        if (v === null) continue
        ctx.save()
        ctx.translate(p.x, p.y)
        ctx.rotate(a)
        ctx.scale(1.2, 1.2)
        if (me.pick === i) ctx.translate(0, -4 + Math.sin(this.time * 8) * 2)
        chessman(ctx, 'n', TINT[v])
        ctx.restore()
        // The star it stands on peeps out at the corner.
        if (g !== null) label(ctx, '★', s.x, s.y, 22, { angle: a, fill: TINT[g], outline: g === v ? C.white : C.ink })
      }
      label(ctx, `Board ${me.k + 1} of ${BOARDS} · ${me.n} hops · them board ${this.p[1 - pl].k + 1}`, t.x, t.y, 16, { angle: a })
    }
  }
}
