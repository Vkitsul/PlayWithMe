// Weigh In: a crate sits on one side of your seesaw. Tap the stones to put them on the other side, or to take them off
// again, until it is level. Bigger stones are heavier, but nobody tells you by how much: watch how far it tips. Same
// crate and stones for both. First to five.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, seg } from '../draw.js'

export const GOAL = 5, STONES = 6
const ARM = 118, HINGE = 200, DROP = 0.22

/** Six different weights and a crate as heavy as two to four of them. */
export function puzzle(random = Math.random) {
  const stones = Array.from({ length: 14 }, (_, i) => i + 1).sort(() => random() - 0.5).slice(0, STONES)
  const crate = stones.slice(0, 2 + Math.floor(random() * 3)).reduce((s, w) => s + w, 0)
  return { stones: [...stones].sort(() => random() - 0.5), crate }
}

/** How far the seesaw tips: steeper for a bigger difference, but always with room for more. */
export const tip = diff => 0.42 * Math.tanh(diff / 9)

export class WeighIn extends Scene {
  get hint() { return 'Tap stones on or off until your seesaw is level with the crate · first to five' }

  build() {
    this.score = [0, 0]
    this.next()
  }

  next() {
    this.q = puzzle()
    this.p = PLAYERS.map(() => ({ on: new Map(), tilt: tip(this.q.crate), w: 0, level: null }))
  }

  drawStatic(ctx) {
    this.ground(ctx, 'courtyard')
    this.vista(ctx, 168, false)
  }

  slot(i) { return { x: this.W / 2 + (i - (STONES - 1) / 2) * 58, y: 82 } }

