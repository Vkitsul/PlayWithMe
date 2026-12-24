// Paper Planes: the world rolls by under your plane. Hold to climb, let go to dive: a dive gathers speed, a climb spends
// it, and a plane that is too slow stalls and drops its nose. Fly through the rings, in the middle for two points.
// Touch the ground and you lose a moment relaunching. Most points in the time wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, disc, label, seg } from '../draw.js'

export const TIME = 45, RING = 34, SPEED = 170, SLOW = 105, FAST = 330, APART = 260, SHARP = 11
const GROUND = 46, HERE = 90, G = 300

/** One step of flight: the nose turns up or down at `turn`, and height is traded for speed. */
export function glide(me, turn, dt) {
  // Too slow for lift: the nose falls whatever the pilot does.
  const lift = Math.min(1, Math.max(0, (me.v - SLOW * 0.7) / (SLOW * 0.5)))
  me.a += (turn > 0 ? 2.6 * lift - 1.4 * (1 - lift) : -2.2) * dt
  me.a = Math.max(-0.95, Math.min(0.95, me.a))
  me.v += (-G * Math.sin(me.a) + (SPEED - me.v) * 0.55) * dt
  me.v = Math.max(SLOW * 0.6, Math.min(FAST, me.v))
  me.x += Math.cos(me.a) * me.v * dt
  me.y += Math.sin(me.a) * me.v * dt
}

export class PaperPlanes extends Scene {
  get hint() { return 'Hold to climb, let go to dive · dives gather speed, climbs spend it · the middle of a ring counts double' }

  build() {
    this.left = TIME
    this.rings = []
    let y = this.H * 0.55
    for (let k = 0; k < 90; k++) {
      y = Math.max(GROUND + 56, Math.min(this.H - 54, y + (Math.random() - 0.5) * 200))
      this.rings.push({ x: 330 + k * APART, y })
    }
    this.p = PLAYERS.map(() => ({ x: 0, y: this.H * 0.55, v: SPEED, a: 0, hold: null, points: 0, next: 0, down: 0, got: new Map(), trail: [] }))
  }

  drawStatic(ctx) { this.ground(ctx, 'sky') }

  touchDown(id, x, y, pl) { this.p[pl].hold = id }
  touchUp(id) { for (const me of this.p) if (me.hold === id) me.hold = null }

