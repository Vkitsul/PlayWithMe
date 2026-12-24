// Parachute Drop: both jump at once over the same field in the same wind. Hold the left or right side to steer
// your canopy and land as close as you can to the middle of the target. Three jumps; the smaller total distance
// wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, runner, seg } from '../draw.js'

export const JUMPS = 3, FALL = 7, STEER = 260, DAMP = 1.6, WIND = 120

/** The wind across the field at time t into a jump: two gusts, the same for both players. */
export const wind = (g, t) => WIND * (Math.sin(t * g[0] + g[1]) * 0.6 + Math.sin(t * g[2] + g[3]) * 0.4)

export class ParachuteDrop extends Scene {
  get hint() { return 'Hold left or right to steer · mind the wind · land on the target · three jumps, closest total wins' }

  build() {
    this.p = PLAYERS.map(() => ({ misses: [], held: new Map() }))
    this.jump = -1
    this.drift = 0
    this.next()
  }

  next() {
    this.jump++
    this.gust = [0.6 + Math.random(), Math.random() * 6, 1.3 + Math.random(), Math.random() * 6]
    this.target = 60 + Math.random() * (this.W - 120)
    this.t0 = null
    for (const me of this.p) Object.assign(me, { x: this.W / 2, vx: 0, k: 0, landed: false, a: 0, w: 0, down: 0 })
  }

  drawStatic(ctx) {
    this.ground(ctx, 'sky')
    for (const pl of PLAYERS) this.facing(ctx, 0, 0, pl, () => {
      box(ctx, -40, -90, this.W + 80, 160, '#7CC85A', { stroke: C.ink, line: 4, r: 0 })
      box(ctx, -40, -88, this.W + 80, 9, '#A9E07C', { r: 0 })
    })
  }

  touchDown(id, x, y, pl) { this.p[pl].held.set(id, this.lp(x, y, pl).x < this.W / 2 ? -1 : 1) }
  touchUp(id, x, y, pl) { this.p[pl].held.delete(id) }

