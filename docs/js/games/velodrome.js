// Velodrome: both riders share one oval track. Hold to sprint and let go to ease off: sprinting burns your legs,
// easing off brings them back. Tuck in close behind the other rider and the air pulls you along. Three laps.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, infield, label, seg } from '../draw.js'

export const LAPS = 3, PUSH = 260, CRUISE = 120, DRAG = 0.004, DRAFT = 0.5, WAKE = 70, BURN = 22, REST = 10

/** Acceleration for speed v: pedalling force minus air drag, which a rider tucked in behind feels half as much. */
export const accel = (v, sprint, drafting) => (sprint ? PUSH : CRUISE) - DRAG * (drafting ? DRAFT : 1) * v * v

export class Velodrome extends Scene {
  get hint() { return 'Hold to sprint, let go to rest your legs · ride close behind the other rider to save effort · three laps' }

  build() {
    this.R = Math.min(this.W / 2 - 50, 130)
    this.L = Math.max(120, this.field.h - 2 * this.R - 220)
    this.len = 2 * this.L + 2 * Math.PI * this.R
    // Side by side on the start line, Blue on the inside lane.
    this.p = PLAYERS.map(() => ({ s: 0, v: 0, legs: 100, held: 0 }))
  }

  drawStatic(ctx) {
    this.ground(ctx, 'stage')
    infield(ctx, Array.from({ length: 60 }, (_, k) => this.pos((k / 60) * this.len, -36)), 12)
  }

  /** Screen point at distance s round the track, `lane` px outward. */
  pos(s, lane = 0) {
    const { R, L } = this, cx = this.w / 2, cy = this.midY
    s = ((s % this.len) + this.len) % this.len
    if (s < L) return { x: cx + R + lane, y: cy + L / 2 - s }
    s -= L
    if (s < Math.PI * R) {
      const t = s / R
      return { x: cx + Math.cos(t) * (R + lane), y: cy - L / 2 - Math.sin(t) * (R + lane) }
    }
    s -= Math.PI * R
    if (s < L) return { x: cx - R - lane, y: cy - L / 2 + s }
    const t = (s - L) / R
    return { x: cx - Math.cos(t) * (R + lane), y: cy + L / 2 + Math.sin(t) * (R + lane) }
  }

  touchDown(id, x, y, pl) { if (this.live) this.p[pl].held++ }
  touchUp(id, x, y, pl) { this.p[pl].held = Math.max(0, this.p[pl].held - 1) }

  tick(dt) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], them = this.p[1 - pl]
      const sprint = me.held > 0 && me.legs > 0
      const gap = (((them.s - me.s) % this.len) + this.len) % this.len
      const drafting = gap > 8 && gap < WAKE
      me.v = Math.max(0, me.v + accel(me.v, sprint, drafting) * dt)
      me.legs = Math.max(0, Math.min(100, me.legs + (sprint ? -BURN : REST) * dt))
      me.s += me.v * dt
      me.drafting = drafting
      if (me.s >= LAPS * this.len && !this.over) {
        sfx('cheer')
        buzz(20)
        this.finish(pl)
      }
    }
  }

  draw(ctx) {
    const { R, L } = this, cx = this.w / 2, cy = this.midY
    // A banked wooden oval: boards, darker toward the top, and painted lines.
    const oval = (r, w, col, dash = []) => {
      ctx.beginPath()
      ctx.moveTo(cx + r, cy + L / 2)
      ctx.lineTo(cx + r, cy - L / 2)
      ctx.arc(cx, cy - L / 2, r, 0, Math.PI, true)
      ctx.lineTo(cx - r, cy + L / 2)
      ctx.arc(cx, cy + L / 2, r, Math.PI, 0, true)
      ctx.closePath()
      ctx.setLineDash(dash)
      ctx.lineWidth = w
      ctx.strokeStyle = col
      ctx.stroke()
      ctx.setLineDash([])
    }
    oval(R, 76, C.ink)
    oval(R, 68, '#C98A4B')
    oval(R - 8, 52, '#E2AE72')
    oval(R - 16, 36, '#EDC48D')
    oval(R, 66, 'rgba(110,62,28,0.28)', [2, 15])
    oval(R - 32, 5, '#6FC3F0')
    oval(R - 22, 2.5, C.ink)
    oval(R, 2.5, '#E0364F')
    oval(R + 18, 2.5, '#4D7BE0')
    // The start line, in squares.
    const line = this.pos(0)
    for (let r = 0; r < 2; r++) for (let c = 0; c < 8; c++) box(ctx, line.x - 32 + c * 8, line.y - 7 + r * 7, 8, 7, (r + c) % 2 ? C.ink : C.white)
    for (const pl of PLAYERS) {
      const me = this.p[pl], p = this.pos(me.s, pl ? 14 : -14)
      const q = this.pos(me.s + 3, pl ? 14 : -14), way = Math.atan2(q.y - p.y, q.x - p.x), kick = Math.sin(me.s * 0.16) * 5
      ctx.save()
      ctx.translate(p.x, p.y)
      ctx.rotate(way)
      if (me.v > 90) for (const s of [-9, 0, 9]) seg(ctx, -24, s, -24 - me.v * 0.09 - 8 * Math.sin(this.time * 30 + s), s, me.drafting ? 'rgba(155,240,140,0.8)' : 'rgba(255,255,255,0.5)', 3)
      ctx.beginPath()
      ctx.ellipse(-2, 5, 24, 9, 0, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(60,30,14,0.3)'
      ctx.fill()
      // The bicycle from above: two wheels, a frame, pedals going round and handlebars.
      for (const x of [-17, 17]) seg(ctx, x - 7, 0, x + 7, 0, C.ink, 5.5)
      seg(ctx, -17, 0, 17, 0, C.ink, 7)
      seg(ctx, -14, 0, 14, 0, C.white, 3)
      for (const s of [-1, 1]) { seg(ctx, -2, s * 5, -2 + s * kick, s * 10, C.ink, 8); seg(ctx, -2, s * 5, -2 + s * kick, s * 10, PLAYER_COLOR[pl], 4); seg(ctx, 16, 0, 15, s * 9, C.ink, 5) }
      ctx.restore()
      blob(ctx, p.x, p.y, 13, PLAYER_COLOR[pl], { angle: this.angle(pl), mood: me.held && me.legs > 0 ? 'wow' : 'happy' })
      const lap = Math.min(LAPS, Math.floor(me.s / this.len) + 1)
      const t = this.sp(this.W / 2, 34, pl), legs = this.sp(this.W / 2, 64, pl)
      label(ctx, `Lap ${Math.max(1, lap)} of ${LAPS} · ${Math.round(me.v / 4)} km/h${me.drafting ? ' · in the slipstream' : ''}`, t.x, t.y, 15, { angle: this.angle(pl) })
      box(ctx, legs.x - 63, legs.y - 9, 126, 18, '#3B3552', { stroke: C.ink, line: 3, r: 9 })
      box(ctx, legs.x - 60, legs.y - 6, 1.2 * me.legs, 12, me.legs > 25 ? '#9BD37E' : '#E0364F', { r: 6 })
    }
  }
}
