// Crane Drop: slide your finger to move the crane along its rail; the crate swings on its rope. Tap to let it go, and it
// flies on the way it was swinging. Land it on the truck, then a new truck parks somewhere else. The trucks are the
// same for both. Miss, and the next crate takes a while to come. First to six crates.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, seg } from '../draw.js'

export const GOAL = 6, ROPE = 190, G = 900, TRUCK_Y = 66, FIT = 23, TAP = 0.22, CRATE = 34, LATE = 2.2
const SPEED = 330, EASE = 650, EDGE = 50

/** One small step: the trolley heads for me.to with limited push, and the rope swings against it (me.a from the vertical). */
export function swing(me, dt) {
  const want = Math.max(-SPEED, Math.min(SPEED, (me.to - me.x) * 7)), ax = Math.max(-EASE, Math.min(EASE, (want - me.v) / dt))
  me.v += ax * dt
  me.x += me.v * dt
  me.w += ((-G * Math.sin(me.a) - ax * Math.cos(me.a)) / ROPE - 0.8 * me.w) * dt
  me.a += me.w * dt
}

export class CraneDrop extends Scene {
  get hint() { return 'Slide to move the crane, tap to drop the crate · mind the swing · first to six on the trucks' }

  build() {
    this.railY = this.H - 48
    this.trucks = [this.W * 0.7]
    while (this.trucks.length < GOAL) {
      const x = EDGE + 10 + Math.random() * (this.W - 2 * EDGE - 20)
      if (Math.abs(x - this.trucks.at(-1)) > 90) this.trucks.push(x)
    }
    this.p = PLAYERS.map(() => ({ x: EDGE, v: 0, to: EDGE, a: 0, w: 0, id: null, grip: 0, from: null, score: 0, fall: null, ready: 0 }))
  }

  drawStatic(ctx) { this.ground(ctx, 'railway') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over || me.id !== null) return
    Object.assign(me, { id, grip: me.to - this.lp(x, y, pl).x, from: { x, y, t: this.time } })
  }

  touchMove(id, x, y, pl) {
    const me = this.p[pl]
    if (me.id === id) me.to = Math.max(EDGE, Math.min(this.W - EDGE, this.lp(x, y, pl).x + me.grip))
  }

  touchUp(id, x, y, pl) {
    const me = this.p[pl]
    if (me.id !== id) return
    me.id = null
    // A short touch that hardly moved lets go of the crate.
    if (!this.live || this.over || me.fall || this.time < me.ready || this.time - me.from.t > TAP || Math.hypot(x - me.from.x, y - me.from.y) > 14) return
    const v = me.w * ROPE
    me.fall = { ...this.load(me), vx: me.v + v * Math.cos(me.a), vy: v * Math.sin(me.a) }
    sfx('tick')
  }

  /** Where the crate hangs. */
  load(me) { return { x: me.x + Math.sin(me.a) * ROPE, y: this.railY - Math.cos(me.a) * ROPE } }

  tick(dt) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], f = me.fall
      for (let k = 0; k < 4; k++) swing(me, dt / 4)
      if (!f) continue
      f.vy -= G * dt
      f.x += f.vx * dt
      f.y += f.vy * dt
      const there = Math.abs(f.x - this.trucks[me.score]) < FIT
      if (f.y > (there ? TRUCK_Y + 30 : TRUCK_Y)) continue
      Object.assign(me, { fall: null, ready: this.time + (there ? 0.4 : LATE) })
      sfx(there ? 'thud' : 'boom')
      buzz(there ? 12 : 25)
      this.pop(there ? 'Loaded!' : 'Missed!', { players: [pl], size: 30, color: there ? PLAYER_COLOR[pl] : '#FFB3BB', hold: 0.2 })
      if (there && ++me.score >= GOAL) return this.finish(pl)
    }
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), r0 = this.sp(10, this.railY + 14, pl), r1 = this.sp(this.W - 10, this.railY + 14, pl)
      seg(ctx, r0.x, r0.y, r1.x, r1.y, C.ink, 14)
      seg(ctx, r0.x, r0.y, r1.x, r1.y, '#FFC93D', 8)
      const truck = this.trucks[Math.min(me.score, GOAL - 1)]
      this.local(ctx, pl, () => {
        box(ctx, truck - 42, TRUCK_Y - 14, 70, 14, '#B57A4A', { stroke: C.ink, line: 3, r: 3 })
        box(ctx, truck + 28, TRUCK_Y - 14, 24, 34, PLAYER_COLOR[pl], { stroke: C.ink, line: 3, r: 6 })
      })
      for (const dx of [-28, 38]) {
        const w = this.sp(truck + dx, TRUCK_Y - 16, pl)
        disc(ctx, w.x, w.y, 9, '#4A4A5A', 3, false)
      }
      const top = this.sp(me.x, this.railY, pl), l = this.load(me), hook = this.sp(l.x, l.y, pl)
      seg(ctx, top.x, top.y, hook.x, hook.y, C.ink, 4)
      box(ctx, top.x - 20, top.y - 10, 40, 20, PLAYER_COLOR[pl], { stroke: C.ink, line: 4, r: 6 })
      const at = me.fall ? this.sp(me.fall.x, me.fall.y, pl) : this.time >= me.ready ? hook : null
      if (!at || me.fall) disc(ctx, hook.x, hook.y, 7, '#C9D2DE', 3, false)
      if (at) {
        ctx.save()
        ctx.translate(at.x, at.y)
        ctx.rotate(me.fall ? a : a - me.a)
        box(ctx, -CRATE / 2, -CRATE / 2, CRATE, CRATE, '#E0A860', { stroke: C.ink, line: 4, r: 5 })
        seg(ctx, -CRATE / 2 + 6, -CRATE / 2 + 6, CRATE / 2 - 6, CRATE / 2 - 6, '#8F5636', 4)
        ctx.restore()
      }
      const t = this.sp(this.W / 2, 20, pl)
      label(ctx, `Crates ${me.score} of ${GOAL} · them ${this.p[1 - pl].score}`, t.x, t.y, 17, { angle: a })
    }
  }
}
