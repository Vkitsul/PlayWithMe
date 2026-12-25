// Weightlift: tap fast to heave the bar up before it sinks back, then hold it overhead: the bar tips one way or the
// other, so tap the side that is rising to steady it. Hold for three seconds and the next, heavier bar comes.
// Drop it and you start that lift again. Three lifts; first to finish wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, disc, label, seg } from '../draw.js'

export const LIFTS = 3, HEAVE = 0.1, HOLD = 3, DROP = 0.6, PUSH = 0.25

/** How fast lift k's bar sinks back while heaving, in bar heights per second. */
export const sink = k => 0.25 + 0.1 * k
/** The tilt drift per second for lift k: heavier bars wander faster. */
export const wobble = k => 0.3 + 0.1 * k

export class Weightlift extends Scene {
  get hint() { return 'Tap fast to lift the bar · overhead, tap the side that rises to keep it level · hold three seconds · three lifts' }

  build() { this.p = PLAYERS.map(() => ({ k: 0, up: 0, held: -1, tilt: 0, spin: 0, flex: 0, flexV: 0, was: 0 })) }

  drawStatic(ctx) {
    this.ground(ctx, 'gym')
    this.hall(ctx, 112)
  }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over || me.k >= LIFTS) return
    if (me.held < 0) {
      me.up = Math.min(1, me.up + HEAVE)
      sfx('tick')
      if (me.up >= 1) Object.assign(me, { held: this.time, tilt: 0, spin: (Math.random() < 0.5 ? -1 : 1) * wobble(me.k) })
      return
    }
    // Tap the left or right of your half to push that end down.
    me.spin -= (this.lp(x, y, pl).x < this.W / 2 ? -1 : 1) * PUSH
    buzz(4)
  }

  tick(dt) {
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      // The bar is springy: its ends lag behind every heave and go on swinging.
      const v = (me.up - me.was) / dt
      me.was = me.up
      me.flexV += ((-v * 7 - 5 * (me.up > 0.02 ? 1 : 0) - me.flex) * 330 - me.flexV * 7) * dt
      me.flex = Math.max(-34, Math.min(34, me.flex + me.flexV * dt))
      if (me.k >= LIFTS || this.over) continue
      if (me.held < 0) {
        me.up = Math.max(0, me.up - sink(me.k) * dt)
        continue
      }
      // The bar runs away the way it leans, faster the further it leans.
      me.spin += Math.sign(me.tilt || me.spin) * wobble(me.k) * dt
      me.tilt += me.spin * dt
      if (Math.abs(me.tilt) > DROP) {
        Object.assign(me, { held: -1, up: 0, tilt: 0, spin: 0 })
        sfx('boom')
        this.shake(7)
        buzz(40)
        const p = this.sp(this.W / 2, 120, pl)
        this.puff(p.x, p.y, '#C9CED6', 14, 8)
        continue
      }
      if (this.time - me.held < HOLD) continue
      me.k++
      Object.assign(me, { held: -1, up: 0, tilt: 0, spin: 0 })
      sfx(me.k >= LIFTS ? 'cheer' : 'pop')
      if (me.k >= LIFTS) this.finish(pl)
      else this.pop('Good lift!', { players: [pl], size: 34, color: PLAYER_COLOR[pl], hold: 0.3 })
    }
  }

  draw(ctx) {
    const PLATES = ['#E0364F', '#FFC93D', '#4FB4FF']
    for (const pl of PLAYERS) this.facing(ctx, this.W / 2, 0, pl, () => {
      const me = this.p[pl], k = Math.min(me.k, LIFTS - 1), held = me.held >= 0, tilt = -me.tilt, half = 112
      const strain = !held && me.up > 0.15 ? Math.sin(this.time * 45) * me.up * 1.5 : 0, bar = -112 - me.up * 92, c = Math.cos(tilt), s = Math.sin(tilt)
      // The platform, the lifter, two strong arms, then the bar in their hands.
      box(ctx, -130, -84, 260, 24, '#8A6BBE', { stroke: C.ink, line: 4, r: 8 })
      for (const side of [-1, 1]) {
        ctx.beginPath()
        ctx.ellipse(side * 15, -86, 13, 8, 0, 0, Math.PI * 2)
        ctx.fillStyle = C.white
        ctx.fill()
        ctx.lineWidth = 3
        ctx.strokeStyle = C.ink
        ctx.stroke()
      }
      const hands = [-1, 1].map(side => [side * 40 * c + strain, bar + side * 40 * s])
      for (const [w, col] of [[17, C.ink], [10, PLAYER_COLOR[pl]]]) hands.forEach(([x, y], i) => seg(ctx, (i ? 1 : -1) * 24, -116, x, y, col, w))
      blob(ctx, strain, -120, 32, PLAYER_COLOR[pl], { mood: held ? 'wow' : 'happy' })
      box(ctx, -28, -142, 56, 8, C.white, { stroke: C.ink, line: 2.5, r: 4 })
      ctx.save()
      ctx.translate(strain, bar)
      ctx.rotate(tilt)
      const bend = -me.flex * (0.5 + k * 0.35)
      for (const [w, col] of [[11, C.ink], [5, '#C9D2DE']]) {
        ctx.beginPath()
        ctx.moveTo(-half - 14, bend * 1.15)
        ctx.quadraticCurveTo(0, -bend * 0.6, half + 14, bend * 1.15)
        ctx.lineWidth = w
        ctx.lineCap = 'round'
        ctx.strokeStyle = col
        ctx.stroke()
      }
      for (const side of [-1, 1]) for (let j = 0; j <= k; j++) {
        const h = 58 - j * 10
        box(ctx, side * (half - 20 + j * 14) - 6, -h / 2 + bend, 12, h, PLATES[j], { stroke: C.ink, line: 3, r: 5 })
      }
      ctx.restore()
      for (const [x, y] of hands) disc(ctx, x, y, 10, PLAYER_COLOR[pl], 3)
      const left = held ? Math.max(0, HOLD - (this.time - me.held)).toFixed(1) + ' s' : `${Math.round(me.up * 100)}%`
      label(ctx, me.k >= LIFTS ? 'Done!' : `Lift ${me.k + 1} of ${LIFTS} · ${held ? 'hold it ' : 'lift it '}${left} · them ${this.p[1 - pl].k}`, 0, -30, 16)
      if (held) {
        // Lean to the green: tap the side that rises.
        const x = (me.tilt / DROP) * 72, bad = Math.abs(me.tilt) > DROP * 0.6
        box(ctx, -84, -280, 168, 20, C.cream, { stroke: C.ink, line: 4, r: 10 })
        box(ctx, -32, -277, 64, 14, '#9BE37E', { r: 7 })
        disc(ctx, x, -270, 12, bad ? '#E0364F' : C.yellow, 3)
        if (bad) label(ctx, 'Tap!', Math.sign(me.tilt) * 128, -190, 24 + Math.sin(this.time * 16) * 2, { fill: C.yellow })
      } else if (me.k < LIFTS && me.up < 0.3) label(ctx, 'Tap fast!', 0, -236, 24 + Math.sin(this.time * 14) * 2, { fill: C.yellow })
    })
  }
}
