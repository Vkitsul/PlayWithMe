// Swim Race: tap the left and right sides of your half in turn to swim; the same side twice is a splash that slows
// you. Every stroke uses air; low on air your strokes go weak, and with none you stop. Tap Breathe to fill up, which
// costs a moment. First to touch the far wall, 50 metres off, wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, label, seg } from '../draw.js'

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
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl)
      for (const [k, who, col] of [[0, me, pl], [1, this.p[1 - pl], 1 - pl]]) {
        const x = this.W / 2 + (k ? 70 : -70), y = 140 + (240 * Math.min(who.d, DIST)) / DIST, p = this.sp(x, y, pl), e = this.sp(x, 390, pl)
        seg(ctx, e.x - 40, e.y, e.x + 40, e.y, C.white, 5)
        blob(ctx, p.x, p.y, k ? 12 : 17, PLAYER_COLOR[col], { angle: a, mood: this.time - who.breath < BREATHE ? 'happy' : undefined })
      }
      const breathing = this.time - me.breath < BREATHE
      this.button(ctx, breathing ? 'Breathing…' : 'Breathe', { x: this.W / 2, y: 70 }, pl, me.air < LOW ? C.yellow : '#BFE6FF', 120)
      const g = this.sp(this.W / 2, 108, pl)
      box(ctx, g.x - 60, g.y - 5, 120, 10, 'rgba(36,33,59,0.35)', { r: 5 })
      box(ctx, g.x - 60, g.y - 5, 120 * me.air, 10, me.air < LOW ? '#E0364F' : '#4FB4FF', { r: 5 })
      const l = this.sp(this.W / 2, 22, pl)
      label(ctx, `${me.d.toFixed(1)} m of ${DIST} · them ${this.p[1 - pl].d.toFixed(1)} m`, l.x, l.y, 15, { angle: a })
    }
  }
}
