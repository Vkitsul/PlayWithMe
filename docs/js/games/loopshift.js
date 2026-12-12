// Loop Shift: nine tiles on rollers. Swipe a row or a column and it moves on by one, the tile that falls off comes back at
// the other end. Make the pattern of the little picture. The same puzzles for both. First to five.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, label } from '../draw.js'

export const N = 3, TURNS = [1, 2, 2, 3, 3]
const CELL = 74, MID = 182, PAINT = ['#FF5A5A', '#FFD34D', '#4C9BFF']

/** The tiles after row (or column) `line` has moved by one, d = 1 to the right (or up), -1 back. */
export function shift(tiles, row, line, d) {
  const out = [...tiles], at = k => (row ? line * N + k : k * N + line)
  for (let k = 0; k < N; k++) out[at((k + d + N) % N)] = tiles[at(k)]
  return out
}

/** A picture of three tiles of each colour, and the same one after some shifts. */
export function puzzle(turns, random = Math.random) {
  const want = [0, 0, 0, 1, 1, 1, 2, 2, 2]
  for (let i = 8; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [want[i], want[j]] = [want[j], want[i]] }
  for (;;) {
    let from = want
    for (let k = 0; k < turns; k++) from = shift(from, random() < 0.5, Math.floor(random() * N), random() < 0.5 ? 1 : -1)
    if (from.join() !== want.join()) return { want, from }
  }
}

export class LoopShift extends Scene {
  get hint() { return 'Swipe rows and columns round · make the little picture · first to five' }

  build() {
    this.all = TURNS.map(n => puzzle(n))
    this.p = PLAYERS.map(() => ({ k: 0, tiles: this.all[0].from, id: null, t0: -9, row: false, line: 0, d: 0 }))
  }

  drawStatic(ctx) { this.ground(ctx, 'arcade') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl), c = Math.floor((l.x - this.W / 2) / CELL + N / 2), r = Math.floor((l.y - MID) / CELL + N / 2)
    if (this.live && !this.over && me.id === null && c >= 0 && r >= 0 && c < N && r < N) Object.assign(me, { id, c, r, from: l })
  }

  touchUp(id, x, y, pl) { if (this.p[pl].id === id) this.p[pl].id = null }

  touchMove(id, x, y, pl) {
    const me = this.p[pl]
    if (me.id !== id || this.over) return
    const l = this.lp(x, y, pl), dx = l.x - me.from.x, dy = l.y - me.from.y
    if (Math.hypot(dx, dy) < 30) return
    const row = Math.abs(dx) > Math.abs(dy), line = row ? me.r : me.c, d = Math.sign(row ? dx : dy)
    Object.assign(me, { tiles: shift(me.tiles, row, line, d), id: null, t0: this.time, row, line, d })
    sfx('tap')
    buzz(6)
    if (me.tiles.join() !== this.all[me.k].want.join()) return
    sfx('cheer')
    if (me.k === TURNS.length - 1) return this.finish(pl)
    me.k++
    me.tiles = this.all[me.k].from
    this.pop('Just so!', { players: [pl], size: 34, color: PLAYER_COLOR[pl], hold: 0.1 })
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), on = this.live || this.over, back = Math.max(0, 1 - (this.time - me.t0) / 0.12) * me.d
      const board = (tiles, size, y, moving) => {
        const m = this.sp(this.W / 2, y, pl), s = size * N
        box(ctx, m.x - s / 2 - 6, m.y - s / 2 - 6, s + 12, s + 12, '#3B3654', { stroke: C.ink, line: 4, r: 12 })
        if (!on) return
        ctx.save()
        ctx.beginPath()
        ctx.rect(m.x - s / 2, m.y - s / 2, s, s)
        ctx.clip()
        tiles.forEach((v, i) => {
          const c = i % N, r = Math.floor(i / N), off = moving && (me.row ? r : c) === me.line ? back * size : 0
          const p = this.sp(this.W / 2 + (c - 1) * size - (me.row ? off : 0), y + (r - 1) * size - (me.row ? 0 : off), pl), w = size - (size > 40 ? 6 : 2)
          box(ctx, p.x - w / 2, p.y - w / 2, w, w, PAINT[v], size > 40 ? { stroke: C.ink, line: 4, r: 12 } : { r: 4 })
        })
        ctx.restore()
      }
      board(me.tiles, CELL, MID, true)
      board(this.all[me.k].want, 22, 340, false)
      const t = this.sp(this.W / 2, 36, pl)
      label(ctx, `Picture ${me.k + 1} of ${TURNS.length} · them ${this.p[1 - pl].k + 1}`, t.x, t.y, 18, { angle: a })
    }
  }
}
