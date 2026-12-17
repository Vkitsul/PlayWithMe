// Hedge Trim: the hedge comes past the shears and you move them up and down along the dotted line. The closer the cut, the
// better. The same hedge for both, faster and faster. After 24 seconds the neater gardener wins.

import { Scene, PLAYERS, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, disc, label, seg } from '../draw.js'

export const LONG = 24
const BLADE = 118, FOOT = 62, WILD = 330, COL = 6, REACH = 420

/** The line to cut along, as a height for every point of the way. */
export function line(random = Math.random) {
  const waves = [[190, 44], [300, 42], [460, 36]].map(([long, high]) => [long * (0.85 + random() * 0.3), high, random() * 7])
  return x => Math.max(104, Math.min(300, 200 + waves.reduce((y, [long, high, t]) => y + high * Math.sin((x / long) * 2 * Math.PI + t), 0) * Math.min(1, 0.35 + x / 900)))
}

/** How far the hedge has come after t seconds. */
export const gone = t => 70 * t + 1.9 * t * t

/** A mark out of 100 for an average miss of d points. */
export const mark = d => Math.max(0, 100 - d * 1.6)

export class HedgeTrim extends Scene {
  get hint() { return 'Drag up and down, keep the shears on the dotted line · the neater hedge wins after 24 seconds' }

  build() {
    this.line = line()
    this.t = 0
    this.p = PLAYERS.map(() => ({ y: 200, want: 200, cut: [], miss: 0 }))
  }

  drawStatic(ctx) { this.ground(ctx, 'garden') }

  touchDown(id, x, y, pl) { this.touchMove(id, x, y, pl) }
  touchMove(id, x, y, pl) { this.p[pl].want = Math.max(FOOT + 30, Math.min(WILD, this.lp(x, y, pl).y)) }

  tick(dt) {
    this.t += dt
    const x = gone(this.t), k = Math.floor((x + BLADE) / COL), y = this.line(x + BLADE)
    for (const me of this.p) {
      me.y += Math.max(-REACH * dt, Math.min(REACH * dt, me.want - me.y))
      me.cut[k] = me.y
      me.miss += Math.abs(me.y - y) * dt
    }
    if (Math.floor(this.t * 5) !== Math.floor((this.t - dt) * 5)) sfx('tick')
    if (this.t < LONG) return
    const [a, b] = this.p.map(p => Math.round(mark(p.miss / this.t) * 10))
    this.finish(a === b ? null : a > b ? 0 : 1)
  }

  draw(ctx) {
    const x0 = gone(this.t)
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl)
      for (let k = Math.floor(x0 / COL) + 1; k * COL < x0 + this.W - 4; k++) {
        const x = k * COL - x0, wild = WILD + Math.sin(k * 1.7) * 9 + Math.sin(k * 0.6) * 7, top = x > BLADE ? wild : me.cut[k] ?? me.cut[k + 1] ?? me.cut[k - 1] ?? 200
        const p = this.sp(x, FOOT, pl), q = this.sp(x, top, pl)
        ctx.fillStyle = x > BLADE ? (k % 4 < 2 ? '#3F8F4A' : '#4A9E55') : k % 4 < 2 ? '#62B85C' : '#6FC468'
        ctx.fillRect(p.x - COL / 2 - 0.5, Math.min(p.y, q.y), COL + 1, Math.abs(p.y - q.y))
      }
      // Flowers in the hedge, gone once they are cut off.
      for (let k = Math.floor(x0 / COL); k * COL < x0 + this.W; k++) {
        const x = k * COL - x0, y = FOOT + 20 + ((k * 47) % 230), cut = x > BLADE ? WILD - 16 : (me.cut[k] ?? 0) - 8
        if (k % 5 || x < 8 || y > cut) continue
        const p = this.sp(x, y, pl)
        for (let i = 0; i < 5; i++) disc(ctx, p.x + Math.cos(i * 1.257) * 4, p.y + Math.sin(i * 1.257) * 4, 3.2, ['#FF9EB8', '#FFF6D6', '#D7A6FF'][(k / 5) % 3 | 0], 0, false)
        disc(ctx, p.x, p.y, 2.6, C.yellow, 0, false)
      }
      { const l = this.sp(0, FOOT, pl), w = this.W; box(ctx, Math.min(l.x, l.x + (pl ? -w : w)), l.y - 7, w, 14, '#8A5A34', { stroke: C.ink, line: 3, r: 5 }) }
      for (let x = 14 - (x0 % 14); x < this.W - 2; x += 14) { const p = this.sp(x, this.line(x0 + x), pl); disc(ctx, p.x, p.y, 3, C.white, 1.5, false) }
      for (const [w, col] of [[11, C.ink], [5, '#DCE6F2']]) for (const s of [-1, 1]) { const snip = 5 + Math.abs(Math.sin(this.time * 16)) * 6, p = this.sp(BLADE - 44, me.y + s * 9, pl), q = this.sp(BLADE + 14, me.y - s * snip, pl); seg(ctx, p.x, p.y, q.x, q.y, col, w) }
      if (this.live) for (let k = 0; k < 4; k++) { const u = (this.time * 2 + k * 0.25) % 1, p = this.sp(BLADE - 6 - u * 46, me.y + 16 + Math.sin(u * 3.1) * 20 - u * 24 + k * 3, pl); disc(ctx, p.x, p.y, 3.5 * (1 - u) + 1, '#62B85C', 1.5, false) }
      const h = this.sp(BLADE - 50, me.y, pl)
      blob(ctx, h.x, h.y, 17, PLAYER_COLOR[pl], { angle: a, look: this.sp(BLADE + 60, this.line(x0 + BLADE + 60), pl) })
      const t = this.sp(this.W / 2, 24, pl), s = this.sp(this.W - 62, 372, pl), m = mark(me.miss / Math.max(0.1, this.t)), them = mark(this.p[1 - pl].miss / Math.max(0.1, this.t))
      label(ctx, `Neatness ${m.toFixed(1)} · them ${them.toFixed(1)}`, t.x, t.y, 18, { angle: a })
      label(ctx, `${Math.max(0, Math.ceil(LONG - this.t))} s`, s.x, s.y, 22, { angle: a, fill: C.yellow })
    }
  }
}
