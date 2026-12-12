// Domino Chain: a handful of dominoes that all fit in one chain. Tap them in the right order, each has to match the open end.
// Stuck? Tap the chain to take the last one back. The same dominoes for both. First to lay three chains.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, seg } from '../draw.js'

export const SIZES = [5, 6, 8], FREEZE = 0.7
/** Where the pips of a half lie, from -1 to 1. */
const PIPS = [[], [[0, 0]], [[-1, 1], [1, -1]], [[-1, 1], [0, 0], [1, -1]], [[-1, 1], [1, 1], [-1, -1], [1, -1]], [[-1, 1], [1, 1], [0, 0], [-1, -1], [1, -1]], [[-1, 1], [1, 1], [-1, 0], [1, 0], [-1, -1], [1, -1]]]

/** n different dominoes that make a chain from `open`, shuffled and some of them turned round. */
export function hand(n, random = Math.random) {
  for (;;) {
    const ends = Array.from({ length: n + 1 }, () => Math.floor(random() * 7)), tiles = ends.slice(1).map((v, i) => [ends[i], v])
    if (new Set(tiles.map(t => [...t].sort().join(''))).size < n) continue
    return { open: ends[0], tiles: tiles.map(t => [random(), random() < 0.5 ? t : [t[1], t[0]]]).sort((a, b) => a[0] - b[0]).map(t => t[1]) }
  }
}

/** The end that stays open after the dominoes of `chain` (their numbers in `tiles`), or null if one does not fit. */
export function end({ open, tiles }, chain) {
  for (const i of chain) {
    const [a, b] = tiles[i]
    if (a !== open && b !== open) return null
    open = a === open ? b : a
  }
  return open
}

export class DominoChain extends Scene {
  get hint() { return 'Tap dominoes that match the open end · tap the chain to take one back · first to lay three chains' }

  build() {
    this.all = SIZES.map(n => hand(n))
    this.p = PLAYERS.map(() => ({ k: 0, chain: [], wrong: -9, at: -1 }))
  }

  spot(i, n) { const row = Math.ceil(n / 2), up = i < row, m = up ? row : n - row; return { x: this.W / 2 + ((up ? i : i - row) - (m - 1) / 2) * 78, y: up ? 202 : 104 } }

  drawStatic(ctx) { this.tabletop(ctx, 'tea') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl), all = this.all[me.k], n = all.tiles.length
    if (!this.live || this.over || this.time - me.wrong < FREEZE) return
    if (l.y > 262 && l.y < 360) {
      if (me.chain.length) (me.chain.pop(), sfx('tick'))
      return
    }
    const i = all.tiles.findIndex((_, k) => { const q = this.spot(k, n); return Math.abs(q.x - l.x) < 34 && Math.abs(q.y - l.y) < 46 })
    if (i < 0 || me.chain.includes(i)) return
    if (end(all, [...me.chain, i]) === null) {
      Object.assign(me, { wrong: this.time, at: i })
      sfx('splat')
      return buzz(25)
    }
    me.chain.push(i)
    sfx('tap')
    buzz(5)
    if (me.chain.length < n) return
    sfx('cheer')
    if (me.k === SIZES.length - 1) return this.finish(pl)
    Object.assign(me, { k: me.k + 1, chain: [] })
    this.pop('Chain!', { players: [pl], size: 36, color: PLAYER_COLOR[pl], hold: 0.1 })
  }

  /** A domino of squares of size s: `flat` lies along x, otherwise a is the upper half. */
  tile(ctx, pl, x, y, [a, b], s, flat, color = C.white) {
    const m = this.sp(x, y, pl), w = flat ? 2 * s : s, h = flat ? s : 2 * s, d = s / 2
    box(ctx, m.x - w / 2, m.y - h / 2, w, h, color, { stroke: C.ink, line: s > 30 ? 4 : 2.5, r: s * 0.18 })
    const u = this.sp(x - (flat ? 0 : d * 0.8), y - (flat ? d * 0.8 : 0), pl), v = this.sp(x + (flat ? 0 : d * 0.8), y + (flat ? d * 0.8 : 0), pl)
    seg(ctx, u.x, u.y, v.x, v.y, C.ink, s > 30 ? 3 : 1.5)
    for (const [n, k] of [[a, -1], [b, 1]]) for (const [px, py] of PIPS[n]) {
      const p = this.sp(x + (flat ? k * d : 0) + px * s * 0.27, y + (flat ? 0 : -k * d) + py * s * 0.27, pl)
      disc(ctx, p.x, p.y, s * 0.085, C.ink, 0, false)
    }
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), all = this.all[me.k], n = all.tiles.length, wrong = this.time - me.wrong < FREEZE
      if (this.live || this.over) {
        all.tiles.forEach((t, i) => {
          if (me.chain.includes(i)) return
          const q = this.spot(i, n), bad = wrong && me.at === i
          this.tile(ctx, pl, q.x + (bad ? Math.sin(this.time * 50) * 4 : 0), q.y, t, 43, false, bad ? '#FFB3A7' : C.white)
        })
        // The chain from left to right, and behind it the number the next domino needs.
        const s = 20
        let open = all.open, x = this.W / 2 - (n * 2 * s + 44) / 2 + s
        for (const i of me.chain) {
          const [u, v] = all.tiles[i], next = u === open ? v : u
          this.tile(ctx, pl, x, 310, [open, next], s, true)
          open = next
          x += 2 * s
        }
        const p = this.sp(x + 4, 310, pl)
        box(ctx, p.x - 21, p.y - 21, 42, 42, C.yellow, { stroke: C.ink, line: 4, r: 8 })
        for (const [px, py] of PIPS[open]) { const q = this.sp(x + 4 + px * 11, 310 + py * 11, pl); disc(ctx, q.x, q.y, 3.8, C.ink, 0, false) }
      }
      const t = this.sp(this.W / 2, 28, pl)
      label(ctx, `Chain ${me.k + 1} of ${SIZES.length} · them ${this.p[1 - pl].k + 1}`, t.x, t.y, 17, { angle: a })
    }
  }
}
