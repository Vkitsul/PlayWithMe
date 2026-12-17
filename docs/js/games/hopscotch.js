// Hopscotch: hop up your court and back, twice. A single box takes one foot (tap either pad); a double box takes both
// feet (tap both pads together). The wrong hop makes you wobble for a moment. First one home wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, label, runner } from '../draw.js'

export const COURT = [1, 1, 2, 1, 2, 1, 2, 2], LAPS = 2, TOGETHER = 0.15, WOBBLE = 0.6

/** The boxes in hop order: up the court and back down, LAPS times. */
export const ROUTE = Array.from({ length: LAPS }, () => [...COURT.keys(), ...[...COURT.keys()].reverse().slice(1), -1]).flat()

/** Whether a hop with `feet` feet suits box k (-1 is home, any hop does). */
export const fits = (k, feet) => k < 0 || COURT[k] === feet

export class Hopscotch extends Scene {
  get hint() { return 'Single box: tap one pad · double box: tap both pads together · up and back twice' }

  build() { this.p = PLAYERS.map(() => ({ step: 0, wobble: 0, tap: null })) }

  drawStatic(ctx) {
    this.ground(ctx, 'city')
    for (const pl of PLAYERS) for (const [k, n] of COURT.entries()) for (let f = 0; f < n; f++) {
      const c = this.boxAt(k, f), p = this.sp(c.x, c.y, pl), s = this.cell
      box(ctx, p.x - s / 2 + 2, p.y - s / 2 + 2, s - 4, s - 4, 'rgba(255,255,255,0.25)', { stroke: '#FFFDF7', line: 4, r: 6 })
    }
  }

  get cell() { return Math.min((this.H - 170) / COURT.length, this.W / 4.5, 60) }

  /** Box k of the court (f is the foot for a double box), in the player's own coordinates. */
  boxAt(k, f = 0) {
    const s = this.cell, x = COURT[k] === 2 ? this.W / 2 + (f - 0.5) * s : this.W / 2
    return { x, y: 150 + k * s }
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
      sfx(feet === 2 ? 'pop' : 'tap')
      buzz(5)
      if (me.step >= ROUTE.length && !this.over) {
        sfx('cheer')
        this.finish(pl)
      }
    }
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), k = ROUTE[me.step - 1] ?? -1, next = ROUTE[me.step]
      if (next !== undefined && next >= 0 && !this.over) for (let f = 0; f < COURT[next]; f++) {
        const c = this.boxAt(next, f), p = this.sp(c.x, c.y, pl), s = this.cell
        box(ctx, p.x - s / 2 + 6, p.y - s / 2 + 6, s - 12, s - 12, 'rgba(255,214,74,0.55)', { r: 6 })
      }
      const at = k < 0 ? { x: this.W / 2, y: 112 } : { x: this.W / 2, y: this.boxAt(k).y }, p = this.sp(at.x, at.y, pl)
      const wob = this.time < me.wobble ? Math.sin(this.time * 30) * 0.25 : 0
      runner(ctx, p.x, p.y, 17, PLAYER_COLOR[pl], { angle: a + wob, mood: wob ? 'wow' : 'happy' })
      this.pads().forEach((q, f) => {
        const s = this.sp(q.x, q.y, pl)
        box(ctx, s.x - 40, s.y - 26, 80, 52, me.tap?.f === f || me.tap?.both ? C.yellow : '#FFFDF7', { stroke: C.ink, line: 3, r: 16 })
        label(ctx, f ? 'R' : 'L', s.x, s.y, 22, { angle: a, fill: C.ink, outline: null })
      })
      const t = this.sp(this.W / 2, 34, pl)
      label(ctx, next === undefined ? '' : next < 0 ? 'Home!' : COURT[next] === 2 ? 'Both feet' : 'One foot', t.x, t.y, 18, { angle: a, fill: C.white })
    }
  }
}