  diff(me) { return this.q.crate - [...me.on.keys()].reduce((s, i) => s + this.q.stones[i], 0) }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl), i = this.q.stones.findIndex((_, i) => Math.abs(this.slot(i).x - l.x) < 29 && Math.abs(this.slot(i).y - l.y) < 40)
    if (!this.live || this.over || this.hold || i < 0) return
    if (!me.on.delete(i)) me.on.set(i, this.time)
    sfx('tap')
    buzz(6)
    // It has to stay level for a moment, so drumming on all stones wins nothing.
    me.level = this.diff(me) === 0 ? this.time : null
  }

  tick(dt) {
    // The plank swings past and settles, as a real one does; stones in the air do not weigh yet.
    for (const me of this.p) {
      const to = tip(this.diff(me) + [...me.on].reduce((s, [i, t]) => s + (this.time - t < DROP ? this.q.stones[i] : 0), 0))
      me.w += ((to - me.tilt) * 150 - me.w * 9) * dt
      me.tilt += me.w * dt
    }
    if (this.hold) return
    const pl = PLAYERS.find(pl => this.p[pl].level !== null && this.time - this.p[pl].level > 0.6)
    if (pl === undefined) return
    this.score[pl]++
    this.hold = true
    sfx('cheer')
    this.pop('Level!', { players: [pl], size: 36, color: PLAYER_COLOR[pl], hold: 0.4 })
    if (this.score[pl] >= GOAL) return this.finish(pl)
    this.after(1.4, () => {
      this.hold = false
      this.next()
    })
  }

  /** A lumpy stone with a speckle or two. */
  rock(ctx, x, y, r, i) {
    ctx.save()
    ctx.translate(x, y)
    ctx.beginPath()
    for (let k = 0; k < 9; k++) { const u = (k * Math.PI * 2) / 9 + i, q = r * (0.93 + ((k * 7 + i * 3) % 5) * 0.035); ctx.lineTo(Math.cos(u) * q, Math.sin(u) * q) }
    ctx.closePath()
    ctx.lineJoin = 'round'
    ctx.fillStyle = ['#B8BFCE', '#C9BDAE', '#AEB9B0'][i % 3]
    ctx.fill()
    ctx.lineWidth = 4
    ctx.strokeStyle = C.ink
    ctx.stroke()
    disc(ctx, -r * 0.3, -r * 0.35, r * 0.24, 'rgba(255,255,255,0.45)', 0, false)
    for (const [u, v] of [[0.35, 0.1], [0.05, 0.4]]) disc(ctx, r * u, r * v, r * 0.1, 'rgba(36,33,59,0.3)', 0, false)
    ctx.restore()
  }

  draw(ctx) {
    for (const pl of this.halves(ctx)) {
      const me = this.p[pl], a = this.angle(pl), m = this.sp(this.W / 2, HINGE, pl), size = w => 9 + w * 1.05, level = Math.abs(me.tilt) < 0.02 && this.diff(me) === 0
      this.facing(ctx, this.W / 2, HINGE, pl, () => {
        // A dial behind the hinge with a green middle, its needle on the plank, and a foot of stone.
        ctx.beginPath()
        ctx.arc(0, 0, 44, Math.PI, 0)
        ctx.closePath()
        ctx.fillStyle = '#FFF6E0'
        ctx.fill()
        ctx.lineWidth = 4
        ctx.strokeStyle = C.ink
        ctx.stroke()
        ctx.beginPath()
        ctx.arc(0, 0, 36, -Math.PI / 2 - 0.12, -Math.PI / 2 + 0.12)
        ctx.lineWidth = 9
        ctx.strokeStyle = level ? '#37E07A' : '#7BCB8A'
        ctx.stroke()
        for (const k of [-3, -2, -1, 1, 2, 3]) { const u = -Math.PI / 2 + k * 0.42; seg(ctx, Math.cos(u) * 32, Math.sin(u) * 32, Math.cos(u) * 38, Math.sin(u) * 38, '#8A93A8', 3) }
        const n = -Math.PI / 2 - me.tilt * 2.6
        seg(ctx, 0, 0, Math.cos(n) * 34, Math.sin(n) * 34, C.red, 4)
        ctx.beginPath()
        for (const [x, y] of [[-9, 0], [9, 0], [30, 54], [-30, 54]]) ctx.lineTo(x, y)
        ctx.closePath()
        ctx.lineJoin = 'round'
        ctx.fillStyle = '#8A93A8'
        ctx.fill()
        ctx.lineWidth = 4
        ctx.strokeStyle = C.ink
        ctx.stroke()
      })
      ctx.save()
      ctx.translate(m.x, m.y)
      ctx.rotate(a - me.tilt)
      seg(ctx, -ARM - 24, 0, ARM + 24, 0, C.ink, 14)
      seg(ctx, -ARM - 24, 0, ARM + 24, 0, PLAYER_COLOR[pl], 8)
      const c = 26 + this.q.crate * 0.55
      box(ctx, -ARM - c / 2, -7 - c, c, c, '#C98F5A', { stroke: C.ink, line: 4, r: 5 })
      for (const s of [-1, 1]) seg(ctx, -ARM - c * 0.34 * s, -7 - c * 0.84, -ARM + c * 0.34 * s, -7 - c * 0.16, '#A56C3B', 5)
      for (const u of [0.1, 0.9]) seg(ctx, -ARM - c * 0.38, -7 - c * u, -ARM + c * 0.38, -7 - c * u, '#E0AC74', 5)
      let y = -7
      const cs = Math.cos(me.tilt), sn = Math.sin(me.tilt)
      for (const [i, at] of me.on) {
        // It is lobbed from the ground onto the plank.
        const r = size(this.q.stones[i]), u = Math.min(1, (this.time - at) / DROP), gx = this.slot(i).x - this.W / 2, gy = HINGE - this.slot(i).y, x0 = gx * cs - gy * sn, y0 = gx * sn + gy * cs
        this.rock(ctx, x0 + (ARM - x0) * u, y0 + (y - r - y0) * u - Math.sin(u * Math.PI) * 60, r, i)
        y -= r * 1.5
      }
      ctx.restore()
      disc(ctx, m.x, m.y, 9, C.yellow, 3, false)
      this.q.stones.forEach((w, i) => {
        const p = this.sp(this.slot(i).x, this.slot(i).y, pl), on = me.on.has(i)
        if (on) { ctx.setLineDash([5, 6]); ctx.beginPath(); ctx.arc(p.x, p.y, size(w), 0, Math.PI * 2); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(36,33,59,0.55)'; ctx.stroke(); ctx.setLineDash([]) }
        else this.facing(ctx, this.slot(i).x, this.slot(i).y, pl, () => this.rock(ctx, 0, 0, size(w), i))
      })
      const t = this.sp(this.W / 2, 24, pl)
      label(ctx, `You ${this.score[pl]} · them ${this.score[1 - pl]} · first to ${GOAL}`, t.x, t.y, 17, { angle: a })
    }
  }
}
