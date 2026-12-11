// Ice Fishing: watch your bobber. Little nibbles only wiggle it; a real bite pulls it right under. Tap during a bite
// to land the fish, but tap on a nibble or still water and you scare the fish off for a while. Both holes get the same
// fish; first to six wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label } from '../draw.js'

export const GOAL = 6, BITE = 0.55, NIBBLE = 0.45, SCARED = 2.5

/** The fish: each tug has a start time and whether it is a real bite. Same list for both holes. */
export function school(random = Math.random) {
  const out = []
  for (let t = 1.5; t < 120; t += 1.1 + random() * 1.6) out.push({ t, bite: random() < 0.35 })
  return out
}

/** The tug at time `now`, if any. */
export const tugAt = (list, now) => list.find(e => now >= e.t && now < e.t + (e.bite ? BITE : NIBBLE))

export class IceFishing extends Scene {
  get hint() { return 'Tap only when the bobber is pulled right under · a nibble just wiggles it · wrong taps scare the fish · first to six' }

  build() {
    this.fish = school()
    this.p = PLAYERS.map(() => ({ caught: 0, scared: -9, used: new Set() }))
    this.clock = null
  }

  drawStatic(ctx) { this.ground(ctx, 'snow') }

  get now() { return this.clock === null ? 0 : this.time - this.clock }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over) return
    const e = this.now - me.scared < SCARED ? null : tugAt(this.fish, this.now)
    if (e?.bite && !me.used.has(e)) {
      me.used.add(e)
      me.caught++
      sfx('splash')
      buzz(15)
      const p = this.sp(this.W / 2, 220, pl)
      this.puff(p.x, p.y, '#BFE6FF', 10, 5)
      this.pop('Got one!', { players: [pl], size: 30, color: PLAYER_COLOR[pl], hold: 0.3 })
      if (me.caught >= GOAL) {
        sfx('cheer')
        this.finish(pl)
      }
      return
    }
    me.scared = this.now
    sfx('splat')
    buzz(30)
    this.pop('Scared them off!', { players: [pl], size: 26, color: '#FFB3BB', hold: 0.3 })
  }

  tick() { this.clock ??= this.time }

  draw(ctx) {
    const now = this.now
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), c = this.sp(this.W / 2, 220, pl)
      disc(ctx, c.x, c.y, 70, '#BFE6FF', 4, false)
      disc(ctx, c.x, c.y, 56, '#2F7FB8', 0, false)
      const scared = now - me.scared < SCARED, e = scared ? null : tugAt(this.fish, now)
      let dip = 0, wob = 0
      if (e && !me.used.has(e)) {
        const f = (now - e.t) / (e.bite ? BITE : NIBBLE)
        if (e.bite) dip = Math.sin(Math.min(1, f * 3) * Math.PI / 2)
        else wob = Math.sin(f * Math.PI * 6) * 0.5
      }
      // The bobber: red top, white bottom; a bite pulls it down into the water.
      const b = this.sp(this.W / 2 + wob * 8, 220, pl), r = 14 * (1 - dip * 0.75)
      disc(ctx, b.x, b.y, r, '#E0364F', 2.5)
      if (dip < 0.5) disc(ctx, b.x, b.y, r * 0.5, C.white, 0, false)
      if (scared) {
        const s = this.sp(this.W / 2, 120, pl)
        label(ctx, `Fish scared · ${Math.ceil(SCARED - (now - me.scared))}`, s.x, s.y, 18, { angle: a, fill: '#FFB3BB' })
      }
      for (let k = 0; k < GOAL; k++) {
        const f = this.sp(this.W / 2 + (k - (GOAL - 1) / 2) * 34, 330, pl)
        box(ctx, f.x - 13, f.y - 7, 26, 14, k < me.caught ? '#FF9A3D' : 'rgba(36,33,59,0.25)', { r: 7 })
      }
      const t = this.sp(this.W / 2, 40, pl)
      label(ctx, `${me.caught} of ${GOAL} · them ${this.p[1 - pl].caught}`, t.x, t.y, 18, { angle: a })
    }
  }
}
