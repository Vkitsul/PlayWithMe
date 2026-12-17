// Limbo: you shimmy toward the bar. Hold to lean back and let go to straighten up. You must be leaning back far
// enough as you pass under it, but leaning tires you out, and when you run out of strength you fall. The bar drops
// each round; knock it or fall and you are out. Both out in the same round goes again, three times at most.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, label, runner, seg } from '../draw.js'

export const WALK = 3, UNDER = 0.45, RISE = 1.1, DROP = 1.6, TIRE = 0.75, REST = 0.3

/** How far back you must lean in round n (0 = upright, 1 = flat). */
export const need = n => Math.min(0.96, 0.45 + 0.08 * n)
/** How fast leaning tires you in round n: lower bars are harder to hold. */
export const tire = n => TIRE * (1 + 0.07 * n)

export class Limbo extends Scene {
  get hint() { return 'Hold to lean back, let go to stand up · be leaning far enough as you pass under the bar · leaning tires you out' }

  build() {
    this.n = 0
    this.ties = 0
    this.p = PLAYERS.map(() => ({}))
    this.go()
  }

  drawStatic(ctx) { this.ground(ctx, 'festival') }

  go() {
    this.t0 = this.time
    for (const me of this.p) Object.assign(me, { lean: 0, strength: 1, held: 0, state: 'walk' })
  }

  touchDown(id, x, y, pl) { if (this.live) this.p[pl].held++ }
  touchUp(id, x, y, pl) { this.p[pl].held = Math.max(0, this.p[pl].held - 1) }

  tick(dt) {
    if (this.waiting) return
    const t = this.time - this.t0, under = t >= WALK && t < WALK + UNDER
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      if (me.state !== 'walk') continue
      const hold = me.held > 0 && me.strength > 0
      me.lean = Math.max(0, Math.min(1, me.lean + (hold ? RISE : -DROP) * dt))
      me.strength = Math.max(0, Math.min(1, me.strength + (me.lean > 0.05 ? -tire(this.n) * me.lean : REST) * dt))
      if (me.strength <= 0 && me.lean > 0.3) {
        me.state = 'fell'
        sfx('thud')
        buzz(30)
        this.pop('Fell over!', { players: [pl], size: 30, color: '#FFB3BB', hold: 0.4 })
      } else if (under && me.lean < need(this.n)) {
        me.state = 'knocked'
        sfx('splat')
        buzz(30)
        this.pop('Knocked the bar!', { players: [pl], size: 28, color: '#FFB3BB', hold: 0.4 })
      }
    }
    if (t < WALK + UNDER + 0.6) return
    for (const me of this.p) if (me.state === 'walk') me.state = 'clear'
    const ok = this.p.map(m => m.state === 'clear')
    this.waiting = true
    if (ok[0] !== ok[1]) return this.after(0.6, () => this.finish(ok[0] ? 0 : 1))
    if (ok[0]) this.n++
    // Three rounds in a row where both go out: call it a draw.
    else if (++this.ties >= 3) return this.after(0.6, () => this.finish(null))
    if (ok[0]) this.ties = 0
    this.pop(ok[0] ? 'Lower!' : 'Both out · again!', { players: PLAYERS, size: 32, color: C.yellow, hold: 0.4 })
    this.after(1.2, () => {
      this.waiting = false
      this.go()
    })
  }

  draw(ctx) {
    const t = this.time - this.t0, bx = this.W / 2, by = 100 + 150 * (1 - need(this.n))
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl)
      // Side view: two poles and the bar; the dancer comes in from the left.
      for (const dx of [-60, 60]) {
        const s0 = this.sp(bx + dx, 90, pl), s1 = this.sp(bx + dx, 300, pl)
        seg(ctx, s0.x, s0.y, s1.x, s1.y, '#8A5A2B', 6)
      }
      const b0 = this.sp(bx - 60, by, pl), b1 = this.sp(bx + 60, by, pl)
      seg(ctx, b0.x, b0.y, b1.x, b1.y, me.state === 'knocked' ? '#888' : '#E0364F', 7)
      const x = 40 + (bx - 40 + 80) * Math.min(1.3, t / (WALK + UNDER / 2)), down = me.state === 'fell'
      // The body leans back: the head drops toward the ground the further you lean.
      const head = down ? 100 : 100 + 150 * (1 - me.lean), feet = this.sp(x, 92, pl), hd = this.sp(x - (down ? 60 : 50 * me.lean), head, pl)
      seg(ctx, feet.x, feet.y, hd.x, hd.y, PLAYER_COLOR[pl], 14)
      runner(ctx, hd.x, hd.y, 16, PLAYER_COLOR[pl], { angle: a })
      const m = this.sp(this.W / 2, 340, pl)
      box(ctx, m.x - 70, m.y - 7, 140, 14, 'rgba(36,33,59,0.4)', { r: 7 })
      box(ctx, m.x - 70, m.y - 7, 140 * me.strength, 14, me.strength > 0.3 ? '#9BD37E' : '#E0364F', { r: 7 })
      const tx = this.sp(this.W / 2, 40, pl)
      label(ctx, `Round ${this.n + 1}`, tx.x, tx.y, 17, { angle: a })
      const sl = this.sp(this.W / 2, 362, pl)
      label(ctx, 'strength', sl.x, sl.y, 13, { angle: a, alpha: 0.8 })
    }
  }
}
