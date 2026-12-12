// Rubber Band: sixteen pegs and a picture made of bands. Drag from peg to peg to stretch the same bands on your board. A band
// that is not in the picture snaps back and costs a moment. The same pictures for both. First to five.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, seg } from '../draw.js'

export const GOAL = 5, N = 4, FREEZE = 0.8
const BIG = 58, MID = 168, SMALL = 25, TOP = 334

export const band = (a, b) => `${Math.min(a, b)}-${Math.max(a, b)}`

/** n different bands, each from where the last one ended to a peg next to it, straight or slanting. */
export function picture(n, random = Math.random) {
  for (;;) {
    const bands = new Set()
    let at = Math.floor(random() * N * N)
    for (let k = 0; k < 60 && bands.size < n; k++) {
      const x = (at % N) + Math.floor(random() * 3) - 1, y = Math.floor(at / N) + Math.floor(random() * 3) - 1, to = y * N + x
      if (x < 0 || y < 0 || x >= N || y >= N || to === at || bands.has(band(at, to))) continue
      bands.add(band(at, to))
      at = to
    }
    if (bands.size === n) return [...bands]
  }
}

export class RubberBand extends Scene {
  get hint() { return 'Drag from peg to peg to copy the picture · first to five' }

  build() {
    this.all = Array.from({ length: GOAL }, (_, i) => picture(4 + i))
    this.p = PLAYERS.map(() => ({ k: 0, got: new Set(), id: null, at: -1, frozen: -9, x: 0, y: 0 }))
  }

  peg(i, size, y) { return { x: this.W / 2 + ((i % N) - (N - 1) / 2) * size, y: y + (Math.floor(i / N) - (N - 1) / 2) * size } }

  find(l) { return [...Array(N * N).keys()].find(i => { const q = this.peg(i, BIG, MID); return Math.hypot(q.x - l.x, q.y - l.y) < 23 }) ?? -1 }

  drawStatic(ctx) { this.tabletop(ctx, 'room') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl), at = this.find(l)
    if (!this.live || this.over || me.id !== null || at < 0 || this.time - me.frozen < FREEZE) return
    Object.assign(me, { id, at, x: l.x, y: l.y })
    sfx('tick')
  }

  touchMove(id, x, y, pl) {
    const me = this.p[pl]
    if (me.id !== id || this.over) return
    Object.assign(me, this.lp(x, y, pl))
    const to = this.find(me)
    if (to < 0 || to === me.at) return
    const b = band(me.at, to)
    if (!this.all[me.k].includes(b)) {
      Object.assign(me, { id: null, frozen: this.time })
      sfx('splat')
      return buzz(25)
    }
    me.at = to
    if (me.got.has(b)) return
    me.got.add(b)
    sfx('pop')
    buzz(5)
    if (me.got.size < this.all[me.k].length) return
    sfx('cheer')
    if (me.k === GOAL - 1) return this.finish(pl)
    Object.assign(me, { k: me.k + 1, got: new Set(), id: null })
    this.pop('Snap!', { players: [pl], size: 34, color: PLAYER_COLOR[pl], hold: 0.1 })
  }

  touchUp(id, x, y, pl) { if (this.p[pl].id === id) this.p[pl].id = null }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), wrong = this.time - me.frozen < FREEZE
      const board = (size, y, bands, col, w, r) => {
        const m = this.sp(this.W / 2, y, pl), s = size * N
        box(ctx, m.x - s / 2, m.y - s / 2, s, s, wrong && w > 5 ? '#A7A3B8' : '#E2BE86', { stroke: C.ink, line: 4, r: 14 })
        for (const b of bands) {
          const [p, q] = b.split('-').map(i => { const g = this.peg(+i, size, y); return this.sp(g.x, g.y, pl) })
          for (const [c, k] of [[C.ink, w + 5], [col, w]]) seg(ctx, p.x, p.y, q.x, q.y, c, k)
        }
        for (let i = 0; i < N * N; i++) { const g = this.peg(i, size, y), p = this.sp(g.x, g.y, pl); disc(ctx, p.x, p.y, r, C.cream, r > 4 ? 3 : 1.5, false) }
      }
      board(BIG, MID, me.got, PLAYER_COLOR[pl], 7, 8)
      board(SMALL, TOP, this.live || this.over ? this.all[me.k] : [], '#FF8A3D', 3.5, 3.5)
      if (me.id !== null) {
        const g = this.peg(me.at, BIG, MID), p = this.sp(g.x, g.y, pl), q = this.sp(me.x, me.y, pl)
        seg(ctx, p.x, p.y, q.x, q.y, PLAYER_COLOR[pl], 4)
      }
      const t = this.sp(this.W / 2, 28, pl)
      label(ctx, `Picture ${me.k + 1} of ${GOAL} · them ${this.p[1 - pl].k + 1}`, t.x, t.y, 17, { angle: a })
    }
  }
}
