// Full Bus: at every stop some get on and some get off. How many are on the bus in the end? A wrong answer and the bus drives
// the whole way again. The same rides for both, longer and longer. First to finish five.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, disc, label } from '../draw.js'

export const STOPS = [2, 3, 4, 5, 6], PACE = 1.9

/** Who is on the bus at first, [on, off] at each stop, how many stay, and four answers. */
export function ride(n, random = Math.random) {
  const pick = (a, b) => a + Math.floor(random() * (b - a + 1)), from = pick(2, 6), stops = []
  let left = from
  for (let k = 0; k < n; k++) {
    const off = pick(0, Math.min(3, left)), on = pick(off ? 0 : 1, 5)
    stops.push([on, off])
    left += on - off
  }
  const low = Math.max(0, left - pick(0, 3))
  return { from, stops, left, offer: [0, 1, 2, 3].map(k => low + k) }
}

export class FullBus extends Scene {
  get hint() { return 'Count who gets on and off · how many are on the bus in the end? · first to finish five rides' }

  build() {
    this.all = STOPS.map(n => ride(n))
    this.p = PLAYERS.map(() => ({ k: 0, t0: 0, wrong: -9, at: -1 }))
  }

  begin() { for (const me of this.p) me.t0 = this.time }

  /** -1 while the bus starts, then the stop it is at; past the last one it is time to answer. */
  stop(me) { return Math.floor((this.time - me.t0) / PACE) - 1 }
  asks(me) { return this.stop(me) >= STOPS[me.k] }

  drawStatic(ctx) { this.ground(ctx, 'city') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl), g = this.all[me.k], i = Math.round((l.x - this.W / 2) / 88 + 1.5)
    if (!this.live || this.over || !this.asks(me) || i < 0 || i > 3 || l.y < 46 || l.y > 118) return
    if (g.offer[i] !== g.left) {
      Object.assign(me, { wrong: this.time, at: i, t0: this.time + 0.8 })
      sfx('splat')
      return buzz(25)
    }
    sfx('cheer')
    buzz(8)
    if (me.k === STOPS.length - 1) return this.finish(pl)
    Object.assign(me, { k: me.k + 1, t0: this.time + 0.6 })
    this.pop('Right!', { players: [pl], size: 34, color: PLAYER_COLOR[pl], hold: 0.05 })
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), g = this.all[me.k], on = this.live || this.over, k = this.stop(me), f = (this.time - me.t0) / PACE - k - 1, asks = this.asks(me), drives = on && !asks && (f < 0.15 || f > 0.85)
      const bob = drives ? Math.sin(this.time * 24) * 2 : 0, at = (x, y) => this.sp(x, y + bob, pl), b = at(this.W / 2, 208), mid = this.W / 2
      for (const x of [-84, 84]) { const p = this.sp(mid + x, 158, pl); disc(ctx, p.x, p.y, 20, '#42405E', 5) }
      box(ctx, b.x - 145, b.y - 48, 290, 96, C.yellow, { stroke: C.ink, line: 6, r: 22 })
      for (let i = 0; i < 5; i++) {
        const p = at(mid + (i - 2) * 53, 222)
        box(ctx, p.x - 21, p.y - 19, 42, 38, '#BFE6FF', { stroke: C.ink, line: 4, r: 8 })
        blob(ctx, p.x, p.y + (pl ? -4 : 4), 11, ['#4C9BFF', '#7BD88F', '#FFB547', '#4C9BFF', '#7BD88F'][i], { angle: a })
      }
      const t = this.sp(mid, 24, pl), m = this.sp(mid, 320, pl)
      label(ctx, `Ride ${me.k + 1} of ${STOPS.length} · them ${this.p[1 - pl].k + 1}`, t.x, t.y, 18, { angle: a })
      if (!on || this.over) continue
      if (this.time < me.t0) { if (this.time - me.wrong < 0.8) label(ctx, 'No, once more…', m.x, m.y, 26, { angle: a }) } else if (asks) {
        label(ctx, 'How many now?', m.x, m.y, 30, { angle: a, fill: C.yellow })
        g.offer.forEach((v, i) => {
          const p = this.sp(mid + (i - 1.5) * 88, 82, pl)
          box(ctx, p.x - 39, p.y - 28, 78, 56, C.white, { stroke: C.ink, line: 4, r: 14 })
          label(ctx, `${v}`, p.x, p.y, 30, { angle: a })
        })
      } else if (k < 0) label(ctx, `${g.from} on the bus`, m.x, m.y, 32, { angle: a, fill: C.yellow })
      else if (f > 0.12 && f < 0.88) {
        const [up, off] = g.stops[k], p = this.sp(mid - 80, 320, pl), q = this.sp(mid + 80, 320, pl)
        for (const [s, n, col, text] of [[p, up, '#7BD88F', '+'], [q, off, '#FF8A7A', '−']]) if (n) {
          box(ctx, s.x - 62, s.y - 36, 124, 72, col, { stroke: C.ink, line: 5, r: 20 })
          label(ctx, `${text}${n}`, s.x, s.y, 46, { angle: a })
        }
      }
    }
  }
}
