// Velodrome: both riders share one oval track. Hold to sprint and let go to ease off: sprinting burns your legs,
// easing off brings them back. Tuck in close behind the other rider and the air pulls you along. Three laps.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, label } from '../draw.js'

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

  drawStatic(ctx) { this.ground(ctx, 'stage') }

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
    // The track: a wide oval band.
    ctx.lineWidth = 64
    ctx.strokeStyle = '#E9C79A'
    ctx.beginPath()
    ctx.moveTo(cx + R, cy + L / 2)
    ctx.lineTo(cx + R, cy - L / 2)
    ctx.arc(cx, cy - L / 2, R, 0, Math.PI, true)
    ctx.lineTo(cx - R, cy + L / 2)
    ctx.arc(cx, cy + L / 2, R, Math.PI, 0, true)
    ctx.closePath()
    ctx.stroke()
    ctx.lineWidth = 3
    ctx.strokeStyle = C.ink
    ctx.stroke()
    for (const pl of PLAYERS) {
      const me = this.p[pl], p = this.pos(me.s, pl ? 14 : -14)
      box(ctx, p.x - 8, p.y - 8, 16, 16, me.drafting ? '#9BD37E' : C.white, { stroke: C.ink, line: 2, r: 8 })
      blob(ctx, p.x, p.y, 13, PLAYER_COLOR[pl], { angle: this.angle(pl) })
      const lap = Math.min(LAPS, Math.floor(me.s / this.len) + 1)
      const t = this.sp(this.W / 2, 34, pl), legs = this.sp(this.W / 2, 64, pl)
      label(ctx, `Lap ${Math.max(1, lap)} of ${LAPS} · ${Math.round(me.v / 4)} km/h${me.drafting ? ' · in the slipstream' : ''}`, t.x, t.y, 15, { angle: this.angle(pl) })
      box(ctx, legs.x - 60, legs.y - 6, 120, 12, 'rgba(36,33,59,0.45)', { r: 6 })
      box(ctx, legs.x - 60, legs.y - 6, 1.2 * me.legs, 12, me.legs > 25 ? '#9BD37E' : '#E0364F', { r: 6 })
    }
  }
}