  tick(dt) {
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      if (this.time < me.down) continue
      const was = me.x
      glide(me, me.hold !== null ? 1 : -1, dt)
      if (me.y > this.H - 22) (me.y = this.H - 22), (me.a = Math.min(me.a, 0))
      me.trail.push({ x: me.x, y: me.y })
      if (me.trail.length > 46) me.trail.shift()
      const r = this.rings[me.next]
      if (r && was <= r.x && me.x >= r.x) {
        const off = Math.abs(me.y - r.y)
        if (off < RING) {
          const two = off < SHARP
          me.points += two ? 2 : 1
          me.v = Math.min(FAST, me.v + 30)
          me.got.set(me.next, this.time)
          const s = this.sp(HERE, me.y, pl)
          this.spark(s.x, s.y, two ? 1.1 : 0.6, C.yellow)
          if (two) this.pop('+2', { players: [pl], size: 28, color: C.yellow, hold: 0.1, at: { x: HERE + 40, y: Math.min(this.H - 60, me.y + 44) } })
          sfx(two ? 'cheer' : 'pop')
          buzz(8)
        } else sfx('tick')
        me.next++
      }
      if (me.y > GROUND) continue
      const s = this.sp(HERE, GROUND, pl)
      this.puff(s.x, s.y, '#FFF6E4', 14, 7)
      Object.assign(me, { down: this.time + 1, y: this.H * 0.5, v: SPEED, a: 0, trail: [] })
      sfx('splat')
      buzz(25)
    }
    this.left = Math.max(0, this.left - dt)
    if (this.left > 0 || this.over) return
    const [a, b] = this.p.map(me => me.points)
    this.finish(a === b ? null : a > b ? 0 : 1)
  }

  draw(ctx) {
    for (const pl of this.halves(ctx)) this.facing(ctx, 0, 0, pl, () => {
      const me = this.p[pl], view = me.x - HERE, W = this.W
      // Far hills go by slowly, near ones faster, and the village fastest of all.
      for (const [slow, base, high, len, color] of [[0.25, 74, 26, 90, '#A9D6EE'], [0.5, 58, 20, 55, '#8CCFA0']]) {
        ctx.beginPath()
        ctx.moveTo(-10, 0)
        for (let x = -10; x <= W + 10; x += 10) { const u = x + view * slow; ctx.lineTo(x, -base - Math.sin(u / len) * high * 0.6 - Math.sin(u / len / 2.3 + 1) * high * 0.4) }
        ctx.lineTo(W + 10, 0)
        ctx.fillStyle = color
        ctx.fill()
      }
      box(ctx, -8, -GROUND + 12, W + 16, 60, '#7CC46B', { stroke: C.ink, line: 3, r: 4 })
      for (let k = Math.floor((view - 30) / 46); k * 46 < view + W + 30; k++) {
        const x = k * 46 - view, y = -GROUND + 12, kind = ((k * 7) % 5 + 5) % 5
        if (kind < 3) {
          seg(ctx, x, y, x, y - 12, '#8A5230', 6)
          disc(ctx, x, y - 20, 10 + kind * 1.5, kind === 1 ? '#7ACB62' : '#57AE62', 3, false)
        } else {
          box(ctx, x - 11, y - 17, 22, 18, C.cream, { stroke: C.ink, line: 3, r: 1 })
          box(ctx, x - 3, y - 9, 6, 10, '#8A5230', {})
          ctx.beginPath()
          for (const [u, v] of [[-16, -16], [0, -30], [16, -16]]) ctx.lineTo(x + u, y + v)
          ctx.closePath()
          ctx.fillStyle = kind === 3 ? '#E0654F' : '#5B8DEF'
          ctx.fill()
          ctx.lineWidth = 3
          ctx.lineJoin = 'round'
          ctx.strokeStyle = C.ink
          ctx.stroke()
        }
      }
      for (let k = Math.floor(view * 0.4 / 170) - 1; k * 170 < view * 0.4 + W + 90; k++) {
        const x = k * 170 - view * 0.4, y = -this.H * (0.5 + 0.4 * (((k * 13) % 7 + 7) % 7) / 7)
        for (const [u, v, r] of [[-20, 3, 13], [0, -4, 18], [21, 3, 14]]) disc(ctx, x + u, y + v, r, 'rgba(255,255,255,0.75)', 0, false)
      }
      const near = this.rings.map((r, k) => ({ ...r, k, sx: r.x - view })).filter(r => r.sx > -50 && r.sx < W + 50)
      const hoop = (r, back) => {
        const got = me.got.get(r.k), wide = RING * (got === undefined ? 1 : 1 + (this.time - got) * 0.8)
        ctx.globalAlpha = got === undefined ? (r.k < me.next ? 0.35 : 1) : Math.max(0, 1 - (this.time - got) * 1.6)
        for (const [w, c] of [[11, C.ink], [6, r.k === me.next ? C.yellow : '#FFE9A8']]) {
          ctx.beginPath()
          ctx.ellipse(r.sx, -r.y, 11, wide, 0, back ? Math.PI * 0.5 : -Math.PI * 0.5, back ? Math.PI * 1.5 : Math.PI * 0.5)
          ctx.lineWidth = w
          ctx.lineCap = 'butt'
          ctx.strokeStyle = c
          ctx.stroke()
        }
        ctx.globalAlpha = 1
      }
      for (const r of near) { hoop(r, true); if (r.k === me.next) disc(ctx, r.sx, -r.y, 4, C.white, 2, false) }
      // The way it came, drawn in the air.
      ctx.beginPath()
      for (const t of me.trail) ctx.lineTo(t.x - view - 24, -t.y)
      ctx.setLineDash([9, 8])
      ctx.lineWidth = 3.5
      ctx.strokeStyle = 'rgba(255,255,255,0.85)'
      ctx.stroke()
      ctx.setLineDash([])
      ctx.save()
      ctx.translate(HERE, -me.y)
      ctx.rotate(-me.a + (me.v < SLOW ? Math.sin(this.time * 30) * 0.08 : 0))
      ctx.scale(1.35, 1.35)
      ctx.globalAlpha = this.time < me.down ? 0.4 : 1
      // A folded sheet: the far wing, the keel and the near wing, with its pilot.
      ctx.lineWidth = 2.6
      ctx.lineJoin = 'round'
      ctx.strokeStyle = C.ink
      for (const [pts, fill] of [[[[26, 0], [-18, -15], [-12, 0]], C.white], [[[26, 0], [-12, 0], [-15, 9]], '#C3CBDA'], [[[26, 0], [-12, 0], [-22, -3]], PLAYER_COLOR[pl]]]) {
        ctx.beginPath()
        for (const [x, y] of pts) ctx.lineTo(x, y)
        ctx.closePath()
        ctx.fillStyle = fill
        ctx.fill()
        ctx.stroke()
      }
      blob(ctx, -2, -10, 9, PLAYER_COLOR[pl], { mood: this.time < me.down ? 'sad' : me.v < SLOW || me.v > 260 ? 'wow' : 'happy' })
      ctx.restore()
      for (const r of near) hoop(r, false)
      if (me.v > 230) for (let i = 0; i < 5; i++) { const y = -me.y - 50 + ((i * 53) % 100), x = W - ((this.time * 900 + i * 131) % (W + 80)); seg(ctx, x, y, x + 40, y, 'rgba(255,255,255,0.6)', 2.5) }
      label(ctx, `You ${me.points} · them ${this.p[1 - pl].points}`, W / 2, -18, 16)
    })
    this.drawClock(ctx, this.left, TIME, this.W - 34, this.H - 30)
  }
}
