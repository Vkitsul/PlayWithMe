// Wrecking Ball: drag the crane along its rail and the ball on its rope swings after it. The rail is too short to reach the crates, so swing
// the ball up to them. Two crates stand there at a time, the same for both; first to fifteen.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, disc, label, seg } from '../draw.js'

export const GOAL = 15, ROPE = 222, BALL = 23, CRATE = 34
const RAIL = 366, GRAVITY = 1900, EASE = 0.22, ENDS = [128, 250]

/** Where the crates stand, left and right in turn; the higher, the bigger the swing it takes. */
export function yard(random = Math.random) {
  return Array.from({ length: GOAL + 2 }, (_, i) => ({ x: i % 2 ? 306 + random() * 40 : 72 - random() * 40, y: 160 + random() * (34 + 3 * i) }))
}

export const fresh = () => ({ x: 189, v: 0, th: 0, w: 0, to: 189, n: 0, gone: new Set() })
export const ball = me => ({ x: me.x + Math.sin(me.th) * ROPE, y: RAIL - Math.cos(me.th) * ROPE })
/** The crates standing now. */
export const open = (me, crates) => crates.map((_, i) => i).filter(i => !me.gone.has(i)).slice(0, 2)

/** Move the crane and the ball for dt; gives the crate it knocked down, or null. */
export function swing(me, crates, dt) {
  const want = Math.max(-430, Math.min(430, (me.to - me.x) * 9)), a = Math.max(-2600, Math.min(2600, (want - me.v) / dt)), x = Math.max(ENDS[0], Math.min(ENDS[1], me.x + (me.v + a * dt) * dt)), v = (x - me.x) / dt
  me.w += (-(GRAVITY / ROPE) * Math.sin(me.th) - ((v - me.v) / dt / ROPE) * Math.cos(me.th) - me.w * EASE) * dt
  me.th = Math.max(-1.5, Math.min(1.5, me.th + me.w * dt))
  if (Math.abs(me.th) === 1.5) me.w = 0
  me.x = x
  me.v = v
  const b = ball(me), i = open(me, crates).find(i => Math.hypot(Math.max(0, Math.abs(crates[i].x - b.x) - CRATE / 2), Math.max(0, Math.abs(crates[i].y - b.y) - CRATE / 2)) < BALL)
  if (i === undefined) return null
  me.gone.add(i)
  me.n++
  me.w *= 0.7
  return i
}

export class WreckingBall extends Scene {
  get hint() { return 'Drag the crane to and fro · swing the ball into the crates · first to fifteen' }

  build() {
    this.crates = yard()
    this.p = PLAYERS.map(fresh)
    this.bits = PLAYERS.map(() => [])
  }

  drawStatic(ctx) {
    this.ground(ctx, 'city')
    this.vista(ctx, 52)
  }

  touchDown(id, x, y, pl) { this.touchMove(id, x, y, pl) }
  touchMove(id, x, y, pl) { if (this.live && !this.over) this.p[pl].to = this.lp(x, y, pl).x }

  tick(dt) {
    for (const pl of PLAYERS) {
      for (const b of this.bits[pl]) { b.vy -= 900 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.w * dt; if (b.y < 52 && b.vy < 0) (b.y = 52), (b.vy *= -0.35), (b.vx *= 0.6), (b.w *= 0.5) }
      this.bits[pl] = this.bits[pl].filter(b => this.time - b.t < 1.8)
      const me = this.p[pl], i = swing(me, this.crates, dt)
      if (i === null) continue
      const s = this.sp(this.crates[i].x, this.crates[i].y, pl)
      sfx('boom')
      buzz(18)
      // The crate bursts into planks that fly on with the ball, tumble and lie on the ground for a while.
      const vx = Math.cos(me.th) * me.w * ROPE, vy = Math.sin(me.th) * me.w * ROPE
      for (let k = 0; k < 8; k++) this.bits[pl].push({ x: this.crates[i].x + (k % 3 - 1) * 9, y: this.crates[i].y + (k % 2 ? 8 : -8), vx: vx * (0.4 + Math.random() * 0.5) + (Math.random() - 0.5) * 160, vy: vy * 0.5 + 60 + Math.random() * 240, a: Math.random() * 6, w: (Math.random() - 0.5) * 22, long: 9 + Math.random() * 9, t: this.time })
      this.shake(3)
      this.puff(s.x, s.y, '#C98B4F', 18, 9)
      this.spark?.(s.x, s.y, C.yellow)
      if (me.n === GOAL) { sfx('cheer'); return this.finish(pl) }
    }
  }

