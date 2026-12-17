// Swim Race: tap the left and right sides of your half in turn to swim; the same side twice is a splash that slows
// you. Every stroke uses air; low on air your strokes go weak, and with none you stop. Tap Breathe to fill up, which
// costs a moment. First to touch the far wall, 50 metres off, wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, chequers, circle, label, seg } from '../draw.js'

export const DIST = 50, KICK = 0.3, DRAG = 0.55, TOPV = 5, AIR = 0.05, LOW = 0.25, BREATHE = 0.55

/** Speed added by one stroke: full, weak when low on air, nothing when out (or on the same side twice). */
export const stroke = (air, same) => (same || air <= 0 ? 0 : air < LOW ? KICK / 2 : KICK)

export class SwimRace extends Scene {
  get hint() { return 'Tap left, right, left, right to swim · each stroke uses air · tap Breathe to fill up · 50 metres' }

  build() { this.p = PLAYERS.map(() => ({ d: 0, v: 0, air: 1, side: 0, breath: -9 })) }

  drawStatic(ctx) { this.ground(ctx, 'pool') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl)
    if (!this.live || this.over || this.time - me.breath < BREATHE) return
    if (Math.abs(l.x - this.W / 2) < 70 && l.y < 110) {
      me.breath = this.time
      me.air = 1
      return sfx('splash')
    }
    const side = l.x < this.W / 2 ? -1 : 1, same = side === me.side
    me.v = Math.min(TOPV, me.v * (same ? 0.7 : 1) + stroke(me.air, same))
    me.side = side
    me.air = Math.max(0, me.air - AIR)
    sfx(same ? 'splat' : 'tap')
    if (same) buzz(15)
  }

  tick(dt) {
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      me.v = Math.max(0, me.v - DRAG * me.v * dt)
      me.d += me.v * dt
      if (me.d >= DIST && !this.over) {
        sfx('cheer')
        this.finish(pl)
      }
    }
  }

  draw(ctx) {
    for (const pl of PLAYERS) this.facing(ctx, this.W / 2, 0, pl, () => {
      const me = this.p[pl], breathing = this.time - me.breath < BREATHE
      for (const [x, w, r, who, col] of [[-66, 112, 22, me, pl], [66, 84, 15, this.p[1 - pl], 1 - pl]]) {
        box(ctx, x - w / 2, -396, w, 268, 'rgba(47,128,214,0.45)', { r: 6 })
        // Lane ropes of red and white floats, and the wall to touch.
        for (const s of [-1, 1]) for (let y = 0; y < 268; y += 13) {
          circle(ctx, x + s * (w / 2), -134 - y, 5)
          ctx.fillStyle = (y / 13) % 2 ? C.white : '#FF5A6B'
          ctx.fill()
          ctx.lineWidth = 1.5
          ctx.strokeStyle = C.ink
          ctx.stroke()
        }
        chequers(ctx, x, -392, w - 8)
        const y = -152 - (222 * Math.min(who.d, DIST)) / DIST, pull = Math.sin(who.d * 4), up = this.time - who.breath < BREATHE
        // Foam from the kick, then arms reaching over in turn.
        for (let i = 0; i < 5; i++) if (who.v > 0.3) {
          circle(ctx, x + Math.sin(this.time * 20 + i * 2.2) * r * 0.5, y + r + 5 + i * 5, r * 0.28 * (1 - i * 0.15))
          ctx.fillStyle = 'rgba(255,255,255,0.8)'
          ctx.fill()
        }
        for (const s of [-1, 1]) for (const [lw, c] of [[r * 0.58, C.ink], [r * 0.34, PLAYER_COLOR[col]]]) seg(ctx, x + s * r * 0.8, y, x + s * r * 1.15, y - s * pull * r * 1.1, c, lw)
        blob(ctx, x, y, r, PLAYER_COLOR[col], { mood: up ? 'wow' : 'happy' })
        ctx.beginPath()
        ctx.arc(x, y - r * 0.12, r * 1.02, Math.PI * 1.1, Math.PI * 1.9)
        ctx.closePath()
        ctx.fillStyle = col ? '#FFF3DE' : C.yellow
        ctx.fill()
        ctx.lineWidth = 2.5
        ctx.strokeStyle = C.ink
        ctx.stroke()
      }
      box(ctx, -70, -116, 140, 14, C.ink, { r: 7 })
      if (me.air > 0.05) box(ctx, -67, -113, 134 * me.air, 8, me.air < LOW ? '#E0364F' : '#4FB4FF', { r: 4 })
      for (const s of [-1, 1]) {
        const next = me.side !== s
        box(ctx, s * 128 - 32, -90, 64, 54, C.ink, { r: 17 })
        box(ctx, s * 128 - 32, -94, 64, 54, next ? '#9BE37E' : '#CFC8BC', { stroke: C.ink, line: 3.5, r: 17 })
        label(ctx, s < 0 ? 'L' : 'R', s * 128, -67, 26, { fill: C.ink, outline: null, alpha: next ? 1 : 0.4 })
      }
      label(ctx, `${me.d.toFixed(1)} m of ${DIST} · them ${this.p[1 - pl].d.toFixed(1)} m`, 0, -22, 15)
      if (me.air < LOW && !breathing) label(ctx, 'Breathe!', 0, -140, 22 + Math.sin(this.time * 16) * 2, { fill: C.yellow })
    })
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      this.button(ctx, this.time - me.breath < BREATHE ? 'Breathing…' : 'Breathe', { x: this.W / 2, y: 70 }, pl, me.air < LOW ? C.yellow : '#BFE6FF', 120)
    }
  }
}
