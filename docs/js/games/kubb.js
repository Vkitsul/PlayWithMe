// Kubb: throw spinning batons at the four wooden blocks at the far end of your lawn. Topple all four, then the king
// in the middle. Hit the king too early and you lose on the spot. First to topple the king wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, label } from '../draw.js'

export const KUBBS = 4, HIT = 18
const SPOTS = [0.1, 0.28, 0.72, 0.9]
const FRICTION = 1.3

/** Whether a baton at (x, y) knocks a block at (bx, by). */
export const knocks = (x, y, bx, by) => Math.abs(x - bx) < HIT && Math.abs(y - by) < HIT + 6

export class Kubb extends Scene {
  get hint() { return 'Flick batons at the four blocks · then the king in the middle · hit the king early and you lose' }

  build() {
    this.k = PLAYERS.map(() => ({ up: Array(KUBBS).fill(true), baton: null }))
    this.swipe = new Map()
  }

  kubbAt(i) { return { x: this.W * SPOTS[i], y: this.H - 40 } }
  get king() { return { x: this.W / 2, y: this.H * 0.68 } }

  drawStatic(ctx) { this.ground(ctx, 'meadow') }

  touchDown(id, x, y, pl) { this.swipe.set(id, { pl, x, y, t: this.time }) }

  touchUp(id, x, y) {
    const s = this.swipe.get(id)
    this.swipe.delete(id)
    const me = s && this.k[s.pl]
    if (!s || !this.live || this.over || me.baton) return
    const a = this.lp(s.x, s.y, s.pl), b = this.lp(x, y, s.pl), dt = Math.max(0.05, this.time - s.t)
    const vx = (b.x - a.x) / dt, vy = (b.y - a.y) / dt
    if (vy < 150) return
    const k = Math.min(1, 1100 / Math.hypot(vx, vy))
    me.baton = { x: this.W / 2, y: 60, vx: vx * k, vy: vy * k, spin: 0 }
    sfx('shoot')
    buzz(6)
  }

  tick(dt) {
    for (const pl of PLAYERS) {
      const me = this.k[pl], b = me.baton
      if (!b) continue
      b.x += b.vx * dt
      b.y += b.vy * dt
      b.spin += dt * 14
      const f = Math.exp(-FRICTION * dt)
      b.vx *= f
      b.vy *= f
      const clear = !me.up.some(Boolean)
      if (knocks(b.x, b.y, this.king.x, this.king.y)) {
        me.baton = null
        if (this.over) continue
        sfx(clear ? 'cheer' : 'splat')
        buzz(40)
        if (!clear) this.pop('Too early!', { players: PLAYERS, size: 34, color: '#FFB3BB', hold: 0.6 })
        this.finish(clear ? pl : 1 - pl)
        continue
      }
      const i = me.up.findIndex((up, j) => up && knocks(b.x, b.y, this.kubbAt(j).x, this.kubbAt(j).y))
      if (i >= 0) {
        me.up[i] = false
        sfx('thud')
        buzz(12)
        if (!me.up.some(Boolean)) this.pop('Now the king!', { players: [pl], size: 26, color: C.yellow, hold: 0.3, at: { x: this.W / 2, y: 140 } })
      }
      if (Math.hypot(b.vx, b.vy) < 40 || b.y > this.H || b.x < -20 || b.x > this.W + 20) me.baton = null
    }
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.k[pl], a = this.angle(pl)
      me.up.forEach((up, i) => {
        const c = this.kubbAt(i), p = this.sp(c.x, c.y, pl)
        ctx.save()
        ctx.translate(p.x, p.y)
        ctx.rotate(a + (up ? 0 : Math.PI / 2))
        box(ctx, -9, -16, 18, 32, up ? '#E9C99A' : '#B89A6E', { stroke: C.ink, line: 2.5, r: 3 })
        ctx.restore()
      })
      const k = this.sp(this.king.x, this.king.y, pl)
      ctx.save()
      ctx.translate(k.x, k.y)
      ctx.rotate(a)
      box(ctx, -12, -22, 24, 44, me.up.some(Boolean) ? '#C9A06B' : C.yellow, { stroke: C.ink, line: 3, r: 4 })
      label(ctx, '♛', 0, -30, 16, { fill: C.ink, outline: null })
      ctx.restore()
      const b = me.baton ?? (this.over ? null : { x: this.W / 2, y: 60, spin: 0 })
      if (b) {
        const p = this.sp(b.x, b.y, pl)
        ctx.save()
        ctx.translate(p.x, p.y)
        ctx.rotate(b.spin)
        box(ctx, -4, -20, 8, 40, PLAYER_COLOR[pl], { stroke: C.ink, line: 2.5, r: 3 })
        ctx.restore()
      }
      const t = this.sp(this.W / 2, 22, pl)
      label(ctx, `${me.up.filter(u => !u).length} / ${KUBBS}`, t.x, t.y, 16, { angle: a, alpha: 0.85 })
    }
  }
}
