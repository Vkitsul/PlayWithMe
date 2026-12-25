// Marathon: hold to run fast, let go to cruise. Running fast burns energy, cruising brings it back slowly, and with
// none left you can only walk until you get some back. Tap the water cup as you pass a drink station for a boost.
// 42 kilometres; first to finish wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, disc, label, road, runner, seg, treetop } from '../draw.js'

export const DIST = 42, FAST = 1.35, CRUISE = 0.85, WALK = 0.4, BURN = 11, REST = 4, RECOVER = 8, BACK = 30, CUPS = [10, 20, 30, 40], CUP = 0.8, DRINK = 30

/** Speed and energy change per second for a runner who is holding (`fast`) or walking (`tired`). */
export const pace = (fast, tired) => (tired ? { v: WALK, e: RECOVER } : fast ? { v: FAST, e: -BURN } : { v: CRUISE, e: REST })

export class Marathon extends Scene {
  get hint() { return 'Hold to run fast, let go to cruise · out of energy you walk · tap the cup at each drink station · 42 km' }

  build() { this.p = PLAYERS.map(() => ({ d: 0, e: 100, held: 0, tired: false, drunk: new Set() })) }

  drawStatic(ctx) { this.ground(ctx, 'city') }

  cupNear(me) { return CUPS.find(c => Math.abs(me.d - c) < CUP && !me.drunk.has(c)) }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over) return
    const l = this.lp(x, y, pl), c = this.cupNear(me)
    // A tap on the cup drinks; anywhere else is the run button.
    if (c !== undefined && Math.hypot(l.x - (this.W - 70), l.y - 200) < 55) {
      me.drunk.add(c)
      me.e = Math.min(100, me.e + DRINK)
      me.tired = false
      sfx('splash')
      return buzz(10)
    }
    me.held++
  }

  touchUp(id, x, y, pl) { this.p[pl].held = Math.max(0, this.p[pl].held - 1) }

  tick(dt) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], { v, e } = pace(me.held > 0, me.tired)
      me.d += v * dt
      me.e = Math.max(0, Math.min(100, me.e + e * dt))
      if (me.e <= 0 && !me.tired) {
        me.tired = true
        sfx('thud')
        this.pop('Out of energy!', { players: [pl], size: 26, color: '#FFB3BB', hold: 0.4 })
      } else if (me.tired && me.e >= BACK) me.tired = false
      if (me.d >= DIST && !this.over) {
        sfx('cheer')
        buzz(20)
        this.finish(pl)
      }
    }
  }

  draw(ctx) {
    const KM = 70, top = this.H - 10, at = 168
    for (const pl of PLAYERS) this.facing(ctx, this.W / 2, 0, pl, () => {
      const me = this.p[pl], them = this.p[1 - pl]
      // The road runs from edge to edge; only what passes along it stops short of the bars.
      road(ctx, -88, -this.H, 176, this.H + 60, '#8C8798', { shift: me.d * KM })
      seg(ctx, -88, -this.H, 88, -this.H, C.ink, 6)
      ctx.save()
      ctx.beginPath()
      ctx.rect(-this.W / 2, -top, this.W, top - 122)
      ctx.clip()
      // Trees, kilometre signs and drink tables go by.
      for (let k = Math.floor(me.d) - 2; k < me.d + 4; k++) for (const side of [-1, 1]) {
        const y = -at - (k + (side > 0 ? 0.5 : 0) - me.d) * KM
        treetop(ctx, side * (158 + (k % 2) * 8), y, 20)
      }
      for (let k = Math.max(5, Math.floor((me.d - 2) / 5) * 5); k < me.d + 4; k += 5) {
        const y = -at - (k - me.d) * KM
        box(ctx, -146, y - 14, 50, 28, '#FFFDF7', { stroke: C.ink, line: 3, r: 6 })
        label(ctx, `${k} km`, -121, y, 14, { fill: C.ink, outline: null })
      }
      for (const c of CUPS) {
        const y = -at - (c - me.d) * KM
        if (Math.abs(c - me.d) > 3) continue
        box(ctx, 96, y - 26, 46, 52, '#FFFDF7', { stroke: C.ink, line: 3, r: 6 })
        if (!me.drunk.has(c)) for (const dy of [-12, 12]) disc(ctx, 119, y + dy, 8, '#4FB4FF', 2.5)
      }
      runner(ctx, 40, Math.max(-top + 30, Math.min(-128, -at - (them.d - me.d) * KM)), 15, PLAYER_COLOR[1 - pl], { stride: them.d * 22 })
      runner(ctx, -38, -at, 25, PLAYER_COLOR[pl], { stride: me.d * 22, mood: me.tired ? 'sad' : 'happy' })
      if (me.held && !me.tired) for (let i = 0; i < 3; i++) {
        ctx.fillStyle = 'rgba(255,255,255,0.7)'
        ctx.fillRect(-62 + i * 22, -at + 34 + ((this.time * 160 + i * 17) % 26), 3, 14)
      }
      ctx.restore()
      if (this.cupNear(me) !== undefined) {
        const r = 36 + Math.sin(this.time * 10) * 3
        disc(ctx, this.W / 2 - 70, -200, r, '#BFE6FF', 4)
        label(ctx, 'Drink!', this.W / 2 - 70, -200, 18, { fill: C.ink, outline: null })
      }
      box(ctx, -120, -108, 240, 20, C.ink, { r: 10 })
      box(ctx, -117, -105, Math.max(12, 2.34 * me.e), 14, me.tired ? '#E0364F' : me.e > 30 ? '#9BE37E' : '#FFC93D', { r: 7 })
      label(ctx, me.tired ? 'Out of breath' : 'Energy', 0, -98, 13)
      box(ctx, -122, -66, 244, 9, 'rgba(36,33,59,0.6)', { r: 5 })
      for (const c of CUPS) disc(ctx, -120 + (240 * c) / DIST, -61, 4, '#4FB4FF', 0, false)
      blob(ctx, -120 + (240 * Math.min(them.d, DIST)) / DIST, -61, 8, PLAYER_COLOR[1 - pl])
      blob(ctx, -120 + (240 * Math.min(me.d, DIST)) / DIST, -61, 11, PLAYER_COLOR[pl])
      label(ctx, `${me.d.toFixed(1)} km of ${DIST}${me.tired ? ' · walking' : me.held ? ' · running fast' : ' · cruising'}`, 0, -28, 15)
    })
  }
}
