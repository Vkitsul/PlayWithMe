// Hot Air Race: hold to fire the burner and rise, let go to sink. The wind blows a different way at each height, so
// pick your height to drift over the landing pad, then come down gently on it. Most landings in the time wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, circle, disc, label, seg } from '../draw.js'

export const TIME = 60, PAD = 34
const LIFT = 90, SINK = 55, MAXV = 70, BANDS = 4

/** Wind speed at a share of the height (0 is the ground): calm in the lowest band, then alternating. */
export const wind = h => [0, 26, -34, 44][Math.max(0, Math.min(BANDS - 1, Math.floor(h * BANDS)))]

export class HotAirRace extends Scene {
  get hint() { return 'Hold to rise, let go to sink · each height has its own wind · land gently on the pad' }

  build() {
    this.left = TIME
    this.b = PLAYERS.map(() => ({ x: this.W * 0.2, y: 40, vy: 0, hold: null, landed: 0, pad: 0 }))
    for (const pl of PLAYERS) this.movePad(pl)
  }

  get sky() { return this.H - 100 }
  movePad(pl) {
    const me = this.b[pl]
    do me.pad = 50 + Math.random() * (this.W - 100)
    while (Math.abs(me.pad - me.x) < 90)
  }

  drawStatic(ctx) {
    this.ground(ctx, 'sky')
    for (const pl of PLAYERS) for (let k = 1; k < BANDS; k++) {
      const a = this.sp(20, 30 + (this.sky * k) / BANDS, pl), b = this.sp(this.W - 20, 30 + (this.sky * k) / BANDS, pl)
      seg(ctx, a.x, a.y, b.x, b.y, 'rgba(255,255,255,0.35)', 2)
    }
  }

  touchDown(id, x, y, pl) { this.b[pl].hold = id }
  touchUp(id) { for (const me of this.b) if (me.hold === id) me.hold = null }

  tick(dt) {
    for (const pl of PLAYERS) {
      const me = this.b[pl]
      me.vy = Math.max(-MAXV, Math.min(MAXV, me.vy + (me.hold !== null ? LIFT : -SINK) * dt))
      me.y += me.vy * dt
      me.x += wind((me.y - 30) / this.sky) * dt
      if (me.x < 24 || me.x > this.W - 24) me.x = Math.max(24, Math.min(this.W - 24, me.x))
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
          const x = (((this.time * w * 1.6 + (i * this.W) / 3 + k * 40) % this.W) + this.W) % this.W, l = Math.abs(w) * 0.8, p = this.sp(Math.max(14, x - l / 2), y + (i - 1) * 12, pl), q = this.sp(Math.min(this.W - 14, x + l / 2), y + (i - 1) * 12, pl)
          seg(ctx, p.x, p.y, q.x, q.y, 'rgba(255,255,255,0.55)', 4)
        }
      }
      this.facing(ctx, me.x, me.y, pl, () => {
        // A striped balloon, the pilot in the basket and the burner's flame.
        for (const e of [-1, 1]) seg(ctx, e * 8, -6, e * 17, -24, C.ink, 3)
        if (me.hold !== null) for (const [w, col] of [[10, C.orange], [5, C.yellow]]) seg(ctx, 0, -12, 0, -18 - Math.random() * 5, col, w)
        disc(ctx, 0, -38, 27, PLAYER_COLOR[pl], 4)
        ctx.save()
        circle(ctx, 0, -38, 25)
        ctx.clip()
        for (const x of [-19, 0, 19]) box(ctx, x - 4.5, -66, 9, 56, 'rgba(255,255,255,0.75)')
        ctx.restore()
        blob(ctx, 0, -3, 8, PLAYER_COLOR[pl], { mood: me.vy < -40 ? 'wow' : 'happy' })
        box(ctx, -12, 0, 24, 13, '#C98B4F', { stroke: C.ink, line: 3, r: 4 })
        seg(ctx, -8, 6, 8, 6, 'rgba(138,82,48,0.7)', 2)
      })
      const s = this.sp(40, 46, pl)
      label(ctx, `${me.landed}`, s.x, s.y, 24, { angle: a, fill: PLAYER_COLOR[pl] })
    }
    this.drawClock(ctx, this.left, TIME, this.W - 34, 46)
  }
}
