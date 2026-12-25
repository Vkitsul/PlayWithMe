// High Striker: the fairground hammer. Hold to lift the mallet; the power gauge swings up and down, a little faster
// on every swing. Let go at the top to send the puck up the tower; ring the bell for a bonus. Five swings each;
// the best total wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, disc, label, runner, seg } from '../draw.js'

export const SWINGS = 5, BELL = 0.95, BONUS = 50

/** The gauge, 0..1, `held` seconds into swing k: up and down, quicker each swing. */
export const gauge = (held, k) => (1 - Math.cos((held * Math.PI * 2) / (1.3 - 0.15 * k))) / 2
/** How high the puck is, 0..1 of the tower, t seconds after the blow: thrown up against gravity, it stops at `power`,
 *  or knocks on the bell, falls back and gives two small bounces on the pad. */
export function height(power, t) {
  const rise = 0.5 * Math.sqrt(power)
  if (t < 2 * rise) return power * (1 - (1 - t / rise) ** 2)
  for (const [from, high, half] of [[2 * rise, power * 0.09, rise * 0.3], [2.6 * rise, power * 0.02, rise * 0.14]]) if (t < from + 2 * half) return high * (1 - (1 - (t - from) / half) ** 2)
  return 0
}
export const points = power => Math.round(power * 100) + (power >= BELL ? BONUS : 0)

export class HighStriker extends Scene {
  get hint() { return 'Hold to lift the mallet, let go at the top of the gauge · ring the bell for a bonus · five swings' }

  build() { this.p = PLAYERS.map(() => ({ hits: [], id: null, t0: 0, puck: null })) }

  drawStatic(ctx) { this.ground(ctx, 'festival') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over || me.id !== null || me.puck || me.hits.length >= SWINGS) return
    Object.assign(me, { id, t0: this.time })
  }

  touchUp(id, x, y, pl) {
    const me = this.p[pl]
    if (me.id !== id) return
    me.id = null
    const power = gauge(this.time - me.t0, me.hits.length)
    me.puck = { power, t0: this.time }
    sfx('hit')
    buzz(15)
  }

  tick() {
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      if (!me.puck || this.time - me.puck.t0 < 1.4) continue
      const got = points(me.puck.power)
      me.hits.push(got)
      if (me.puck.power >= BELL) sfx('cheer')
      this.pop(me.puck.power >= BELL ? `Ding! +${got}` : `+${got}`, { players: [pl], size: 32, color: PLAYER_COLOR[pl], hold: 0.3 })
      me.puck = null
    }
    if (!this.over && this.p.every(me => me.hits.length >= SWINGS && !me.puck)) {
      const [a, b] = this.p.map(me => me.hits.reduce((s, v) => s + v, 0))
      this.finish(a === b ? null : a > b ? 0 : 1)
    }
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), base = 80, top = this.H - 40
      // The tower: a striped pole from the pad to the bell.
      const b0 = this.sp(this.W / 2 - 14, base, pl), b1 = this.sp(this.W / 2 + 14, top, pl)
      box(ctx, Math.min(b0.x, b1.x), Math.min(b0.y, b1.y), 28, Math.abs(b1.y - b0.y), '#FFF4DE', { stroke: C.ink, line: 3, r: 8 })
      for (let k = 1; k < 10; k++) {
        const q = this.sp(this.W / 2, base + ((top - base) * k) / 10, pl)
        box(ctx, q.x - 14, q.y - 2, 28, 4, k % 2 ? '#E0364F' : '#3F7FE0', { r: 2 })
      }
      const bell = this.sp(this.W / 2, top + 12, pl)
      // The bell shakes when the puck reaches it; a lever pad stands at the foot.
      const rung = me.puck && me.puck.power >= BELL && this.time - me.puck.t0 > 0.45 && this.time - me.puck.t0 < 1.4
      disc(ctx, bell.x + (rung ? Math.sin(this.time * 60) * 4 : 0), bell.y, 19, C.yellow, 4)
      disc(ctx, bell.x, bell.y, 6, '#E09A1F', 2.5, false)
      this.facing(ctx, this.W / 2, base, pl, () => { box(ctx, -64, -5, 92, 14, '#8A5230', { stroke: C.ink, line: 3.5, r: 6 }); disc(ctx, -46, -6, 11, C.red, 3.5, false) })
      if (me.puck) {
        // Up and back down along the tower.
        const since = this.time - me.puck.t0, h = height(me.puck.power, since), q = this.sp(this.W / 2, base + (top - base) * h, pl)
        for (let i = 1; i < 5; i++) { const g = this.sp(this.W / 2, base + (top - base) * height(me.puck.power, Math.max(0, since - i * 0.03)), pl); disc(ctx, g.x, g.y, 11 - i * 1.7, `rgba(255,160,60,${0.4 - i * 0.08})`, 0, false) }
        blob(ctx, q.x, q.y, 13, C.orange, { angle: a, mood: 'wow' })
      }
      // The power gauge beside the tower while the mallet is up.
      const g = this.sp(this.W / 2 + 80, base, pl), hg = 160, v = me.id !== null ? gauge(this.time - me.t0, me.hits.length) : 0
      box(ctx, g.x - 10, pl ? g.y : g.y - hg, 20, hg, 'rgba(36,33,59,0.45)', { r: 8 })
      box(ctx, g.x - 10, pl ? g.y : g.y - hg * v, 20, hg * v, v >= BELL ? '#3FBF5A' : '#FFC93D', { r: 8 })
      this.facing(ctx, this.W / 2 - 108, base, pl, () => {
        // The mascot lifts the mallet over its shoulder and brings it down on the pad.
        const hit = me.puck && this.time - me.puck.t0 < 0.45
        runner(ctx, 0, 0, 20, PLAYER_COLOR[pl], { stride: 0.5, mood: me.id !== null ? 'wow' : 'happy', look: { x: 108, y: -200 } })
        ctx.translate(14, 0)
        ctx.rotate(me.id !== null ? -0.7 - v * 0.4 : hit ? 1.4 : 0.35)
        for (const [w, col] of [[10, C.ink], [5, '#D99A5B']]) seg(ctx, 0, 4, 0, -46, col, w)
        box(ctx, -20, -62, 40, 22, '#A8642F', { stroke: C.ink, line: 3.5, r: 6 })
      })
      const t = this.sp(this.W / 2, 30, pl), total = me.hits.reduce((s, x) => s + x, 0)
      label(ctx, `Swing ${Math.min(SWINGS, me.hits.length + 1)} of ${SWINGS} · ${total} points · them ${this.p[1 - pl].hits.reduce((s, x) => s + x, 0)}`, t.x, t.y, 15, { angle: a })
    }
  }
}
