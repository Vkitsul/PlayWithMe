// Corner Tiles: cover the floor with tiles shaped like an L, three squares each. Drag over three squares round a corner to lay
// one, tap it to take it up again. The dark squares stay free. The same floors for both. First to lay three.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, label } from '../draw.js'

/** Width, height and squares that stay free. */
export const FLOORS = [[4, 4, 1], [5, 5, 1], [5, 6, 3]]
const CELL = 52, MID = 212, PAINT = ['#FFD34D', '#7BD88F', '#FF9A6B', '#8FB8FF', '#E3A6FF', '#FF9ECF', '#6FD6D0', '#C9B28A', '#B9E06A']

/** Three squares round a corner: all inside one block of two by two. */
export function corner(w, cells) {
  const xs = cells.map(i => i % w), ys = cells.map(i => Math.floor(i / w))
  return new Set(cells).size === 3 && Math.max(...xs) - Math.min(...xs) === 1 && Math.max(...ys) - Math.min(...ys) === 1
}

/** Tiles that cover every square not in `full`, or null. */
export function cover(w, h, full, random = Math.random) {
  const i = full.indexOf(false)
  if (i < 0) return []
  const x = i % w, tiles = []
  // The first free square is the top one of its tile, so only these four can cover it.
  for (const t of [[i, i + 1, i + w], [i, i + 1, i + w + 1], [i, i + w, i + w + 1], [i, i + w, i + w - 1]]) {
    if (t.every(j => j < w * h && !full[j]) && t.every(j => Math.abs((j % w) - x) < 2)) tiles.push([random(), t])
  }
  for (const [, t] of tiles.sort((a, b) => a[0] - b[0])) {
    const rest = cover(w, h, full.map((v, j) => v || t.includes(j)), random)
    if (rest) return [t, ...rest]
  }
  return null
}

/** A floor that can be covered: its free squares. */
export function floor([w, h, free], random = Math.random) {
  for (;;) {
    const holes = [...Array(w * h).keys()].map(i => [random(), i]).sort((a, b) => a[0] - b[0]).slice(0, free).map(v => v[1])
    if (cover(w, h, Array.from({ length: w * h }, (_, i) => holes.includes(i)), random)) return holes
  }
}

export class CornerTiles extends Scene {
  get hint() { return 'Drag over three squares round a corner to lay a tile, tap it to take it up · first to cover three floors' }

  build() {
    this.all = FLOORS.map(f => floor(f))
    this.p = PLAYERS.map(() => ({ k: 0, tiles: [], drag: [], id: null }))
  }

  xy(i, [w, h]) { return { x: this.W / 2 + ((i % w) - (w - 1) / 2) * CELL, y: MID + (Math.floor(i / w) - (h - 1) / 2) * CELL } }

  square(x, y, pl) {
    const l = this.lp(x, y, pl), [w, h] = FLOORS[this.p[pl].k], c = Math.floor((l.x - this.W / 2) / CELL + w / 2), r = Math.floor((l.y - MID) / CELL + h / 2)
    return c < 0 || r < 0 || c >= w || r >= h ? -1 : r * w + c
  }

  drawStatic(ctx) { this.ground(ctx, 'courtyard') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], i = this.square(x, y, pl)
    if (!this.live || this.over || me.id !== null || i < 0) return
    const on = me.tiles.findIndex(t => t.includes(i))
    if (on >= 0) {
      me.tiles.splice(on, 1)
      return sfx('tick')
    }
    Object.assign(me, { id, drag: [] })
    this.lay(me, i, pl)
  }

  touchMove(id, x, y, pl) { if (this.p[pl].id === id) this.lay(this.p[pl], this.square(x, y, pl), pl) }
  touchUp(id, x, y, pl) { if (this.p[pl].id === id) Object.assign(this.p[pl], { id: null, drag: [] }) }

  lay(me, i, pl) {
    const [w, h, free] = FLOORS[me.k]
    if (i < 0 || me.drag.includes(i) || this.all[me.k].includes(i) || me.tiles.some(t => t.includes(i))) return
    me.drag = [...me.drag, i].slice(-3)
    if (!corner(w, me.drag)) return
    me.tiles.push(me.drag)
    Object.assign(me, { drag: [], id: null })
    sfx('tap')
    buzz(8)
    if (me.tiles.length * 3 < w * h - free) return
    sfx('cheer')
    if (me.k === FLOORS.length - 1) return this.finish(pl)
    Object.assign(me, { k: me.k + 1, tiles: [] })
    this.pop('All covered!', { players: [pl], size: 32, color: PLAYER_COLOR[pl], hold: 0.1 })
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), f = FLOORS[me.k], on = this.live || this.over, m = this.sp(this.W / 2, MID, pl), w = f[0] * CELL, h = f[1] * CELL
      box(ctx, m.x - w / 2 - 7, m.y - h / 2 - 7, w + 14, h + 14, '#8A6A4A', { stroke: C.ink, line: 5, r: 12 })
      for (let i = 0; i < f[0] * f[1]; i++) {
        const q = this.xy(i, f), p = this.sp(q.x, q.y, pl), hole = on && this.all[me.k].includes(i)
        box(ctx, p.x - CELL / 2 + 2, p.y - CELL / 2 + 2, CELL - 4, CELL - 4, hole ? '#4A4560' : me.drag.includes(i) ? PLAYER_COLOR[pl] : '#F3E6CF', { r: 7 })
      }
      for (const t of me.tiles) {
        // One outline round all three: a dark shape first, the colour on top.
        for (const [pad, col] of [[1, C.ink], [5, PAINT[Math.min(...t) % PAINT.length]]]) {
          for (const i of t) {
            const q = this.xy(i, f), p = this.sp(q.x, q.y, pl)
            box(ctx, p.x - CELL / 2 + pad, p.y - CELL / 2 + pad, CELL - 2 * pad, CELL - 2 * pad, col, { r: 7 })
            for (const j of t) if (j > i && (j - i === 1 || j - i === f[0])) {
              const o = this.xy(j, f), s = this.sp((q.x + o.x) / 2, (q.y + o.y) / 2, pl), side = CELL / 2 - pad
              box(ctx, s.x - side, s.y - side, side * 2, side * 2, col)
            }
          }
        }
      }
      const t = this.sp(this.W / 2, 28, pl)
      label(ctx, `Floor ${me.k + 1} of ${FLOORS.length} · them ${this.p[1 - pl].k + 1}`, t.x, t.y, 18, { angle: a })
    }
  }
}
