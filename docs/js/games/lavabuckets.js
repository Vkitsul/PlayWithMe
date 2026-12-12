// Lava Buckets: the volcano throws out red, yellow and blue rocks in three lanes, faster and faster. Tap a bucket to change
// its colour: a rock in a bucket of its own colour is a point, any other takes one away. Same rocks for both. Most
// points after 45 seconds.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, disc, label } from '../draw.js'

export const TIME = 45, LANES = 3, COLORS = ['#FF5A6B', '#FFC93D', '#4FB4FF'], BUCKET_Y = 100

/** Every rock: its lane, its colour, when it sets off and how long it falls. They come thicker and faster. */
export function rocks(random = Math.random) {
  const list = []
  for (let t = 0.2; t < TIME - 1.5; t += 1.05 - (0.55 * t) / TIME) list.push({ lane: Math.floor(random() * LANES), color: Math.floor(random() * COLORS.length), t, fall: 2.6 - (1.1 * t) / TIME })
  return list
}

export class LavaBuckets extends Scene {
  get hint() { return 'Tap a bucket to change its colour · catch every rock in its own colour · most points in 45 seconds' }

  build() {
    this.t0 = 0
    this.rocks = rocks()
    this.p = PLAYERS.map(() => ({ buckets: [0, 1, 2], done: new Set(), score: 0, lane: 0, at: -9, good: true }))
  }

  begin() { this.t0 = this.time }

  drawStatic(ctx) { this.ground(ctx, 'desert') }

  laneX(k) { return this.W / 2 + (k - 1) * 118 }

  touchDown(id, x, y, pl) {
    const k = Math.round((this.lp(x, y, pl).x - this.W / 2) / 118) + 1
    if (!this.live || this.over || k < 0 || k >= LANES) return
    this.p[pl].buckets[k] = (this.p[pl].buckets[k] + 1) % COLORS.length
    sfx('tick')
  }

  tick() {
    const now = this.time - this.t0
    for (const [i, r] of this.rocks.entries()) {
      if (now < r.t + r.fall) continue
      for (const pl of PLAYERS) {
        const me = this.p[pl]
        if (me.done.has(i)) continue
        me.done.add(i)
        const good = me.buckets[r.lane] === r.color
        me.score += good ? 1 : -1
        Object.assign(me, { lane: r.lane, at: this.time, good })
        sfx(good ? 'pop' : 'splat')
        if (!good) buzz(15)
      }
    }
    if (now < TIME) return
    const [a, b] = this.p.map(p => p.score)
    this.finish(a === b ? null : a > b ? 0 : 1)
  }

  draw(ctx) {
    const now = this.time - this.t0
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl)
      if (this.live) for (const r of this.rocks) {
        const k = (now - r.t) / r.fall
        if (k < 0 || k >= 1) continue
        const p = this.sp(this.laneX(r.lane), this.H - 24 - k * k * (this.H - 24 - BUCKET_Y), pl)
        disc(ctx, p.x, p.y, 17, COLORS[r.color], 4, false)
      }
      for (let k = 0; k < LANES; k++) {
        const x = this.laneX(k), hit = me.lane === k && this.time - me.at < 0.25, drop = hit ? 6 : 0
        ctx.beginPath()
        for (const [i, [dx, y]] of [[-38, BUCKET_Y], [38, BUCKET_Y], [28, BUCKET_Y - 52], [-28, BUCKET_Y - 52]].entries()) {
          const p = this.sp(x + dx, y - drop, pl)
          i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)
        }
        ctx.closePath()
        ctx.fillStyle = COLORS[me.buckets[k]]
        ctx.fill()
        ctx.lineWidth = 5
        ctx.lineJoin = 'round'
        ctx.strokeStyle = C.ink
        ctx.stroke()
        if (hit) {
          const t = this.sp(x, BUCKET_Y + 30, pl)
          label(ctx, me.good ? '+1' : '−1', t.x, t.y, 26, { angle: a, fill: me.good ? PLAYER_COLOR[pl] : C.red })
        }
      }
      const t = this.sp(this.W / 2, 24, pl)
      label(ctx, `You ${me.score} · them ${this.p[1 - pl].score} · ${Math.ceil(Math.max(0, TIME - Math.max(0, now)))} s`, t.x, t.y, 17, { angle: a })
    }
  }
}
