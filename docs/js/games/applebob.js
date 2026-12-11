// Apple Bob: apples bob up and down in your tub. Tap one while it is up at the top to grab it; tap one that is low
// in the water and you get a face full of water and a moment's pause. Both tubs bob the same way. First to ten.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { PLAYER_COLOR, disc, label } from '../draw.js'

export const APPLES = 5, GOAL = 10, HIGH = 0.72, SPLASH = 0.8

/** How high an apple is, 0 to 1, at time t. */
export const height = (ap, t) => 0.5 + 0.5 * Math.sin(t * ap.speed + ap.phase)

const fresh = (random = Math.random) => ({ speed: 1.6 + random() * 2.4, phase: random() * Math.PI * 2 })

export class AppleBob extends Scene {
  get hint() { return 'Tap an apple when it bobs right up to the top · a low one is a splash · first to ten' }

  build() {
    this.apples = Array.from({ length: APPLES }, () => fresh())
    this.p = PLAYERS.map(() => ({ got: 0, wet: -9, gone: new Set() }))
  }

  drawStatic(ctx) { this.ground(ctx, 'meadow') }

  spot(k) { return { x: this.W / 2 + ((k % 3) - 1) * 105 + (k > 2 ? 52 : 0), y: k > 2 ? 270 : 170 } }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over || this.time - me.wet < SPLASH) return
    const l = this.lp(x, y, pl), k = this.apples.findIndex((_, j) => !me.gone.has(j) && Math.hypot(this.spot(j).x - l.x, this.spot(j).y - l.y) < 46)
    if (k < 0) return
    if (height(this.apples[k], this.time) < HIGH) {
      me.wet = this.time
      sfx('splash')
      buzz(30)
      return this.pop('Splash!', { players: [pl], size: 28, color: '#BFE6FF', hold: 0.3 })
    }
    me.got++
    me.gone.add(k)
    sfx('pop')
    buzz(8)
    // A new apple drops into that spot a moment later.
    this.after(0.6, () => me.gone.delete(k))
    if (me.got >= GOAL) this.finish(pl)
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), tub = this.sp(this.W / 2, 220, pl)
      disc(ctx, tub.x, tub.y, 165, '#8A5A2B', 5)
      disc(ctx, tub.x, tub.y, 150, '#4FB4FF', 0, false)
      this.apples.forEach((ap, k) => {
        if (me.gone.has(k)) return
        const h = height(ap, this.time), p = this.sp(this.spot(k).x, this.spot(k).y, pl)
        disc(ctx, p.x, p.y, 18 + h * 14, h >= HIGH ? '#E0364F' : '#B0303F', 3, h >= HIGH)
        if (h < 0.35) disc(ctx, p.x, p.y, 20 + h * 14, 'rgba(79,180,255,0.55)', 0, false)
      })
      const l = this.sp(this.W / 2, 22, pl)
      label(ctx, `${me.got} of ${GOAL} · them ${this.p[1 - pl].got}${this.time - me.wet < SPLASH ? ' · wiping your face…' : ''}`, l.x, l.y, 15, { angle: a, fill: PLAYER_COLOR[pl] })
    }
  }
}