  tick(dt) {
    const t = this.time
    this.t0 ??= t
    const into = t - this.t0
    if (into < 0) return
    this.drift += wind(this.gust, into) * 2.4 * dt
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      if (me.landed) continue
      const steer = Math.sign([...me.held.values()].reduce((s, v) => s + v, 0))
      me.vx += (steer * STEER + wind(this.gust, into) - DAMP * me.vx) * dt
      me.x = Math.max(14, Math.min(this.W - 14, me.x + me.vx * dt))
      // The jumper hangs under the canopy like a pendulum.
      me.w += (-(me.a - Math.max(-0.5, Math.min(0.5, me.vx / 260))) * 22 - me.w * 1.8) * dt
      me.a += me.w * dt
      me.k = into / FALL
      if (me.k < 1) continue
      me.landed = true
      me.down = t
      const s = this.sp(me.x, 80, pl)
      this.puff(s.x, s.y, '#CDE8B5', 16, 8)
      const miss = Math.abs(me.x - this.target)
      me.misses.push(miss)
      this.pop(miss < 8 ? 'Bullseye!' : `${Math.round(miss)} away`, { players: [pl], size: 30, color: PLAYER_COLOR[pl], hold: 0.4 })
      sfx(miss < 20 ? 'cheer' : 'thud')
      buzz(10)
    }
    if (!this.p.every(me => me.landed)) return
    if (this.jump < JUMPS - 1) {
      // A moment on the ground before the next jump.
      this.pause ??= t + 1.3
      if (t < this.pause) return
      this.pause = null
      this.next()
      this.t0 = t + 0.5
      return
    }
    if (this.over) return
    const [a, b] = this.p.map(me => me.misses.reduce((s, m) => s + m, 0))
    this.finish(Math.abs(a - b) < 1 ? null : a < b ? 0 : 1)
  }

  draw(ctx) {
    const ground = 92
    for (const pl of PLAYERS) this.facing(ctx, 0, 0, pl, () => {
      const me = this.p[pl], them = this.p[1 - pl], into = this.t0 === null ? 0 : Math.max(0, this.time - this.t0), w = wind(this.gust, into) / WIND
      // Clouds rise past as you sink; a bird or two cross over.
      for (let k = 0; k < 5; k++) {
        const y = -110 - ((((k * 97 + Math.min(1, me.k) * (260 + k * 60)) % (this.H - 60)) + this.H - 60) % (this.H - 60)), x = ((k * 131 + this.drift * 0.3) % (this.W + 120) + this.W + 120) % (this.W + 120) - 60
        for (const [dx, r] of [[-20, 12], [0, 18], [20, 13]]) disc(ctx, x + dx, y, r, 'rgba(255,255,255,0.75)', 0, false)
      }
      for (const k of [0, 1]) { const x = ((this.time * (34 + k * 13) + k * 170) % (this.W + 60)) - 30, y = -this.H * (0.55 + k * 0.2), f = Math.sin(this.time * 9 + k) * 6; for (const s of [-1, 1]) seg(ctx, x, y, x + s * 11, y - f, C.ink, 3.5) }
      // The target painted on the grass, seen at a slant.
      for (const [r, c] of [[44, C.white], [31, '#FF5A6B'], [18, C.white], [7, '#FF5A6B']]) {
        ctx.beginPath()
        ctx.ellipse(this.target, -68, r, r * 0.4, 0, 0, Math.PI * 2)
        ctx.fillStyle = c
        ctx.fill()
        if (r === 44) (ctx.lineWidth = 4), (ctx.strokeStyle = C.ink), ctx.stroke()
      }
      seg(ctx, this.target, -68, this.target, -68 - 30, C.ink, 3)
      ctx.beginPath()
      ctx.moveTo(this.target, -98)
      ctx.lineTo(this.target + 17, -92)
      ctx.lineTo(this.target, -85)
      ctx.closePath()
      ctx.fillStyle = C.yellow
      ctx.fill()
      ctx.lineWidth = 2.5
      ctx.strokeStyle = C.ink
      ctx.stroke()
      // Streaks of wind, longer and faster the harder it blows.
      for (let i = 0; i < 6; i++) {
        const span = this.W + 80, x = ((((i * 97 + this.drift) % span) + span) % span) - 40, y = -130 - ((i * 53) % (this.H - 170))
        if (Math.abs(w) > 0.08) seg(ctx, x, y, x + w * 62, y, 'rgba(255,255,255,0.85)', 4)
      }
      // The windsock by the edge.
      const sx = this.target > this.W / 2 ? 30 : this.W - 30, len = 10 + Math.abs(w) * 34, dir = Math.sign(w) || 1
      seg(ctx, sx, -70, sx, -134, C.ink, 5)
      ctx.beginPath()
      ctx.moveTo(sx, -134)
      ctx.lineTo(sx + dir * len, -130 + Math.sin(this.time * 9) * 2)
      ctx.lineTo(sx + dir * len, -121 + Math.sin(this.time * 9) * 2)
      ctx.lineTo(sx, -114)
      ctx.closePath()
      ctx.lineJoin = 'round'
      ctx.fillStyle = '#FF8F3A'
      ctx.fill()
      ctx.lineWidth = 3
      ctx.stroke()
      const high = who => (who.landed ? ground : this.H - 74 - Math.min(1, who.k) * (this.H - 74 - ground))
      ctx.globalAlpha = 0.65
      runner(ctx, them.x, -high(them), 9, PLAYER_COLOR[1 - pl], { stride: 1 })
      ctx.globalAlpha = 1
      const tilt = Math.max(-0.45, Math.min(0.45, me.vx / 260))
      ctx.save()
      ctx.translate(me.x, -high(me))
      ctx.rotate(me.landed ? 0 : tilt)
      // On the ground the canopy sinks down beside the jumper.
      const fold = me.landed ? Math.min(1, (this.time - me.down) / 0.7) : 0
      if (fold < 1 || me.landed) {
        ctx.save()
        if (me.landed) (ctx.translate(fold * 44 * (Math.sign(w) || 1), fold * 40 - 8), ctx.scale(1 + fold * 0.25, 1 - fold * 0.62))
        for (const x of [-34, -12, 12, 34]) seg(ctx, x, -42, x * 0.25, -8, C.ink, 2.5)
        // The canopy: a dome in panels with a scalloped hem.
        const dome = (from, to, fill) => {
          ctx.beginPath()
          ctx.moveTo(from, -42)
          ctx.quadraticCurveTo(from * 0.95, -74, 0, -74)
          ctx.quadraticCurveTo(to * 0.95, -74, to, -42)
          ctx.quadraticCurveTo((from + to) / 2, -50, from, -42)
          ctx.closePath()
          ctx.fillStyle = fill
          ctx.fill()
          ctx.lineWidth = 3.5
          ctx.strokeStyle = C.ink
          ctx.stroke()
        }
        dome(-38, 38, PLAYER_COLOR[pl])
        dome(-13, 13, C.white)
        ctx.restore()
      }
      if (!me.landed) ctx.rotate(me.a - tilt)
      runner(ctx, 0, 0, 17, PLAYER_COLOR[pl], { stride: me.landed ? 0 : Math.sin(this.time * 4), mood: 'happy' })
      ctx.restore()
      const total = who => Math.round(who.misses.reduce((s, m) => s + m, 0))
      label(ctx, `Jump ${Math.min(JUMPS, this.jump + 1)} of ${JUMPS} · off by ${total(me)} · them ${total(them)}`, this.W / 2, -22, 15)
    })
  }
}
