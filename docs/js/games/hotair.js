// Hot Air Race: hold to fire the burner and rise, let go to sink. The wind blows a different way at each height, so
// pick your height to drift over the landing pad, then come down gently on it. Most landings in the time wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, disc, label, seg } from '../draw.js'

export const TIME = 60, PAD = 34
const LIFT = 90, SINK = 55, MAXV = 70, BANDS = 4

/** Wind speed at a share of the height (0 is the ground): calm in the lowest band, then alternating. */
export const wind = h => [0, 26, -34, 44][Math.max(0, Math.min(BANDS - 1, Math.floor(h * BANDS)))]

export class HotAirRace extends Scene {
  get hint() { return 'Hold to rise, let go to sink · each height has its own wind · land gently on the pad' }

  build() {
    this.left = TIME
    this.b = PLAYERS.map(() => ({ x: this.W * 0.2, y: 40, vy: 0, vx: 0, a: 0, w: 0, hot: 0, hold: null, landed: 0, pad: 0 }))
    for (const pl of PLAYERS) this.movePad(pl)
  }

  get sky() { return this.H - 145 }
  movePad(pl) {
    const me = this.b[pl]
    do me.pad = 50 + Math.random() * (this.W - 100)
    while (Math.abs(me.pad - me.x) < 90)
  }

  drawStatic(ctx) {
    this.ground(ctx, 'sky')
    for (const pl of PLAYERS) this.facing(ctx, 0, 0, pl, () => {
      // Each height a shade of its own, with hills and a meadow below.
      for (let k = 1; k < BANDS; k++) box(ctx, -60, -30 - (this.sky * (k + 1)) / BANDS - (k === BANDS - 1 ? 125 : 0), this.W + 120, this.sky / BANDS + (k === BANDS - 1 ? 125 : 0), ['', 'rgba(255,255,255,0.16)', 'rgba(36,80,190,0.10)', 'rgba(36,60,170,0.24)'][k], {})
      for (const [base, high, len, c] of [[56, 22, 44, '#8CCFA0'], [36, 14, 70, '#6DBB72'], [22, 3, 25, '#7CCB6E']]) {
        ctx.beginPath()
        ctx.moveTo(-60, 6)
        for (let x = -60; x <= this.W + 60; x += 8) ctx.lineTo(x, -base - Math.sin(x / len + base) * high)
        ctx.lineTo(this.W + 60, 6)
        ctx.fillStyle = c
        ctx.fill()
      }
    })
  }

  touchDown(id, x, y, pl) { this.b[pl].hold = id }
  touchUp(id) { for (const me of this.b) if (me.hold === id) me.hold = null }

  tick(dt) {
    for (const pl of PLAYERS) {
      const me = this.b[pl]
      me.vy = Math.max(-MAXV, Math.min(MAXV, me.vy + (me.hold !== null ? LIFT : -SINK) * dt))
      me.y += me.vy * dt
      // The wind takes a moment to carry it along, and the basket swings behind.
      const ax = me.y <= 31 ? -me.vx * 6 : (wind((me.y - 30) / this.sky) - me.vx) * 1.6
      me.vx += ax * dt
      me.w += (-me.a * 14 - me.w * 1.1 - ax * 0.03) * dt
      me.a += me.w * dt
      me.hot += ((me.hold !== null ? 1 : 0) - me.hot) * Math.min(1, dt * 5)
      me.x += me.vx * dt
      if (me.x < 30 || me.x > this.W - 30) (me.x = Math.max(30, Math.min(this.W - 30, me.x))), (me.vx *= -0.4)
      if (me.y > 30 + this.sky) (me.y = 30 + this.sky), (me.vy = 0)
      if (me.y > 30) continue
      // On the ground: a soft touchdown on the pad scores.
      const soft = me.vy > -50, onPad = Math.abs(me.x - me.pad) < PAD
      if (me.vy < -5 && onPad && soft) {
        me.landed++
        sfx('cheer')
        buzz(12)
        this.pop('Landed!', { players: [pl], size: 28, color: C.yellow, hold: 0.3, at: { x: this.W / 2, y: 140 } })
        this.movePad(pl)
      } else if (me.vy < -5 && onPad) {
        sfx('thud')
        this.pop('Too hard', { players: [pl], size: 22, color: '#FFB3BB', hold: 0.2, at: { x: this.W / 2, y: 140 } })
      }
      me.y = 30
      me.vy = Math.max(0, me.vy)
    }
    this.left = Math.max(0, this.left - dt)
    if (this.left > 0 || this.over) return
    const [a, b] = this.b.map(me => me.landed)
    this.finish(a === b ? null : a > b ? 0 : 1)
  }

