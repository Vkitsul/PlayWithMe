// Perfect Circle: draw a circle round the dot in one stroke. The rounder it is, the more it scores, up to 100; it must
// go all the way round and not be tiny. Three circles each; the higher total wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, circle, disc, label } from '../draw.js'

export const ROUNDS = 3, CY = 230, MIN_R = 45

/** Score a stroke of points (local coordinates) around the centre: 0 to 100, with why when it is 0. */
export function judge(pts, cx, cy) {
  if (pts.length < 12) return { score: 0, why: 'Too short' }
  const r = pts.map(p => Math.hypot(p.x - cx, p.y - cy)), mean = r.reduce((s, v) => s + v, 0) / r.length
  if (mean < MIN_R) return { score: 0, why: 'Too small' }
  // How far round it goes: add up the turning angle.
  let turn = 0
  for (let i = 1; i < pts.length; i++) {
    let d = Math.atan2(pts[i].y - cy, pts[i].x - cx) - Math.atan2(pts[i - 1].y - cy, pts[i - 1].x - cx)
    if (d > Math.PI) d -= 2 * Math.PI
    if (d < -Math.PI) d += 2 * Math.PI
    turn += d
  }
  if (Math.abs(turn) < Math.PI * 1.85) return { score: 0, why: 'Go all the way round' }
  const sd = Math.sqrt(r.reduce((s, v) => s + (v - mean) ** 2, 0) / r.length)
  return { score: Math.max(0, Math.round(100 - (sd / mean) * 400)), r: mean }
}

export class PerfectCircle extends Scene {
  get hint() { return 'Draw a circle round the dot in one stroke · the rounder, the better · three circles each' }

  build() {
    this.p = PLAYERS.map(() => ({ pts: [], id: null, scores: [], last: null }))
  }

  drawStatic(ctx) { this.tabletop(ctx, 'room') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over || me.id !== null || me.scores.length >= ROUNDS) return
    me.id = id
    me.pts = [this.lp(x, y, pl)]
    me.last = null
  }

  touchMove(id, x, y, pl) {
    const me = this.p[pl]
    if (me.id === id) me.pts.push(this.lp(x, y, pl))
  }

  touchUp(id, x, y, pl) {
    const me = this.p[pl]
    if (me.id !== id) return
    me.id = null
    const j = judge(me.pts, this.W / 2, CY)
    me.scores.push(j.score)
    me.last = j
    sfx(j.score >= 90 ? 'cheer' : j.score ? 'pop' : 'thud')
    buzz(10)
    this.pop(j.score ? `${j.score}` : j.why, { players: [pl], size: j.score ? 44 : 26, color: j.score >= 90 ? C.yellow : C.white, hold: 0.5 })
    if (this.p.every(m => m.scores.length >= ROUNDS)) {
      const [a, b] = this.p.map(m => m.scores.reduce((s, v) => s + v, 0))
      this.after(1.2, () => this.finish(a === b ? null : a > b ? 0 : 1))
    }
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), c = this.sp(this.W / 2, CY, pl)
      if (me.last?.r) {
        circle(ctx, c.x, c.y, me.last.r)
        ctx.lineWidth = 2
        ctx.strokeStyle = 'rgba(255,255,255,0.5)'
        ctx.stroke()
      }
      if (me.pts.length > 1) {
        ctx.beginPath()
        me.pts.forEach((p, i) => { const q = this.sp(p.x, p.y, pl); i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y) })
        ctx.lineWidth = 6
        ctx.lineCap = ctx.lineJoin = 'round'
        ctx.strokeStyle = PLAYER_COLOR[pl]
        ctx.stroke()
      }
      disc(ctx, c.x, c.y, 6, C.ink, 0, false)
      const total = me.scores.reduce((s, v) => s + v, 0), them = this.p[1 - pl].scores
      const t = this.sp(this.W / 2, 24, pl)
      label(ctx, `Circle ${Math.min(me.scores.length + 1, ROUNDS)} of ${ROUNDS} · total ${total} · them ${them.reduce((s, v) => s + v, 0)}`, t.x, t.y, 15, { angle: a })
    }
  }
}
