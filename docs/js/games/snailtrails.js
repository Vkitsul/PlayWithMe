// Snail Trails: two snails glide over one garden and never stop. Hold the left or right side of your half to turn. Nobody may
// touch a trail, their own neither, nor the edge of the garden. Trails have small gaps to slip through. First to three rounds.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, seg } from '../draw.js'

export const GOAL = 3, TURN = 2.9, NEAR = 9, STEP = 5, YOUNG = 6
const GAP_EVERY = 2.2, GAP = 0.3

export const speed = t => 88 + t * 2.5

/** Whether a head touches a trail; of its own trail the newest points do not count. */
export const touches = (head, trail, own) => trail.slice(0, own ? -YOUNG : undefined).some(p => p && Math.hypot(p.x - head.x, p.y - head.y) < NEAR)

export class SnailTrails extends Scene {
  get hint() { return 'Hold left or right to turn your snail · never touch a trail or the edge · first to three rounds' }

  build() {
    this.score = [0, 0]
    this.next()
  }

  begin() { this.t0 = this.time }

  next() {
    this.t0 = this.time
    this.hold = false
    const off = (Math.random() - 0.5) * 160, { x, y, w, h } = this.field
    this.p = PLAYERS.map(pl => ({ x: x + w / 2 + (pl ? -off : off), y: pl ? y + 130 : y + h - 130, dir: pl ? Math.PI / 2 : -Math.PI / 2, trail: [], way: 0, out: false, keys: this.p?.[pl].keys ?? new Map() }))
  }

  drawStatic(ctx) { this.ground(ctx, 'garden') }

  touchDown(id, x, y, pl) { this.p[pl].keys.set(id, this.lp(x, y, pl).x < this.W / 2 ? -1 : 1) }

  touchUp(id, x, y, pl) { this.p[pl].keys.delete(id) }

  tick(dt) {
    if (this.hold) return
    const t = this.time - this.t0, go = speed(t) * dt, f = this.field
    for (const me of this.p) {
      me.dir += Math.sign([...me.keys.values()].reduce((a, b) => a + b, 0)) * TURN * dt
      me.x += Math.cos(me.dir) * go
      me.y += Math.sin(me.dir) * go
      me.way += go
      if (me.way < STEP) continue
      me.way -= STEP
      // A gap is kept as null, so that the line is not drawn across it.
      me.trail.push(t % GAP_EVERY > GAP_EVERY - GAP ? null : { x: me.x, y: me.y })
    }
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      if (me.x > f.x + 8 && me.x < f.x + f.w - 8 && me.y > f.y + 8 && me.y < f.y + f.h - 8 && !this.p.some((o, k) => touches(me, o.trail, k === pl))) continue
      me.out = true
      this.puff(me.x, me.y, C.cream, 16, 9)
      sfx('splat')
      buzz(30)
    }
    if (!this.p.some(me => me.out)) return
    this.hold = true
    const won = this.p[0].out && this.p[1].out ? null : this.p[0].out ? 1 : 0
    if (won === null) this.pop('Both stuck!', { size: 34, hold: 0.4 })
    else {
      this.score[won]++
      this.pop('Slow and steady!', { players: [won], size: 30, color: PLAYER_COLOR[won], hold: 0.4 })
      if (this.score[won] >= GOAL) return this.after(0.9, () => this.finish(won))
    }
    this.after(1.7, () => this.next())
  }

  draw(ctx) {
    const f = this.field
    for (const [w, col] of [[12, C.ink], [6, '#D99A5B']]) {
      ctx.strokeStyle = col
      ctx.lineWidth = w
      ctx.strokeRect(f.x, f.y, f.w, f.h)
    }
    ctx.lineCap = ctx.lineJoin = 'round'
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      ctx.beginPath()
      let pen = false
      for (const q of [...me.trail, me.trail.at(-1) && me]) {
        if (q) pen ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)
        pen = !!q
      }
      for (const [col, w] of [[C.ink, 11], [PLAYER_COLOR[pl], 6.5], ['rgba(255,255,255,0.55)', 2]]) (ctx.strokeStyle = col), (ctx.lineWidth = w), ctx.stroke()
    }
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      // From above: a long body, eyes on stalks that sway and a shell with a spiral.
      ctx.save()
      ctx.translate(me.x, me.y)
      ctx.rotate(me.dir)
      const sway = Math.sin(this.time * 6 + pl) * 1.5
      for (const e of [-1, 1]) seg(ctx, 10, e * 3, 20, e * 7 + sway, C.ink, 5), seg(ctx, 10, e * 3, 20, e * 7 + sway, C.cream, 2.2)
      box(ctx, -19, -7.5, 33, 15, C.cream, { stroke: C.ink, line: 3, r: 7.5 })
      for (const e of [-1, 1]) disc(ctx, 20, e * 7 + sway, 4, C.white, 2.2, false), disc(ctx, 21, e * 7 + sway, 1.7, C.ink, 0, false)
      disc(ctx, -5, 0, 12.5, me.out ? '#8A8FA3' : PLAYER_COLOR[pl], 4, false)
      ctx.beginPath()
      for (let u = 0; u < 9; u += 0.4) ctx.lineTo(-5 + Math.cos(u) * u, Math.sin(u) * u)
      ctx.lineWidth = 2.5
      ctx.strokeStyle = C.white
      ctx.stroke()
      ctx.restore()
      const t = this.sp(this.W / 2, 22, pl)
      label(ctx, `You ${this.score[pl]} · them ${this.score[1 - pl]} · first to ${GOAL}`, t.x, t.y, 17, { angle: this.angle(pl) })
    }
  }
}