  draw(ctx) {
    for (const pl of this.halves(ctx)) {
      const me = this.b[pl], a = this.angle(pl), pad = this.sp(me.pad, 22, pl)
      box(ctx, pad.x - PAD, pad.y - 6, PAD * 2, 12, C.yellow, { stroke: C.ink, line: 3, r: 6 })
      for (const x of [-18, 0, 18]) box(ctx, pad.x + x - 5, pad.y - 3, 10, 6, C.red, { r: 2 })
      // Streaks blow along each height, so the wind can be seen.
      for (let k = 1; k < BANDS; k++) {
        const w = wind((k + 0.5) / BANDS), y = 30 + (this.sky * (k + 0.5)) / BANDS
        for (let i = 0; i < 3; i++) {
          const wide = this.W + 90, x = ((((this.time * w * 1.3 + (i * wide) / 3 + k * 40) % wide) + wide) % wide) - 45
          this.facing(ctx, x, y + (i - 1) * 16, pl, () => {
            // A little cloud with its streaks trailing behind.
            for (const [u, v, r] of [[-13, 2, 9], [0, -3, 13], [14, 2, 10]]) disc(ctx, u, v, r, 'rgba(255,255,255,0.8)', 0, false)
            for (const v of [-6, 2, 9]) seg(ctx, -Math.sign(w) * 26, v, -Math.sign(w) * (30 + Math.abs(w) * 0.7), v, 'rgba(255,255,255,0.6)', 3)
          })
        }
      }
      this.facing(ctx, me.x, me.y, pl, () => {
        // A striped balloon, the pilot in the basket and the burner's flame.
        ctx.scale(1.35, 1.35)
        ctx.translate(0, -12)
        ctx.rotate(-me.a * 0.3)
        ctx.save()
        ctx.translate(0, -24)
        ctx.rotate(me.a)
        ctx.translate(0, 24)
        for (const e of [-1, 1]) seg(ctx, e * 8, -6, e * 17, -24, C.ink, 3)
        if (me.hold !== null) for (const [w, col] of [[10, C.orange], [5, C.yellow]]) seg(ctx, 0, -12, 0, -18 - Math.random() * 5, col, w)
        blob(ctx, 0, -3, 8, PLAYER_COLOR[pl], { mood: me.vy < -40 ? 'wow' : 'happy' })
        box(ctx, -12, 0, 24, 13, '#C98B4F', { stroke: C.ink, line: 3, r: 4 })
        seg(ctx, -8, 6, 8, 6, 'rgba(138,82,48,0.7)', 2)
        ctx.restore()
        // The envelope: a teardrop with curved gores that glows while the burner is on, and swells with the heat.
        const R = 27 + me.hot * 1.5, tear = () => {
          ctx.beginPath()
          ctx.arc(0, -42, R, Math.PI * 0.86, Math.PI * 0.14)
          ctx.quadraticCurveTo(R * 0.6, -20, 9, -14)
          ctx.lineTo(-9, -14)
          ctx.quadraticCurveTo(-R * 0.6, -20, -R * 0.9, -42 + R * 0.43)
          ctx.closePath()
        }
        tear()
        ctx.fillStyle = PLAYER_COLOR[pl]
        ctx.fill()
        ctx.save()
        ctx.clip()
        for (const u of [-0.8, 0, 0.8]) {
          ctx.beginPath()
          ctx.moveTo(u * 2, -14)
          ctx.quadraticCurveTo((u - 0.22) * R * 1.25, -44, u * 5, -42 - R)
          ctx.quadraticCurveTo((u + 0.22) * R * 1.25, -44, u * 2, -14)
          ctx.fillStyle = 'rgba(255,255,255,0.85)'
          ctx.fill()
        }
        const g = ctx.createRadialGradient(0, -16, 2, 0, -22, 44)
        g.addColorStop(0, `rgba(255,190,60,${0.75 * me.hot})`)
        g.addColorStop(1, 'rgba(255,190,60,0)')
        ctx.fillStyle = g
        ctx.fillRect(-40, -80, 80, 70)
        ctx.restore()
        tear()
        ctx.lineWidth = 3.5
        ctx.strokeStyle = C.ink
        ctx.stroke()
        disc(ctx, -11, -54, 5, 'rgba(255,255,255,0.7)', 0, false)
      })
      const s = this.sp(40, 46, pl)
      label(ctx, `${me.landed}`, s.x, s.y, 24, { angle: a, fill: PLAYER_COLOR[pl] })
    }
    this.drawClock(ctx, this.left, TIME, this.W - 34, 46)
  }
}
