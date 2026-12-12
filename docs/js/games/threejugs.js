// Three Jugs, a very old puzzle: pour water from one jug into another until one of them holds just the asked litres. A pour
// only stops when one jug is empty or the other is full. Tap from, then to, or drag. The same jugs for both. First to three.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, label } from '../draw.js'

export const LEVELS = [[2, 3], [4, 4], [5, 7]], SETS = [[8, 5, 3], [7, 4, 3], [9, 5, 2], [10, 7, 3], [9, 7, 4], [8, 5, 2], [10, 6, 3]]
const LITRE = 17, FLOOR = 92, WIDE = 84, GAP = 112

export function pour(water, size, from, to) {
  const n = Math.min(water[from], size[to] - water[to]), out = [...water]
  out[from] -= n
  out[to] += n
  return out
}

/** Every amount that can be had in some jug, with the fewest pours it takes. */
export function amounts(size) {
  const start = [size[0], 0, 0], seen = new Set([start.join()]), best = new Map()
  for (let row = [start], n = 0; row.length; n++) {
    for (const w of row) for (const v of w) if (v && !best.has(v)) best.set(v, n)
    const next = []
    for (const w of row) for (const a of [0, 1, 2]) for (const b of [0, 1, 2]) {
      const t = a === b ? w : pour(w, size, a, b)
      if (!seen.has(t.join())) (seen.add(t.join()), next.push(t))
    }
    row = next
  }
  return best
}

export function task([low, high], random = Math.random) {
  const all = SETS.flatMap(size => [...amounts(size)].filter(([, n]) => n >= low && n <= high).map(([want]) => ({ size, want })))
  return all[Math.floor(random() * all.length)]
}

export class ThreeJugs extends Scene {
  get hint() { return 'Tap a jug, then the one to pour into · get just the asked litres in any jug · first to three' }

  build() {
    this.all = LEVELS.map(l => task(l))
    this.p = PLAYERS.map(() => ({ k: 0, water: [this.all[0].size[0], 0, 0], pick: -1, id: null }))
  }

  jug(x, y, pl) {
    const l = this.lp(x, y, pl), i = Math.round((l.x - this.W / 2) / GAP) + 1
    return i < 0 || i > 2 || l.y < FLOOR - 24 || l.y > FLOOR + 10 * LITRE + 30 ? -1 : i
  }

  drawStatic(ctx) { this.tabletop(ctx, 'picnic') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], i = this.jug(x, y, pl)
    if (!this.live || this.over || i < 0) return
    if (me.pick >= 0) return this.move(pl, i)
    if (!me.water[i]) return
    Object.assign(me, { pick: i, id })
    sfx('tick')
  }

  touchUp(id, x, y, pl) {
    const me = this.p[pl], i = this.jug(x, y, pl)
    if (me.id !== id) return
    me.id = null
    if (!this.over && me.pick >= 0 && i >= 0 && i !== me.pick) this.move(pl, i)
  }

  move(pl, to) {
    const me = this.p[pl], from = me.pick, { size, want } = this.all[me.k]
    Object.assign(me, { pick: -1, id: null })
    if (from === to) return
    me.water = pour(me.water, size, from, to)
    sfx('splash')
    buzz(6)
    if (!me.water.includes(want)) return
    sfx('cheer')
    if (me.k === LEVELS.length - 1) return this.finish(pl)
    me.k++
    me.water = [this.all[me.k].size[0], 0, 0]
    this.pop('Just right!', { players: [pl], size: 34, color: PLAYER_COLOR[pl], hold: 0.1 })
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), { size, want } = this.all[me.k], on = this.live || this.over
      if (on) size.forEach((cap, i) => {
        const x = this.W / 2 + (i - 1) * GAP, lift = me.pick === i ? 12 : 0
        const tub = (h, wide, col, o) => { const p = this.sp(x - wide / 2, FLOOR + lift, pl), q = this.sp(x + wide / 2, FLOOR + lift + h, pl); box(ctx, Math.min(p.x, q.x), Math.min(p.y, q.y), wide, h, col, o) }
        tub(cap * LITRE + 8, WIDE, 'rgba(255,255,255,0.75)', { stroke: me.pick === i ? C.yellow : C.ink, line: 6, r: 12 })
        if (me.water[i]) tub(me.water[i] * LITRE, WIDE - 12, '#4FB4FF', { r: 8 })
        const n = this.sp(x, FLOOR + lift + (cap * LITRE) / 2, pl), c = this.sp(x, FLOOR - 18, pl)
        label(ctx, `${me.water[i]}`, n.x, n.y, 32, { angle: a })
        label(ctx, `holds ${cap}`, c.x, c.y, 15, { angle: a })
      })
      const w = this.sp(this.W / 2, 322, pl), t = this.sp(this.W / 2, 34, pl)
      if (on) label(ctx, `Get ${want} litre${want > 1 ? 's' : ''}`, w.x, w.y, 28, { angle: a, fill: C.yellow })
      label(ctx, `Task ${me.k + 1} of ${LEVELS.length} · them ${this.p[1 - pl].k + 1}`, t.x, t.y, 18, { angle: a })
    }
  }
}
