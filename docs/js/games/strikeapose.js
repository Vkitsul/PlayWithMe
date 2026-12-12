// Strike a Pose: the little dancer in the picture shows a pose, yours has to copy it. Drag hands and feet, one or two at a
// time. The same poses for both. First to copy six.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, disc, label, seg } from '../draw.js'

export const GOAL = 6
/** Hands and feet: which side, where the limb starts, and how it may point (degrees up from straight out). */
export const LIMBS = [-1, 1].flatMap(s => [{ s, x: 26, y: 12, way: [-90, -45, 0, 45, 90] }, { s, x: 17, y: -26, way: [-90, -45, 0] }])
const REST = [-45, -90, -45, -90], LONG = 62, MID = 158

/** The next pose: at least three limbs differ from the last one. */
export function pose(last, random = Math.random) {
  for (;;) {
    const next = LIMBS.map(l => l.way[Math.floor(random() * l.way.length)])
    if (next.filter((v, i) => v !== last[i]).length > 2) return next
  }
}

export class StrikeAPose extends Scene {
  get hint() { return 'Drag hands and feet to copy the pose in the picture · first to copy six' }

  build() {
    let last = REST
    this.all = Array.from({ length: GOAL }, () => (last = pose(last)))
    this.p = PLAYERS.map(() => ({ k: 0, now: [...REST], hold: new Map() }))
  }

  /** Where the end of a limb is, seen from the middle of the dancer. */
  tip(i, deg) {
    const l = LIMBS[i], t = (deg * Math.PI) / 180
    return { x: l.s * (l.x + Math.cos(t) * LONG), y: l.y + Math.sin(t) * LONG }
  }

  drawStatic(ctx) { this.ground(ctx, 'stage') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl), taken = new Set(me.hold.values())
    if (!this.live || this.over) return
    const near = LIMBS.map((_, i) => { const t = this.tip(i, me.now[i]); return [Math.hypot(t.x + this.W / 2 - l.x, t.y + MID - l.y), i] }).filter(([d, i]) => d < 48 && !taken.has(i)).sort((a, b) => a[0] - b[0])[0]
    if (near) me.hold.set(id, near[1])
  }

  touchMove(id, x, y, pl) {
    const me = this.p[pl], i = me.hold.get(id)
    if (i === undefined || this.over) return
    const l = this.lp(x, y, pl), b = LIMBS[i], at = (Math.atan2(l.y - MID - b.y, b.s * (l.x - this.W / 2) - b.x) * 180) / Math.PI
    const off = w => Math.abs(((at - w + 540) % 360) - 180), to = b.way.reduce((u, w) => (off(w) < off(u) ? w : u))
    if (to === me.now[i]) return
    me.now[i] = to
    sfx('tick')
    if (me.now.some((v, k) => v !== this.all[me.k][k])) return
    sfx('cheer')
    buzz(10)
    if (me.k === GOAL - 1) return this.finish(pl)
    me.k++
    this.pop('Bravo!', { players: [pl], size: 34, color: PLAYER_COLOR[pl], hold: 0.1 })
  }

  touchUp(id, x, y, pl) { this.p[pl].hold.delete(id) }

  dancer(ctx, pl, x, y, size, now, color) {
    const at = q => this.sp(x + q.x * size, y + q.y * size, pl)
    LIMBS.forEach((l, i) => {
      const a = at({ x: l.s * l.x, y: l.y }), b = at(this.tip(i, now[i]))
      seg(ctx, a.x, a.y, b.x, b.y, C.ink, 17 * size)
      seg(ctx, a.x, a.y, b.x, b.y, color, 10 * size)
      disc(ctx, b.x, b.y, 12 * size, i % 2 ? '#5C4A3A' : C.white, 4 * size, false)
    })
    const m = at({ x: 0, y: 0 })
    blob(ctx, m.x, m.y, 36 * size, color, { angle: this.angle(pl) })
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), f = this.sp(this.W / 2, 322, pl), t = this.sp(this.W / 2, 28, pl)
      box(ctx, f.x - 76, f.y - 62, 152, 124, C.cream, { stroke: '#8A5A3C', line: 7, r: 10 })
      if (this.live || this.over) this.dancer(ctx, pl, this.W / 2, 322, 0.56, this.all[me.k], '#FFC93D')
      this.dancer(ctx, pl, this.W / 2, MID, 1, me.now, PLAYER_COLOR[pl])
      label(ctx, `Pose ${me.k + 1} of ${GOAL} · them ${this.p[1 - pl].k + 1}`, t.x, t.y, 18, { angle: a })
    }
  }
}
