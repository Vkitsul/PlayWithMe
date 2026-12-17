// Tunnel Time: the train goes into the hill at a steady pace. Tap when you think its nose is under the flag. Who is closer gets
// the point. First to five.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, disc, label, seg } from '../draw.js'

export const GOAL = 5, LATE = 1.5

/** A ride: the speed, where the hill begins and where the flag stands, all along its way, and which way it goes. */
export function ride(random = Math.random) {
  const v = 80 + random() * 110, hill = 120 + random() * 40, flag = hill + 80 + random() * (270 - hill)
  return { v, hill, flag, way: random() < 0.5 ? 1 : -1, due: flag / v }
}

export class TunnelTime extends Scene {
  get hint() { return 'Tap when the nose of the train is under the flag · the closer one gets the point · first to five' }

  build() {
    this.score = [0, 0]
    this.round()
  }

  round() {
    this.g = ride()
    this.t = -0.8
    this.taps = [null, null]
    this.told = false
  }

  drawStatic(ctx) {
    this.ground(ctx, 'railway')
    const y = this.midY
    for (let x = 8; x < this.w; x += 20) seg(ctx, x, y - 26, x, y + 26, '#8A5A34', 8)
    for (const d of [-16, 16]) seg(ctx, 0, y + d, this.w, y + d, '#6B7285', 5)
  }

  touchDown(id, x, y, pl) {
    if (!this.live || this.over || this.told || this.taps[pl] !== null || this.t < 0.3) return
    this.taps[pl] = this.t
    sfx('tap')
    buzz(8)
  }

  tick(dt) {
    this.t += dt
    if (this.told || this.t < 0) return
    // Nobody learns anything before both have tapped or it is too late anyway.
    if (this.t < this.g.due + LATE && this.taps.includes(null)) return
    this.told = true
    const off = this.taps.map(t => (t === null ? Infinity : Math.abs(t - this.g.due)))
    const w = off[0] === off[1] ? -1 : off[0] < off[1] ? 0 : 1
    sfx(w < 0 ? 'splat' : 'cheer')
    if (w >= 0) {
      this.score[w]++
      this.pop('Closer!', { players: [w], size: 34, color: PLAYER_COLOR[w], hold: 0.5 })
    }
    this.after(2, () => (w >= 0 && this.score[w] >= GOAL ? this.finish(w) : this.round()))
  }

  draw(ctx) {
    const g = this.g, y = this.midY, x = d => (g.way > 0 ? d : this.w - d), car = (d, col, l) => box(ctx, Math.min(x(d), x(d - l)), y - 21, l, 42, col, { stroke: C.ink, line: 4.5, r: 8 })
    const on = this.live || this.over
    if (on) {
      const nose = this.told ? g.flag : Math.max(0, this.t) * g.v
      car(nose - 108, '#4C9BFF', 44)
      car(nose - 60, '#7BD88F', 44)
      car(nose, '#E0564A', 56)
      // The funnel puffs smoke; the mascots ride in the wagons, looking at their own player's side.
      disc(ctx, x(nose - 13), y, 9, '#42405E', 4)
      for (let k = 0; k < 3; k++) { const u = (this.time * 1.4 + k / 3) % 1; disc(ctx, x(nose - 16 - u * 46), y - Math.sin(u * 3 + k) * 6, 6 + u * 9, `rgba(255,255,255,${0.85 - u * 0.75})`, 0, false) }
      box(ctx, Math.min(x(nose - 50), x(nose - 32)), y - 15, 18, 30, C.yellow, { stroke: C.ink, line: 3, r: 4 })
      for (const [k, d] of [[0, 130], [1, 82]]) blob(ctx, x(nose - d), y, 14, PLAYER_COLOR[k], { angle: this.angle(k), mood: 'wow' })
      // The hill, seen through once both have tapped.
      ctx.save()
      ctx.globalAlpha = this.told ? 0.35 : 1
      const a = x(g.hill), b = x(this.w + 30)
      box(ctx, Math.min(a, b), y - 52, Math.abs(a - b), 104, '#6DB65B', { stroke: C.ink, line: 5, r: 34 })
      // The mouth of the tunnel in brick, and bushes and flowers on the hill.
      box(ctx, Math.min(a, x(g.hill + 16)), y - 34, 16, 68, '#B9764F', { stroke: C.ink, line: 4, r: 6 })
      for (let d = g.hill + 44, k = 0; d < this.w + 10; d += 34, k++) {
        const v = y + (k % 2 ? 26 : -26)
        for (const [ox, oy, r] of [[-8, 3, 8], [8, 3, 8], [0, -4, 10]]) disc(ctx, x(d) + ox, v + oy, r, '#4F9E5A', 3, false)
        disc(ctx, x(d) + 14, y + (k % 2 ? -14 : 14), 4, k % 3 ? '#FF9EC4' : C.yellow, 2, false)
      }
      ctx.restore()
      seg(ctx, x(g.flag), y - 62, x(g.flag), y + 62, C.ink, 7)
      seg(ctx, x(g.flag), y - 62, x(g.flag), y + 62, C.yellow, 3)
      for (const s of [-1, 1]) disc(ctx, x(g.flag), y + s * 66, 11, C.yellow, 4)
    }
    for (const pl of PLAYERS) {
      const a = this.angle(pl), t = this.sp(this.W / 2, 34, pl), m = this.sp(this.W / 2, 190, pl), mine = this.taps[pl]
      label(ctx, `You ${this.score[pl]} · them ${this.score[1 - pl]} · first to ${GOAL}`, t.x, t.y, 18, { angle: a })
      if (!on) continue
      const off = mine === null ? 0 : mine - g.due
      const text = !this.told ? (mine === null ? 'Tap when it is under the flag' : 'Wait and see…') : mine === null ? 'Too late' : `${Math.abs(off).toFixed(2)} s ${off < 0 ? 'early' : 'late'}`
      label(ctx, text, m.x, m.y, this.told ? 30 : 22, { angle: a, fill: this.told ? C.yellow : C.white })
    }
  }
}