  draw(ctx) {
    for (const pl of this.halves(ctx)) {
      const me = this.p[pl], b = ball(me), t = this.sp(this.W / 2, 28, pl)
      this.local(ctx, pl, () => {
        // The site: packed earth, and two lattice masts that carry the rail.
        ctx.fillStyle = '#C9A26B'
        ctx.fillRect(-this.field.x - 6, -40, this.w + 12, 88)
        seg(ctx, -this.field.x - 6, 48, this.w - this.field.x + 6, 48, C.ink, 4)
        for (const x of [ENDS[0] - 22, ENDS[1] + 22]) {
          for (const d of [-8, 8]) for (const [w, col] of [[8, C.ink], [4, '#F2B632']]) seg(ctx, x + d, 50, x + d, RAIL + 8, col, w)
          for (let y = 62; y < RAIL - 10; y += 26) for (const s of [-1, 1]) seg(ctx, x - 7 * s, y, x + 7 * s, y + 24, '#D99A1E', 2.5)
        }
        for (const [w, col] of [[13, C.ink], [6, '#F2B632']]) seg(ctx, ENDS[0] - 26, RAIL + 10, ENDS[1] + 26, RAIL + 10, col, w)
        if (this.live || this.over) for (const i of open(me, this.crates)) {
          const c = this.crates[i], h = CRATE / 2
          for (const [w, col] of [[15, C.ink], [8, '#9AA3B5']]) seg(ctx, c.x, 50, c.x, c.y - h, col, w)
          box(ctx, c.x - h, c.y - h, CRATE, CRATE, '#D99A55', { stroke: C.ink, line: 4, r: 5 })
          for (const d of [-1, 1]) seg(ctx, c.x - h + 6, c.y - d * (h - 6), c.x + h - 6, c.y + d * (h - 6), '#9C6431', 4)
        }
        for (const q of this.bits[pl]) { const u = Math.min(1, (1.8 - this.time + q.t) * 2.5), c = Math.cos(q.a) * q.long, s = Math.sin(q.a) * q.long; ctx.globalAlpha = Math.max(0, u); for (const [w, col] of [[10, C.ink], [5, '#D99A55']]) seg(ctx, q.x - c, q.y - s, q.x + c, q.y + s, col, w); ctx.globalAlpha = 1 }
        // A chain, link by link.
        for (let k = 0; k < 20; k++) { const u0 = k / 20, u1 = (k + 0.62) / 20, p = u => [me.x + (b.x - me.x) * u, RAIL + (b.y - RAIL) * u]; seg(ctx, ...p(u0), ...p(u1), C.ink, k % 2 ? 7 : 9); seg(ctx, ...p(u0), ...p(u1), '#C9D3E0', k % 2 ? 2.5 : 4.5) }
        box(ctx, me.x - 24, RAIL - 12, 48, 26, '#F2B632', { stroke: C.ink, line: 4, r: 8 })
        // Stripes of a building site along the cab.
        for (const d of [-16, -4, 8]) seg(ctx, me.x + d, RAIL - 8, me.x + d + 8, RAIL + 10, 'rgba(36,33,59,0.35)', 5)
      })
      // A streak behind a fast ball.
      if (Math.abs(me.w) > 1) for (let k = 1; k < 5; k++) { const q = ball({ ...me, th: me.th - me.w * 0.022 * k }), p = this.sp(q.x, q.y, pl); disc(ctx, p.x, p.y, BALL - k * 3, `rgba(70,76,100,${0.24 - k * 0.045})`, 0, false) }
      const cab = this.sp(me.x, RAIL + 1, pl), iron = this.sp(b.x, b.y, pl), fast = Math.abs(me.w) > 1.5
      blob(ctx, cab.x, cab.y, 15, PLAYER_COLOR[pl], { angle: this.angle(pl), look: iron })
      blob(ctx, iron.x, iron.y, BALL, '#7A84A0', { angle: this.angle(pl) + me.th * (pl ? 1 : -1), mood: fast ? 'wow' : 'happy' })
      label(ctx, `${me.n} of ${GOAL} crates · them ${this.p[1 - pl].n}`, t.x, t.y, 17, { angle: this.angle(pl) })
    }
  }
}
