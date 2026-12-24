// Strike a Pose: the little dancer in the picture shows a pose, yours has to copy it. Drag hands and feet, one or two at a
// time. The same poses for both. First to copy six.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, disc, label, shine } from '../draw.js'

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
    this.p = PLAYERS.map(() => ({ k: 0, now: [...REST], hold: new Map(), show: [...REST], v: REST.map(() => 0), hop: -9 }))
  }

  /** Arms and legs swing to their new place on springs. */
  tick(dt) {
    for (const me of this.p) me.now.forEach((want, i) => {
      me.v[i] += ((want - me.show[i]) * 420 - me.v[i] * 17) * dt
      me.show[i] += me.v[i] * dt
    })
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
    me.hop = this.time
    this.pop('Bravo!', { players: [pl], size: 34, color: PLAYER_COLOR[pl], hold: 0.1 })
  }

  touchUp(id, x, y, pl) { this.p[pl].hold.delete(id) }

  dancer(ctx, pl, x, y, size, now, color, mood = 'happy') {
    const at = q => this.sp(x + q.x * size, y + q.y * size, pl)
    LIMBS.forEach((l, i) => {
      const a = at({ x: l.s * l.x, y: l.y }), b = at(this.tip(i, now[i]))
      // Limbs bow a little at the elbow and the knee.
      const bow = Math.sin((now[i] * Math.PI) / 90) * 7 * size + 6 * size, mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2 + (pl ? -bow : bow)
      for (const [w, col] of [[18, C.ink], [11, color], [3.5, 'rgba(255,255,255,0.3)']]) { ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.quadraticCurveTo(mx, my, b.x, b.y); ctx.lineCap = 'round'; ctx.lineWidth = w * size; ctx.strokeStyle = col; ctx.stroke() }
      disc(ctx, b.x, b.y, 13 * size, i % 2 ? '#7A4B2F' : C.white, 4 * size, false)
      if (i % 2) disc(ctx, b.x, b.y, 6 * size, 'rgba(255,255,255,0.3)', 0, false)
      else shine(ctx, b.x, b.y, 12 * size)
    })
    const m = at({ x: 0, y: 0 })
    blob(ctx, m.x, m.y, 36 * size, color, { angle: this.angle(pl), mood })
    // A bow tie for the stage.
    const n = at({ x: 0, y: -27 })
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(n.x, n.y); ctx.lineTo(n.x + s * 13 * size, n.y - 8 * size); ctx.lineTo(n.x + s * 13 * size, n.y + 8 * size); ctx.closePath(); ctx.lineJoin = 'round'; ctx.fillStyle = '#FF5A8A'; ctx.fill(); ctx.lineWidth = 3 * size; ctx.strokeStyle = C.ink; ctx.stroke() }
    disc(ctx, n.x, n.y, 4 * size, '#FF5A8A', 3 * size, false)
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), f = this.sp(this.W / 2, 322, pl), t = this.sp(this.W / 2, 28, pl)
      // A spotlight on the floor, and the pose to copy in a gilded frame.
      const m = this.sp(this.W / 2, MID - 8, pl), hop = Math.max(0, 1 - (this.time - me.hop) / 0.6)
      ctx.beginPath()
      ctx.ellipse(m.x, m.y, 128, 118, 0, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(255,244,190,0.2)'
      ctx.fill()
      box(ctx, f.x - 82, f.y - 66, 164, 136, 'rgba(14,8,40,0.5)', { r: 14 })
      box(ctx, f.x - 82, f.y - 68, 164, 136, '#F2B632', { stroke: C.ink, line: 4, r: 14 })
      box(ctx, f.x - 73, f.y - 59, 146, 118, C.cream, { stroke: C.ink, line: 3, r: 8 })
      if (this.live || this.over) this.dancer(ctx, pl, this.W / 2, 322, 0.56, this.all[me.k], '#FFC93D')
      this.dancer(ctx, pl, this.W / 2, MID + Math.abs(Math.sin(hop * Math.PI * 2)) * 16, 1, me.show, PLAYER_COLOR[pl], hop ? 'wow' : 'happy')
      label(ctx, `Pose ${me.k + 1} of ${GOAL} · them ${this.p[1 - pl].k + 1}`, t.x, t.y, 18, { angle: a })
    }
  }
}
