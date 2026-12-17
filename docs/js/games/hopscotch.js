// Hopscotch: hop up your court and back, twice. A single box takes one foot (tap either pad); a double box takes both
// feet (tap both pads together). The wrong hop makes you wobble for a moment. First one home wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, disc, label, runner } from '../draw.js'

export const COURT = [1, 1, 2, 1, 2, 1, 2, 2], LAPS = 2, TOGETHER = 0.15, WOBBLE = 0.6

/** The boxes in hop order: up the court and back down, LAPS times. */
export const ROUTE = Array.from({ length: LAPS }, () => [...COURT.keys(), ...[...COURT.keys()].reverse().slice(1), -1]).flat()

/** Whether a hop with `feet` feet suits box k (-1 is home, any hop does). */
export const fits = (k, feet) => k < 0 || COURT[k] === feet

export class Hopscotch extends Scene {
  get hint() { return 'Single box: tap one pad · double box: tap both pads together · up and back twice' }

  build() { this.p = PLAYERS.map(() => ({ step: 0, wobble: 0, tap: null, hop: -9 })) }

  drawStatic(ctx) {
    this.ground(ctx, 'city')
    const s = this.cell, w = this.wide, CHALK = ['#FFB3C1', '#BFE6FF', '#C9F2B8', '#FFE3A3']
    for (const pl of PLAYERS) this.facing(ctx, 0, 0, pl, () => {
      disc(ctx, this.W / 2, -62, 27, 'rgba(255,255,255,0.55)', 3, false)
      for (const [k, n] of COURT.entries()) for (let f = 0; f < n; f++) {
        const c = this.boxAt(k, f)
        box(ctx, c.x - w / 2 + 2, -c.y - s / 2 + 2, w - 4, s - 4, CHALK[k % 4], { stroke: C.ink, line: 3, r: 6 })
        label(ctx, `${k + 1}`, c.x, -c.y, s * 0.55, { fill: C.ink, outline: null, alpha: 0.6 })
      }
    })
  }

  /** Height and width of one box. */
  get cell() { return Math.min((this.H - 104) / COURT.length, 46) }
  get wide() { return Math.min(54, this.cell * 1.7) }

  /** Box k of the court (f is the foot for a double box), in the player's own coordinates. */
  boxAt(k, f = 0) {
    const s = this.cell, x = COURT[k] === 2 ? this.W / 2 + (f - 0.5) * this.wide : this.W / 2
    return { x, y: 94 + (k + 0.5) * s }
  }

  pads() { return [{ x: this.W * 0.18, y: 70 }, { x: this.W * 0.82, y: 70 }] }

  touchDown(id, x, y, pl) {
    if (!this.live || this.over) return
    const me = this.p[pl], l = this.lp(x, y, pl), f = this.pads().findIndex(q => Math.hypot(q.x - l.x, q.y - l.y) < 56)
    if (f < 0 || this.time < me.wobble) return
    if (me.tap && me.tap.f !== f && this.time - me.tap.t < TOGETHER) {
      me.tap.both = true
      return
    }
    me.tap = { f, t: this.time, both: false }
    sfx('tick')
  }

  tick() {
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      if (!me.tap || this.time - me.tap.t < TOGETHER) continue
      const feet = me.tap.both ? 2 : 1, k = ROUTE[me.step]
      me.tap = null
      if (!fits(k, feet)) {
        me.wobble = this.time + WOBBLE
        sfx('thud')
        buzz(25)
        continue
      }
      me.step++
      me.hop = this.time
      sfx(feet === 2 ? 'pop' : 'tap')
      buzz(5)
      if (me.step >= ROUTE.length && !this.over) {
        sfx('cheer')
        this.finish(pl)
      }
    }
  }

  draw(ctx) {
    const s = this.cell, w = this.wide, at = k => (k < 0 ? 62 : this.boxAt(k).y)
    for (const pl of PLAYERS) this.facing(ctx, 0, 0, pl, () => {
      const me = this.p[pl], them = this.p[1 - pl], k = ROUTE[me.step - 1] ?? -1, next = ROUTE[me.step], cx = this.W / 2
      if (next !== undefined && next >= 0 && !this.over) for (let f = 0; f < COURT[next]; f++) {
        const c = this.boxAt(next, f)
        box(ctx, c.x - w / 2 + 2, -c.y - s / 2 + 2, w - 4, s - 4, C.yellow, { stroke: C.ink, line: 3, r: 6 })
        label(ctx, `${next + 1}`, c.x, -c.y, s * 0.55, { fill: C.ink, outline: null })
      }
      // A hop from the last box to this one; with both feet down the legs spread over the double box.
      const f = Math.min(1, (this.time - me.hop) / 0.18), from = at(ROUTE[me.step - 2] ?? -1), wob = this.time < me.wobble
      const y = from + (at(k) - from) * f, up = Math.sin(f * Math.PI) * 10
      blob(ctx, cx + w + 22, -at(ROUTE[them.step - 1] ?? -1), 10, PLAYER_COLOR[1 - pl])
      ctx.save()
      ctx.translate(cx, -y)
      ctx.scale(1 + up * 0.02, 1 + up * 0.02)
      runner(ctx, 0, 0, 18, PLAYER_COLOR[pl], { angle: wob ? Math.sin(this.time * 30) * 0.3 : 0, stride: k >= 0 && COURT[k] === 1 ? (me.step % 2 ? 1.5 : -1.5) : 0, mood: wob ? 'wow' : 'happy' })
      ctx.restore()
      this.pads().forEach((q, i) => {
        const on = me.tap?.f === i || me.tap?.both, both = next >= 0 && COURT[next] === 2
        box(ctx, q.x - 40, -q.y - 26, 80, 60, C.ink, { r: 18 })
        box(ctx, q.x - 40, -q.y - 30 + (on ? 5 : 0), 80, 60, on ? C.yellow : both ? '#9BE37E' : C.cream, { stroke: C.ink, line: 3.5, r: 18 })
        label(ctx, i ? 'R' : 'L', q.x, -q.y + (on ? 5 : 0), 26, { fill: C.ink, outline: null })
      })
      const lap = Math.min(LAPS, Math.floor(me.step / (ROUTE.length / LAPS)) + 1)
      label(ctx, next === undefined ? 'Home!' : `${next < 0 ? 'Home: one pad' : COURT[next] === 2 ? 'Both pads together' : 'One pad'} · lap ${lap} of ${LAPS}`, cx, -22, 16)
    })
  }
}
