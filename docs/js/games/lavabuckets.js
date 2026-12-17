// Lava Buckets: the volcano throws out red, yellow and blue rocks in three lanes, faster and faster. Tap a bucket to change
// its colour: a rock in a bucket of its own colour is a point, any other takes one away. Same rocks for both. Most
// points after 45 seconds.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, seg } from '../draw.js'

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

  drawStatic(ctx) {
    this.ground(ctx, 'desert')
    // Two volcanoes, foot to foot across the middle.
    for (const pl of PLAYERS) this.facing(ctx, this.W / 2, this.H, pl, () => {
      ctx.beginPath()
      ctx.moveTo(-150, 0)
      ctx.quadraticCurveTo(-60, 14, -46, 46)
      ctx.lineTo(46, 46)
      ctx.quadraticCurveTo(60, 14, 150, 0)
      ctx.fillStyle = '#7A4A3A'
      ctx.fill()
      ctx.lineWidth = 5
      ctx.strokeStyle = C.ink
      ctx.stroke()
      box(ctx, -48, 34, 96, 18, '#FF7A2B', { stroke: C.ink, line: 4, r: 9 })
      box(ctx, -34, 39, 68, 6, C.yellow, { r: 3 })
    })
  }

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
    for (const pl of this.halves(ctx)) {
      const me = this.p[pl], a = this.angle(pl)
      if (this.live) for (const r of this.rocks) {
        const k = (now - r.t) / r.fall
        if (k < 0 || k >= 1) continue
        this.facing(ctx, this.laneX(r.lane), this.H - 24 - k * k * (this.H - 24 - BUCKET_Y), pl, () => {
          // A glowing rock with a tail of fire.
          for (const [x, l, col] of [[-9, 18, '#FF8F3A'], [9, 20, '#FF8F3A'], [0, 30, C.yellow]]) seg(ctx, x, -12, x, -12 - l * (0.5 + k * 0.5) - Math.sin(this.time * 30 + x) * 3, col, 9)
          ctx.rotate(now * 3 + r.t)
          ctx.beginPath()
          for (let i = 0; i < 8; i++) { const u = (i * Math.PI) / 4, e = i % 2 ? 16 : 20; ctx.lineTo(Math.cos(u) * e, Math.sin(u) * e) }
          ctx.closePath()
          ctx.lineJoin = 'round'
          ctx.fillStyle = COLORS[r.color]
          ctx.fill()
          ctx.lineWidth = 4
          ctx.strokeStyle = C.ink
          ctx.stroke()
          for (const [x, y, e] of [[-6, -5, 4], [6, 3, 5], [-4, 8, 3]]) disc(ctx, x, y, e, 'rgba(36,33,59,0.3)', 0, false)
        })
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
        this.facing(ctx, x, BUCKET_Y - drop, pl, () => {
          // A rim, a handle, a shine and a face.
          ctx.beginPath()
          ctx.arc(0, 4, 36, 0.15, Math.PI - 0.15)
          ctx.lineWidth = 4
          ctx.strokeStyle = 'rgba(36,33,59,0.45)'
          ctx.stroke()
          box(ctx, -42, -7, 84, 13, C.white, { stroke: C.ink, line: 4, r: 6 })
          seg(ctx, -24, 14, -20, 40, 'rgba(255,255,255,0.6)', 6)
          for (const side of [-1, 1]) disc(ctx, side * 9, 24, 5.5, C.white, 2.5, false), disc(ctx, side * 9, 23, 2.4, C.ink, 0, false)
          ctx.beginPath()
          ctx.arc(0, me.good || !hit ? 31 : 40, 6, me.good || !hit ? 0.5 : Math.PI + 0.5, me.good || !hit ? Math.PI - 0.5 : -0.5)
          ctx.lineWidth = 2.5
          ctx.strokeStyle = C.ink
          ctx.stroke()
        })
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
