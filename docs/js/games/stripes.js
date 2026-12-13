// Red Stripes: your roller climbs the lighthouse by itself, faster and faster. Hold to paint, and only where a stripe is marked. A stripe
// done from edge to edge is worth three, a little off two or one. The same tower for both; most points at the top.

import { Scene, PLAYERS, buzz, leader, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, seg } from '../draw.js'

export const STRIPES = 20
const MID = 189, SEE = 0.9, ROLL = 132

/** The stripes from the ground up: each from `a` to `b`. */
export function tower(random = Math.random) {
  const out = []
  let y = 220
  for (let k = 0; k < STRIPES; k++) { const b = y + 46 + random() * 90; out.push({ a: y, b }); y = b + 46 + random() * 70 }
  return out
}

export const climb = t => 88 * t + 2.1 * t * t

/** What one stripe is worth for the painted stretches [from, to]: how far both edges are out, together. */
export function worth({ a, b }, painted) {
  const near = painted.filter(([x, y]) => y > a - 22 && x < b + 22)
  if (near.length !== 1) return 0
  const off = Math.abs(near[0][0] - a) + Math.abs(near[0][1] - b)
  return off < 13 ? 3 : off < 26 ? 2 : off < 44 ? 1 : 0
}

export class RedStripes extends Scene {
  get hint() { return 'Hold to paint, let go to stop · start and end right on the edges of the marked stripe · most points at the top' }

  build() {
    this.all = tower()
    this.t = 0
    this.p = PLAYERS.map(() => ({ paint: [], id: null, k: 0, n: 0 }))
  }

  get y() { return climb(this.t) }

  drawStatic(ctx) { this.ground(ctx, 'sea') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over || me.id !== null) return
    me.id = id
    me.paint.push([this.y, this.y])
    buzz(5)
  }

  touchUp(id, x, y, pl) { if (this.p[pl].id === id) this.p[pl].id = null }

  tick(dt) {
    this.t += dt
    for (const pl of PLAYERS) {
      const me = this.p[pl], s = this.all[me.k]
      if (me.id !== null) me.paint.at(-1)[1] = this.y
      // A stripe counts a little after its upper edge, when the roller is off it.
      if (!s || this.y < s.b + 30 || (me.id !== null && this.y < s.b + 60)) continue
      const got = worth(s, me.paint)
      me.k++
      me.n += got
      sfx(got === 3 ? 'cheer' : got ? 'pop' : 'tick')
      this.pop(['Missed', 'All right +1', 'Good +2', 'Perfect +3'][got], { players: [pl], at: { x: 305, y: 250 }, size: 21, color: got ? C.yellow : '#FF8A7A', hold: 0.15 })
    }
    if (this.p.every(p => p.k === STRIPES)) this.finish(leader(this.p.map(p => p.n)))
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), t = this.sp(this.W / 2, 22, pl), on = this.live || this.over, at = (x, y) => { const p = this.sp(x, y, pl); return [p.x, p.y] }
      const band = (from, to, w, fill, line) => {
        const lo = Math.max(46, ROLL + (from - this.y) * SEE), hi = Math.min(this.H - 18, ROLL + (to - this.y) * SEE)
        if (hi <= lo) return
        const p = this.sp(MID, (lo + hi) / 2, pl)
        box(ctx, p.x - w / 2, p.y - (hi - lo) / 2, w, hi - lo, fill, { r: 3, ...line })
      }
      band(this.y - 900, this.y + 900, 128, '#FFFDF4', { stroke: C.ink, line: 5 })
      if (on) {
        for (const s of this.all) band(s.a, s.b, 118, '#FFDCDC')
        for (const [x, y] of me.paint) band(x, Math.max(y, x + 3), 118, '#E8485A')
        // The edges of the stripes stay in sight over the paint.
        for (const s of this.all) for (const e of [s.a, s.b]) { const y = ROLL + (e - this.y) * SEE; if (y > 48 && y < this.H - 20) for (let k = -5; k < 6; k += 2) seg(ctx, ...at(MID + k * 10 - 5, y), ...at(MID + k * 10 + 5, y), C.ink, 3) }
      }
      for (const [w, col] of [[26, C.ink], [18, me.id !== null ? '#E8485A' : '#F4A6AE']]) seg(ctx, ...at(MID - 58, ROLL), ...at(MID + 58, ROLL), col, w)
      for (const [w, col] of [[9, C.ink], [4, '#C9D3E0']]) { seg(ctx, ...at(MID + 70, ROLL), ...at(MID + 92, ROLL), col, w); seg(ctx, ...at(MID + 92, ROLL), ...at(MID + 92, ROLL - 34), col, w) }
      disc(ctx, ...at(MID + 92, ROLL - 46), 17, PLAYER_COLOR[pl], 4)
      for (const s of [-1, 1]) disc(ctx, ...at(MID + 92 + s * 6, ROLL - 43), 2.3, C.ink, 0, false)
      label(ctx, `Stripe ${Math.min(STRIPES, me.k + 1)} of ${STRIPES} · you ${me.n} · them ${this.p[1 - pl].n}`, t.x, t.y, 16, { angle: a })
    }
  }
}
