// Butterfly: one wing is painted, the other is not. Pick a colour and dab the spots so that the two wings mirror each other.
// A wrong dab costs a moment. The same butterflies for both. First to finish four.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, seg } from '../draw.js'

export const GOAL = 4, FREEZE = 0.9
/** The spots of one wing, from the middle of the body outwards. */
export const SPOTS = [[34, 60], [80, 84], [122, 60], [82, 36], [40, -12], [90, -14], [64, -58], [112, -58]]
const PAINT = ['#F0465A', '#4E8DFF', '#FFD23F', '#4DBB5F'], MID = 250, R = 21

/** Colours for the spots: every paint at least once. */
export function wing(random = Math.random) {
  const w = SPOTS.map((_, i) => (i < 4 ? i : Math.floor(random() * 4)))
  return w.sort(() => random() - 0.5)
}

export class Butterfly extends Scene {
  get hint() { return 'Pick a colour, then dab the empty wing to mirror the other · first to finish four' }

  build() {
    this.wings = Array.from({ length: GOAL }, () => wing())
    this.p = PLAYERS.map(() => ({ k: 0, paint: 0, done: new Set(), frozen: -9 }))
  }

  drawStatic(ctx) { this.ground(ctx, 'meadow') }

  x(i) { return this.W / 2 + (i - 1.5) * 80 }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl)
    if (!this.live || this.over || this.time - me.frozen < FREEZE) return
    const pot = PAINT.findIndex((_, i) => Math.hypot(this.x(i) - l.x, 92 - l.y) < 40)
    if (pot >= 0) {
      me.paint = pot
      return sfx('tick')
    }
    const i = SPOTS.findIndex(([u, v]) => Math.hypot(this.W / 2 + u - l.x, MID + v - l.y) < 25)
    if (i < 0 || me.done.has(i)) return
    if (this.wings[me.k][i] !== me.paint) {
      me.frozen = this.time
      sfx('splat')
      return buzz(25)
    }
    me.done.add(i)
    sfx('pop')
    buzz(5)
    if (me.done.size < SPOTS.length) return
    if (me.k === GOAL - 1) return this.finish(pl)
    me.k++
    me.done = new Set()
    sfx('cheer')
    this.pop('Off it flies!', { players: [pl], size: 32, color: PLAYER_COLOR[pl], hold: 0.2 })
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), w = this.wings[me.k], wrong = this.time - me.frozen < FREEZE
      const at = (u, v) => this.sp(this.W / 2 + u, MID + v, pl)
      for (const [grow, col] of [[6, C.ink], [0, '#F6E7FF']]) for (const e of [-1, 1]) for (const [u, v, r] of [[80, 58, 74], [80, -36, 62]]) { const p = at(e * u, v); disc(ctx, p.x, p.y, r + grow, col, 0, false) }
      const top = at(0, 88), low = at(0, -80)
      for (const [col, s] of [[C.ink, 24], ['#7A5BC4', 14]]) seg(ctx, top.x, top.y, low.x, low.y, col, s)
      if (this.live || this.over) SPOTS.forEach(([u, v], i) => {
        const p = at(-u, v), q = at(u, v)
        disc(ctx, p.x, p.y, R, PAINT[w[i]], 4, false)
        disc(ctx, q.x, q.y, R, me.done.has(i) ? PAINT[w[i]] : C.white, 4, false)
      })
      PAINT.forEach((col, i) => {
        const p = this.sp(this.x(i), 92, pl)
        if (i === me.paint) box(ctx, p.x - 36, p.y - 36, 72, 72, C.white, { stroke: C.ink, line: 4, r: 20 })
        disc(ctx, p.x, p.y, 25, wrong ? '#A7A3B8' : col, 4)
      })
      const t = this.sp(this.W / 2, 28, pl)
      label(ctx, `Butterfly ${me.k + 1} of ${GOAL} · them ${this.p[1 - pl].k + 1}`, t.x, t.y, 17, { angle: a })
    }
  }
}
