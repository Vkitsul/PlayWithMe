// Kubb: throw spinning batons at the four wooden blocks at the far end of your lawn. Topple all four, then the king
// in the middle. Hit the king too early and you lose on the spot. First to topple the king wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, disc, label, seg } from '../draw.js'

export const KUBBS = 4, HIT = 18
const SPOTS = [0.1, 0.28, 0.72, 0.9]
const FRICTION = 1.3

/** Whether a baton at (x, y) knocks a block at (bx, by). */
export const knocks = (x, y, bx, by) => Math.abs(x - bx) < HIT && Math.abs(y - by) < HIT + 6

export class Kubb extends Scene {
  get hint() { return 'Flick batons at the four blocks · then the king in the middle · hit the king early and you lose' }

  build() {
    this.k = PLAYERS.map(() => ({ up: Array(KUBBS).fill(true), baton: null, down: [] }))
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
      // A block that was hit is knocked over, slides away spinning and comes to rest in the grass.
      for (const q of me.down) {
        q.x += q.vx * dt
        q.y += q.vy * dt
        q.a += q.w * dt
        const drag = Math.exp(-3.2 * dt)
        q.vx *= drag; q.vy *= drag; q.w *= drag
        if (q.y > this.H - 14) (q.y = this.H - 14), (q.vy *= -0.4)
        q.x = Math.max(14, Math.min(this.W - 14, q.x))
      }
      if (!b) continue
      b.x += b.vx * dt
      b.y += b.vy * dt
      b.spin += dt * (b.w ??= 14)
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
        const c = this.kubbAt(i), side = Math.sign(c.x - b.x) || 1
        me.down.push({ i, x: c.x, y: c.y, vx: b.vx * 0.45 + side * 70, vy: b.vy * 0.4, a: 0, w: side * (6 + Math.hypot(b.vx, b.vy) * 0.01) })
        // The baton glances off to the other side and may still take the next one.
        b.vx = b.vx * 0.5 - side * 170
        b.vy *= 0.35
        b.w = -side * 20
        const q = this.sp(c.x, c.y, pl)
        this.puff(q.x, q.y, '#E9F3B8', 12, 7)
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
        const c = up ? this.kubbAt(i) : me.down.find(q => q.i === i), p = this.sp(c.x, c.y, pl)
        ctx.save()
        ctx.translate(p.x, p.y)
        ctx.rotate(a + (up ? 0 : Math.PI / 2 + c.a))
        ctx.scale(1.25, 1.25)
        if (up) { ctx.fillStyle = 'rgba(36,33,59,0.2)'; ctx.fillRect(-9, 14, 26, 6) }
        box(ctx, -11, -18, 22, 36, up ? '#F0CF9E' : '#B89A6E', { stroke: C.ink, line: 3, r: 4 })
        box(ctx, -11, -18, 22, 9, PLAYER_COLOR[1 - pl], { stroke: C.ink, line: 3, r: 4 })
        for (const side of [-1, 1]) up ? disc(ctx, side * 4, -1, 2.2, C.ink, 0, false) : seg(ctx, side * 4 - 2, -1, side * 4 + 2, -1, C.ink, 2)
        seg(ctx, -3, 6, 3, 6, C.ink, 2)
        ctx.restore()
      })
      const k = this.sp(this.king.x, this.king.y, pl)
      ctx.save()
      ctx.translate(k.x, k.y)
      ctx.rotate(a)
      const free = !me.up.some(Boolean)
      if (free) disc(ctx, 0, -4, 36 + Math.sin(this.time * 6) * 3, 'rgba(255,221,90,0.4)', 0, false)
      ctx.beginPath()
      for (const [x, y] of [[-14, -18], [-16, -36], [-7, -27], [0, -39], [7, -27], [16, -36], [14, -18]]) ctx.lineTo(x, y)
      ctx.closePath()
      ctx.lineJoin = 'round'
      ctx.fillStyle = C.yellow
      ctx.fill()
      ctx.lineWidth = 3
      ctx.strokeStyle = C.ink
      ctx.stroke()
      box(ctx, -14, -20, 28, 44, free ? '#FFE08A' : '#D9AE74', { stroke: C.ink, line: 3, r: 4 })
      blob(ctx, 0, -2, 11, free ? '#FFE08A' : '#E9C99A', { mood: free ? 'wow' : 'happy' })
      ctx.restore()
      const b = me.baton ?? (this.over ? null : { x: this.W / 2, y: 60, spin: 0 })
      if (b) {
        const p = this.sp(b.x, b.y, pl)
        ctx.save()
        ctx.translate(p.x, p.y)
        ctx.rotate(b.spin)
        ctx.scale(1.2, 1.2)
        box(ctx, -5.5, -23, 11, 46, '#E9C99A', { stroke: C.ink, line: 3, r: 5 })
        for (const y of [-17, 9]) box(ctx, -5.5, y, 11, 8, PLAYER_COLOR[pl], { stroke: C.ink, line: 2, r: 1 })
        ctx.restore()
      }
      const t = this.sp(this.W / 2, 22, pl)
      label(ctx, `${me.up.filter(u => !u).length} / ${KUBBS}`, t.x, t.y, 16, { angle: a, alpha: 0.85 })
    }
  }
}
