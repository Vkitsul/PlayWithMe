// Gear Shift: the car drives by itself, but you change gear. Tap to shift up: too soon and the engine has no pull, too
// late and the needle sticks at the top and you gain nothing. Shift right at the end of the green. First to three races.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, chequers, disc, label, seg } from '../draw.js'

export const GOAL = 3, TOPS = [70, 118, 172, 232, 300], PULL = [105, 70, 50, 37, 28], LONG = 1500, CLUTCH = 0.22, GREEN = [0.8, 0.97]

/** The needle: how much of the gear's top speed is used, 0 to 1. */
export const revs = (v, gear) => v / TOPS[gear]

/** How well the engine pulls at that needle: weak when it turns slowly, nothing at the top. */
export const pulls = r => (r >= 1 ? 0 : Math.min(1, Math.max(0.12, (r - 0.15) / 0.5)))

export class GearShift extends Scene {
  get hint() { return 'Tap to change up just before the needle hits the top · first to win three races' }

  build() {
    this.score = [0, 0]
    this.line()
  }

  line() { this.p = PLAYERS.map(() => ({ s: 0, v: 8, gear: 0, shift: -9 })) }

  drawStatic(ctx) { this.ground(ctx, 'city') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over || this.hold || me.gear === TOPS.length - 1 || this.time - me.shift < CLUTCH) return
    const r = revs(me.v, me.gear)
    me.gear++
    me.shift = this.time
    sfx(r >= GREEN[0] && r < GREEN[1] ? 'pop' : 'tick')
    buzz(8)
    if (r < 0.6) this.pop('Too soon!', { players: [pl], size: 26, color: '#FFB3BB', hold: 0.2 })
  }

  tick(dt) {
    if (this.hold) return
    for (const me of this.p) {
      if (this.time - me.shift >= CLUTCH) me.v = Math.min(TOPS[me.gear], me.v + PULL[me.gear] * pulls(revs(me.v, me.gear)) * dt)
      me.s += me.v * dt
    }
    const [a, b] = this.p.map(me => me.s)
    if (Math.max(a, b) < LONG) return
    // Both can cross in the same frame; the one further ahead was first.
    const pl = a === b ? Math.floor(Math.random() * 2) : a > b ? 0 : 1
    this.score[pl]++
    this.hold = true
    sfx('cheer')
    buzz(15)
    this.pop('First!', { players: [pl], size: 36, color: PLAYER_COLOR[pl], hold: 0.5 })
    if (this.score[pl] >= GOAL) return this.finish(pl)
    this.after(1.5, () => {
      this.hold = false
      this.line()
    })
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), r = revs(me.v, me.gear), X = this.W / 2, Y = 130, R = 78
      // The dial: from lower left over the top to lower right, in the player's own view.
      const on = (k, d) => { const g = Math.PI * (1.1 - 1.2 * k); return this.sp(X + Math.cos(g) * d, Y + Math.sin(g) * d, pl) }
      const m = this.sp(X, Y, pl)
      disc(ctx, m.x, m.y, R + 14, '#2B2F42', 5)
      for (let k = 0; k <= 40; k++) {
        const f = k / 40, p = on(f, R), q = on(f, R - (k % 5 ? 8 : 15))
        seg(ctx, p.x, p.y, q.x, q.y, f >= GREEN[1] ? C.red : f >= GREEN[0] ? '#7BD88F' : C.white, 4)
      }
      const tip = on(Math.min(1, r), R - 20)
      seg(ctx, m.x, m.y, tip.x, tip.y, C.yellow, 5)
      disc(ctx, m.x, m.y, 19, C.cream, 3, false)
      label(ctx, `${me.gear + 1}`, m.x, m.y, 22, { angle: a })
      // Both cars on the road, yours in front of you.
      for (const who of PLAYERS) {
        const y = who === pl ? 262 : 322, road0 = this.sp(20, y - 20, pl), road1 = this.sp(this.W - 20, y - 20, pl), c = this.sp(38 + (Math.min(LONG, this.p[who].s) / LONG) * (this.W - 76), y, pl)
        seg(ctx, road0.x, road0.y, road1.x, road1.y, C.ink, 22)
        seg(ctx, road0.x, road0.y, road1.x, road1.y, '#6C7386', 15)
        for (let k = 1; k < 9; k++) { const x = road0.x + ((road1.x - road0.x) * k) / 9; seg(ctx, x - 8, road0.y, x + 8, road0.y, '#E8EBF2', 3) }
        chequers(ctx, road1.x - 8, road1.y - 8, 16)
        ctx.save()
        ctx.translate(c.x, c.y)
        ctx.rotate(a)
        // An open racing car with its driver, a number and the wind behind it.
        if (this.p[who].v > 60) for (const v of [-10, -2, 6]) seg(ctx, -38, v, -38 - this.p[who].v * 0.07, v, 'rgba(255,255,255,0.7)', 3.5)
        seg(ctx, -30, -18, -24, -6, C.ink, 5)
        box(ctx, -38, -24, 16, 8, PLAYER_COLOR[who], { stroke: C.ink, line: 3, r: 3 })
        blob(ctx, -3, -15, 11, PLAYER_COLOR[who], { mood: this.p[who].v > 200 ? 'wow' : 'happy' })
        box(ctx, -30, -10, 60, 18, PLAYER_COLOR[who], { stroke: C.ink, line: 3.5, r: 8 })
        disc(ctx, 0, -1, 6.5, C.white, 2, false)
        for (const dx of [-17, 18]) disc(ctx, dx, 8, 8.5, '#3A3A4A', 3, false), disc(ctx, dx, 8, 3.5, '#C9D2DE', 0, false)
        ctx.restore()
      }
      const t = this.sp(X, 22, pl)
      label(ctx, `Races ${this.score[pl]} · them ${this.score[1 - pl]} · first to ${GOAL}`, t.x, t.y, 17, { angle: a })
    }
  }
}
