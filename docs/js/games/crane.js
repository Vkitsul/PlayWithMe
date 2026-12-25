// Crane Drop: slide your finger to move the crane along its rail; the crate swings on its rope. Tap to let it go, and it
// flies on the way it was swinging. Land it on the truck, then a new truck parks somewhere else. The trucks are the
// same for both. Miss, and the next crate takes a while to come. First to six crates.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, disc, label, seg } from '../draw.js'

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
    this.p = PLAYERS.map(() => ({ x: EDGE, v: 0, to: EDGE, a: 0, w: 0, id: null, grip: 0, from: null, score: 0, fall: null, ready: 0, came: 0, gone: null, dud: null }))
  }

  drawStatic(ctx) {
    this.ground(ctx, 'railway')
    this.vista(ctx, TRUCK_Y - 14)
    for (const pl of PLAYERS) this.facing(ctx, 0, 0, pl, () => {
      // The road the lorries come along, and the crane's bridge on two towers.
      box(ctx, -40, -TRUCK_Y + 12, this.W + 80, 40, '#6B6F85', { stroke: C.ink, line: 4, r: 0 })
      for (let x = 0; x < this.W; x += 40) seg(ctx, x + 6, -TRUCK_Y + 33, x + 24, -TRUCK_Y + 33, '#FFE48A', 4)
      const y = -this.railY - 14
      const beam = (x0, y0, x1, y1) => { for (const [w, c] of [[8, C.ink], [4, '#F2A83B']]) seg(ctx, x0, y0, x1, y1, c, w) }
      for (const x of [9, this.W - 9]) {
        for (const s of [-7, 7]) beam(x + s, y, x + s, -TRUCK_Y + 8)
        for (let q = y + 16; q < -TRUCK_Y - 10; q += 26) for (const s of [-1, 1]) seg(ctx, x - 7 * s, q, x + 7 * s, q + 22, C.ink, 3)
      }
      beam(2, y - 15, this.W - 2, y - 15)
      for (let x = 12; x < this.W - 14; x += 20) { seg(ctx, x, y - 13, x + 10, y, C.ink, 3); seg(ctx, x + 10, y, x + 20, y - 13, C.ink, 3) }
      beam(2, y, this.W - 2, y)
    })
  }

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
    me.fall = { ...this.load(me), vx: me.v + v * Math.cos(me.a), vy: v * Math.sin(me.a), a: -me.a, w: -me.w * 1.6 }
    sfx('tick')
  }

  /** Where the crate hangs. */
  load(me) { return { x: me.x + Math.sin(me.a) * ROPE, y: this.railY - Math.cos(me.a) * ROPE } }

  tick(dt) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], f = me.fall
      for (let k = 0; k < 4; k++) swing(me, dt / 4)
      // A crate that missed bounces off the road and rolls away.
      const q = me.dud
      if (q) {
        q.vy -= G * dt
        q.x += q.vx * dt
        q.y += q.vy * dt
        q.a += q.w * dt
        if (q.y < TRUCK_Y - 14 && q.vy < 0) (q.y = TRUCK_Y - 14), (q.vy *= -0.45), (q.vx *= 0.7), (q.w = q.vx / 20)
        if (this.time - q.at > 1.6) me.dud = null
      }
      if (!f) continue
      f.a += f.w * dt
      f.vy -= G * dt
      f.x += f.vx * dt
      f.y += f.vy * dt
      const there = Math.abs(f.x - this.trucks[me.score]) < FIT
      if (f.y > (there ? TRUCK_Y + 30 : TRUCK_Y)) continue
      const spot = this.sp(f.x, f.y - 14, pl)
      this.puff(spot.x, spot.y, there ? '#FFE9B8' : '#D8CDBD', 14, 7)
      if (there) (me.gone = { x: this.trucks[me.score], at: this.time }), (me.came = this.time + 0.25)
      else me.dud = { ...f, vy: -f.vy * 0.4, w: f.vx / 18 + (Math.random() - 0.5) * 6, at: this.time }
      Object.assign(me, { fall: null, ready: this.time + (there ? 0.4 : LATE) })
      sfx(there ? 'thud' : 'boom')
      buzz(there ? 12 : 25)
      this.pop(there ? 'Loaded!' : 'Missed!', { players: [pl], size: 30, color: there ? PLAYER_COLOR[pl] : '#FFB3BB', hold: 0.2 })
      if (there && ++me.score >= GOAL) return this.finish(pl)
    }
  }

  lorry(ctx, x, pl, crate) {
    const y = -TRUCK_Y + 14
    if (crate) this.crate(ctx, x - 6, y - 32, 0)
    box(ctx, x - 44, y - 16, 74, 14, '#C98A52', { stroke: C.ink, line: 3, r: 3 })
    for (const dx of [-42, 26]) box(ctx, x + dx, y - 26, 5, 14, '#8F5636', { stroke: C.ink, line: 2.5, r: 2 })
    box(ctx, x + 29, y - 38, 27, 37, PLAYER_COLOR[pl], { stroke: C.ink, line: 3.5, r: 8 })
    box(ctx, x + 38, y - 33, 15, 13, '#CDEFFF', { stroke: C.ink, line: 2.5, r: 4 })
    disc(ctx, x + 55, y - 9, 3.5, C.yellow, 2, false)
    for (const dx of [-28, -8, 42]) {
      disc(ctx, x + dx, y + 2, 9.5, '#4A4A5A', 3, false)
      disc(ctx, x + dx, y + 2, 3.5, '#C9D2DE', 0, false)
    }
  }

  crate(ctx, x, y, turn) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(turn)
    const h = CRATE / 2
    box(ctx, -h, -h, CRATE, CRATE, '#E0A860', { stroke: C.ink, line: 4, r: 5 })
    for (const s of [-1, 1]) seg(ctx, -h + 6, s * 6, h - 6, s * 6, 'rgba(143,86,54,0.5)', 2.5)
    seg(ctx, -h + 7, -h + 7, h - 7, h - 7, '#8F5636', 5)
    ctx.restore()
  }

  draw(ctx) {
    for (const pl of this.halves(ctx)) this.facing(ctx, 0, 0, pl, () => {
      const me = this.p[pl], ease = k => k * k * (3 - 2 * k)
      // The full lorry leaves to the right while the next one drives in from the left.
      const away = me.gone && this.time - me.gone.at < 1.1 ? (this.time - me.gone.at) / 1.1 : null
      if (away !== null) this.lorry(ctx, me.gone.x + (this.W + 80 - me.gone.x) * away * away, pl, true)
      if (me.score < GOAL) {
        const to = this.trucks[me.score], k = me.came ? Math.min(1, Math.max(0, (this.time - me.came) / 0.6)) : 1
        this.lorry(ctx, -80 + (to + 80) * ease(k), pl, false)
        const near = me.fall === null && this.time >= me.ready
        if (near && k === 1) for (const s of [-1, 1]) seg(ctx, to - 6 + s * FIT, -TRUCK_Y - 14, to - 6 + s * FIT, -TRUCK_Y - 22, 'rgba(255,255,255,0.8)', 4)
      }
      const l = this.load(me), hx = l.x, hy = -l.y, tx = me.x, ty = -this.railY
      for (const [w, c] of [[5, C.ink], [2, '#9AA3B8']]) seg(ctx, tx, ty, hx, hy, c, w)
      for (const s of [-1, 1]) disc(ctx, tx + s * 12, ty - 14, 6, '#4A4A5A', 2.5, false)
      box(ctx, tx - 24, ty - 11, 48, 26, PLAYER_COLOR[pl], { stroke: C.ink, line: 4, r: 8 })
      blob(ctx, tx, ty + 2, 10, C.yellow, { look: { x: hx, y: hy }, mood: me.fall ? 'wow' : 'happy' })
      if (me.dud) {
        ctx.globalAlpha = Math.min(1, (1.6 - this.time + me.dud.at) * 3)
        this.crate(ctx, me.dud.x, -me.dud.y, me.dud.a)
        ctx.globalAlpha = 1
      }
      if (me.fall) this.crate(ctx, me.fall.x, -me.fall.y, me.fall.a)
      else if (this.time >= me.ready) this.crate(ctx, hx, hy + 6, -me.a)
      ctx.beginPath()
      ctx.arc(hx, hy - 16, 7, -0.6, Math.PI)
      ctx.lineWidth = 4
      ctx.strokeStyle = C.ink
      ctx.stroke()
      label(ctx, `Crates ${me.score} of ${GOAL} · them ${this.p[1 - pl].score}`, this.W / 2, -18, 15)
    })
  }
}
